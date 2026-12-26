import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Download, Printer } from "lucide-react";
import { useState } from "react";

import { ErrorNote, Loading, PageHeader, Panel, StatCard } from "@/components/app/ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useContractorId } from "@/hooks/use-session";
import { supabase } from "@/integrations/supabase/client";
import { downloadText, isoDate, money, monthStart, num, showDate, toCsv } from "@/lib/format";
import { usePrefs } from "@/lib/prefs";
import {
  projectsQuery,
  projectAdjustmentsQuery,
  projectSummariesQuery,
  summariesQuery,
} from "@/lib/queries";
import { Banknote, TrendingDown, Wallet } from "lucide-react";

export const Route = createFileRoute("/_authenticated/app/reports")({
  head: () => ({ meta: [{ title: "Reports | HisabBook" }] }),
  component: ReportsPage,
});

function ReportsPage() {
  const { t, lang } = usePrefs();
  const cid = useContractorId();
  const [from, setFrom] = useState(monthStart());
  const [to, setTo] = useState(isoDate());
  const workers = useQuery(summariesQuery(from, to, null, cid));
  const allTime = useQuery(summariesQuery(null, null, null, cid));
  const projects = useQuery(projectsQuery(cid));
  const projectSums = useQuery(projectSummariesQuery(cid));
  const projectAdjs = useQuery(projectAdjustmentsQuery(cid));
  const daily = useQuery({
    queryKey: ["dashboard", "daily-report", cid, from, to],
    queryFn: async () => {
      const r = await supabase.rpc("daily_labour", { p_from: from, p_to: to });
      if (r.error) throw r.error;
      return r.data;
    },
    enabled: cid !== "",
  });
  const expenses = useQuery({
    queryKey: ["expenses", "range", cid, from, to],
    queryFn: async () => {
      const r = await supabase
        .from("expenses")
        .select("amount,category")
        .eq("contractor_id", cid)
        .gte("expense_date", from)
        .lte("expense_date", to)
        .limit(1000);
      if (r.error) throw r.error;
      return r.data;
    },
    enabled: cid !== "",
  });

  if (workers.isPending) return <Loading />;
  if (workers.isError) return <ErrorNote error={workers.error} />;
  const active = workers.data.filter(
    (r) => Number(r.total_days) > 0 || Number(r.total_paid) !== 0 || Number(r.adjustments) !== 0,
  );
  const labour = active.reduce((s, r) => s + Number(r.labour_amount) + Number(r.adjustments), 0);
  const paid = active.reduce((s, r) => s + Number(r.total_paid), 0);
  const expenseTotal = (expenses.data ?? []).reduce((s, e) => s + Number(e.amount), 0);
  const dues = (allTime.data ?? [])
    .filter((r) => Number(r.due) !== 0)
    .sort((a, b) => Number(b.due) - Number(a.due));

  const adjByProject = new Map<string, number>();
  for (const a of projectAdjs.data ?? []) {
    if (!a.project_id) continue;
    adjByProject.set(a.project_id, (adjByProject.get(a.project_id) ?? 0) + Number(a.amount));
  }

  const csvBtn = (name: string, rows: (string | number)[][]) => (
    <Button
      variant="outline"
      size="sm"
      className="no-print"
      onClick={() => downloadText(name, toCsv(rows))}
    >
      <Download className="size-3.5" />
      CSV
    </Button>
  );
  const cell = "px-3 py-2.5";

  return (
    <>
      <PageHeader
        title={t("Reports", "রিপোর্ট")}
        subtitle={`${showDate(from, lang)} – ${showDate(to, lang)}`}
        actions={
          <Button variant="outline" onClick={() => window.print()}>
            <Printer className="size-4" />
            {t("Print", "প্রিন্ট")}
          </Button>
        }
      />
      <Panel className="no-print mb-6">
        <div className="grid gap-3 sm:grid-cols-[auto_auto_1fr] sm:items-end">
          <label className="grid gap-1.5 text-sm font-medium">
            {t("From", "থেকে")}
            <Input
              type="date"
              value={from}
              max={to}
              onChange={(e) => setFrom(e.target.value || monthStart())}
            />
          </label>
          <label className="grid gap-1.5 text-sm font-medium">
            {t("To", "পর্যন্ত")}
            <Input
              type="date"
              value={to}
              min={from}
              onChange={(e) => setTo(e.target.value || isoDate())}
            />
          </label>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setFrom(isoDate());
                setTo(isoDate());
              }}
            >
              {t("Today", "আজ")}
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                const d = new Date();
                d.setDate(d.getDate() - 6);
                setFrom(isoDate(d));
                setTo(isoDate());
              }}
            >
              {t("Last 7 days", "গত ৭ দিন")}
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setFrom(monthStart());
                setTo(isoDate());
              }}
            >
              {t("This month", "এই মাস")}
            </Button>
          </div>
        </div>
      </Panel>
      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <StatCard
          index={0}
          label={t("Labour cost", "শ্রম খরচ")}
          value={labour}
          kind="money"
          icon={Banknote}
          tone="brand"
        />
        <StatCard
          index={1}
          label={t("Paid to workers", "শ্রমিকদের দেওয়া")}
          value={paid}
          kind="money"
          icon={Wallet}
          tone="success"
        />
        <StatCard
          index={2}
          label={t("Other project expenses", "অন্যান্য প্রকল্প খরচ")}
          value={expenseTotal}
          kind="money"
          hint={`${t("Total cost", "মোট খরচ")}: ${money(labour + expenseTotal)}`}
          icon={TrendingDown}
          tone="warning"
        />
      </div>
      <Tabs defaultValue="workers">
        <TabsList className="no-print h-auto flex-wrap">
          <TabsTrigger value="workers">{t("Worker-wise", "শ্রমিক অনুযায়ী")}</TabsTrigger>
          <TabsTrigger value="daily">{t("Daily", "দৈনিক")}</TabsTrigger>
          <TabsTrigger value="projects">{t("Project-wise", "প্রকল্প অনুযায়ী")}</TabsTrigger>
          <TabsTrigger value="dues">{t("Dues", "বাকি")}</TabsTrigger>
        </TabsList>
        <TabsContent value="workers" className="mt-4">
          <Panel
            title={t("Worker-wise statement", "শ্রমিক অনুযায়ী বিবরণী")}
            actions={csvBtn("hisabbook-worker-statement.csv", [
              ["ID", "Worker", "Days", "Earned", "Paid", "Balance for period"],
              ...active.map((r) => [
                r.worker_code,
                r.worker_name,
                Number(r.total_days),
                Number(r.labour_amount) + Number(r.adjustments),
                Number(r.total_paid),
                Number(r.due),
              ]),
            ])}
          >
            {active.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">
                {t("No work or payments in this period.", "এই সময়ে কোনো কাজ বা পেমেন্ট নেই।")}
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="tabular w-full min-w-[560px] text-sm">
                  <thead className="text-left text-xs text-muted-foreground">
                    <tr>
                      <th className={cell}>{t("Worker", "শ্রমিক")}</th>
                      <th className={`${cell} text-right`}>{t("Days", "দিন")}</th>
                      <th className={`${cell} text-right`}>{t("Earned", "আয়")}</th>
                      <th className={`${cell} text-right`}>{t("Paid", "দেওয়া")}</th>
                      <th className={`${cell} text-right`}>
                        {t("Balance for period", "সময়ের ব্যালেন্স")}
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {active.map((r) => (
                      <tr key={r.worker_id} className="border-t border-border/60">
                        <td className={cell}>
                          {r.worker_name}{" "}
                          <span className="text-xs text-muted-foreground">{r.worker_code}</span>
                        </td>
                        <td className={`${cell} text-right`}>{num(Number(r.total_days))}</td>
                        <td className={`${cell} text-right`}>
                          {money(Number(r.labour_amount) + Number(r.adjustments))}
                        </td>
                        <td className={`${cell} text-right`}>{money(Number(r.total_paid))}</td>
                        <td className={`${cell} text-right font-semibold`}>
                          {money(Number(r.due))}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Panel>
        </TabsContent>
        <TabsContent value="daily" className="mt-4">
          <Panel
            title={t("Daily work report", "দৈনিক কাজের রিপোর্ট")}
            actions={csvBtn("hisabbook-daily-report.csv", [
              ["Date", "Workers present", "Work days", "Labour amount"],
              ...(daily.data ?? []).map((d) => [
                d.work_date,
                Number(d.present_count),
                Number(d.total_days),
                Number(d.labour_amount),
              ]),
            ])}
          >
            {(daily.data ?? []).length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">
                {t("No attendance in this period.", "এই সময়ে কোনো হাজিরা নেই।")}
              </p>
            ) : (
              <table className="tabular w-full text-sm">
                <thead className="text-left text-xs text-muted-foreground">
                  <tr>
                    <th className={cell}>{t("Date", "তারিখ")}</th>
                    <th className={`${cell} text-right`}>{t("Present", "উপস্থিত")}</th>
                    <th className={`${cell} text-right`}>{t("Work days", "কাজের দিন")}</th>
                    <th className={`${cell} text-right`}>{t("Labour amount", "শ্রমের পরিমাণ")}</th>
                  </tr>
                </thead>
                <tbody>
                  {(daily.data ?? []).map((d) => (
                    <tr key={d.work_date} className="border-t border-border/60">
                      <td className={cell}>{showDate(d.work_date, lang)}</td>
                      <td className={`${cell} text-right`}>{Number(d.present_count)}</td>
                      <td className={`${cell} text-right`}>{num(Number(d.total_days))}</td>
                      <td className={`${cell} text-right font-semibold`}>
                        {money(Number(d.labour_amount))}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </Panel>
        </TabsContent>
        <TabsContent value="projects" className="mt-4">
          <Panel
            title={t("Project-wise report (all time)", "প্রকল্প অনুযায়ী রিপোর্ট (সব সময়)")}
            actions={csvBtn("hisabbook-project-report.csv", [
              [
                "Project",
                "Workers",
                "Labour cost",
                "Adjustments",
                "Paid to workers",
                "Other expenses",
                "Total cost",
              ],
              ...(projects.data ?? []).map((p) => {
                const s = projectSums.data?.find((x) => x.project_id === p.id);
                const adj = adjByProject.get(p.id) ?? 0;
                const lab = Number(s?.labour_amount ?? 0);
                const exp = Number(s?.expenses ?? 0);
                return [
                  p.name,
                  Number(s?.worker_count ?? 0),
                  lab,
                  adj,
                  Number(s?.paid ?? 0),
                  exp,
                  lab + adj + exp,
                ];
              }),
            ])}
          >
            {(projects.data ?? []).length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">
                {t("No projects yet.", "এখনও কোনো প্রকল্প নেই।")}
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="tabular w-full min-w-[640px] text-sm">
                  <thead className="text-left text-xs text-muted-foreground">
                    <tr>
                      <th className={cell}>{t("Project", "প্রকল্প")}</th>
                      <th className={`${cell} text-right`}>{t("Workers", "শ্রমিক")}</th>
                      <th className={`${cell} text-right`}>{t("Labour cost", "শ্রম খরচ")}</th>
                      <th className={`${cell} text-right`}>{t("Bonuses/Adj", "বোনাস/কর্তন")}</th>
                      <th className={`${cell} text-right`}>
                        {t("Other expenses", "অন্যান্য খরচ")}
                      </th>
                      <th className={`${cell} text-right`}>{t("Total cost", "মোট খরচ")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(projects.data ?? []).map((p) => {
                      const s = projectSums.data?.find((x) => x.project_id === p.id);
                      const adj = adjByProject.get(p.id) ?? 0;
                      const lab = Number(s?.labour_amount ?? 0);
                      const exp = Number(s?.expenses ?? 0);
                      return (
                        <tr key={p.id} className="border-t border-border/60">
                          <td className={cell}>{p.name}</td>
                          <td className={`${cell} text-right`}>{Number(s?.worker_count ?? 0)}</td>
                          <td className={`${cell} text-right`}>{money(lab)}</td>
                          <td className={`${cell} text-right`}>{money(adj)}</td>
                          <td className={`${cell} text-right`}>{money(exp)}</td>
                          <td className={`${cell} text-right font-semibold`}>
                            {money(lab + adj + exp)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </Panel>
        </TabsContent>
        <TabsContent value="dues" className="mt-4">
          <Panel
            title={t("Due report (all time)", "বাকির রিপোর্ট (সব সময়)")}
            actions={csvBtn("hisabbook-due-report.csv", [
              ["ID", "Worker", "Earned", "Paid", "Due"],
              ...dues.map((r) => [
                r.worker_code,
                r.worker_name,
                Number(r.labour_amount) + Number(r.adjustments),
                Number(r.total_paid),
                Number(r.due),
              ]),
            ])}
          >
            {dues.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">
                {t("No dues. Everyone is settled.", "কোনো বাকি নেই। সবার হিসাব মেটানো।")}
              </p>
            ) : (
              <table className="tabular w-full text-sm">
                <thead className="text-left text-xs text-muted-foreground">
                  <tr>
                    <th className={cell}>{t("Worker", "শ্রমিক")}</th>
                    <th className={`${cell} text-right`}>{t("Earned", "আয়")}</th>
                    <th className={`${cell} text-right`}>{t("Paid", "দেওয়া")}</th>
                    <th className={`${cell} text-right`}>{t("Due", "বাকি")}</th>
                  </tr>
                </thead>
                <tbody>
                  {dues.map((r) => (
                    <tr key={r.worker_id} className="border-t">
                      <td className={cell}>
                        {r.worker_name}{" "}
                        <span className="text-xs text-muted-foreground">{r.worker_code}</span>
                      </td>
                      <td className={`${cell} text-right`}>
                        {money(Number(r.labour_amount) + Number(r.adjustments))}
                      </td>
                      <td className={`${cell} text-right`}>{money(Number(r.total_paid))}</td>
                      <td
                        className={`${cell} text-right font-semibold ${Number(r.due) > 0 ? "text-destructive" : "text-success"}`}
                      >
                        {money(Number(r.due))}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </Panel>
        </TabsContent>
      </Tabs>
    </>
  );
}
