import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export interface AdminWhatsAppMessage {
  id: string;
  wa_message_id: string | null;
  to_phone: string;
  kind: string;
  status: string;
  error_text: string | null;
  sent_at: string | null;
  delivered_at: string | null;
  read_at: string | null;
  failed_at: string | null;
  created_at: string;
}

export interface AdminWhatsAppWebhookEvent {
  id: string;
  delivery_id: string;
  event: string;
  received_at: string;
  processed_at: string | null;
  processing_error: string | null;
  attempts: number;
}

export interface AdminWhatsAppLogsResult {
  messages: AdminWhatsAppMessage[];
  webhooks: AdminWhatsAppWebhookEvent[];
}

function formatMetaError(err: unknown): string | null {
  if (!err) return null;
  if (Array.isArray(err) && err.length > 0) {
    const first = err[0] as {
      code?: unknown;
      title?: unknown;
      message?: unknown;
      error_data?: { details?: unknown };
    };
    const parts = [
      first.code != null ? `#${String(first.code)}` : null,
      typeof first.error_data?.details === "string"
        ? first.error_data.details
        : typeof first.title === "string"
          ? first.title
          : typeof first.message === "string"
            ? first.message
            : null,
    ].filter(Boolean);
    return parts.join(" · ") || JSON.stringify(err).slice(0, 200);
  }
  return typeof err === "string" ? err : JSON.stringify(err).slice(0, 200);
}

/** Super Admin only: returns recent WhatsApp message statuses and webhook delivery errors. */
export const getAdminWhatsAppLogs = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z
      .object({ limit: z.number().int().min(1).max(200).optional() })
      .optional()
      .parse(d),
  )
  .handler(async ({ data, context }): Promise<AdminWhatsAppLogsResult> => {
    const isAdmin = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "super_admin",
    });
    if (isAdmin.error || !isAdmin.data) {
      throw new Error("FORBIDDEN");
    }
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const limit = data?.limit ?? 50;
    const [msgs, hooks] = await Promise.all([
      supabaseAdmin
        .from("whatsapp_messages")
        .select(
          "id,wa_message_id,to_phone,kind,status,error,sent_at,delivered_at,read_at,failed_at,created_at",
        )
        .order("created_at", { ascending: false })
        .limit(limit),
      supabaseAdmin
        .from("whatsapp_webhook_events")
        .select("id,delivery_id,event,received_at,processed_at,processing_error,attempts")
        .order("received_at", { ascending: false })
        .limit(30),
    ]);
    if (msgs.error) throw new Error(msgs.error.message);
    if (hooks.error) throw new Error(hooks.error.message);
    return {
      messages: (msgs.data ?? []).map((m) => ({
        id: m.id,
        wa_message_id: m.wa_message_id,
        to_phone: m.to_phone,
        kind: m.kind,
        status: m.status,
        error_text: formatMetaError(m.error),
        sent_at: m.sent_at,
        delivered_at: m.delivered_at,
        read_at: m.read_at,
        failed_at: m.failed_at,
        created_at: m.created_at,
      })),
      webhooks: hooks.data ?? [],
    };
  });
