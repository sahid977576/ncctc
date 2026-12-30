import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { MessageCircle, RefreshCw } from "lucide-react";

import { EmptyState, ErrorNote, Loading, PageHeader, Panel } from "@/components/app/ui";
import { Button } from "@/components/ui/button";
import { showDateTime } from "@/lib/format";
import { usePrefs } from "@/lib/prefs";
import { getAdminWhatsAppLogs } from "@/lib/whatsapp-admin.functions";

export const Route = createFileRoute("/_authenticated/admin/whatsapp")({
  head: () => ({ meta: [{ title: "WhatsApp Logs | HisabBook Admin" }] }),
  component: AdminWhatsAppLogs,
});

const STATUS_STYLE: Record<string, string> = {
  read: "bg-success/15 text-success",
  delivered: "bg-success/15 text-success",
  sent: "bg-brand/15 text-brand",
  accepted: "bg-warning/15 text-warning",
  failed: "bg-destructive/15 text-destructive",
};

function AdminWhatsAppLogs() {
  const { t, lang } = usePrefs();
  const fetchLogs = useServerFn(getAdminWhatsAppLogs);
  const logs = useQuery({
    queryKey: ["admin", "whatsapp-logs"],
    queryFn: () => fetchLogs({ data: { limit: 60 } }),
  });

  if (logs.isPending) return <Loading />;
  if (logs.isError) return <ErrorNote error={logs.error} />;

  return (
    <>
      <PageHeader
        title={t("WhatsApp delivery logs", "হোয়াটসঅ্যাপ ডেলিভারি লগ")}
        subtitle={t(
          "Inspect Meta acceptance, delivery status, webhook errors and exact failure codes (e.g. 131042 billing, 131026 undeliverable, 132001 template mismatch).",
          "মেটা অ্যাক্সেপ্টেন্স, ডেলিভারি স্ট্যাটাস, ওয়েবহুক ত্রুটি ও সঠিক এরর কোড দেখুন।",
        )}
        actions={
          <Button variant="outline" onClick={() => void logs.refetch()} disabled={logs.isFetching}>
            <RefreshCw className={`size-4 ${logs.isFetching ? "animate-spin" : ""}`} />
            {t("Refresh", "রিফ্রেশ")}
          </Button>
        }
      />

      <div className="grid gap-6">
        <Panel title={t("Sent login codes (latest 60)", "পাঠানো লগইন কোড (সর্বশেষ ৬০)")}>
          {logs.data.messages.length === 0 ? (
            <EmptyState
              icon={MessageCircle}
              title={t("No WhatsApp messages recorded yet", "এখনও কোনো হোয়াটসঅ্যাপ বার্তা নেই")}
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="tabular w-full min-w-[760px] text-sm">
                <thead className="border-b border-border/60 text-left text-xs uppercase tracking-wide text-muted-foreground">
                  <tr>
                    <th className="py-2 pr-3 font-medium">{t("Time", "সময়")}</th>
                    <th className="px-3 py-2 font-medium">{t("To", "নম্বর")}</th>
                    <th className="px-3 py-2 font-medium">{t("Status", "অবস্থা")}</th>
                    <th className="px-3 py-2 font-medium">{t("Delivered", "পৌঁছেছে")}</th>
                    <th className="py-2 pl-3 font-medium">{t("Meta error", "মেটা ত্রুটি")}</th>
                  </tr>
                </thead>
                <tbody>
                  {logs.data.messages.map((m) => (
                    <tr key={m.id} className="border-b border-border/40 last:border-b-0">
                      <td className="whitespace-nowrap py-2.5 pr-3 text-xs">
                        {showDateTime(m.created_at, lang)}
                      </td>
                      <td className="allow-copy whitespace-nowrap px-3 py-2.5 font-mono text-xs">
                        +{m.to_phone}
                      </td>
                      <td className="px-3 py-2.5">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase ${
                            STATUS_STYLE[m.status] ?? "bg-muted text-muted-foreground"
                          }`}
                        >
                          {m.status}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-3 py-2.5 text-xs text-muted-foreground">
                        {m.delivered_at ? showDateTime(m.delivered_at, lang) : "—"}
                      </td>
                      <td className="py-2.5 pl-3 text-xs text-destructive">
                        {m.error_text ?? "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Panel>

        <Panel title={t("Webhook inbox (latest 30)", "ওয়েবহুক ইনবক্স (সর্বশেষ ৩০)")}>
          {logs.data.webhooks.length === 0 ? (
            <p className="py-4 text-center text-sm text-muted-foreground">
              {t(
                "No webhook callbacks received yet from Meta. Check WhatsApp Manager webhook setup.",
                "মেটা থেকে এখনও কোনো ওয়েবহুক কলব্যাক আসেনি।",
              )}
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="tabular w-full min-w-[680px] text-sm">
                <thead className="border-b border-border/60 text-left text-xs uppercase tracking-wide text-muted-foreground">
                  <tr>
                    <th className="py-2 pr-3 font-medium">{t("Received", "প্রাপ্তি")}</th>
                    <th className="px-3 py-2 font-medium">{t("Event", "ইভেন্ট")}</th>
                    <th className="px-3 py-2 font-medium">{t("Processed", "প্রক্রিয়াকৃত")}</th>
                    <th className="py-2 pl-3 font-medium">{t("Error", "ত্রুটি")}</th>
                  </tr>
                </thead>
                <tbody>
                  {logs.data.webhooks.map((h) => (
                    <tr key={h.id} className="border-b border-border/40 last:border-b-0">
                      <td className="whitespace-nowrap py-2 pr-3 text-xs">
                        {showDateTime(h.received_at, lang)}
                      </td>
                      <td className="px-3 py-2 font-mono text-xs">{h.event}</td>
                      <td className="px-3 py-2 text-xs text-muted-foreground">
                        {h.processed_at
                          ? showDateTime(h.processed_at, lang)
                          : t("Pending", "অপেক্ষমাণ")}
                      </td>
                      <td className="py-2 pl-3 text-xs text-destructive">
                        {h.processing_error ?? "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Panel>
      </div>
    </>
  );
}
