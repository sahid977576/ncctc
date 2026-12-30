// Server-only: the stored inbox for everything WhatsApp tells this app (delivery statuses above all).
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import type { Json } from "@/integrations/supabase/types";

interface StatusItem {
  id?: unknown;
  status?: unknown;
  timestamp?: unknown;
  recipient_id?: unknown;
  errors?: unknown;
}

function statusesOf(payload: unknown): StatusItem[] {
  const p = payload as { entry?: { changes?: { value?: { statuses?: unknown } }[] }[] } | null;
  const list = p?.entry?.[0]?.changes?.[0]?.value?.statuses;
  return Array.isArray(list) ? (list as StatusItem[]) : [];
}

async function processRow(payload: unknown): Promise<void> {
  // Process status entries whenever present, regardless of exact event header label.
  for (const s of statusesOf(payload)) {
    if (typeof s.id !== "string" || typeof s.status !== "string") continue;
    const seconds = Number(s.timestamp);
    const saved = await supabaseAdmin.from("whatsapp_status_events").upsert(
      {
        wa_message_id: s.id,
        status: s.status,
        status_at: new Date(
          Number.isFinite(seconds) && seconds > 0 ? seconds * 1000 : Date.now(),
        ).toISOString(),
        recipient: typeof s.recipient_id === "string" ? s.recipient_id : null,
        errors: (s.errors ?? null) as Json,
      },
      { onConflict: "wa_message_id,status", ignoreDuplicates: true },
    );
    if (saved.error) throw new Error(saved.error.message);
    // Applies to the sent message if it is already saved; if not, the sender applies stored statuses when it saves it.
    const applied = await supabaseAdmin.rpc("apply_whatsapp_statuses", { p_id: s.id });
    if (applied.error) throw new Error(applied.error.message);
  }
}

/** Stores the delivery, then works through it and a few older unfinished ones. False only when storing failed. */
export async function receiveWhatsAppDelivery(
  deliveryId: string,
  event: string,
  payload: unknown,
): Promise<boolean> {
  const stored = await supabaseAdmin
    .from("whatsapp_webhook_events")
    .upsert(
      { delivery_id: deliveryId, event, payload: payload as NonNullable<Json> },
      { onConflict: "delivery_id", ignoreDuplicates: true },
    );
  if (stored.error) {
    console.error("whatsapp inbox write failed", stored.error.message);
    return false;
  }
  try {
    const [current, retryDue] = await Promise.all([
      supabaseAdmin
        .from("whatsapp_webhook_events")
        .select("id,delivery_id,event,payload,attempts")
        .is("processed_at", null)
        .eq("delivery_id", deliveryId)
        .limit(1),
      supabaseAdmin
        .from("whatsapp_webhook_events")
        .select("id,delivery_id,event,payload,attempts")
        .is("processed_at", null)
        .neq("delivery_id", deliveryId)
        .lte("next_attempt_at", new Date().toISOString())
        .order("next_attempt_at", { ascending: true })
        .limit(14),
    ]);
    const pending = [...(current.data ?? []), ...(retryDue.data ?? [])];
    for (const row of pending) {
      try {
        await processRow(row.payload);
        await supabaseAdmin
          .from("whatsapp_webhook_events")
          .update({ processed_at: new Date().toISOString(), processing_error: null })
          .eq("id", row.id);
      } catch (e) {
        const attempts = row.attempts + 1;
        await supabaseAdmin
          .from("whatsapp_webhook_events")
          .update({
            attempts,
            processing_error: e instanceof Error ? e.message : "failed",
            next_attempt_at: new Date(
              Date.now() + Math.min(2 ** attempts, 720) * 60_000,
            ).toISOString(),
          })
          .eq("id", row.id);
      }
    }
  } catch (e) {
    console.error("whatsapp inbox processing failed", e);
  }
  return true;
}
