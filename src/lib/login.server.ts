// Server-only: the two-step sign-in. A password or a registered mobile number earns a one-time code,
// and only a correct code produces a session, which is recorded as verified.
import { createClient } from "@supabase/supabase-js";
import { getRequestHeader } from "@tanstack/react-start/server";

import { supabaseAdmin } from "@/integrations/supabase/client.server";
import {
  CODE_MINUTES,
  codeChannelFor,
  maskEmail,
  maskPhone,
  MAX_CODE_ATTEMPTS,
  whatsappNumber,
  WORKER_EMAIL_DOMAIN,
  type ChallengeDeliveryStatus,
  type CodeChannel,
  type DeliveryStatus,
  type StartResult,
  type VerifyResult,
} from "@/lib/login";
import { sendCodeEmail, sendLinkEmail, sendWhatsAppCode } from "@/lib/messaging.server";

type SubjectKind = "user" | "worker" | "team_member";

function publicClient() {
  const url = process.env["SUPABASE_URL"];
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
  if (!url || !key) throw new Error("Missing SUPABASE_URL or SUPABASE_PUBLISHABLE_KEY");
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

async function hashCode(id: string, code: string): Promise<string> {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`${id}:${code}`));
  return Array.from(new Uint8Array(bytes), (b) => b.toString(16).padStart(2, "0")).join("");
}

function newCode(): string {
  const n = crypto.getRandomValues(new Uint32Array(1))[0] ?? 0;
  return String(n % 1_000_000).padStart(6, "0");
}

async function issueCode(
  kind: SubjectKind,
  subjectId: string,
  channel: CodeChannel,
  destination: string,
  fallbackEmail: string | null,
  skipCooldown = false,
): Promise<StartResult> {
  const hourAgo = new Date(Date.now() - 3_600_000).toISOString();
  const recent = await supabaseAdmin
    .from("login_codes")
    .select("created_at")
    .eq("subject_id", subjectId)
    .gte("created_at", hourAgo)
    .order("created_at", { ascending: false });
  if (recent.error) throw new Error(recent.error.message);
  const last = recent.data[0];
  if (!skipCooldown && last && Date.now() - new Date(last.created_at).getTime() < 45_000)
    return { ok: false, error: "TOO_SOON" };
  if (recent.data.length >= 6) return { ok: false, error: "TOO_MANY" };

  const id = crypto.randomUUID();
  const code = newCode();
  let usedChannel = channel;
  let usedDestination = destination;
  let sent =
    channel === "whatsapp"
      ? await sendWhatsAppCode(destination, code)
      : await sendCodeEmail(destination, code);
  if (!sent && channel === "whatsapp" && fallbackEmail) {
    usedChannel = "email";
    usedDestination = fallbackEmail;
    sent = await sendCodeEmail(fallbackEmail, code);
  }
  if (!sent) return { ok: false, error: "SEND_FAILED" };

  const saved = await supabaseAdmin.from("login_codes").insert({
    id,
    subject_kind: kind,
    subject_id: subjectId,
    channel: usedChannel,
    destination: usedDestination,
    code_hash: await hashCode(id, code),
    expires_at: new Date(Date.now() + CODE_MINUTES * 60_000).toISOString(),
  });
  if (saved.error) throw new Error(saved.error.message);
  return {
    ok: true,
    challengeId: id,
    channel: usedChannel,
    sentTo: usedChannel === "email" ? maskEmail(usedDestination) : maskPhone(usedDestination),
    canFallbackEmail: usedChannel === "whatsapp" && fallbackEmail !== null,
  };
}

/** Step 1 for contractors and the admin: the password must be right before any code is sent. */
export async function startPasswordLogin(email: string, password: string): Promise<StartResult> {
  const pub = publicClient();
  const res = await pub.auth.signInWithPassword({ email, password });
  if (res.error || !res.data.user) {
    return {
      ok: false,
      error: res.error?.message.toLowerCase().includes("confirm") ? "UNCONFIRMED" : "INVALID",
    };
  }
  const user = res.data.user;
  await pub.auth.signOut({ scope: "local" });
  const userEmail = (user.email ?? "").toLowerCase();
  if (userEmail === "" || userEmail.endsWith(`@${WORKER_EMAIL_DOMAIN}`))
    return { ok: false, error: "USE_PHONE" };

  const roles = await supabaseAdmin.from("user_roles").select("role").eq("user_id", user.id);
  if (roles.error) throw new Error(roles.error.message);
  if (roles.data.some((r) => r.role === "super_admin")) {
    const admin = await supabaseAdmin
      .from("admin_emails")
      .select("whatsapp_phone")
      .eq("email", userEmail)
      .maybeSingle();
    const phone = whatsappNumber(admin.data?.whatsapp_phone ?? "");
    if (phone) return issueCode("user", user.id, codeChannelFor("super_admin"), phone, userEmail);
  }
  return issueCode("user", user.id, "email", userEmail, null);
}

/** Step 1 for workers and staff: a mobile number their contractor saved earns a WhatsApp code. */
export async function startPhoneLogin(phone: string): Promise<StartResult> {
  const number = whatsappNumber(phone);
  if (!number) return { ok: false, error: "NOT_FOUND" };
  const found = await supabaseAdmin.rpc("find_login_by_phone", { p_last10: number.slice(-10) });
  if (found.error) throw new Error(found.error.message);
  const match = found.data[0];
  if (!match) return { ok: false, error: "NOT_FOUND" };
  const kind: SubjectKind = match.kind === "team_member" ? "team_member" : "worker";
  return issueCode(kind, match.id, "whatsapp", number, kind === "team_member" ? match.email : null);
}

export async function resendLoginCode(challengeId: string): Promise<StartResult> {
  const row = await supabaseAdmin
    .from("login_codes")
    .select("*")
    .eq("id", challengeId)
    .maybeSingle();
  if (row.error) throw new Error(row.error.message);
  const c = row.data;
  if (!c || c.consumed_at || Date.now() - new Date(c.created_at).getTime() > 30 * 60_000) {
    return { ok: false, error: "INVALID" };
  }
  const kind: SubjectKind =
    c.subject_kind === "worker"
      ? "worker"
      : c.subject_kind === "team_member"
        ? "team_member"
        : "user";
  const channel: CodeChannel = c.channel === "email" ? "email" : "whatsapp";
  let fallbackEmail: string | null = null;
  if (channel === "whatsapp") {
    if (kind === "user") {
      fallbackEmail = await emailOfUser(c.subject_id).catch(() => null);
    } else if (kind === "team_member") {
      const m = await supabaseAdmin
        .from("team_members")
        .select("email")
        .eq("id", c.subject_id)
        .maybeSingle();
      fallbackEmail = m.data?.email ?? null;
    }
  }
  return issueCode(kind, c.subject_id, channel, c.destination, fallbackEmail);
}

async function emailOfUser(userId: string): Promise<string> {
  const res = await supabaseAdmin.auth.admin.getUserById(userId);
  const email = res.data.user?.email;
  if (res.error || !email) throw new Error("Account not found");
  return email;
}

async function createAccount(
  email: string,
  name: string,
  accountType: "worker" | "team_member",
): Promise<string> {
  const created = await supabaseAdmin.auth.admin.createUser({
    email,
    password: `${crypto.randomUUID()}${crypto.randomUUID()}`,
    email_confirm: true,
    app_metadata: { account_type: accountType },
    user_metadata: { full_name: name },
  });
  if (created.data.user) return created.data.user.id;
  // The email already has an account (for example a staff member who also registered): reuse it.
  const link = await supabaseAdmin.auth.admin.generateLink({ type: "magiclink", email });
  if (link.error || !link.data.user)
    throw new Error(created.error?.message ?? "Account could not be created");
  return link.data.user.id;
}

async function addRole(userId: string, role: "worker" | "team_member"): Promise<void> {
  const res = await supabaseAdmin
    .from("user_roles")
    .upsert({ user_id: userId, role }, { onConflict: "user_id,role", ignoreDuplicates: true });
  if (res.error) throw new Error(res.error.message);
}

/** The sign-in account behind a code; made on a worker's or staff member's first sign-in. */
async function accountEmail(kind: string, subjectId: string): Promise<string> {
  if (kind === "worker") {
    const w = await supabaseAdmin
      .from("workers")
      .select("id,name,user_id")
      .eq("id", subjectId)
      .maybeSingle();
    if (w.error || !w.data) throw new Error("Worker not found");
    if (w.data.user_id) return emailOfUser(w.data.user_id);
    const loginId = `w${w.data.id.replace(/-/g, "").slice(0, 16)}`;
    const email = `${loginId}@${WORKER_EMAIL_DOMAIN}`;
    const userId = await createAccount(email, w.data.name, "worker");
    await addRole(userId, "worker");
    const linked = await supabaseAdmin
      .from("workers")
      .update({ user_id: userId, login_id: loginId })
      .eq("id", w.data.id)
      .is("user_id", null);
    if (linked.error) throw new Error(linked.error.message);
    return email;
  }
  if (kind === "team_member") {
    const m = await supabaseAdmin
      .from("team_members")
      .select("id,name,email,user_id")
      .eq("id", subjectId)
      .maybeSingle();
    if (m.error || !m.data) throw new Error("Staff member not found");
    if (m.data.user_id) return emailOfUser(m.data.user_id);
    const userId = await createAccount(m.data.email.toLowerCase(), m.data.name, "team_member");
    await addRole(userId, "team_member");
    const linked = await supabaseAdmin
      .from("team_members")
      .update({ user_id: userId, status: "active" })
      .eq("id", m.data.id);
    if (linked.error) throw new Error(linked.error.message);
    return emailOfUser(userId);
  }
  return emailOfUser(subjectId);
}

/** Step 2 for everyone: a correct, unused, unexpired code becomes a verified session. */
export async function verifyLoginCode(challengeId: string, code: string): Promise<VerifyResult> {
  const row = await supabaseAdmin
    .from("login_codes")
    .select("*")
    .eq("id", challengeId)
    .maybeSingle();
  if (row.error) throw new Error(row.error.message);
  const c = row.data;
  if (!c || c.consumed_at || new Date(c.expires_at).getTime() < Date.now())
    return { ok: false, error: "EXPIRED" };
  if (c.attempts >= MAX_CODE_ATTEMPTS) return { ok: false, error: "LOCKED" };
  const counted = await supabaseAdmin
    .from("login_codes")
    .update({ attempts: c.attempts + 1 })
    .eq("id", c.id)
    .eq("attempts", c.attempts)
    .select("id");
  if (counted.error || counted.data.length === 0) return { ok: false, error: "WRONG" };
  if ((await hashCode(c.id, code)) !== c.code_hash) return { ok: false, error: "WRONG" };
  const used = await supabaseAdmin
    .from("login_codes")
    .update({ consumed_at: new Date().toISOString() })
    .eq("id", c.id)
    .is("consumed_at", null)
    .select("id");
  if (used.error || used.data.length === 0) return { ok: false, error: "EXPIRED" };

  try {
    const email = await accountEmail(c.subject_kind, c.subject_id);
    const link = await supabaseAdmin.auth.admin.generateLink({ type: "magiclink", email });
    const tokenHash = link.data.properties?.hashed_token;
    if (link.error || !tokenHash) throw new Error(link.error?.message ?? "No sign-in token");
    const signedIn = await publicClient().auth.verifyOtp({
      token_hash: tokenHash,
      type: "magiclink",
    });
    const session = signedIn.data.session;
    if (signedIn.error || !session) throw new Error(signedIn.error?.message ?? "No session");
    const payload = JSON.parse(
      Buffer.from(session.access_token.split(".")[1] ?? "", "base64url").toString("utf8"),
    ) as {
      session_id?: string;
    };
    if (!payload.session_id) throw new Error("Session has no id");
    const marked = await supabaseAdmin
      .from("verified_sessions")
      .insert({ session_id: payload.session_id, user_id: session.user.id });
    if (marked.error) throw new Error(marked.error.message);
    return { ok: true, accessToken: session.access_token, refreshToken: session.refresh_token };
  } catch (e) {
    console.error("sign-in after code failed", e);
    return { ok: false, error: "FAILED" };
  }
}

/** The site the request came from, used for links in emails; anything unexpected falls back to the published site. */
export function siteOrigin(): string {
  const origin = getRequestHeader("origin") ?? "";
  const known =
    /^https:\/\/[a-z0-9.-]+\.lovable\.app$/.test(origin) || /^http:\/\/localhost:\d+$/.test(origin);
  return known ? origin : "https://ncctc.lovable.app";
}

export type RegisterResult = { ok: true } | { ok: false; error: "WEAK_PASSWORD" | "FAILED" };

/** Creates a contractor account and emails its confirmation link. An email that already has an account gets no email and the same answer. */
export async function registerAccount(input: {
  email: string;
  password: string;
  fullName: string;
  businessName: string;
  phone: string;
}): Promise<RegisterResult> {
  const email = input.email.toLowerCase();
  if (email.endsWith(`@${WORKER_EMAIL_DOMAIN}`)) return { ok: false, error: "FAILED" };
  const link = await supabaseAdmin.auth.admin.generateLink({
    type: "signup",
    email,
    password: input.password,
    options: {
      data: { full_name: input.fullName, business_name: input.businessName, phone: input.phone },
    },
  });
  if (link.error) {
    const msg = link.error.message.toLowerCase();
    if (msg.includes("already") || msg.includes("registered")) return { ok: true };
    console.error("register failed", msg);
    return { ok: false, error: msg.includes("password") ? "WEAK_PASSWORD" : "FAILED" };
  }
  const hash = link.data.properties?.hashed_token;
  if (!hash) return { ok: false, error: "FAILED" };
  const sent = await sendLinkEmail(
    email,
    "confirm",
    `${siteOrigin()}/auth?confirm=${encodeURIComponent(hash)}`,
  );
  return sent ? { ok: true } : { ok: false, error: "FAILED" };
}

/** Emails a link for choosing a new password; says nothing about whether the email has an account. */
export async function sendResetLink(rawEmail: string): Promise<void> {
  const email = rawEmail.toLowerCase();
  if (email.endsWith(`@${WORKER_EMAIL_DOMAIN}`)) return;
  const link = await supabaseAdmin.auth.admin.generateLink({ type: "recovery", email });
  const hash = link.data.properties?.hashed_token;
  if (link.error || !hash) return;
  await sendLinkEmail(
    email,
    "reset",
    `${siteOrigin()}/reset-password?token=${encodeURIComponent(hash)}`,
  );
}

/** True only for a session that was opened with a one-time code. */
export async function isVerifiedSession(userId: string, sessionId: string): Promise<boolean> {
  const row = await supabaseAdmin
    .from("verified_sessions")
    .select("session_id")
    .eq("session_id", sessionId)
    .eq("user_id", userId)
    .maybeSingle();
  if (row.error) throw new Error(row.error.message);
  return row.data !== null;
}

function extractMetaError(error: unknown): { code: string | null; message: string | null } {
  if (Array.isArray(error) && error.length > 0) {
    const first = error[0] as {
      code?: unknown;
      title?: unknown;
      message?: unknown;
      error_data?: { details?: unknown };
    };
    const code = first.code != null ? String(first.code) : null;
    const message =
      (typeof first.error_data?.details === "string" && first.error_data.details) ||
      (typeof first.title === "string" && first.title) ||
      (typeof first.message === "string" && first.message) ||
      null;
    return { code, message };
  }
  if (error && typeof error === "object") {
    const obj = error as { status?: unknown; body?: unknown; message?: unknown };
    if (typeof obj.message === "string") return { code: null, message: obj.message };
    if (obj.status != null) {
      return {
        code: String(obj.status),
        message: typeof obj.body === "string" ? obj.body.slice(0, 180) : null,
      };
    }
  }
  return { code: null, message: null };
}

async function lookupWhatsAppStatus(
  destination: string,
  createdAtIso: string,
): Promise<{ status: DeliveryStatus; errorCode: string | null; errorMessage: string | null }> {
  const t = new Date(createdAtIso).getTime();
  const from = new Date(t - 30_000).toISOString();
  const to = new Date(t + 10_000).toISOString();
  const res = await supabaseAdmin
    .from("whatsapp_messages")
    .select("status,error,created_at")
    .eq("to_phone", destination)
    .eq("kind", "login_code")
    .gte("created_at", from)
    .lte("created_at", to)
    .order("created_at", { ascending: false })
    .limit(1);
  if (res.error || !res.data || res.data.length === 0) {
    return { status: "unknown", errorCode: null, errorMessage: null };
  }
  const msg = res.data[0]!;
  const rawStatus = msg.status;
  const status: DeliveryStatus =
    rawStatus === "accepted" ||
    rawStatus === "sent" ||
    rawStatus === "delivered" ||
    rawStatus === "read" ||
    rawStatus === "failed"
      ? rawStatus
      : "unknown";
  const err = status === "failed" ? extractMetaError(msg.error) : { code: null, message: null };
  return { status, errorCode: err.code, errorMessage: err.message };
}

/** Returns delivery status of a WhatsApp login code challenge without revealing phone, email, or code. */
export async function getChallengeDeliveryStatus(
  challengeId: string,
): Promise<ChallengeDeliveryStatus> {
  const row = await supabaseAdmin
    .from("login_codes")
    .select("subject_kind,channel,destination,created_at,consumed_at,expires_at")
    .eq("id", challengeId)
    .maybeSingle();
  if (row.error || !row.data) {
    return { status: "unknown", errorCode: null, errorMessage: null, canFallbackEmail: false };
  }
  const c = row.data;
  if (c.consumed_at || new Date(c.expires_at).getTime() < Date.now()) {
    return { status: "unknown", errorCode: null, errorMessage: null, canFallbackEmail: false };
  }
  const canFallbackEmail =
    c.channel === "whatsapp" && (c.subject_kind === "user" || c.subject_kind === "team_member");
  if (c.channel !== "whatsapp") {
    return { status: "sent", errorCode: null, errorMessage: null, canFallbackEmail: false };
  }
  const msg = await lookupWhatsAppStatus(c.destination, c.created_at);
  return { ...msg, canFallbackEmail };
}

/** Sends a replacement OTP by email when a WhatsApp code fails or doesn't arrive (admin & staff only). */
export async function sendChallengeToEmail(challengeId: string): Promise<StartResult> {
  const row = await supabaseAdmin
    .from("login_codes")
    .select("subject_kind,subject_id,channel,destination,created_at,consumed_at,expires_at")
    .eq("id", challengeId)
    .maybeSingle();
  if (row.error) throw new Error(row.error.message);
  const c = row.data;
  if (!c || c.consumed_at || new Date(c.expires_at).getTime() < Date.now()) {
    return { ok: false, error: "INVALID" };
  }
  if (c.channel !== "whatsapp") {
    return { ok: false, error: "INVALID" };
  }
  const kind: SubjectKind =
    c.subject_kind === "team_member"
      ? "team_member"
      : c.subject_kind === "user"
        ? "user"
        : "worker";
  if (kind === "worker") {
    return { ok: false, error: "SEND_FAILED" };
  }

  // Allow immediate fallback if Meta already reported delivery failure; otherwise wait 15s.
  const msg = await lookupWhatsAppStatus(c.destination, c.created_at);
  const ageMs = Date.now() - new Date(c.created_at).getTime();
  if (msg.status !== "failed" && ageMs < 15_000) {
    return { ok: false, error: "TOO_SOON" };
  }

  let email: string | null = null;
  if (kind === "user") {
    email = await emailOfUser(c.subject_id).catch(() => null);
  } else {
    const m = await supabaseAdmin
      .from("team_members")
      .select("email")
      .eq("id", c.subject_id)
      .maybeSingle();
    email = m.data?.email ?? null;
  }
  if (!email) return { ok: false, error: "SEND_FAILED" };
  return issueCode(kind, c.subject_id, "email", email.toLowerCase(), null, true);
}
