import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Building2, FolderKanban, MessageSquare, ShieldOff, Users } from "lucide-react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { z } from "zod";

import { ErrorNote, Loading, PageHeader, Panel, StatCard } from "@/components/app/ui";
import { supabase } from "@/integrations/supabase/client";
import { num } from "@/lib/format";
import { usePrefs } from "@/lib/prefs";

export const Route = createFileRoute("/_authenticated/admin/")({
  head: () => ({ meta: [{ title: "Super Admin | HisabBook" }] }),
  component: AdminHome,
});

const statsSchema = z.object({
  contractors: z.number(), active: z.number(), suspended: z.number(), workers: z.number(), projects: z.number(), open_messages: z.number(),
  plans: z.array(z.object({ plan: z.string(), count: z.number() })),
  signups: z.array(z.object({ month: z.string(), count: z.number() })),
});

function AdminHome() {
  const { t } = usePrefs();
  const stats = useQuery({
    queryKey: ["admin", "stats"],
    queryFn: async () => {
      const r = await supabase.rpc("admin_stats");
      if (r.error) throw r.error;
      return statsSchema.parse(r.data);
    },
  });
  if (stats.isPending) return <Loading />;
  if (stats.isError) return <ErrorNote error={stats.error} />;
  const s = stats.data;
  return (
    <>
      <PageHeader title={t("Platform overview", "প্ল্যাটফর্ম সারসংক্ষেপ")} />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard label={t("Contractors", "ঠিকাদার")} value={s.contractors} hint={`${num(s.active)} ${t("active", "সক্রিয়")}`} icon={Building2} tone="brand" />
        <StatCard label={t("Suspended", "স্থগিত")} value={s.suspended} icon={ShieldOff} tone={s.suspended > 0 ? "danger" : "default"} />
        <StatCard label={t("Workers", "শ্রমিক")} value={s.workers} icon={Users} tone="success" />
        <StatCard label={t("Projects", "প্রকল্প")} value={s.projects} icon={FolderKanban} />
        <StatCard label={t("Open support messages", "খোলা সাপোর্ট বার্তা")} value={s.open_messages} icon={MessageSquare} tone={s.open_messages > 0 ? "warning" : "default"} />
      </div>
      <div className="mt-6 grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        <Panel title={t("New contractors per month", "প্রতি মাসে নতুন ঠিকাদার")}>
          {s.signups.length === 0 ? <p className="py-10 text-center text-sm text-muted-foreground">{t("No registrations yet.", "এখনও কোনো নিবন্ধন নেই।")}</p> : (
            <div className="h-64"><ResponsiveContainer width="100%" height="100%">
              <BarChart data={s.signups}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 12, fill: "var(--muted-foreground)" }} tickLine={false} axisLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: "var(--muted-foreground)" }} tickLine={false} axisLine={false} width={32} />
                <Tooltip cursor={{ fill: "var(--accent)" }} contentStyle={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: 8, color: "var(--card-foreground)" }} />
                <Bar dataKey="count" fill="var(--chart-1)" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer></div>
          )}
        </Panel>
        <Panel title={t("Contractors by plan", "প্ল্যান অনুযায়ী ঠিকাদার")}>
          {s.plans.length === 0 ? <p className="py-10 text-center text-sm text-muted-foreground">{t("No contractors yet.", "এখনও কোনো ঠিকাদার নেই।")}</p> : (
            <ul className="divide-y text-sm">{s.plans.map((p) => <li key={p.plan} className="flex justify-between py-2.5"><span className="capitalize">{p.plan}</span><span className="tabular font-semibold">{num(p.count)}</span></li>)}</ul>
          )}
        </Panel>
      </div>
    </>
  );
}
