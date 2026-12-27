import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const subId = z.string().regex(/^sub_[A-Za-z0-9]{6,40}$/);

export type StartResult =
  | { ok: true; subscriptionId: string; keyId: string }
  | { ok: false; error: "FORBIDDEN" | "NO_PLAN" | "ALREADY_ON_PLAN" | "FAILED" };

/** Only the business owner may start a paid plan. The price always comes from the stored plan. */
export const startSubscription = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ planCode: z.string().regex(/^[a-z0-9_]{2,30}$/) }).parse(d))
  .handler(async ({ data, context }): Promise<StartResult> => {
    const own = await context.supabase
      .from("contractors")
      .select("id,status")
      .eq("owner_user_id", context.userId)
      .maybeSingle();
    if (!own.data || own.data.status !== "active") return { ok: false, error: "FORBIDDEN" };
    try {
      const { openSubscription } = await import("@/lib/razorpay.server");
      return await openSubscription(own.data.id, data.planCode, context.userId);
    } catch (e) {
      console.error("startSubscription failed", e);
      return { ok: false, error: "FAILED" };
    }
  });

export type SyncResult = { ok: true; status: string } | { ok: false; error: "FORBIDDEN" | "FAILED" };

/** Called after Checkout closes: asks Razorpay what really happened. */
export const confirmSubscription = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ subscriptionId: subId }).parse(d))
  .handler(async ({ data, context }): Promise<SyncResult> => {
    // Row-level rules only return the caller's own business's subscriptions.
    const mine = await context.supabase
      .from("subscriptions")
      .select("id")
      .eq("razorpay_subscription_id", data.subscriptionId)
      .maybeSingle();
    if (!mine.data) return { ok: false, error: "FORBIDDEN" };
    try {
      const { syncSubscription } = await import("@/lib/razorpay.server");
      const status = await syncSubscription(data.subscriptionId);
      return status === null ? { ok: false, error: "FORBIDDEN" } : { ok: true, status };
    } catch (e) {
      console.error("confirmSubscription failed", e);
      return { ok: false, error: "FAILED" };
    }
  });

export const cancelMySubscription = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ subscriptionId: subId }).parse(d))
  .handler(async ({ data, context }): Promise<SyncResult> => {
    const own = await context.supabase.from("contractors").select("id").eq("owner_user_id", context.userId).maybeSingle();
    const mine = await context.supabase
      .from("subscriptions")
      .select("id,contractor_id")
      .eq("razorpay_subscription_id", data.subscriptionId)
      .maybeSingle();
    if (!own.data || !mine.data || mine.data.contractor_id !== own.data.id) return { ok: false, error: "FORBIDDEN" };
    try {
      const { cancelSubscription } = await import("@/lib/razorpay.server");
      const status = await cancelSubscription(data.subscriptionId);
      return status === null ? { ok: false, error: "FORBIDDEN" } : { ok: true, status };
    } catch (e) {
      console.error("cancelMySubscription failed", e);
      return { ok: false, error: "FAILED" };
    }
  });

/** Drops an ended plan back to Free once its paid period is over. */
export const refreshMyPlan = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<{ ok: boolean }> => {
    const own = await context.supabase.from("contractors").select("id").eq("owner_user_id", context.userId).maybeSingle();
    if (!own.data) return { ok: false };
    try {
      const { applyContractorPlan } = await import("@/lib/razorpay.server");
      await applyContractorPlan(own.data.id);
      return { ok: true };
    } catch (e) {
      console.error("refreshMyPlan failed", e);
      return { ok: false };
    }
  });
