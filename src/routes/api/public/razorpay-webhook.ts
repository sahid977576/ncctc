import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

// Razorpay calls this when a mandate is approved, a charge succeeds or fails, or a subscription ends.
// The event body is never trusted: it only names a subscription, and the real status is read back
// from Razorpay before anything changes. Ids this app did not create are ignored.
const event = z.object({
  payload: z
    .object({
      subscription: z.object({ entity: z.object({ id: z.string().regex(/^sub_[A-Za-z0-9]{6,40}$/) }) }).optional(),
    })
    .optional(),
});

export const Route = createFileRoute("/api/public/razorpay-webhook")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        let body: unknown;
        try {
          body = JSON.parse(await request.text());
        } catch {
          return new Response("ok");
        }
        const parsed = event.safeParse(body);
        const id = parsed.success ? parsed.data.payload?.subscription?.entity.id : undefined;
        if (!id) return new Response("ok");
        try {
          const { syncSubscription } = await import("@/lib/razorpay.server");
          await syncSubscription(id);
          return new Response("ok");
        } catch (e) {
          console.error("razorpay webhook sync failed", e);
          return new Response("retry", { status: 500 });
        }
      },
    },
  },
});
