import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { ErrorNote, Field, friendlyError, Loading, PageHeader, Panel } from "@/components/app/ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useSession } from "@/hooks/use-session";
import { supabase } from "@/integrations/supabase/client";
import { isoDate, money, num, showDate } from "@/lib/format";
import { usePrefs } from "@/lib/prefs";
import { labelOf, STATUSES } from "@/lib/queries";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/worker/attendance")({
  head: () => ({ meta: [{ title: "My attendance | HisabBook" }] }),
  component: WorkerAttendance,
});

const tone: Record<string, string> = {
  present: "bg-success/20 text-success", overtime: "bg-brand/20 text-brand", half_day: "bg-warning/20 text-warning", absent: "bg-destructive/15 text-destructive",
};

function WorkerAttendance() {
  const { t } = usePrefs();
  const qc = useQueryClient();
  const { data: session } = useSession();
  const w = session?.worker;
  const [month, setMonth] = useState(() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1); });
  const [status, setStatus] = useState("present");
  const first = isoDate(month);
  const last = isoDate(new Date(month.getFullYear(), month.getMonth() + 1, 0));
  const att = useQuery({
    queryKey: ["worker", "attendance", w?.id, first],
    queryFn: async () => {
      const r = await supabase.from("attendance").select("work_date,status,day_value,amount,rate_applied").eq("worker_id", w?.id ?? "").gte("work_date", first).lte("work_date", last);
      if (r.error) throw r.error;
      return r.data;
    },
    enabled: !!w,
  });
  const requests = useQuery({
    queryKey: ["corrections", "mine", w?.id],
    queryFn: async () => {
      const r = await supabase.from("attendance_corrections").select("id,work_date,requested_status,status").eq("worker_id", w?.id ?? "").order("created_at", { ascending: false }).limit(10);
      if (r.error) throw r.error;
      return r.data;
    },
    enabled: !!w,
  });
  const send = useMutation({
    mutationFn: async (fd: FormData) => {
      const work_date = String(fd.get("work_date") ?? "");
      if (work_date === "" || !w) throw new Error(t("Choose a date.", "তারিখ নির্বাচন করুন।"));
      const note = String(fd.get("note") ?? "").trim();
      const r = await supabase.from("attendance_corrections").insert({ contractor_id: w.contractor_id, worker_id: w.id, work_date, requested_status: status, note: note === "" ? null : note.slice(0, 300) });
      if (r.error) throw r.error;
    },
    onSuccess: () => { toast.success(t("Request sent to your contractor.", "আপনার ঠিকাদারের কাছে অনুরোধ পাঠানো হয়েছে।")); void qc.invalidateQueries({ queryKey: ["corrections"] }); },
    onError: (e) => toast.error(friendlyError(e, t)),
  });
  if (att.isPending) return <Loading />;
  if (att.isError) return <ErrorNote error={att.error} />;
  const byDate = new Map(att.data.map((a) => [a.work_date, a]));
  const daysInMonth = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const blanks = month.getDay();
  const totalDays = att.data.reduce((s, a) => s + Number(a.day_value), 0);
  const totalAmount = att.data.reduce((s, a) => s + Number(a.amount), 0);
  const reqLabel: Record<string, [string, string]> = { pending: ["Waiting", "অপেক্ষমাণ"], approved: ["Approved", "অনুমোদিত"], rejected: ["Rejected", "বাতিল"] };
  return (
    <>
      <PageHeader title={t("My attendance", "আমার হাজিরা")} subtitle={`${num(totalDays)} ${t("days", "দিন")} · ${money(totalAmount)}`} />
      <Panel
        title={month.toLocaleDateString("en-GB", { month: "long", year: "numeric" })}
        actions={<div className="flex gap-1">
          <Button size="icon" variant="outline" aria-label={t("Previous month", "আগের মাস")} onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))}><ChevronLeft className="size-4" /></Button>
          <Button size="icon" variant="outline" aria-label={t("Next month", "পরের মাস")} onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))}><ChevronRight className="size-4" /></Button>
        </div>}
      >
        <div className="grid grid-cols-7 gap-1.5 text-center text-xs">
          {["S", "M", "T", "W", "T", "F", "S"].map((d, i) => <div key={i} className="py-1 font-medium text-muted-foreground">{d}</div>)}
          {Array.from({ length: blanks }, (_, i) => <div key={`b${i}`} />)}
          {Array.from({ length: daysInMonth }, (_, i) => {
            const date = isoDate(new Date(month.getFullYear(), month.getMonth(), i + 1));
            const a = byDate.get(date);
            return (
              <div key={date} title={a ? labelOf(STATUSES, a.status, t) : ""} className={cn("grid aspect-square place-items-center rounded-lg border text-sm font-medium", a ? tone[a.status] : "text-muted-foreground")}>
                <span>{i + 1}{a ? <span className="block text-[10px] font-semibold">{STATUSES.find((s) => s.value === a.status)?.short}</span> : null}</span>
              </div>
            );
          })}
        </div>
        <div className="mt-4 flex flex-wrap gap-2 text-xs">{STATUSES.map((s) => <span key={s.value} className={cn("rounded-full px-2.5 py-1", tone[s.value])}>{s.short} = {t(s.en, s.bn)}</span>)}</div>
      </Panel>
      <Panel title={t("Ask for a correction", "সংশোধনের অনুরোধ")} className="mt-6">
        <form className="grid gap-4 sm:grid-cols-[auto_12rem_minmax(0,1fr)_auto] sm:items-end" onSubmit={(e: FormEvent<HTMLFormElement>) => { e.preventDefault(); send.mutate(new FormData(e.currentTarget)); e.currentTarget.reset(); }}>
          <Field label={t("Date", "তারিখ")} htmlFor="c-date"><Input id="c-date" name="work_date" type="date" required max={isoDate()} /></Field>
          <Field label={t("Should be", "হওয়া উচিত")}>
            <Select value={status} onValueChange={setStatus}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{STATUSES.map((s) => <SelectItem key={s.value} value={s.value}>{t(s.en, s.bn)}</SelectItem>)}</SelectContent></Select>
          </Field>
          <Field label={t("Note", "নোট")} htmlFor="c-note"><Input id="c-note" name="note" maxLength={300} /></Field>
          <Button type="submit" disabled={send.isPending}>{t("Send request", "অনুরোধ পাঠান")}</Button>
        </form>
        {(requests.data ?? []).length > 0 ? (
          <ul className="mt-4 divide-y border-t text-sm">
            {(requests.data ?? []).map((r) => { const l = reqLabel[r.status]; return <li key={r.id} className="grid grid-cols-[minmax(0,1fr)_auto] gap-3 py-2"><span>{showDate(r.work_date)} → {labelOf(STATUSES, r.requested_status, t)}</span><span className="text-muted-foreground">{l ? t(l[0], l[1]) : r.status}</span></li>; })}
          </ul>
        ) : null}
      </Panel>
    </>
  );
}
