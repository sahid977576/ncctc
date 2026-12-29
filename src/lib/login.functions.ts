import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import type { StartResult, VerifyResult } from "@/lib/login";

// These are the sign-in steps themselves, so they are public; each one checks a password, a registered number or a code.
export const startPasswordLogin = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ email: z.string().trim().email().max(200), password: z.string().min(1).max(72) }).parse(d))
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

export const verifyLoginCode = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ challengeId: z.string().uuid(), code: z.string().regex(/^\d{6}$/) }).parse(d))
  .handler(async ({ data }): Promise<VerifyResult> => {
    const { verifyLoginCode: run } = await import("@/lib/login.server");
    return run(data.challengeId, data.code);
  });
