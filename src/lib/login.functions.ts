import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { ChallengeDeliveryStatus, StartResult, VerifyResult } from "@/lib/login";

// These are the sign-in steps themselves, so they are public; each one checks a password, a registered number or a code.
export const startPasswordLogin = createServerFn({ method: "POST" })
  .inputValidator((d) =>
    z
      .object({ email: z.string().trim().email().max(200), password: z.string().min(1).max(72) })
      .parse(d),
  )
  .handler(async ({ data }): Promise<StartResult> => {
    const { startPasswordLogin: run } = await import("@/lib/login.server");
    return run(data.email, data.password);
  });

export const startPhoneLogin = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ phone: z.string().trim().min(6).max(30) }).parse(d))
  .handler(async ({ data }): Promise<StartResult> => {
    const { startPhoneLogin: run } = await import("@/lib/login.server");
    return run(data.phone);
  });

export const resendLoginCode = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ challengeId: z.string().uuid() }).parse(d))
  .handler(async ({ data }): Promise<StartResult> => {
    const { resendLoginCode: run } = await import("@/lib/login.server");
    return run(data.challengeId);
  });

export const getChallengeDeliveryStatus = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ challengeId: z.string().uuid() }).parse(d))
  .handler(async ({ data }): Promise<ChallengeDeliveryStatus> => {
    const { getChallengeDeliveryStatus: run } = await import("@/lib/login.server");
    return run(data.challengeId);
  });

export const sendChallengeToEmail = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ challengeId: z.string().uuid() }).parse(d))
  .handler(async ({ data }): Promise<StartResult> => {
    const { sendChallengeToEmail: run } = await import("@/lib/login.server");
    return run(data.challengeId);
  });

export const verifyLoginCode = createServerFn({ method: "POST" })
  .inputValidator((d) =>
    z.object({ challengeId: z.string().uuid(), code: z.string().regex(/^\d{6}$/) }).parse(d),
  )
  .handler(async ({ data }): Promise<VerifyResult> => {
    const { verifyLoginCode: run } = await import("@/lib/login.server");
    return run(data.challengeId, data.code);
  });

export const registerContractor = createServerFn({ method: "POST" })
  .inputValidator((d) =>
    z
      .object({
        email: z.string().trim().email().max(200),
        password: z.string().min(8).max(72),
        fullName: z.string().trim().min(1).max(120),
        businessName: z.string().trim().min(1).max(160),
        phone: z.string().trim().max(30),
      })
      .parse(d),
  )
  .handler(async ({ data }) => {
    const { registerAccount } = await import("@/lib/login.server");
    return registerAccount(data);
  });

export const requestPasswordReset = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ email: z.string().trim().email().max(200) }).parse(d))
  .handler(async ({ data }) => {
    const { sendResetLink } = await import("@/lib/login.server");
    await sendResetLink(data.email);
    return { ok: true as const };
  });

/** Whether the caller's current sign-in went through the one-time code step. */
export const isSessionVerified = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const sessionId = (context.claims as Record<string, unknown>)["session_id"];
    if (typeof sessionId !== "string") return false;
    const { isVerifiedSession } = await import("@/lib/login.server");
    return isVerifiedSession(context.userId, sessionId);
  });
