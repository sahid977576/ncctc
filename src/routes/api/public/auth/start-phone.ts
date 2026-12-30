import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

import { jsonResponse, preflightResponse, readJson } from "@/lib/public-auth-api.server";

const bodySchema = z.object({
  phone: z.string().trim().min(6).max(30),
});

export const Route = createFileRoute("/api/public/auth/start-phone")({
  server: {
    handlers: {
      OPTIONS: () => preflightResponse(),
      POST: async ({ request }) => {
        const parsed = bodySchema.safeParse(await readJson(request));
        if (!parsed.success) return jsonResponse({ ok: false, error: "NOT_FOUND" }, 400);
        try {
          const { startPhoneLogin } = await import("@/lib/login.server");
          return jsonResponse(await startPhoneLogin(parsed.data.phone));
        } catch (e) {
          console.error("mobile start-phone failed", e);
          return jsonResponse({ ok: false, error: "SEND_FAILED" }, 500);
        }
      },
    },
  },
});
