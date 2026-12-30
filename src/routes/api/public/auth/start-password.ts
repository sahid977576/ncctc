import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

import { jsonResponse, preflightResponse, readJson } from "@/lib/public-auth-api.server";

const bodySchema = z.object({
  email: z.string().trim().email().max(200),
  password: z.string().min(1).max(72),
});

export const Route = createFileRoute("/api/public/auth/start-password")({
  server: {
    handlers: {
      OPTIONS: () => preflightResponse(),
      POST: async ({ request }) => {
        const parsed = bodySchema.safeParse(await readJson(request));
        if (!parsed.success) return jsonResponse({ ok: false, error: "INVALID" }, 400);
        try {
          const { startPasswordLogin } = await import("@/lib/login.server");
          return jsonResponse(await startPasswordLogin(parsed.data.email, parsed.data.password));
        } catch (e) {
          console.error("mobile start-password failed", e);
          return jsonResponse({ ok: false, error: "SEND_FAILED" }, 500);
        }
      },
    },
  },
});
