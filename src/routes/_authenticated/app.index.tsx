import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Banknote, CalendarCheck, FolderKanban, Plus, Users, Wallet } from "lucide-react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import { PaymentDialog } from "@/components/app/PaymentDialog";
import { EmptyState, ErrorNote, Loading, PageHeader, Panel, StatCard } from "@/components/app/ui";
import { Button } from "@/components/ui/button";
import { useContractorId, useSession } from "@/hooks/use-session";
import { supabase } from "@/integrations/supabase/client";
import { isoDate, money, monthStart, num, showDate } from "@/lib/format";
import { usePrefs } from "@/lib/prefs";
import { labelOf, CATEGORIES, projectsQuery, summariesQuery } from "@/lib/queries";

export const Route = createFileRoute("/_authenticated/app/")({
  head: () => ({ meta: [{ title: "Dashboard | HisabBook" }] }),
  component: Dashboard,
});

function Dashboard() {
  const { t } = usePrefs();
  const cid = useContractorId();
  const { data: session } = useSession();
  const today = isoDate();
  const all = useQuery(summariesQuery(null, null, null));
  const month = useQuery(summariesQuery(monthStart(), today, null));
  const projects = useQuery(projectsQuery(cid));
  const daily = useQuery({
    queryKey: ["dashboard", "daily", today],
    queryFn: async () => {
      const from = new Date();
      from.setDate(from.getDate() - 13);
      const r = await supabase.rpc("daily_labour", { p_from: isoDate(from), p_to: today });
      if (r.error) throw r.error;
      return r.data;
    },
  });
  const recent = useQuery({
    queryKey: ["payments", "recent", cid],
    queryFn: async () => {
      const r = await supabase.from("payments").select("id,txn_code,payment_date,amount,category,workers(name)").eq("contractor_id", cid).order("created_at", { ascending: false }).limit(6);
      if (r.error) throw r.error;
      return r.data;
    },
    enabled: cid !== "",
  });

  if (all.isPending) return <Loading />;
  if (all.isError) return <ErrorNote error={all.error} />;

  const rows = all.data;
  const activeWorkers = rows.filter((r) => r.worker_status === "active").length;
  const totalDue = rows.reduce((s, r) => s + Number(r.due), 0);
  const monthLabour = (month.data ?? []).reduce((s, r) => s + Number(r.labour_amount), 0);
  const monthPaid = (month.data ?? []).reduce((s, r) => s + Number(r.total_paid), 0);
  const presentToday = daily.data?.find((d) => d.work_date === today)?.present_count ?? 0;
  const activeProjects = (projects.data ?? []).filter((p) => p.status === "active").length;
  const chart = (daily.data ?? []).map((d) => ({ day: d.work_date.slice(5), amount: Number(d.labour_amount) }));

  return (
    <>
      <PageHeader
        title={t(`Welcome, ${session?.fullName || session?.contractor?.business_name || ""}`, `স্বাগতম, ${session?.fullName || session?.contractor?.business_name || ""}`)}
        subtitle={showDate(today)}
        actions={
          <>
            <Button asChild variant="outline"><Link to="/app/attendance"><CalendarCheck className="size-4" />{t("Mark attendance", "হাজিরা দিন")}</Link></Button>
            <PaymentDialog trigger={<Button><Plus className="size-4" />{t("Add payment", "পেমেন্ট যোগ করুন")}</Button>} />
          </>
        }
      />
      {rows.length === 0 ? (
        <EmptyState
          icon={Users}
          title={t("Add your first worker", "আপনার প্রথম শ্রমিক যোগ করুন")}
          text={t("Once workers are added you can mark attendance and record payments.", "শ্রমিক যোগ করার পর হাজিরা ও পেমেন্ট দিতে পারবেন।")}
          action={<Button asChild><Link to="/app/workers">{t("Go to workers", "শ্রমিক পাতায় যান")}</Link></Button>}
        />
      ) : (
        <div className="grid gap-6">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard label={t("Active workers", "সক্রিয় শ্রমিক")} value={num(activeWorkers)} hint={`${num(presentToday)} ${t("present today", "আজ উপস্থিত")}`} icon={Users} tone="brand" />
            <StatCard label={t("Active projects", "চলমান প্রকল্প")} value={num(activeProjects)} icon={FolderKanban} />
            <StatCard label={t("Labour this month", "এ মাসের শ্রম খরচ")} value={money(monthLabour)} hint={`${t("Paid", "দেওয়া")}: ${money(monthPaid)}`} icon={Banknote} tone="success" />
            <StatCard label={t("Total due to workers", "শ্রমিকদের মোট বাকি")} value={money(totalDue)} icon={Wallet} tone={totalDue > 0 ? "warning" : "success"} />
          </div>
          <div className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
            <Panel title={t("Labour amount, last 14 days", "গত ১৪ দিনের শ্রমের পরিমাণ")}>
              {chart.length === 0 ? (
                <p className="py-10 text-center text-sm text-muted-foreground">{t("No attendance in the last 14 days.", "গত ১৪ দিনে কোনো হাজিরা নেই।")}</p>
              ) : (
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chart}>
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                      <XAxis dataKey="day" tick={{ fontSize: 12, fill: "var(--muted-foreground)" }} tickLine={false} axisLine={false} />
                      <YAxis tick={{ fontSize: 12, fill: "var(--muted-foreground)" }} tickLine={false} axisLine={false} width={56} />
                      <Tooltip cursor={{ fill: "var(--accent)" }} contentStyle={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: 8, color: "var(--card-foreground)" }} />
                      <Bar dataKey="amount" fill="var(--chart-1)" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </Panel>
            <Panel title={t("Recent payments", "সাম্প্রতিক পেমেন্ট")} actions={<Button asChild variant="ghost" size="sm"><Link to="/app/payments">{t("All", "সব")}</Link></Button>}>
              {(recent.data ?? []).length === 0 ? (
                <p className="py-10 text-center text-sm text-muted-foreground">{t("No payments yet.", "এখনও কোনো পেমেন্ট নেই।")}</p>
              ) : (
                <ul className="grid gap-3">
                  {(recent.data ?? []).map((p) => (
                    <li key={p.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">{p.workers?.name ?? "—"}</p>
                        <p className="truncate text-xs text-muted-foreground">{labelOf(CATEGORIES, p.category, t)} · {showDate(p.payment_date)}</p>
                      </div>
                      <span className={`tabular text-sm font-semibold ${Number(p.amount) < 0 ? "text-destructive" : ""}`}>{money(Number(p.amount))}</span>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>
          </div>
        </div>
      )}
    </>
  );
}
