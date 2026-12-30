import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

import { jsonResponse, preflightResponse, readJson } from "@/lib/public-auth-api.server";

const bodySchema = z.object({
  email: z.string().trim().email().max(200),
});

export const Route = createFileRoute("/api/public/auth/forgot")({
  server: {
    handlers: {
      OPTIONS: () => preflightResponse(),
      POST: async ({ request }) => {
        const parsed = bodySchema.safeParse(await readJson(request));
        if (!parsed.success) return jsonResponse({ ok: true });
        try {
          const { sendResetLink } = await import("@/lib/login.server");
          await sendResetLink(parsed.data.email);
        } catch (e) {
          console.error("mobile forgot failed", e);
        }
        return jsonResponse({ ok: true });
      },
    },
  },
});
