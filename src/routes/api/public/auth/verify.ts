import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

import { jsonResponse, preflightResponse, readJson } from "@/lib/public-auth-api.server";

const bodySchema = z.object({
  challengeId: z.string().uuid(),
  code: z.string().regex(/^\d{6}$/),
});

export const Route = createFileRoute("/api/public/auth/verify")({
  server: {
    handlers: {
      OPTIONS: () => preflightResponse(),
      POST: async ({ request }) => {
        const parsed = bodySchema.safeParse(await readJson(request));
        if (!parsed.success) return jsonResponse({ ok: false, error: "WRONG" }, 400);
        try {
          const { verifyLoginCode } = await import("@/lib/login.server");
          return jsonResponse(await verifyLoginCode(parsed.data.challengeId, parsed.data.code));
        } catch (e) {
          console.error("mobile verify failed", e);
          return jsonResponse({ ok: false, error: "FAILED" }, 500);
        }
      },
    },
  },
});
