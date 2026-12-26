import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Banknote, CalendarCheck, Coins, FolderKanban, HandCoins, Wallet } from "lucide-react";

import { ErrorNote, Loading, PageHeader, Panel, StatCard } from "@/components/app/ui";
import { useSession } from "@/hooks/use-session";
import { supabase } from "@/integrations/supabase/client";
import { money, showDate } from "@/lib/format";
import { usePrefs } from "@/lib/prefs";
import { summariesQuery } from "@/lib/queries";

export const Route = createFileRoute("/_authenticated/worker/")({
  head: () => ({ meta: [{ title: "My dashboard | HisabBook" }] }),
  component: WorkerHome,
});

function WorkerHome() {
  const { t, lang } = usePrefs();
  const { data: session } = useSession();
  const w = session?.worker;
  const sum = useQuery(summariesQuery(null, null, null, w?.id ?? ""));
  const projects = useQuery({
    queryKey: ["worker", "projects", w?.id],
    queryFn: async () => {
      const r = await supabase
        .from("worker_project_assignments")
        .select("id,projects(name,location,status)")
        .eq("worker_id", w?.id ?? "");
      if (r.error) throw r.error;
      return r.data;
    },
    enabled: !!w,
  });
  if (sum.isPending) return <Loading />;
  if (sum.isError) return <ErrorNote error={sum.error} />;
  const s = sum.data.find((x) => x.worker_id === w?.id);
  const earned = Number(s?.labour_amount ?? 0) + Number(s?.adjustments ?? 0);
  return (
    <>
      <PageHeader
        title={t(`Hello, ${w?.name ?? ""}`, `নমস্কার, ${w?.name ?? ""}`)}
        subtitle={`${t("Worker ID", "শ্রমিক আইডি")}: ${w?.worker_code ?? ""}`}
      />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard
          index={0}
          label={t("Remaining due", "বাকি পাওনা")}
          value={Number(s?.due ?? 0)}
          kind="money"
          icon={Wallet}
          tone="danger"
        />
        <StatCard
          index={1}
          label={t("Working days", "কাজের দিন")}
          value={Number(s?.total_days ?? 0)}
          hint={`${t("Daily wage", "দৈনিক মজুরি")}: ${money(Number(w?.daily_rate ?? 0))}`}
          icon={CalendarCheck}
          tone="brand"
        />
        <StatCard
          index={2}
          label={t("Total earnings", "মোট আয়")}
          value={earned}
          kind="money"
          icon={Banknote}
          tone="default"
        />
        <StatCard
          index={3}
          label={t("Total paid", "মোট পেয়েছেন")}
          value={Number(s?.total_paid ?? 0)}
          kind="money"
          hint={`${t("Home", "বাড়িতে")}: ${money(Number(s?.home_paid ?? 0) + Number(s?.home_next ?? 0) + Number(s?.home_final ?? 0))}`}
          icon={HandCoins}
          tone="success"
        />
        <StatCard
          index={4}
          label={t("Advance taken", "নেওয়া অগ্রিম")}
          value={Number(s?.advance ?? 0)}
          kind="money"
          icon={Coins}
          tone="warning"
        />
        <StatCard
          index={5}
          label={t("Assigned projects", "নিযুক্ত প্রকল্প")}
          value={(projects.data ?? []).length}
          icon={FolderKanban}
          tone="cyan"
        />
      </div>
      <Panel title={t("My projects", "আমার প্রকল্প")} className="mt-6">
        {(projects.data ?? []).length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">
            {t("You are not assigned to a project yet.", "আপনি এখনও কোনো প্রকল্পে নিযুক্ত নন।")}
          </p>
        ) : (
          <ul className="divide-y text-sm">
            {(projects.data ?? []).map((p) => (
              <li key={p.id} className="py-2.5">
                <span className="font-medium">{p.projects?.name}</span>
                {p.projects?.location ? (
                  <span className="text-muted-foreground"> · {p.projects.location}</span>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </Panel>
      <p className="mt-4 text-xs text-muted-foreground">
        {t("Joined", "যোগদান")}: {showDate(w?.joining_date, lang)}
      </p>
    </>
  );
}
