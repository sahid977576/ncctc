import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { CalendarCheck, Check, X } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import {
  EmptyState,
  ErrorNote,
  friendlyError,
  Loading,
  PageHeader,
  Panel,
} from "@/components/app/ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useContractorId } from "@/hooks/use-session";
import { supabase } from "@/integrations/supabase/client";
import { isoDate, showDate } from "@/lib/format";
import type { AttendanceStatus } from "@/lib/money";
import { usePrefs } from "@/lib/prefs";
import { labelOf, projectsQuery, refreshMoney, STATUSES, workersQuery } from "@/lib/queries";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/app/attendance")({
  head: () => ({ meta: [{ title: "Attendance | HisabBook" }] }),
  component: AttendancePage,
});

const NONE = "none";
interface Mark {
  status: AttendanceStatus;
  hours: number;
}

function AttendancePage() {
  const { t } = usePrefs();
  const cid = useContractorId();
  const qc = useQueryClient();
  const [date, setDate] = useState(isoDate());
  const [project, setProject] = useState(NONE);
  const [marks, setMarks] = useState<Record<string, Mark>>({});

  const workers = useQuery(workersQuery(cid));
  const projects = useQuery(projectsQuery(cid));
  const existing = useQuery({
    queryKey: ["attendance", "day", cid, date],
    queryFn: async () => {
      const r = await supabase
        .from("attendance")
        .select("worker_id,status,overtime_hours,project_id")
        .eq("contractor_id", cid)
        .eq("work_date", date)
        .limit(1000);
      if (r.error) throw r.error;
      return r.data;
    },
    enabled: cid !== "",
  });
  const assigned = useQuery({
    queryKey: ["assignments", project],
    queryFn: async () => {
      const r = await supabase
        .from("worker_project_assignments")
        .select("worker_id")
        .eq("project_id", project)
        .limit(1000);
      if (r.error) throw r.error;
      return r.data.map((x) => x.worker_id);
    },
    enabled: project !== NONE,
  });
  const corrections = useQuery({
    queryKey: ["corrections", cid],
    queryFn: async () => {
      const r = await supabase
        .from("attendance_corrections")
        .select("id,worker_id,work_date,requested_status,note,workers(name,worker_code)")
        .eq("contractor_id", cid)
        .eq("status", "pending")
        .order("created_at")
        .limit(50);
      if (r.error) throw r.error;
      return r.data;
    },
    enabled: cid !== "",
  });

  // Show what is already saved for the chosen day.
  useEffect(() => {
    const next: Record<string, Mark> = {};
    for (const a of existing.data ?? [])
      next[a.worker_id] = { status: a.status as AttendanceStatus, hours: Number(a.overtime_hours) };
    setMarks(next);
  }, [existing.data]);

  const save = useMutation({
    mutationFn: async () => {
      const entries = Object.entries(marks);
      if (entries.length === 0)
        throw new Error(t("Mark at least one worker.", "কমপক্ষে একজন শ্রমিকের হাজিরা দিন।"));

      const workerIds = entries.map(([worker_id]) => worker_id);
      const found = await supabase
        .from("attendance")
        .select("id,worker_id,project_id")
        .eq("contractor_id", cid)
        .eq("work_date", date)
        .in("worker_id", workerIds);
      if (found.error) throw found.error;

      const existingByWorker = new Map((found.data ?? []).map((row) => [row.worker_id, row]));
      const toInsert: {
        contractor_id: string;
        worker_id: string;
        work_date: string;
        status: AttendanceStatus;
        overtime_hours: number;
        project_id: string | null;
      }[] = [];
      const toUpdate: {
        id: string;
        status: AttendanceStatus;
        overtime_hours: number;
        project_id: string | null;
      }[] = [];

      for (const [worker_id, m] of entries) {
        const prev = existingByWorker.get(worker_id);
        const overtime_hours = m.status === "overtime" ? m.hours : 0;
        const project_id = project === NONE ? (prev?.project_id ?? null) : project;
        if (prev) {
          toUpdate.push({ id: prev.id, status: m.status, overtime_hours, project_id });
        } else {
          toInsert.push({
            contractor_id: cid,
            worker_id,
            work_date: date,
            status: m.status,
            overtime_hours,
            project_id,
          });
        }
      }

      if (toInsert.length > 0) {
        const ins = await supabase.from("attendance").insert(toInsert);
        if (ins.error) throw ins.error;
      }

      // Only update columns granted to `authenticated` (status, overtime_hours, project_id).
      if (toUpdate.length > 0) {
        const results = await Promise.all(
          toUpdate.map((u) =>
            supabase
              .from("attendance")
              .update({
                status: u.status,
                overtime_hours: u.overtime_hours,
                project_id: u.project_id,
              })
              .eq("id", u.id),
          ),
        );
        const failed = results.find((r) => r.error);
        if (failed?.error) throw failed.error;
      }

      return entries.length;
    },
    onSuccess: (n) => {
      toast.success(
        t(`Attendance saved for ${n} workers.`, `${n} জন শ্রমিকের হাজিরা সংরক্ষিত হয়েছে।`),
      );
      refreshMoney(qc);
    },
    onError: (e) => toast.error(friendlyError(e, t)),
  });

  const review = useMutation({
    mutationFn: async (v: {
      id: string;
      approve: boolean;
      worker_id: string;
      work_date: string;
      status: string;
    }) => {
      const user = await supabase.auth.getUser();
      const reviewedBy = user.data.user?.id ?? null;
      if (!v.approve) {
        const r = await supabase
          .from("attendance_corrections")
          .update({
            status: "rejected",
            reviewed_by: reviewedBy,
            reviewed_at: new Date().toISOString(),
          })
          .eq("id", v.id)
          .eq("status", "pending");
        if (r.error) throw r.error;
        return { overtimeNote: false };
      }
      // Update request status first so a failed attendance write can be retried cleanly,
      // and roll back status to pending if the attendance write errors.
      const mark = await supabase
        .from("attendance_corrections")
        .update({
          status: "approved",
          reviewed_by: reviewedBy,
          reviewed_at: new Date().toISOString(),
        })
        .eq("id", v.id)
        .eq("status", "pending")
        .select("id")
        .maybeSingle();
      if (mark.error) throw mark.error;
      if (!mark.data)
        throw new Error(
          t("This request was already reviewed.", "এই অনুরোধ আগেই পর্যালোচনা করা হয়েছে।"),
        );

      const existingRow = await supabase
        .from("attendance")
        .select("id")
        .eq("contractor_id", cid)
        .eq("worker_id", v.worker_id)
        .eq("work_date", v.work_date)
        .maybeSingle();

      const att = existingRow.error
        ? existingRow
        : existingRow.data
          ? await supabase
              .from("attendance")
              .update({ status: v.status })
              .eq("id", existingRow.data.id)
          : await supabase.from("attendance").insert({
              contractor_id: cid,
              worker_id: v.worker_id,
              work_date: v.work_date,
              status: v.status,
            });
      if (att.error) {
        await supabase
          .from("attendance_corrections")
          .update({ status: "pending", reviewed_by: null, reviewed_at: null })
          .eq("id", v.id);
        throw att.error;
      }
      return { overtimeNote: v.status === "overtime" };
    },
    onSuccess: (res) => {
      toast.success(
        res.overtimeNote
          ? t(
              "Approved. Set overtime hours manually on that day if needed.",
              "অনুমোদিত। প্রয়োজনে ওই দিনের ওভারটাইম ঘণ্টা লিখুন।",
            )
          : t("Request reviewed.", "অনুরোধ পর্যালোচনা হয়েছে।"),
      );
      refreshMoney(qc);
    },
    onError: (e) => toast.error(friendlyError(e, t)),
  });

  if (workers.isPending) return <Loading />;
  if (workers.isError) return <ErrorNote error={workers.error} />;

  const list = workers.data.filter(
    (w) => w.status === "active" && (project === NONE || (assigned.data ?? []).includes(w.id)),
  );
  const counts = STATUSES.map((s) => ({
    ...s,
    n: list.filter((w) => marks[w.id]?.status === s.value).length,
  }));

  function setAll(status: AttendanceStatus) {
    setMarks((prev) => {
      const next = { ...prev };
      for (const w of list) next[w.id] = { status, hours: 0 };
      return next;
    });
  }

  return (
    <>
      <PageHeader title={t("Attendance", "হাজিরা")} subtitle={showDate(date)} />
      {(corrections.data ?? []).length > 0 ? (
        <Panel
          title={t("Correction requests from workers", "শ্রমিকদের সংশোধনের অনুরোধ")}
          className="mb-6"
        >
          <ul className="grid gap-3">
            {(corrections.data ?? []).map((c) => (
              <li key={c.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
                <div className="min-w-0 text-sm">
                  <p className="truncate font-medium">
                    {c.workers?.worker_code} · {c.workers?.name}
                  </p>
                  <p className="text-muted-foreground">
                    {showDate(c.work_date)} → {labelOf(STATUSES, c.requested_status, t)}
                    {c.note ? ` · ${c.note}` : ""}
                  </p>
                </div>
                <div className="flex gap-2">
                  <Button
                    size="icon"
                    variant="outline"
                    aria-label={t("Approve", "অনুমোদন")}
                    disabled={review.isPending}
                    onClick={() =>
                      review.mutate({
                        id: c.id,
                        approve: true,
                        worker_id: c.worker_id,
                        work_date: c.work_date,
                        status: c.requested_status,
                      })
                    }
                  >
                    <Check className="size-4" />
                  </Button>
                  <Button
                    size="icon"
                    variant="outline"
                    aria-label={t("Reject", "বাতিল")}
                    disabled={review.isPending}
                    onClick={() =>
                      review.mutate({
                        id: c.id,
                        approve: false,
                        worker_id: c.worker_id,
                        work_date: c.work_date,
                        status: c.requested_status,
                      })
                    }
                  >
                    <X className="size-4" />
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        </Panel>
      ) : null}
      <Panel>
        <div className="grid gap-3 sm:grid-cols-[auto_minmax(0,1fr)_auto] sm:items-end">
          <label className="grid gap-1.5 text-sm font-medium">
            {t("Date", "তারিখ")}
            <Input
              type="date"
              value={date}
              max={isoDate()}
              onChange={(e) => setDate(e.target.value || isoDate())}
            />
          </label>
          <div className="grid gap-1.5 text-sm font-medium">
            {t("Project", "প্রকল্প")}
            <Select value={project} onValueChange={setProject}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={NONE}>
                  {t("All workers (no project)", "সব শ্রমিক (প্রকল্প ছাড়া)")}
                </SelectItem>
                {(projects.data ?? [])
                  .filter((p) => p.status === "active")
                  .map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.name}
                    </SelectItem>
                  ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => setAll("present")}>
              {t("All present", "সবাই উপস্থিত")}
            </Button>
            <Button variant="outline" onClick={() => setAll("absent")}>
              {t("All absent", "সবাই অনুপস্থিত")}
            </Button>
          </div>
        </div>
        <div className="mt-4 flex flex-wrap gap-2 text-xs">
          {counts.map((c) => (
            <span
              key={c.value}
              className="rounded-full bg-accent px-2.5 py-1 text-accent-foreground"
            >
              {t(c.en, c.bn)}: <b className="tabular">{c.n}</b>
            </span>
          ))}
        </div>
        <div className="mt-4">
          {list.length === 0 ? (
            <EmptyState
              icon={CalendarCheck}
              title={t("No workers to mark", "হাজিরা দেওয়ার মতো শ্রমিক নেই")}
              text={
                project === NONE
                  ? t("Add workers first.", "আগে শ্রমিক যোগ করুন।")
                  : t(
                      "No workers are assigned to this project.",
                      "এই প্রকল্পে কোনো শ্রমিক নিযুক্ত নেই।",
                    )
              }
              action={
                <Button asChild>
                  <Link to={project === NONE ? "/app/workers" : "/app/projects"}>
                    {project === NONE
                      ? t("Go to workers", "শ্রমিক পাতায় যান")
                      : t("Go to projects", "প্রকল্প পাতায় যান")}
                  </Link>
                </Button>
              }
            />
          ) : (
            <ul className="divide-y rounded-lg border">
              {list.map((w) => {
                const m = marks[w.id];
                return (
                  <li
                    key={w.id}
                    className="grid gap-2 px-3 py-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">{w.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {w.worker_code} · ₹{Number(w.daily_rate)}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {STATUSES.map((s) => (
                        <button
                          key={s.value}
                          type="button"
                          aria-pressed={m?.status === s.value}
                          aria-label={`${w.name}: ${t(s.en, s.bn)}`}
                          onClick={() =>
                            setMarks((p) => ({
                              ...p,
                              [w.id]: {
                                status: s.value,
                                hours: s.value === "overtime" ? p[w.id]?.hours || 2 : 0,
                              },
                            }))
                          }
                          className={cn(
                            "min-h-10 min-w-12 rounded-md border px-2.5 text-xs font-semibold transition-colors",
                            m?.status === s.value
                              ? s.value === "absent"
                                ? "border-destructive bg-destructive text-destructive-foreground"
                                : "border-primary bg-primary text-primary-foreground"
                              : "bg-background text-muted-foreground hover:bg-accent",
                          )}
                        >
                          {t(s.en, s.bn)}
                        </button>
                      ))}
                      {m?.status === "overtime" ? (
                        <Input
                          type="number"
                          min={0}
                          max={24}
                          step="0.5"
                          value={m.hours}
                          aria-label={t("Overtime hours", "ওভারটাইম ঘণ্টা")}
                          className="h-10 w-20"
                          onChange={(e) =>
                            setMarks((p) => ({
                              ...p,
                              [w.id]: {
                                status: "overtime",
                                hours: Math.min(24, Math.max(0, Number(e.target.value) || 0)),
                              },
                            }))
                          }
                        />
                      ) : null}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
        {list.length > 0 ? (
          <div className="mt-4 flex justify-end">
            <Button onClick={() => save.mutate()} disabled={save.isPending}>
              {save.isPending
                ? t("Saving…", "সংরক্ষণ হচ্ছে…")
                : t("Save attendance", "হাজিরা সংরক্ষণ")}
            </Button>
          </div>
        ) : null}
      </Panel>
    </>
  );
}
