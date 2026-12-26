import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Banknote, Download, Printer } from "lucide-react";
import { useState } from "react";

import { EmptyState, ErrorNote, Loading, PageHeader } from "@/components/app/ui";
import { Button } from "@/components/ui/button";
import { useSession } from "@/hooks/use-session";
import { supabase } from "@/integrations/supabase/client";
import { downloadText, money, showDate, toCsv } from "@/lib/format";
import { usePrefs } from "@/lib/prefs";
import { CATEGORIES, labelOf, METHODS } from "@/lib/queries";

export const Route = createFileRoute("/_authenticated/worker/payments")({
  head: () => ({ meta: [{ title: "My payments | HisabBook" }] }),
  component: WorkerPayments,
});

function WorkerPayments() {
  const { t, lang } = usePrefs();
  const { data: session } = useSession();
  const w = session?.worker;
  const [limit, setLimit] = useState(50);
  const pay = useQuery({
    queryKey: ["worker", "payments", w?.id, limit],
    queryFn: async () => {
      const r = await supabase
        .from("payments")
        .select(
          "id,txn_code,payment_date,amount,category,method,remaining_balance,previous_balance,notes",
        )
        .eq("worker_id", w?.id ?? "")
        .order("created_at", { ascending: false })
        .limit(limit);
      if (r.error) throw r.error;
      return r.data;
    },
    enabled: !!w,
  });
  if (pay.isPending) return <Loading />;
  if (pay.isError) return <ErrorNote error={pay.error} />;
  const statement = () =>
    downloadText(
      `hisabbook-statement-${w?.worker_code ?? ""}.csv`,
      toCsv([
        [
          "Transaction ID",
          "Date",
          "Category",
          "Method",
          "Amount",
          "Balance before",
          "Balance after",
        ],
        ...pay.data.map((p) => [
          p.txn_code,
          p.payment_date,
          p.category,
          p.method,
          Number(p.amount),
          Number(p.previous_balance),
          Number(p.remaining_balance),
        ]),
      ]),
    );
  return (
    <>
      <PageHeader
        title={t("My payments", "আমার পেমেন্ট")}
        subtitle={`${w?.name ?? ""} · ${w?.worker_code ?? ""}`}
        actions={
          <>
            <Button variant="outline" onClick={statement} disabled={pay.data.length === 0}>
              <Download className="size-4" />
              {t("Statement", "বিবরণী")}
            </Button>
            <Button variant="outline" onClick={() => window.print()}>
              <Printer className="size-4" />
              {t("Print", "প্রিন্ট")}
            </Button>
          </>
        }
      />
      {pay.data.length === 0 ? (
        <EmptyState
          icon={Banknote}
          title={t("No payments yet", "এখনও কোনো পেমেন্ট নেই")}
          text={t(
            "Payments from your contractor will appear here.",
            "আপনার ঠিকাদারের দেওয়া পেমেন্ট এখানে দেখা যাবে।",
          )}
        />
      ) : (
        <ul className="grid gap-3">
          {pay.data.map((p) => (
            <li
              key={p.id}
              className="jelly glass-surface grid grid-cols-[minmax(0,1fr)_auto] gap-3 rounded-2xl p-4"
            >
              <div className="min-w-0">
                <p className="font-medium">{labelOf(CATEGORIES, p.category, t)}</p>
                <p className="text-sm text-muted-foreground">
                  {showDate(p.payment_date, lang)} · {labelOf(METHODS, p.method, t)}
                </p>
                <p className="allow-copy mt-1 truncate font-mono text-[11px] text-muted-foreground">
                  {p.txn_code}
                </p>
              </div>
              <div className="tabular text-right">
                <p
                  className={`text-lg font-semibold ${Number(p.amount) < 0 ? "text-destructive" : ""}`}
                >
                  {money(Number(p.amount))}
                </p>
                <p className="text-xs text-muted-foreground">
                  {t("Due after", "পরে বাকি")}: {money(Number(p.remaining_balance))}
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}
      {pay.data.length >= limit ? (
        <div className="no-print mt-4 text-center">
          <Button variant="outline" onClick={() => setLimit((l) => l + 50)}>
            {t("Show more", "আরও দেখুন")}
          </Button>
        </div>
      ) : null}
    </>
  );
}
