import { createFileRoute } from "@tanstack/react-router";

import { jsonResponse, preflightResponse } from "@/lib/public-auth-api.server";

export const Route = createFileRoute("/api/public/auth/verified")({
  server: {
    handlers: {
      OPTIONS: () => preflightResponse(),
      GET: async ({ request }) => {
        try {
          const { authenticateApiRequest, ApiAuthError } = await import("@/lib/api-auth.server");
          let auth;
          try {
            auth = await authenticateApiRequest(request);
          } catch (e) {
            if (e instanceof ApiAuthError) return jsonResponse({ verified: false }, 401);
            throw e;
          }
          if (!auth.userId) return jsonResponse({ verified: false }, 401);
          const token = await auth.getDataAccessToken();
          const part = token?.split(".")[1];
          if (!part) return jsonResponse({ verified: false });
          const payload = JSON.parse(Buffer.from(part, "base64url").toString("utf8")) as {
            session_id?: unknown;
          };
          if (typeof payload.session_id !== "string") return jsonResponse({ verified: false });
          const { isVerifiedSession } = await import("@/lib/login.server");
          const verified = await isVerifiedSession(auth.userId, payload.session_id);
          return jsonResponse({ verified });
        } catch (e) {
          console.error("mobile verified check failed", e);
          return jsonResponse({ error: "unavailable" }, 500);
        }
      },
    },
  },
});
