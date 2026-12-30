import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

import { jsonResponse, preflightResponse, readJson } from "@/lib/public-auth-api.server";

const bodySchema = z.object({
  email: z.string().trim().email().max(200),
  password: z.string().min(8).max(72),
  fullName: z.string().trim().min(1).max(120),
  businessName: z.string().trim().min(1).max(160),
  phone: z.string().trim().max(30),
});

export const Route = createFileRoute("/api/public/auth/register")({
  server: {
    handlers: {
      OPTIONS: () => preflightResponse(),
      POST: async ({ request }) => {
        const parsed = bodySchema.safeParse(await readJson(request));
        if (!parsed.success) return jsonResponse({ ok: false, error: "FAILED" }, 400);
        try {
          const { registerAccount } = await import("@/lib/login.server");
          return jsonResponse(await registerAccount(parsed.data));
        } catch (e) {
          console.error("mobile register failed", e);
          return jsonResponse({ ok: false, error: "FAILED" }, 500);
        }
      },
    },
  },
});
