import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Pencil, Plus, Users } from "lucide-react";
import { useState } from "react";

import { WorkerDialog } from "@/components/app/WorkerDialog";
import { EmptyState, ErrorNote, Loading, PageHeader } from "@/components/app/ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useContractorId } from "@/hooks/use-session";
import { money, showDate } from "@/lib/format";
import { usePrefs } from "@/lib/prefs";
import { summariesQuery, workersQuery } from "@/lib/queries";

export const Route = createFileRoute("/_authenticated/app/workers/")({
  head: () => ({ meta: [{ title: "Workers | HisabBook" }] }),
  component: WorkersPage,
});

function WorkersPage() {
  const { t } = usePrefs();
  const cid = useContractorId();
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("all");
  const workers = useQuery(workersQuery(cid));
  const summaries = useQuery(summariesQuery(null, null, null));
  if (workers.isPending) return <Loading />;
  if (workers.isError) return <ErrorNote error={workers.error} />;
  const needle = q.trim().toLowerCase();
  const rows = workers.data.filter((w) => (status === "all" || w.status === status) && (needle === "" || w.name.toLowerCase().includes(needle) || w.worker_code.toLowerCase().includes(needle) || (w.phone ?? "").includes(needle)));
  const dueOf = (id: string) => Number(summaries.data?.find((s) => s.worker_id === id)?.due ?? 0);
  return (
    <>
      <PageHeader title={t("Workers", "শ্রমিক")} subtitle={`${workers.data.length} ${t("in total", "জন মোট")}`} actions={<WorkerDialog trigger={<Button><Plus className="size-4" />{t("Add worker", "শ্রমিক যোগ করুন")}</Button>} />} />
      {workers.data.length === 0 ? (
        <EmptyState icon={Users} title={t("No workers yet", "এখনও কোনো শ্রমিক নেই")} text={t("Add a worker with their daily wage to start marking attendance.", "হাজিরা শুরু করতে দৈনিক মজুরিসহ শ্রমিক যোগ করুন।")} action={<WorkerDialog trigger={<Button><Plus className="size-4" />{t("Add worker", "শ্রমিক যোগ করুন")}</Button>} />} />
      ) : (
        <>
          <div className="mb-4 grid gap-3 sm:grid-cols-[minmax(0,1fr)_12rem]">
            <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("Search by name, ID or phone", "নাম, আইডি বা ফোন দিয়ে খুঁজুন")} aria-label={t("Search workers", "শ্রমিক খুঁজুন")} />
            <Select value={status} onValueChange={setStatus}>
              <SelectTrigger aria-label={t("Status", "অবস্থা")}><SelectValue /></SelectTrigger>
              <SelectContent><SelectItem value="all">{t("All", "সব")}</SelectItem><SelectItem value="active">{t("Active", "সক্রিয়")}</SelectItem><SelectItem value="inactive">{t("Inactive", "নিষ্ক্রিয়")}</SelectItem></SelectContent>
            </Select>
          </div>
          <div className="overflow-x-auto rounded-2xl border bg-card shadow-card">
            <table className="tabular w-full min-w-[720px] text-sm">
              <thead className="sticky top-0 bg-accent text-left text-xs uppercase tracking-wide text-accent-foreground"><tr>
                <th className="px-3 py-2.5 font-medium">{t("ID", "আইডি")}</th><th className="px-3 py-2.5 font-medium">{t("Name", "নাম")}</th><th className="px-3 py-2.5 font-medium">{t("Phone", "ফোন")}</th>
                <th className="px-3 py-2.5 text-right font-medium">{t("Daily wage", "দৈনিক মজুরি")}</th><th className="px-3 py-2.5 font-medium">{t("Joined", "যোগদান")}</th><th className="px-3 py-2.5 text-right font-medium">{t("Due", "বাকি")}</th><th className="px-3 py-2.5" />
              </tr></thead>
              <tbody>
                {rows.map((w) => (
                  <tr key={w.id} className="border-t transition-colors hover:bg-accent/50">
                    <td className="px-3 py-2.5 font-mono text-xs">{w.worker_code}</td>
                    <td className="px-3 py-2.5"><Link to="/app/workers/$workerId" params={{ workerId: w.id }} className="font-medium text-brand hover:underline">{w.name}</Link>{w.status === "inactive" ? <span className="ml-2 rounded bg-muted px-1.5 py-0.5 text-[11px] text-muted-foreground">{t("Inactive", "নিষ্ক্রিয়")}</span> : null}</td>
                    <td className="px-3 py-2.5">{w.phone ?? "—"}</td>
                    <td className="px-3 py-2.5 text-right">{money(Number(w.daily_rate))}</td>
                    <td className="whitespace-nowrap px-3 py-2.5">{showDate(w.joining_date)}</td>
                    <td className={`px-3 py-2.5 text-right font-semibold ${dueOf(w.id) > 0 ? "text-destructive" : ""}`}>{money(dueOf(w.id))}</td>
                    <td className="px-3 py-1.5 text-right"><WorkerDialog worker={w} trigger={<Button size="icon" variant="ghost" aria-label={`${t("Edit", "সম্পাদনা")} ${w.name}`}><Pencil className="size-4" /></Button>} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
            {rows.length === 0 ? <p className="px-4 py-8 text-center text-sm text-muted-foreground">{t("No worker matches your search.", "আপনার খোঁজের সাথে কোনো শ্রমিক মেলেনি।")}</p> : null}
          </div>
        </>
      )}
    </>
  );
}
