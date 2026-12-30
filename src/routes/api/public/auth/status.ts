import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

import { jsonResponse, preflightResponse, readJson } from "@/lib/public-auth-api.server";

const bodySchema = z.object({
  challengeId: z.string().uuid(),
});

export const Route = createFileRoute("/api/public/auth/status")({
  server: {
    handlers: {
      OPTIONS: () => preflightResponse(),
      POST: async ({ request }) => {
        const parsed = bodySchema.safeParse(await readJson(request));
        if (!parsed.success) {
          return jsonResponse(
            { status: "unknown", errorCode: null, errorMessage: null, canFallbackEmail: false },
            400,
          );
        }
        try {
          const { getChallengeDeliveryStatus } = await import("@/lib/login.server");
          return jsonResponse(await getChallengeDeliveryStatus(parsed.data.challengeId));
        } catch (e) {
          console.error("mobile status check failed", e);
          return jsonResponse(
            { status: "unknown", errorCode: null, errorMessage: null, canFallbackEmail: false },
            500,
          );
        }
      },
    },
  },
});
