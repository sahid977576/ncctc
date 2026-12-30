import { supabase } from "@/integrations/supabase/client";

export type Lang = "en" | "bn";
export type Role = "super_admin" | "contractor" | "team_member" | "worker";
export type HomeRoute = "/admin" | "/contractor" | "/worker";
export type AttendanceStatus = "present" | "absent" | "half_day" | "overtime";

export interface ContractorRow {
  id: string;
  owner_user_id: string;
  business_name: string;
  owner_name: string;
  phone: string | null;
  email: string | null;
  address: string | null;
  status: string;
  plan_code: string;
  plan_expires_at: string | null;
}

export interface WorkerRow {
  id: string;
  contractor_id: string;
  worker_code: string;
  name: string;
  phone: string | null;
  address: string | null;
  daily_rate: number;
  joining_date: string;
  status: string;
  login_id: string | null;
}

export interface SummaryRow {
  worker_id: string;
  worker_code: string;
  worker_name: string;
  worker_status: string;
  daily_rate: number;
  total_days: number;
  labour_amount: number;
  adjustments: number;
  advance: number;
  travel: number;
  home_paid: number;
  home_next: number;
  home_final: number;
  other_paid: number;
  total_paid: number;
  due: number;
}

export interface MobileSession {
  userId: string;
  email: string;
  fullName: string;
  roles: Role[];
  contractor: ContractorRow | null;
  worker: WorkerRow | null;
  home: HomeRoute | null;
}

export const WORKER_EMAIL_DOMAIN = "workers.hisabbook.local";

export function workerLoginEmail(loginId: string): string {
  return `${loginId.trim().toLowerCase()}@${WORKER_EMAIL_DOMAIN}`;
}

export function money(v: number | null | undefined): string {
  const n = Number(v ?? 0);
  return `₹${n.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
}

export function isoDate(d: Date = new Date()): string {
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${m}-${day}`;
}

export function showDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso.length === 10 ? `${iso}T00:00:00` : iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

export const CATEGORIES = [
  { value: "advance", en: "Leni (Advance)", bn: "লেনি (অগ্রিম)" },
  { value: "installment", en: "Installment", bn: "কিস্তি" },
  { value: "travel", en: "Gari Vara (Travel)", bn: "গাড়ি ভাড়া" },
  { value: "home_payment", en: "Paid at home", bn: "বাড়িতে দেওয়া" },
  { value: "home_next", en: "Home next pay", bn: "বাড়িতে পরের পেমেন্ট" },
  { value: "home_final", en: "Home final pay", bn: "বাড়িতে চূড়ান্ত" },
  { value: "final_settlement", en: "Final settlement", bn: "চূড়ান্ত হিসাব" },
  { value: "other", en: "Other", bn: "অন্যান্য" },
] as const;

export const METHODS = [
  { value: "cash", en: "Cash", bn: "নগদ" },
  { value: "bank", en: "Bank", bn: "ব্যাংক" },
  { value: "upi", en: "UPI", bn: "ইউপিআই" },
  { value: "other", en: "Other", bn: "অন্যান্য" },
] as const;

export const STATUSES: readonly {
  value: AttendanceStatus;
  en: string;
  bn: string;
  short: string;
}[] = [
  { value: "present", en: "Present", bn: "উপস্থিত", short: "P" },
  { value: "absent", en: "Absent", bn: "অনুপস্থিত", short: "A" },
  { value: "half_day", en: "Half Day", bn: "হাফ ডে", short: "½" },
  { value: "overtime", en: "Overtime", bn: "ওভারটাইম", short: "OT" },
];

export function labelOf(
  list: readonly { value: string; en: string; bn: string }[],
  value: string,
  t: (en: string, bn: string) => string,
): string {
  const hit = list.find((x) => x.value === value);
  return hit ? t(hit.en, hit.bn) : value;
}

export function friendlyError(error: unknown, t: (en: string, bn: string) => string): string {
  const raw =
    error instanceof Error
      ? error.message
      : typeof error === "object" && error && "message" in error
        ? String((error as { message: unknown }).message)
        : "";
  if (raw.includes("PLAN_LIMIT_WORKERS"))
    return t("Worker limit reached on your plan.", "আপনার প্ল্যানের শ্রমিক সীমা পূর্ণ।");
  if (raw.includes("PLAN_LIMIT_PROJECTS"))
    return t("Project limit reached on your plan.", "আপনার প্ল্যানের প্রকল্প সীমা পূর্ণ।");
  if (raw.includes("payments_one_reversal_idx"))
    return t("Already reversed.", "আগেই রিভার্স করা হয়েছে।");
  if (raw.includes("AMOUNT_MUST_BE_POSITIVE"))
    return t("Enter an amount above zero.", "শূন্যের বেশি পরিমাণ লিখুন।");
  if (raw.includes("row-level security")) return t("Permission denied.", "অনুমতি নেই।");
  return raw || t("Something went wrong.", "কিছু ভুল হয়েছে।");
}

export async function loadMobileSession(): Promise<MobileSession | null> {
  const { data } = await supabase.auth.getUser();
  const user = data.user;
  if (!user) return null;

  const email = user.email ?? "";
  const isWorkerEmail = email.trim().toLowerCase().endsWith(`@${WORKER_EMAIL_DOMAIN}`);

  const [rolesRes, profileRes, ownRes, memberRes, workerRes] = await Promise.all([
    supabase.from("user_roles").select("role").eq("user_id", user.id),
    supabase.from("profiles").select("full_name").eq("id", user.id).maybeSingle(),
    supabase.from("contractors").select("*").eq("owner_user_id", user.id).maybeSingle(),
    supabase.rpc("current_contractor_id"),
    supabase.from("workers").select("*").eq("user_id", user.id).maybeSingle(),
  ]);

  const roles = ((rolesRes.data ?? []) as { role: Role }[]).map((r) => r.role);
  const worker = (workerRes.data as WorkerRow | null) ?? null;
  const isAdmin = !isWorkerEmail && roles.includes("super_admin");
  const isOwner = !isWorkerEmail && Boolean(ownRes.data);
  const isStaff = !isWorkerEmail && !isOwner && roles.includes("team_member");
  const isPureWorker =
    isWorkerEmail ||
    (Boolean(worker) &&
      !isAdmin &&
      !isOwner &&
      !isStaff &&
      !roles.includes("contractor") &&
      !roles.includes("team_member"));

  let contractor: ContractorRow | null = null;
  if (!isPureWorker) {
    contractor = (ownRes.data as ContractorRow | null) ?? null;
    if (!contractor && memberRes.data) {
      const res = await supabase
        .from("contractors")
        .select("*")
        .eq("id", memberRes.data as string)
        .maybeSingle();
      contractor = (res.data as ContractorRow | null) ?? null;
    }
  }

  let home: HomeRoute | null = null;
  if (isPureWorker && worker) home = "/worker";
  else if (isAdmin) home = "/admin";
  else if (contractor) home = "/contractor";
  else if (worker) home = "/worker";

  return {
    userId: user.id,
    email,
    fullName: (profileRes.data as { full_name?: string } | null)?.full_name || worker?.name || "",
    roles,
    contractor: home === "/contractor" ? contractor : null,
    worker,
    home,
  };
}

export type CodeChannel = "email" | "whatsapp";
export type StartError =
  "INVALID" | "UNCONFIRMED" | "USE_PHONE" | "NOT_FOUND" | "TOO_SOON" | "TOO_MANY" | "SEND_FAILED";
export type StartResult =
  | {
      ok: true;
      challengeId: string;
      channel: CodeChannel;
      sentTo: string;
      canFallbackEmail?: boolean;
    }
  | { ok: false; error: StartError };
export type VerifyResult =
  | { ok: true; accessToken: string; refreshToken: string }
  | { ok: false; error: "EXPIRED" | "WRONG" | "LOCKED" | "FAILED" };
export type RegisterResult = { ok: true } | { ok: false; error: "WEAK_PASSWORD" | "FAILED" };
export type DeliveryStatus = "accepted" | "sent" | "delivered" | "read" | "failed" | "unknown";
export interface ChallengeDeliveryStatus {
  status: DeliveryStatus;
  errorCode: string | null;
  errorMessage: string | null;
  canFallbackEmail: boolean;
}

function authApiBase(): string {
  const configured = process.env.EXPO_PUBLIC_LOVABLE_API_URL;
  return (
    configured && configured.trim() !== "" ? configured : "https://ncctc.lovable.app"
  ).replace(/\/+$/, "");
}

async function postAuthJson<T>(path: string, body: Record<string, unknown>): Promise<T> {
  const res = await fetch(`${authApiBase()}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  return (await res.json()) as T;
}

export function startPasswordLoginApi(email: string, password: string): Promise<StartResult> {
  return postAuthJson<StartResult>("/api/public/auth/start-password", { email, password });
}

export function startPhoneLoginApi(phone: string): Promise<StartResult> {
  return postAuthJson<StartResult>("/api/public/auth/start-phone", { phone });
}

export function resendLoginCodeApi(challengeId: string): Promise<StartResult> {
  return postAuthJson<StartResult>("/api/public/auth/resend", { challengeId });
}

export function getChallengeStatusApi(challengeId: string): Promise<ChallengeDeliveryStatus> {
  return postAuthJson<ChallengeDeliveryStatus>("/api/public/auth/status", { challengeId });
}

export function sendChallengeToEmailApi(challengeId: string): Promise<StartResult> {
  return postAuthJson<StartResult>("/api/public/auth/fallback-email", { challengeId });
}

export function verifyLoginCodeApi(challengeId: string, code: string): Promise<VerifyResult> {
  return postAuthJson<VerifyResult>("/api/public/auth/verify", { challengeId, code });
}

export function registerContractorApi(input: {
  email: string;
  password: string;
  fullName: string;
  businessName: string;
  phone: string;
}): Promise<RegisterResult> {
  return postAuthJson<RegisterResult>("/api/public/auth/register", input);
}

export function requestPasswordResetApi(email: string): Promise<{ ok: true }> {
  return postAuthJson<{ ok: true }>("/api/public/auth/forgot", { email });
}

/**
 * Checks whether the current JWT session passed the one-time code step.
 * Returns `null` when unreachable (offline / server hiccup) so callers only sign out on explicit `false`.
 */
export async function checkSessionVerifiedApi(accessToken: string): Promise<boolean | null> {
  try {
    const res = await fetch(`${authApiBase()}/api/public/auth/verified`, {
      method: "GET",
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (res.status === 401) return false;
    if (!res.ok) return null;
    const data = (await res.json()) as { verified?: unknown };
    return typeof data.verified === "boolean" ? data.verified : null;
  } catch {
    return null;
  }
}
