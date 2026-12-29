import { verifyWebhookRequest } from "@lovable.dev/webhooks-js";
import { createFileRoute } from "@tanstack/react-router";

// WhatsApp delivery reports arrive here through Lovable. Every delivery is checked for a valid signature
// and stored before anything else happens.
export const Route = createFileRoute("/api/public/whatsapp/webhook")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const secret = process.env["WHATSAPP_API_KEY"];
        if (!secret) return new Response("not configured", { status: 500 });
        let payload: unknown;
        try {
          const verified = await verifyWebhookRequest({ req: request, secret, maxBodyBytes: 4 * 1024 * 1024 });
          payload = verified.payload;
        } catch {
          return new Response("invalid signature", { status: 401 });
        }
        const deliveryId = request.headers.get("X-Lovable-Delivery") ?? "";
        const event = request.headers.get("X-Lovable-Event") ?? "";
        if (deliveryId === "" || event === "") return new Response("missing delivery headers", { status: 400 });
        const { receiveWhatsAppDelivery } = await import("@/lib/whatsapp-inbox.server");
        const stored = await receiveWhatsAppDelivery(deliveryId, event, payload);
        return new Response(stored ? "ok" : "retry", { status: stored ? 200 : 500 });
      },
    },
  },
});
