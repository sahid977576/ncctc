import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

import { jsonResponse, preflightResponse, readJson } from "@/lib/public-auth-api.server";

const bodySchema = z.object({
  challengeId: z.string().uuid(),
});

export const Route = createFileRoute("/api/public/auth/resend")({
  server: {
    handlers: {
      OPTIONS: () => preflightResponse(),
      POST: async ({ request }) => {
        const parsed = bodySchema.safeParse(await readJson(request));
        if (!parsed.success) return jsonResponse({ ok: false, error: "INVALID" }, 400);
        try {
          const { resendLoginCode } = await import("@/lib/login.server");
          return jsonResponse(await resendLoginCode(parsed.data.challengeId));
        } catch (e) {
          console.error("mobile resend failed", e);
          return jsonResponse({ ok: false, error: "SEND_FAILED" }, 500);
        }
      },
    },
  },
});
