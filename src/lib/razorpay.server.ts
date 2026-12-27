// Server-only: talks to Razorpay through the Lovable connector and is the only code that turns a paid plan on or off.
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { rupeesToPaise, subscriptionGrantsAccess, subscriptionRenews } from "@/lib/billing";

const GATEWAY_URL = "https://connector-gateway.lovable.dev/razorpay";
const TOTAL_MONTHS = 120;

function razorpayEnv() {
  const lovableKey = process.env["LOVABLE_API_KEY"];
  const connectionKey = process.env["RAZORPAY_CONNECTION_KEY"];
  const keyId = process.env["RAZORPAY_CONNECTION_KEY_ID"];
  if (!lovableKey || !connectionKey || !keyId) throw new Error("Razorpay is not connected");
  return { lovableKey, connectionKey, keyId, mode: keyId.startsWith("rzp_live_") ? "live" : "test" };
}

async function razorpay(path: string, init: { method?: string; body?: unknown } = {}): Promise<Record<string, unknown>> {
  const { lovableKey, connectionKey } = razorpayEnv();
  const response = await fetch(`${GATEWAY_URL}/${path}`, {
    method: init.method ?? "GET",
    headers: {
      Authorization: `Bearer ${lovableKey}`,
      "X-Connection-Api-Key": connectionKey,
      "Content-Type": "application/json",
    },
    ...(init.body ? { body: JSON.stringify(init.body) } : {}),
  });
  if (!response.ok) {
    const errorBody = await response.text();
    console.error(`Razorpay ${path} failed [${response.status}]: ${errorBody}`);
    throw new Error(`Razorpay ${path} failed [${response.status}]: ${errorBody}`);
  }
  return (await response.json()) as Record<string, unknown>;
}

function toIso(seconds: unknown): string | null {
  return typeof seconds === "number" && seconds > 0 ? new Date(seconds * 1000).toISOString() : null;
}

/** The Razorpay plan for this tier, mode and price; created the first time someone subscribes at that price. */
async function ensurePlan(planCode: string, name: string, price: number, mode: string): Promise<string> {
  const existing = await supabaseAdmin
    .from("razorpay_plans")
    .select("razorpay_plan_id")
    .eq("plan_code", planCode)
    .eq("mode", mode)
    .eq("price_monthly", price)
    .maybeSingle();
  if (existing.error) throw new Error(existing.error.message);
  if (existing.data) return existing.data.razorpay_plan_id;
  const plan = await razorpay("plans", {
    method: "POST",
    body: {
      period: "monthly",
      interval: 1,
      item: { name: `HisabBook ${name}`, amount: rupeesToPaise(price), currency: "INR" },
      notes: { app: "hisabbook", plan_code: planCode },
    },
  });
  const id = String(plan["id"] ?? "");
  if (id === "") throw new Error("Razorpay returned no plan id");
  const saved = await supabaseAdmin
    .from("razorpay_plans")
    .insert({ plan_code: planCode, mode, price_monthly: price, razorpay_plan_id: id });
  if (saved.error) throw new Error(saved.error.message);
  return id;
}

export type OpenResult =
  | { ok: true; subscriptionId: string; keyId: string }
  | { ok: false; error: "NO_PLAN" | "ALREADY_ON_PLAN" | "FAILED" };

/** Starts (or reuses an unfinished) autopay subscription for the contractor. Nothing is activated here. */
export async function openSubscription(contractorId: string, planCode: string, userId: string): Promise<OpenResult> {
  const { keyId, mode } = razorpayEnv();
  const planRes = await supabaseAdmin.from("plans").select("code,name,price_monthly").eq("code", planCode).maybeSingle();
  const plan = planRes.data;
  if (!plan || plan.price_monthly <= 0) return { ok: false, error: "NO_PLAN" };

  const rows = await supabaseAdmin
    .from("subscriptions")
    .select("*")
    .eq("contractor_id", contractorId)
    .eq("plan_code", planCode)
    .eq("mode", mode)
    .order("created_at", { ascending: false })
    .limit(20);
  if (rows.error) throw new Error(rows.error.message);
  if (rows.data.some((r) => subscriptionRenews(r.status) && !r.cancel_at_cycle_end)) {
    return { ok: false, error: "ALREADY_ON_PLAN" };
  }

  const planId = await ensurePlan(plan.code, plan.name, plan.price_monthly, mode);
  const open = rows.data.find((r) => r.status === "created");
  if (open) {
    const status = await syncSubscription(open.razorpay_subscription_id);
    if (status === "created" && open.razorpay_plan_id === planId) {
      return { ok: true, subscriptionId: open.razorpay_subscription_id, keyId };
    }
    if (status === "created") {
      // The price changed since this one was opened: close it and start again at the new price.
      await razorpay(`subscriptions/${open.razorpay_subscription_id}/cancel`, { method: "POST", body: { cancel_at_cycle_end: 0 } });
      await syncSubscription(open.razorpay_subscription_id);
    }
  }

  const sub = await razorpay("subscriptions", {
    method: "POST",
    body: {
      plan_id: planId,
      total_count: TOTAL_MONTHS,
      customer_notify: 1,
      notes: { app: "hisabbook", contractor_id: contractorId, plan_code: planCode },
    },
  });
  const id = String(sub["id"] ?? "");
  if (id === "") throw new Error("Razorpay returned no subscription id");
  const saved = await supabaseAdmin.from("subscriptions").insert({
    contractor_id: contractorId,
    plan_code: planCode,
    mode,
    razorpay_subscription_id: id,
    razorpay_plan_id: planId,
    status: "created",
    created_by: userId,
  });
  if (saved.error) {
    console.error("subscription save failed", saved.error.message);
    return { ok: false, error: "FAILED" };
  }
  return { ok: true, subscriptionId: id, keyId };
}

/**
 * Sets the contractor's plan from what Razorpay has confirmed. `lapsedPlan` names the plan of a
 * subscription that has just stopped giving access, so the business drops back to Free.
 */
export async function applyContractorPlan(contractorId: string, lapsedPlan?: string): Promise<void> {
  const [subs, con] = await Promise.all([
    supabaseAdmin
      .from("subscriptions")
      .select("plan_code,status,current_end")
      .eq("contractor_id", contractorId)
      .neq("status", "created")
      .order("created_at", { ascending: false })
      .limit(50),
    supabaseAdmin.from("contractors").select("plan_code,plan_expires_at").eq("id", contractorId).maybeSingle(),
  ]);
  if (subs.error) throw new Error(subs.error.message);
  if (con.error || !con.data) throw new Error(con.error?.message ?? "contractor not found");

  const current = subs.data.find((s) => subscriptionGrantsAccess(s.status, s.current_end));
  let next: { plan_code: string; plan_expires_at: string | null } | null = null;
  if (current) {
    next = { plan_code: current.plan_code, plan_expires_at: subscriptionRenews(current.status) ? null : current.current_end };
  } else {
    const latest = subs.data[0];
    const expired = con.data.plan_expires_at !== null && new Date(con.data.plan_expires_at).getTime() <= Date.now();
    if (latest && con.data.plan_code === latest.plan_code && (lapsedPlan === latest.plan_code || expired)) {
      next = { plan_code: "free", plan_expires_at: null };
    }
  }
  if (!next) return;
  if (next.plan_code === con.data.plan_code && next.plan_expires_at === con.data.plan_expires_at) return;
  const upd = await supabaseAdmin.from("contractors").update(next).eq("id", contractorId);
  if (upd.error) throw new Error(upd.error.message);
}

/**
 * Reads the subscription from Razorpay and stores what it says. Returns null for a subscription this
 * app did not create. The browser and the webhook only pass an id; the status always comes from Razorpay.
 */
export async function syncSubscription(razorpaySubscriptionId: string): Promise<string | null> {
  const found = await supabaseAdmin
    .from("subscriptions")
    .select("*")
    .eq("razorpay_subscription_id", razorpaySubscriptionId)
    .maybeSingle();
  if (found.error) throw new Error(found.error.message);
  const row = found.data;
  if (!row) return null;

  const sub = await razorpay(`subscriptions/${razorpaySubscriptionId}`);
  const status = String(sub["status"] ?? row.status);
  const currentEnd = toIso(sub["current_end"]) ?? row.current_end;
  const wasOn = subscriptionGrantsAccess(row.status, row.current_end);
  const upd = await supabaseAdmin
    .from("subscriptions")
    .update({
      status,
      current_end: currentEnd,
      cancel_at_cycle_end: row.cancel_at_cycle_end && subscriptionRenews(status),
      updated_at: new Date().toISOString(),
    })
    .eq("id", row.id);
  if (upd.error) throw new Error(upd.error.message);

  const isOn = subscriptionGrantsAccess(status, currentEnd);
  await applyContractorPlan(row.contractor_id, wasOn && !isOn ? row.plan_code : undefined);

  if (status === "active" && row.status !== "active") {
    await retireOtherSubscriptions(row.contractor_id, row.id);
  }
  return status;
}

/** After a new plan starts, the previous one must not keep charging. */
async function retireOtherSubscriptions(contractorId: string, keepId: string): Promise<void> {
  const others = await supabaseAdmin
    .from("subscriptions")
    .select("id,razorpay_subscription_id,status,cancel_at_cycle_end")
    .eq("contractor_id", contractorId)
    .neq("id", keepId)
    .in("status", ["active", "pending", "authenticated"]);
  for (const o of others.data ?? []) {
    if (o.cancel_at_cycle_end) continue;
    try {
      await cancelSubscriptionAtRazorpay(o.id, o.razorpay_subscription_id, o.status);
    } catch (e) {
      console.error("could not retire previous subscription", o.razorpay_subscription_id, e);
    }
  }
}

async function cancelSubscriptionAtRazorpay(rowId: string, razorpaySubscriptionId: string, status: string): Promise<void> {
  const atCycleEnd = subscriptionRenews(status);
  await razorpay(`subscriptions/${razorpaySubscriptionId}/cancel`, {
    method: "POST",
    body: { cancel_at_cycle_end: atCycleEnd ? 1 : 0 },
  });
  if (atCycleEnd) {
    const upd = await supabaseAdmin.from("subscriptions").update({ cancel_at_cycle_end: true }).eq("id", rowId);
    if (upd.error) throw new Error(upd.error.message);
  }
}

/** Stops future charges. A running plan stays on until the period already paid for ends. */
export async function cancelSubscription(razorpaySubscriptionId: string): Promise<string | null> {
  const status = await syncSubscription(razorpaySubscriptionId);
  if (status === null) return null;
  const found = await supabaseAdmin
    .from("subscriptions")
    .select("id,cancel_at_cycle_end")
    .eq("razorpay_subscription_id", razorpaySubscriptionId)
    .maybeSingle();
  if (!found.data) return null;
  if (found.data.cancel_at_cycle_end) return status;
  if (!subscriptionRenews(status) && status !== "authenticated" && status !== "created") return status;
  await cancelSubscriptionAtRazorpay(found.data.id, razorpaySubscriptionId, status);
  return syncSubscription(razorpaySubscriptionId);
}
