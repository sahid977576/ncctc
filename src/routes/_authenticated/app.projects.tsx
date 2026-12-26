import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Archive, FolderKanban, Pencil, Plus, Users } from "lucide-react";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { toast } from "sonner";

import {
  EmptyState,
  ErrorNote,
  Field,
  friendlyError,
  Loading,
  PageHeader,
} from "@/components/app/ui";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useContractorId } from "@/hooks/use-session";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { money, showDate } from "@/lib/format";
import { usePrefs } from "@/lib/prefs";
import { projectsQuery, projectSummariesQuery, refreshMoney, workersQuery } from "@/lib/queries";

export const Route = createFileRoute("/_authenticated/app/projects")({
  head: () => ({ meta: [{ title: "Projects | HisabBook" }] }),
  component: ProjectsPage,
});

type Project = Tables<"projects"> & { clients: { name: string } | null };

function ProjectDialog({ project, trigger }: { project?: Project; trigger: ReactNode }) {
  const { t } = usePrefs();
  const cid = useContractorId();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const save = useMutation({
    mutationFn: async (fd: FormData) => {
      const name = String(fd.get("name") ?? "").trim();
      if (name === "") throw new Error(t("Enter a project name.", "প্রকল্পের নাম লিখুন।"));
      const clientName = String(fd.get("client") ?? "")
        .trim()
        .slice(0, 120);
      let client_id: string | null = null;
      if (clientName !== "") {
        const found = await supabase
          .from("clients")
          .select("id")
          .eq("contractor_id", cid)
          .ilike("name", clientName)
          .limit(1);
        if (found.error) throw found.error;
        const hit = found.data[0];
        if (hit) client_id = hit.id;
        else {
          const made = await supabase
            .from("clients")
            .insert({ contractor_id: cid, name: clientName })
            .select("id")
            .single();
          if (made.error) throw made.error;
          client_id = made.data.id;
        }
      }
      const location = String(fd.get("location") ?? "").trim();
      const base = {
        name: name.slice(0, 160),
        client_id,
        location: location === "" ? null : location.slice(0, 200),
        start_date: String(fd.get("start_date") ?? "") || null,
        end_date: String(fd.get("end_date") ?? "") || null,
      };
      const r = project
        ? await supabase.from("projects").update(base).eq("id", project.id)
        : await supabase.from("projects").insert({ ...base, contractor_id: cid });
      if (r.error) throw r.error;
    },
    onSuccess: () => {
      toast.success(t("Project saved.", "প্রকল্প সংরক্ষিত হয়েছে।"));
      void qc.invalidateQueries({ queryKey: ["projects"] });
      refreshMoney(qc);
      setOpen(false);
    },
    onError: (e) => toast.error(friendlyError(e, t)),
  });
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {project ? t("Edit project", "প্রকল্প সম্পাদনা") : t("New project", "নতুন প্রকল্প")}
          </DialogTitle>
          <DialogDescription>
            {t(
              "A new client name is saved to your client list.",
              "নতুন ক্লায়েন্টের নাম আপনার তালিকায় যুক্ত হবে।",
            )}
          </DialogDescription>
        </DialogHeader>
        <form
          className="grid gap-4"
          onSubmit={(e: FormEvent<HTMLFormElement>) => {
            e.preventDefault();
            save.mutate(new FormData(e.currentTarget));
          }}
        >
          <Field label={t("Project name", "প্রকল্পের নাম")} htmlFor="pr-name">
            <Input
              id="pr-name"
              name="name"
              required
              maxLength={160}
              defaultValue={project?.name ?? ""}
            />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={t("Client", "ক্লায়েন্ট")} htmlFor="pr-client">
              <Input
                id="pr-client"
                name="client"
                maxLength={120}
                defaultValue={project?.clients?.name ?? ""}
              />
            </Field>
            <Field label={t("Location", "লোকেশন")} htmlFor="pr-loc">
              <Input
                id="pr-loc"
                name="location"
                maxLength={200}
                defaultValue={project?.location ?? ""}
              />
            </Field>
            <Field label={t("Start date", "শুরুর তারিখ")} htmlFor="pr-start">
              <Input
                id="pr-start"
                name="start_date"
                type="date"
                defaultValue={project?.start_date ?? ""}
              />
            </Field>
            <Field label={t("End date", "শেষের তারিখ")} htmlFor="pr-end">
              <Input
                id="pr-end"
                name="end_date"
                type="date"
                defaultValue={project?.end_date ?? ""}
              />
            </Field>
          </div>
          <DialogFooter>
            <Button type="submit" disabled={save.isPending}>
              {save.isPending ? t("Saving…", "সংরক্ষণ হচ্ছে…") : t("Save", "সংরক্ষণ")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function AssignDialog({ project }: { project: Project }) {
  const { t } = usePrefs();
  const cid = useContractorId();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const workers = useQuery({ ...workersQuery(cid), enabled: open && cid !== "" });
  const current = useQuery({
    queryKey: ["assignments", project.id],
    queryFn: async () => {
      const r = await supabase
        .from("worker_project_assignments")
        .select("worker_id")
        .eq("project_id", project.id)
        .limit(1000);
      if (r.error) throw r.error;
      return r.data.map((x) => x.worker_id);
    },
    enabled: open,
  });
  useEffect(() => {
    if (current.data) setPicked(new Set(current.data));
  }, [current.data]);
  const save = useMutation({
    mutationFn: async () => {
      const before = new Set(current.data ?? []);
      const add = [...picked].filter((id) => !before.has(id));
      const remove = [...before].filter((id) => !picked.has(id));
      if (add.length > 0) {
        const r = await supabase
          .from("worker_project_assignments")
          .insert(
            add.map((worker_id) => ({ contractor_id: cid, project_id: project.id, worker_id })),
          );
        if (r.error) throw r.error;
      }
      if (remove.length > 0) {
        const r = await supabase
          .from("worker_project_assignments")
          .delete()
          .eq("project_id", project.id)
          .in("worker_id", remove);
        if (r.error) throw r.error;
      }
    },
    onSuccess: () => {
      toast.success(t("Workers updated.", "শ্রমিক হালনাগাদ হয়েছে।"));
      void qc.invalidateQueries({ queryKey: ["assignments"] });
      refreshMoney(qc);
      setOpen(false);
    },
    onError: (e) => toast.error(friendlyError(e, t)),
  });
  const active = (workers.data ?? []).filter((w) => w.status === "active" || picked.has(w.id));
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="outline">
          <Users className="size-3.5" />
          {t("Workers", "শ্রমিক")}
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{project.name}</DialogTitle>
          <DialogDescription>
            {t(
              "Tick the workers assigned to this project.",
              "এই প্রকল্পে নিযুক্ত শ্রমিকদের টিক দিন।",
            )}
          </DialogDescription>
        </DialogHeader>
        <div className="max-h-80 overflow-y-auto rounded-lg border">
          {active.length === 0 ? (
            <p className="px-4 py-8 text-center text-sm text-muted-foreground">
              {t("Add workers first.", "আগে শ্রমিক যোগ করুন।")}
            </p>
          ) : (
            active.map((w) => (
              <label
                key={w.id}
                className="flex min-h-11 cursor-pointer items-center gap-3 border-b px-3 text-sm last:border-b-0"
              >
                <Checkbox
                  checked={picked.has(w.id)}
                  onCheckedChange={(c) =>
                    setPicked((p) => {
                      const n = new Set(p);
                      if (c === true) n.add(w.id);
                      else n.delete(w.id);
                      return n;
                    })
                  }
                />
                <span className="min-w-0 truncate">
                  {w.worker_code} · {w.name}
                </span>
              </label>
            ))
          )}
        </div>
        <DialogFooter>
          <Button onClick={() => save.mutate()} disabled={save.isPending || current.isPending}>
            {t("Save", "সংরক্ষণ")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function ProjectsPage() {
  const { t } = usePrefs();
  const cid = useContractorId();
  const qc = useQueryClient();
  const [showArchived, setShowArchived] = useState(false);
  const projects = useQuery(projectsQuery(cid));
  const sums = useQuery(projectSummariesQuery(cid));
  const setStatus = useMutation({
    mutationFn: async (v: { id: string; status: string }) => {
      const r = await supabase.from("projects").update({ status: v.status }).eq("id", v.id);
      if (r.error) throw r.error;
    },
    onSuccess: () => {
      toast.success(t("Project updated.", "প্রকল্প হালনাগাদ হয়েছে।"));
      void qc.invalidateQueries({ queryKey: ["projects"] });
    },
    onError: (e) => toast.error(friendlyError(e, t)),
  });
  if (projects.isPending) return <Loading />;
  if (projects.isError) return <ErrorNote error={projects.error} />;
  const list = projects.data.filter((p) => showArchived || p.status !== "archived");
  const add = (
    <ProjectDialog
      trigger={
        <Button>
          <Plus className="size-4" />
          {t("New project", "নতুন প্রকল্প")}
        </Button>
      }
    />
  );
  return (
    <>
      <PageHeader
        title={t("Projects", "প্রকল্প")}
        actions={
          <>
            <Button variant="outline" onClick={() => setShowArchived((v) => !v)}>
              {showArchived
                ? t("Hide archived", "আর্কাইভ লুকান")
                : t("Show archived", "আর্কাইভ দেখান")}
            </Button>
            {add}
          </>
        }
      />
      {list.length === 0 ? (
        <EmptyState
          icon={FolderKanban}
          title={t("No projects yet", "এখনও কোনো প্রকল্প নেই")}
          text={t(
            "Create a project, then assign workers to it.",
            "একটি প্রকল্প তৈরি করে তাতে শ্রমিক নিযুক্ত করুন।",
          )}
          action={add}
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {list.map((p) => {
            const s = sums.data?.find((x) => x.project_id === p.id);
            return (
              <article key={p.id} className="jelly glass-surface flex flex-col rounded-3xl p-5">
                <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2">
                  <div className="min-w-0">
                    <h2 className="truncate text-base font-semibold">{p.name}</h2>
                    <p className="truncate text-sm text-muted-foreground">
                      {p.clients?.name ?? t("No client", "ক্লায়েন্ট নেই")}
                      {p.location ? ` · ${p.location}` : ""}
                    </p>
                  </div>
                  <span className="rounded-full bg-accent px-2.5 py-0.5 text-[11px] font-semibold text-accent-foreground">
                    {p.status === "active"
                      ? t("Active", "চলমান")
                      : p.status === "completed"
                        ? t("Completed", "সম্পন্ন")
                        : t("Archived", "আর্কাইভ")}
                  </span>
                </div>
                <p className="mt-2 text-xs text-muted-foreground">
                  {showDate(p.start_date)} → {showDate(p.end_date)}
                </p>
                <dl className="tabular mt-4 grid grid-cols-2 gap-3 text-sm">
                  <div>
                    <dt className="text-xs text-muted-foreground">{t("Workers", "শ্রমিক")}</dt>
                    <dd className="font-semibold">{Number(s?.worker_count ?? 0)}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted-foreground">
                      {t("Labour cost", "শ্রম খরচ")}
                    </dt>
                    <dd className="font-semibold">{money(Number(s?.labour_amount ?? 0))}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted-foreground">
                      {t("Paid to workers", "শ্রমিকদের দেওয়া")}
                    </dt>
                    <dd className="font-semibold">{money(Number(s?.paid ?? 0))}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted-foreground">
                      {t("Other expenses", "অন্যান্য খরচ")}
                    </dt>
                    <dd className="font-semibold">{money(Number(s?.expenses ?? 0))}</dd>
                  </div>
                </dl>
                <div className="mt-4 flex flex-wrap gap-2 border-t pt-4">
                  <AssignDialog project={p} />
                  <ProjectDialog
                    project={p}
                    trigger={
                      <Button size="sm" variant="outline">
                        <Pencil className="size-3.5" />
                        {t("Edit", "সম্পাদনা")}
                      </Button>
                    }
                  />
                  {p.status === "archived" ? (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setStatus.mutate({ id: p.id, status: "active" })}
                    >
                      {t("Restore", "ফিরিয়ে আনুন")}
                    </Button>
                  ) : (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setStatus.mutate({ id: p.id, status: "archived" })}
                    >
                      <Archive className="size-3.5" />
                      {t("Archive", "আর্কাইভ")}
                    </Button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </>
  );
}
