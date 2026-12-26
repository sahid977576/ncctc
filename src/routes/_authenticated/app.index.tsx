import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight,
  BarChart3,
  Banknote,
  CalendarCheck,
  FolderKanban,
  Hammer,
  Plus,
  Receipt,
  Table2,
  Users,
  Wallet,
} from "lucide-react";
import { motion } from "motion/react";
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
  const { t, lang } = usePrefs();
  const cid = useContractorId();
  const { data: session } = useSession();
  const today = isoDate();
  const all = useQuery(summariesQuery(null, null, null, cid));
  const month = useQuery(summariesQuery(monthStart(), today, null, cid));
  const projects = useQuery(projectsQuery(cid));
  const daily = useQuery({
    queryKey: ["dashboard", "daily", cid, today],
    queryFn: async () => {
      const from = new Date();
      from.setDate(from.getDate() - 13);
      const r = await supabase.rpc("daily_labour", { p_from: isoDate(from), p_to: today });
      if (r.error) throw r.error;
      return r.data;
    },
    enabled: cid !== "",
  });
  const recent = useQuery({
    queryKey: ["payments", "recent", cid],
    queryFn: async () => {
      const r = await supabase
        .from("payments")
        .select("id,txn_code,payment_date,amount,category,workers(name)")
        .eq("contractor_id", cid)
        .order("created_at", { ascending: false })
        .limit(6);
      if (r.error) throw r.error;
      return r.data;
    },
    enabled: cid !== "",
  });

  const expenses = useQuery({
    queryKey: ["expenses", "month", cid, today],
    queryFn: async () => {
      const r = await supabase
        .from("expenses")
        .select("amount")
        .eq("contractor_id", cid)
        .gte("expense_date", monthStart())
        .lte("expense_date", today)
        .limit(1000);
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
  const totalWork = rows.reduce((s, r) => s + Number(r.labour_amount) + Number(r.adjustments), 0);
  const totalPaid = rows.reduce((s, r) => s + Number(r.total_paid), 0);
  const monthExpenses = (expenses.data ?? []).reduce((s, e) => s + Number(e.amount), 0);
  const pending = rows
    .filter((r) => Number(r.due) > 0)
    .sort((a, b) => Number(b.due) - Number(a.due))
    .slice(0, 6);
  const quick = [
    {
      to: "/app/attendance",
      label: t("Mark attendance", "হাজিরা দিন"),
      icon: CalendarCheck,
      bg: "bg-grad-cyan",
    },
    {
      to: "/app/workers",
      label: t("Add worker", "শ্রমিক যোগ করুন"),
      icon: Users,
      bg: "bg-grad-brand",
    },
    {
      to: "/app/register",
      label: t("Work register", "কাজের খাতা"),
      icon: Table2,
      bg: "bg-grad-indigo",
    },
    { to: "/app/reports", label: t("Reports", "রিপোর্ট"), icon: BarChart3, bg: "bg-grad-emerald" },
  ] as const;
  const chart = (daily.data ?? []).map((d) => ({
    day: d.work_date.slice(5),
    amount: Number(d.labour_amount),
  }));

  return (
    <>
      <PageHeader
        title={t(
          `Welcome, ${session?.fullName || session?.contractor?.business_name || ""}`,
          `স্বাগতম, ${session?.fullName || session?.contractor?.business_name || ""}`,
        )}
        subtitle={showDate(today, lang)}
        actions={
          <>
            <Button asChild variant="outline">
              <Link to="/app/attendance">
                <CalendarCheck className="size-4" />
                {t("Mark attendance", "হাজিরা দিন")}
              </Link>
            </Button>
            <PaymentDialog
              trigger={
                <Button>
                  <Plus className="size-4" />
                  {t("Add payment", "পেমেন্ট যোগ করুন")}
                </Button>
              }
            />
          </>
        }
      />
      {rows.length === 0 ? (
        <EmptyState
          icon={Users}
          title={t("Add your first worker", "আপনার প্রথম শ্রমিক যোগ করুন")}
          text={t(
            "Once workers are added you can mark attendance and record payments.",
            "শ্রমিক যোগ করার পর হাজিরা ও পেমেন্ট দিতে পারবেন।",
          )}
          action={
            <Button asChild>
              <Link to="/app/workers">{t("Go to workers", "শ্রমিক পাতায় যান")}</Link>
            </Button>
          }
        />
      ) : (
        <div className="grid gap-6">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            <StatCard
              index={0}
              label={t("Total workers", "মোট শ্রমিক")}
              value={rows.length}
              hint={`${num(activeWorkers)} ${t("active", "সক্রিয়")} · ${num(presentToday)} ${t("present today", "আজ উপস্থিত")}`}
              icon={Users}
              tone="brand"
            />
            <StatCard
              index={1}
              label={t("Active projects", "চলমান প্রকল্প")}
              value={activeProjects}
              icon={FolderKanban}
              tone="cyan"
            />
            <StatCard
              index={2}
              label={t("Total work amount", "মোট কাজের পরিমাণ")}
              value={totalWork}
              kind="money"
              hint={`${t("This month", "এই মাস")}: ${money(monthLabour)}`}
              icon={Hammer}
              tone="default"
            />
            <StatCard
              index={3}
              label={t("Total payments", "মোট পেমেন্ট")}
              value={totalPaid}
              kind="money"
              hint={`${t("This month", "এই মাস")}: ${money(monthPaid)}`}
              icon={Banknote}
              tone="success"
            />
            <StatCard
              index={4}
              label={t("Outstanding due", "মোট বাকি")}
              value={totalDue}
              kind="money"
              icon={Wallet}
              tone="danger"
            />
            <StatCard
              index={5}
              label={t("Expenses this month", "এ মাসের খরচ")}
              value={monthExpenses}
              kind="money"
              icon={Receipt}
              tone="warning"
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {quick.map((q) => (
              <Link
                key={q.to}
                to={q.to}
                className="jelly glass-surface group flex items-center gap-3 rounded-3xl p-4"
              >
                <span
                  className={`grid size-11 shrink-0 place-items-center rounded-2xl border border-white/25 text-on-color shadow-sm ${q.bg}`}
                >
                  <q.icon className="size-5" />
                </span>
                <span className="min-w-0 truncate text-sm font-semibold">{q.label}</span>
                <ArrowRight className="ml-auto size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-1" />
              </Link>
            ))}
          </div>
          <div className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
            <Panel title={t("Labour amount, last 14 days", "গত ১৪ দিনের শ্রমের পরিমাণ")}>
              {chart.length === 0 ? (
                <p className="py-10 text-center text-sm text-muted-foreground">
                  {t("No attendance in the last 14 days.", "গত ১৪ দিনে কোনো হাজিরা নেই।")}
                </p>
              ) : (
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chart}>
                      <CartesianGrid
                        strokeDasharray="3 3"
                        stroke="var(--border)"
                        vertical={false}
                      />
                      <XAxis
                        dataKey="day"
                        tick={{ fontSize: 12, fill: "var(--muted-foreground)" }}
                        tickLine={false}
                        axisLine={false}
                      />
                      <YAxis
                        tick={{ fontSize: 12, fill: "var(--muted-foreground)" }}
                        tickLine={false}
                        axisLine={false}
                        width={56}
                      />
                      <Tooltip
                        cursor={{ fill: "var(--accent)" }}
                        contentStyle={{
                          background: "var(--card)",
                          border: "1px solid var(--border)",
                          borderRadius: 8,
                          color: "var(--card-foreground)",
                        }}
                      />
                      <Bar dataKey="amount" fill="var(--chart-1)" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </Panel>
            <Panel
              title={t("Recent payments", "সাম্প্রতিক পেমেন্ট")}
              actions={
                <Button asChild variant="ghost" size="sm">
                  <Link to="/app/payments">{t("All", "সব")}</Link>
                </Button>
              }
            >
              {(recent.data ?? []).length === 0 ? (
                <p className="py-10 text-center text-sm text-muted-foreground">
                  {t("No payments yet.", "এখনও কোনো পেমেন্ট নেই।")}
                </p>
              ) : (
                <ul className="grid gap-3">
                  {(recent.data ?? []).map((p) => (
                    <li
                      key={p.id}
                      className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">{p.workers?.name ?? "—"}</p>
                        <p className="truncate text-xs text-muted-foreground">
                          {labelOf(CATEGORIES, p.category, t)} · {showDate(p.payment_date)}
                        </p>
                      </div>
                      <span
                        className={`tabular text-sm font-semibold ${Number(p.amount) < 0 ? "text-destructive" : ""}`}
                      >
                        {money(Number(p.amount))}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>
          </div>
          <Panel
            title={t("Pending payments", "বকেয়া পেমেন্ট")}
            actions={
              <Button asChild variant="ghost" size="sm">
                <Link to="/app/register">{t("Work register", "কাজের খাতা")}</Link>
              </Button>
            }
          >
            {pending.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">
                {t("No dues. Everyone is settled.", "কোনো বাকি নেই। সবার হিসাব মেটানো।")}
              </p>
            ) : (
              <ul className="grid gap-3">
                {pending.map((r) => (
                  <li
                    key={r.worker_id}
                    className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">
                        {r.worker_name}{" "}
                        <span className="text-xs text-muted-foreground">{r.worker_code}</span>
                      </p>
                      <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-muted">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{
                            width: `${Math.min(100, Math.max(0, (Number(r.total_paid) / Math.max(1, Number(r.labour_amount) + Number(r.adjustments))) * 100))}%`,
                          }}
                          transition={{ duration: 0.8, ease: "easeOut" }}
                          className="h-full rounded-full bg-grad-emerald"
                        />
                      </div>
                    </div>
                    <span className="tabular rounded-full bg-rose/12 px-2.5 py-1 text-sm font-semibold text-destructive">
                      {money(Number(r.due))}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>
      )}
    </>
  );
}
