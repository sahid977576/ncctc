import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { ScrollText } from "lucide-react";
import { useState } from "react";

import { EmptyState, ErrorNote, Loading, PageHeader } from "@/components/app/ui";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { showDateTime } from "@/lib/format";
import { usePrefs } from "@/lib/prefs";

export const Route = createFileRoute("/_authenticated/admin/audit")({
  head: () => ({ meta: [{ title: "Activity Log | HisabBook Admin" }] }),
  component: AdminAudit,
});

function AdminAudit() {
  const { t, lang } = usePrefs();
  const [limit, setLimit] = useState(100);
  const logs = useQuery({
    queryKey: ["admin", "audit", limit],
    queryFn: async () => {
      const r = await supabase
        .from("audit_logs")
        .select("id,contractor_id,actor_user_id,action,entity,entity_id,created_at")
        .order("created_at", { ascending: false })
        .limit(limit);
      if (r.error) throw r.error;
      return r.data;
    },
  });

  if (logs.isPending) return <Loading />;
  if (logs.isError) return <ErrorNote error={logs.error} />;

  return (
    <>
      <PageHeader
        title={t("System activity log", "সিস্টেম কার্যকলাপের লগ")}
        subtitle={t(
          "Immutable record of worker, attendance, ledger and admin changes.",
          "শ্রমিক, হাজিরা, লেজার ও অ্যাডমিন পরিবর্তনের অপরিবর্তনীয় লগ।",
        )}
      />
      {logs.data.length === 0 ? (
        <EmptyState
          icon={ScrollText}
          title={t("No activity recorded yet", "এখনও কোনো কার্যকলাপ নেই")}
        />
      ) : (
        <div className="glass-surface overflow-x-auto rounded-3xl">
          <table className="tabular w-full min-w-[720px] text-sm">
            <thead className="sticky top-0 bg-accent/85 text-left text-xs uppercase tracking-wide text-accent-foreground backdrop-blur">
              <tr>
                <th className="px-4 py-2.5 font-medium">{t("Time", "সময়")}</th>
                <th className="px-4 py-2.5 font-medium">{t("Action", "কাজ")}</th>
                <th className="px-4 py-2.5 font-medium">{t("Entity", "বিষয়")}</th>
                <th className="px-4 py-2.5 font-medium">{t("Contractor ID", "ঠিকাদার আইডি")}</th>
              </tr>
            </thead>
            <tbody>
              {logs.data.map((l) => (
                <tr
                  key={l.id}
                  className="border-t border-border/60 transition-colors hover:bg-accent/40"
                >
                  <td className="whitespace-nowrap px-4 py-2.5 text-xs">
                    {showDateTime(l.created_at, lang)}
                  </td>
                  <td className="px-4 py-2.5">
                    <span className="rounded-full bg-accent px-2 py-0.5 font-mono text-[11px] font-semibold text-accent-foreground">
                      {l.action}
                    </span>
                  </td>
                  <td className="px-4 py-2.5 font-medium">{l.entity}</td>
                  <td className="px-4 py-2.5 font-mono text-xs text-muted-foreground">
                    {l.contractor_id ?? "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {logs.data.length >= limit ? (
        <div className="mt-4 text-center">
          <Button variant="outline" onClick={() => setLimit((n) => n + 100)}>
            {t("Show more", "আরও দেখুন")}
          </Button>
        </div>
      ) : null}
    </>
  );
}
