import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent, type ReactNode } from "react";
import { toast } from "sonner";

import { Field, friendlyError } from "@/components/app/ui";
import { Button } from "@/components/ui/button";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useContractorId } from "@/hooks/use-session";
import { supabase } from "@/integrations/supabase/client";
import { isoDate, money } from "@/lib/format";
import { usePrefs } from "@/lib/prefs";
import {
  CATEGORIES,
  METHODS,
  projectsQuery,
  refreshMoney,
  summariesQuery,
  workersQuery,
} from "@/lib/queries";

const NONE = "none";

export function PaymentDialog({ workerId, trigger }: { workerId?: string; trigger: ReactNode }) {
  const { t } = usePrefs();
  const cid = useContractorId();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  // One ID per opened form: saving the same form twice can never create two payments.
  const [requestId, setRequestId] = useState("");
  const [worker, setWorker] = useState(workerId ?? "");
  const [project, setProject] = useState(NONE);
  const [category, setCategory] = useState<string>("installment");
  const [method, setMethod] = useState<string>("cash");

  const workers = useQuery({ ...workersQuery(cid), enabled: open && cid !== "" });
  const projects = useQuery({ ...projectsQuery(cid), enabled: open && cid !== "" });
  const summaries = useQuery({
    ...summariesQuery(null, null, null, cid),
    enabled: open && cid !== "",
  });
  const due = summaries.data?.find((s) => s.worker_id === worker)?.due;

  const save = useMutation({
    mutationFn: async (fd: FormData) => {
      const amount = Number(fd.get("amount") ?? 0);
      if (worker === "") throw new Error(t("Choose a worker.", "শ্রমিক নির্বাচন করুন।"));
      if (!Number.isFinite(amount) || amount <= 0)
        throw new Error(t("Enter an amount above zero.", "শূন্যের বেশি পরিমাণ লিখুন।"));
      const notes = String(fd.get("notes") ?? "").trim();
      const reference = String(fd.get("reference") ?? "").trim();
      const res = await supabase.from("payments").insert({
        txn_code: "",
        contractor_id: cid,
        worker_id: worker,
        project_id: project === NONE ? null : project,
        payment_date: String(fd.get("payment_date") ?? "") || isoDate(),
        amount,
        category,
        method,
        notes: notes === "" ? null : notes.slice(0, 500),
        reference: reference === "" ? null : reference.slice(0, 100),
        request_id: requestId,
      });
      if (res.error) throw res.error;
    },
    onSuccess: () => {
      toast.success(t("Payment saved.", "পেমেন্ট সংরক্ষিত হয়েছে।"));
      refreshMoney(qc);
      setOpen(false);
    },
    onError: (e) => toast.error(friendlyError(e, t)),
  });

  function onOpenChange(next: boolean) {
    if (next) {
      setRequestId(crypto.randomUUID());
      setWorker(workerId ?? "");
      setProject(NONE);
    }
    setOpen(next);
  }

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    save.mutate(new FormData(e.currentTarget));
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{t("Add payment", "পেমেন্ট যোগ করুন")}</DialogTitle>
          <DialogDescription>
            {t(
              "A saved payment cannot be edited. To fix a mistake, reverse it.",
              "সংরক্ষিত পেমেন্ট সম্পাদনা করা যায় না। ভুল হলে রিভার্স করুন।",
            )}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={onSubmit} className="grid gap-4">
          <Field label={t("Worker", "শ্রমিক")}>
            <Select value={worker} onValueChange={setWorker} disabled={workerId !== undefined}>
              <SelectTrigger>
                <SelectValue placeholder={t("Choose a worker", "শ্রমিক নির্বাচন করুন")} />
              </SelectTrigger>
              <SelectContent>
                {(workers.data ?? []).map((w) => (
                  <SelectItem key={w.id} value={w.id}>
                    {w.worker_code} · {w.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          {due !== undefined ? (
            <p className="rounded-md bg-accent px-3 py-2 text-sm text-accent-foreground">
              {t("Current due", "বর্তমান বাকি")}:{" "}
              <span className="tabular font-semibold">{money(due)}</span>
            </p>
          ) : null}
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={t("Amount (₹)", "পরিমাণ (₹)")} htmlFor="p-amount">
              <Input id="p-amount" name="amount" type="number" min={0.01} step="0.01" required />
            </Field>
            <Field label={t("Date", "তারিখ")} htmlFor="p-date">
              <Input
                id="p-date"
                name="payment_date"
                type="date"
                defaultValue={isoDate()}
                max={isoDate()}
              />
            </Field>
            <Field label={t("Category", "ধরন")}>
              <Select value={category} onValueChange={setCategory}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {CATEGORIES.map((c) => (
                    <SelectItem key={c.value} value={c.value}>
                      {t(c.en, c.bn)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field label={t("Method", "পদ্ধতি")}>
              <Select value={method} onValueChange={setMethod}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {METHODS.map((m) => (
                    <SelectItem key={m.value} value={m.value}>
                      {t(m.en, m.bn)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
          </div>
          <Field label={t("Project (optional)", "প্রকল্প (ঐচ্ছিক)")}>
            <Select value={project} onValueChange={setProject}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={NONE}>{t("No project", "কোনো প্রকল্প নয়")}</SelectItem>
                {(projects.data ?? [])
                  .filter((p) => p.status !== "archived")
                  .map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.name}
                    </SelectItem>
                  ))}
              </SelectContent>
            </Select>
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={t("Bank / UPI reference", "ব্যাংক / ইউপিআই রেফারেন্স")} htmlFor="p-ref">
              <Input id="p-ref" name="reference" maxLength={100} />
            </Field>
            <Field label={t("Notes", "নোট")} htmlFor="p-notes">
              <Input id="p-notes" name="notes" maxLength={500} />
            </Field>
          </div>
          <DialogFooter>
            <Button type="submit" disabled={save.isPending}>
              {save.isPending
                ? t("Saving…", "সংরক্ষণ হচ্ছে…")
                : t("Save payment", "পেমেন্ট সংরক্ষণ")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
