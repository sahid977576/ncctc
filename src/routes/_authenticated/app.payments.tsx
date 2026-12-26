import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Banknote, Download, Plus, Printer, ReceiptText, Undo2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { PaymentDialog } from "@/components/app/PaymentDialog";
import {
  EmptyState,
  ErrorNote,
  Field,
  friendlyError,
  Loading,
  PageHeader,
} from "@/components/app/ui";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useContractorId, useSession } from "@/hooks/use-session";
import { supabase } from "@/integrations/supabase/client";
import { downloadText, isoDate, money, showDate, toCsv } from "@/lib/format";
import { usePrefs } from "@/lib/prefs";
import {
  CATEGORIES,
  labelOf,
  METHODS,
  projectsQuery,
  refreshMoney,
  workersQuery,
} from "@/lib/queries";

export const Route = createFileRoute("/_authenticated/app/payments")({
  head: () => ({ meta: [{ title: "Payments | HisabBook" }] }),
  component: PaymentsPage,
});

const ALL = "all";
const NONE = "none";
const EXPENSE_TYPES = [
  { value: "material", en: "Material", bn: "মালামাল" },
  { value: "transport", en: "Transport", bn: "পরিবহন" },
  { value: "food", en: "Food", bn: "খাবার" },
  { value: "tools", en: "Tools", bn: "যন্ত্রপাতি" },
  { value: "other", en: "Other", bn: "অন্যান্য" },
] as const;

interface ReceiptRow {
  txn_code: string;
  payment_date: string;
  amount: number;
  previous_balance: number;
  remaining_balance: number;
  category: string;
  method: string;
  reference: string | null;
  notes: string | null;
  workers: { name: string; worker_code: string } | null;
  projects: { name: string } | null;
}

function ReceiptDialog({ row, businessName }: { row: ReceiptRow; businessName: string }) {
  const { t, lang } = usePrefs();
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button size="sm" variant="ghost" aria-label={t("Receipt", "রসিদ")}>
          <ReceiptText className="size-3.5" />
        </Button>
      </DialogTrigger>
      <DialogContent className="glass-strong sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t("Payment Receipt", "পেমেন্ট রসিদ")}</DialogTitle>
          <DialogDescription>{businessName}</DialogDescription>
        </DialogHeader>
        <div className="allow-copy tabular grid gap-3 rounded-2xl border border-border/70 bg-card/75 p-4 text-sm">
          <div className="flex items-center justify-between border-b border-border/60 pb-2">
            <span className="text-muted-foreground">
              {t("Transaction ID", "ট্রানজ্যাকশন আইডি")}
            </span>
            <span className="font-mono text-xs font-semibold">{row.txn_code}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground">{t("Worker", "শ্রমিক")}</span>
            <span className="font-medium">
              {row.workers?.name ?? "—"} ({row.workers?.worker_code ?? ""})
            </span>
          </div>
          {row.projects?.name ? (
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">{t("Project", "প্রকল্প")}</span>
              <span>{row.projects.name}</span>
            </div>
          ) : null}
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground">{t("Date", "তারিখ")}</span>
            <span>{showDate(row.payment_date, lang)}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground">{t("Category", "ধরন")}</span>
            <span>{labelOf(CATEGORIES, row.category, t)}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground">{t("Method", "পদ্ধতি")}</span>
            <span>
              {labelOf(METHODS, row.method, t)}
              {row.reference ? ` · ${row.reference}` : ""}
            </span>
          </div>
          <div className="mt-1 flex items-center justify-between rounded-xl bg-accent/70 px-3 py-2 font-semibold">
            <span>{t("Amount", "পরিমাণ")}</span>
            <span className={Number(row.amount) < 0 ? "text-destructive" : "text-primary"}>
              {money(Number(row.amount))}
            </span>
          </div>
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>
              {t("Balance before", "আগের ব্যালেন্স")}: {money(Number(row.previous_balance))}
            </span>
            <span>
              {t("Balance after", "পরের ব্যালেন্স")}: {money(Number(row.remaining_balance))}
            </span>
          </div>
          {row.notes ? (
            <p className="border-t border-border/60 pt-2 text-xs text-muted-foreground">
              {row.notes}
            </p>
          ) : null}
        </div>
        <DialogFooter className="no-print">
          <Button variant="outline" onClick={() => window.print()}>
            <Printer className="size-4" />
            {t("Print receipt", "রসিদ প্রিন্ট")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function ConfirmReverse({ onConfirm, disabled }: { onConfirm: () => void; disabled: boolean }) {
  const { t } = usePrefs();
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button size="sm" variant="outline" disabled={disabled}>
          <Undo2 className="size-3.5" />
          {t("Reverse", "রিভার্স")}
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            {t("Reverse this entry?", "এই এন্ট্রি রিভার্স করবেন?")}
          </AlertDialogTitle>
          <AlertDialogDescription>
            {t(
              "A matching negative entry is added. Both stay in the history and cannot be removed.",
              "একটি বিপরীত (ঋণাত্মক) এন্ট্রি যোগ হবে। দুটিই ইতিহাসে থাকবে এবং মোছা যাবে না।",
            )}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{t("Cancel", "বাতিল")}</AlertDialogCancel>
          <AlertDialogAction onClick={onConfirm}>{t("Reverse", "রিভার্স")}</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

function ExpenseDialog() {
  const { t } = usePrefs();
  const cid = useContractorId();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [project, setProject] = useState(NONE);
  const [category, setCategory] = useState("material");
  const [method, setMethod] = useState("cash");
  const projects = useQuery({ ...projectsQuery(cid), enabled: open && cid !== "" });
  const save = useMutation({
    mutationFn: async (fd: FormData) => {
      const amount = Number(fd.get("amount") ?? 0);
      if (!Number.isFinite(amount) || amount <= 0) throw new Error("AMOUNT_MUST_BE_POSITIVE");
      const notes = String(fd.get("notes") ?? "").trim();
      const r = await supabase.from("expenses").insert({
        contractor_id: cid,
        project_id: project === NONE ? null : project,
        amount,
        category,
        method,
        expense_date: String(fd.get("expense_date") ?? "") || isoDate(),
        notes: notes === "" ? null : notes.slice(0, 500),
      });
      if (r.error) throw r.error;
    },
    onSuccess: () => {
      toast.success(t("Expense saved.", "খরচ সংরক্ষিত হয়েছে।"));
      refreshMoney(qc);
      setOpen(false);
    },
    onError: (e) => toast.error(friendlyError(e, t)),
  });
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline">
          <Plus className="size-4" />
          {t("Add expense", "খরচ যোগ করুন")}
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{t("Add project expense", "প্রকল্পের খরচ যোগ করুন")}</DialogTitle>
          <DialogDescription>
            {t(
              "Expenses are kept apart from worker payments, so nothing is counted twice.",
              "খরচ শ্রমিকের পেমেন্ট থেকে আলাদা রাখা হয়, তাই কিছুই দু'বার গোনা হয় না।",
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
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={t("Amount (₹)", "পরিমাণ (₹)")} htmlFor="e-amount">
              <Input id="e-amount" name="amount" type="number" min={0.01} step="0.01" required />
            </Field>
            <Field label={t("Date", "তারিখ")} htmlFor="e-date">
              <Input
                id="e-date"
                name="expense_date"
                type="date"
                defaultValue={isoDate()}
                max={isoDate()}
              />
            </Field>
            <Field label={t("Type", "ধরন")}>
              <Select value={category} onValueChange={setCategory}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {EXPENSE_TYPES.map((c) => (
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
                {(projects.data ?? []).map((p) => (
                  <SelectItem key={p.id} value={p.id}>
                    {p.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field label={t("Notes", "নোট")} htmlFor="e-notes">
            <Input id="e-notes" name="notes" maxLength={500} />
          </Field>
          <DialogFooter>
            <Button type="submit" disabled={save.isPending}>
              {t("Save expense", "খরচ সংরক্ষণ")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function PaymentsPage() {
  const { t, lang } = usePrefs();
  const cid = useContractorId();
  const { data: session } = useSession();
  const qc = useQueryClient();
  const [worker, setWorker] = useState(ALL);
  const [limit, setLimit] = useState(50);
  const [expLimit, setExpLimit] = useState(50);
  const workers = useQuery(workersQuery(cid));
  const payments = useQuery({
    queryKey: ["payments", "list", cid, worker, limit],
    queryFn: async () => {
      let q = supabase
        .from("payments")
        .select("*, workers(name,worker_code), projects(name)")
        .eq("contractor_id", cid);
      if (worker !== ALL) q = q.eq("worker_id", worker);
      const r = await q.order("created_at", { ascending: false }).order("id").limit(limit);
      if (r.error) throw r.error;
      return r.data;
    },
    enabled: cid !== "",
  });
  const expenses = useQuery({
    queryKey: ["expenses", "list", cid, expLimit],
    queryFn: async () => {
      const r = await supabase
        .from("expenses")
        .select("*, projects(name)")
        .eq("contractor_id", cid)
        .order("created_at", { ascending: false })
        .order("id")
        .limit(expLimit);
      if (r.error) throw r.error;
      return r.data;
    },
    enabled: cid !== "",
  });

  const reversePayment = useMutation({
    mutationFn: async (p: {
      id: string;
      worker_id: string;
      amount: number;
      category: string;
      txn_code: string;
    }) => {
      const r = await supabase
        .from("payments")
        .insert({
          txn_code: "",
          contractor_id: cid,
          worker_id: p.worker_id,
          amount: -p.amount,
          category: p.category,
          reversal_of: p.id,
          notes: `Reversal of ${p.txn_code}`,
        });
      if (r.error) throw r.error;
    },
    onSuccess: () => {
      toast.success(t("Payment reversed.", "পেমেন্ট রিভার্স হয়েছে।"));
      refreshMoney(qc);
    },
    onError: (e) => toast.error(friendlyError(e, t)),
  });
  const reverseExpense = useMutation({
    mutationFn: async (e: { id: string; amount: number }) => {
      const r = await supabase
        .from("expenses")
        .insert({ contractor_id: cid, amount: -e.amount, reversal_of: e.id, notes: "Reversal" });
      if (r.error) throw r.error;
    },
    onSuccess: () => {
      toast.success(t("Expense reversed.", "খরচ রিভার্স হয়েছে।"));
      refreshMoney(qc);
    },
    onError: (e) => toast.error(friendlyError(e, t)),
  });

  if (payments.isPending) return <Loading />;
  if (payments.isError) return <ErrorNote error={payments.error} />;
  const reversedPay = new Set(payments.data.map((p) => p.reversal_of).filter(Boolean));
  const reversedExp = new Set((expenses.data ?? []).map((e) => e.reversal_of).filter(Boolean));
  const businessName = session?.contractor?.business_name ?? "HisabBook";

  function exportCsv() {
    const head = [
      "Transaction ID",
      "Date",
      "Worker",
      "Project",
      "Category",
      "Method",
      "Amount",
      "Previous balance",
      "Remaining balance",
      "Reference",
      "Notes",
    ];
    downloadText(
      "hisabbook-payments.csv",
      toCsv([
        head,
        ...(payments.data ?? []).map((p) => [
          p.txn_code,
          p.payment_date,
          p.workers?.name ?? "",
          p.projects?.name ?? "",
          p.category,
          p.method,
          Number(p.amount),
          Number(p.previous_balance),
          Number(p.remaining_balance),
          p.reference ?? "",
          p.notes ?? "",
        ]),
      ]),
    );
  }

  return (
    <>
      <PageHeader
        title={t("Payments", "পেমেন্ট")}
        subtitle={t(
          "Nothing here is ever deleted. Mistakes are fixed with a reversal.",
          "এখানে কিছুই মোছা হয় না। ভুল হলে রিভার্স করে ঠিক করা হয়।",
        )}
        actions={
          <>
            <ExpenseDialog />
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
      <Tabs defaultValue="payments">
        <TabsList className="no-print">
          <TabsTrigger value="payments">{t("Worker payments", "শ্রমিকের পেমেন্ট")}</TabsTrigger>
          <TabsTrigger value="expenses">{t("Project expenses", "প্রকল্পের খরচ")}</TabsTrigger>
        </TabsList>
        <TabsContent value="payments" className="mt-4">
          <div className="no-print mb-4 flex flex-wrap items-end gap-3">
            <div className="grid w-full gap-1.5 text-sm font-medium sm:w-72">
              {t("Worker", "শ্রমিক")}
              <Select
                value={worker}
                onValueChange={(v) => {
                  setWorker(v);
                  setLimit(50);
                }}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={ALL}>{t("All workers", "সব শ্রমিক")}</SelectItem>
                  {(workers.data ?? []).map((w) => (
                    <SelectItem key={w.id} value={w.id}>
                      {w.worker_code} · {w.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <Button variant="outline" onClick={exportCsv} disabled={payments.data.length === 0}>
              <Download className="size-4" />
              CSV
            </Button>
          </div>
          {payments.data.length === 0 ? (
            <EmptyState
              icon={Banknote}
              title={t("No payments yet", "এখনও কোনো পেমেন্ট নেই")}
              text={t(
                "Payments you add will be listed here with their transaction ID.",
                "আপনার যোগ করা পেমেন্ট ট্রানজ্যাকশন আইডিসহ এখানে দেখা যাবে।",
              )}
            />
          ) : (
            <div className="glass-surface overflow-x-auto rounded-3xl">
              <table className="tabular w-full min-w-[940px] text-sm">
                <thead className="sticky top-0 bg-accent/85 text-left text-xs uppercase tracking-wide text-accent-foreground backdrop-blur">
                  <tr>
                    <th className="px-3 py-2.5 font-medium">
                      {t("Transaction ID", "ট্রানজ্যাকশন আইডি")}
                    </th>
                    <th className="px-3 py-2.5 font-medium">{t("Date", "তারিখ")}</th>
                    <th className="px-3 py-2.5 font-medium">{t("Worker", "শ্রমিক")}</th>
                    <th className="px-3 py-2.5 font-medium">{t("Category", "ধরন")}</th>
                    <th className="px-3 py-2.5 text-right font-medium">{t("Amount", "পরিমাণ")}</th>
                    <th className="px-3 py-2.5 text-right font-medium">
                      {t("Balance before", "আগের ব্যালেন্স")}
                    </th>
                    <th className="px-3 py-2.5 text-right font-medium">
                      {t("Balance after", "পরের ব্যালেন্স")}
                    </th>
                    <th className="no-print px-3 py-2.5" />
                  </tr>
                </thead>
                <tbody>
                  {payments.data.map((p) => (
                    <tr
                      key={p.id}
                      className="border-t border-border/60 transition-colors hover:bg-accent/40"
                    >
                      <td className="allow-copy px-3 py-2.5 font-mono text-xs">{p.txn_code}</td>
                      <td className="whitespace-nowrap px-3 py-2.5">
                        {showDate(p.payment_date, lang)}
                      </td>
                      <td className="px-3 py-2.5">
                        <span className="font-medium">{p.workers?.name}</span>
                        {p.projects?.name ? (
                          <span className="block text-xs text-muted-foreground">
                            {p.projects.name}
                          </span>
                        ) : null}
                      </td>
                      <td className="px-3 py-2.5">
                        {labelOf(CATEGORIES, p.category, t)}
                        <span className="block text-xs text-muted-foreground">
                          {labelOf(METHODS, p.method, t)}
                          {p.reference ? ` · ${p.reference}` : ""}
                        </span>
                      </td>
                      <td
                        className={`px-3 py-2.5 text-right font-semibold ${Number(p.amount) < 0 ? "text-destructive" : ""}`}
                      >
                        {money(Number(p.amount))}
                      </td>
                      <td className="px-3 py-2.5 text-right">
                        {money(Number(p.previous_balance))}
                      </td>
                      <td className="px-3 py-2.5 text-right">
                        {money(Number(p.remaining_balance))}
                      </td>
                      <td className="no-print px-3 py-1.5 text-right">
                        <div className="inline-flex items-center gap-1">
                          <ReceiptDialog row={p} businessName={businessName} />
                          {p.reversal_of ? (
                            <span className="px-1.5 text-xs text-muted-foreground">
                              {t("Reversal", "রিভার্সাল")}
                            </span>
                          ) : reversedPay.has(p.id) ? (
                            <span className="px-1.5 text-xs text-muted-foreground">
                              {t("Reversed", "রিভার্স করা")}
                            </span>
                          ) : (
                            <ConfirmReverse
                              disabled={reversePayment.isPending}
                              onConfirm={() =>
                                reversePayment.mutate({
                                  id: p.id,
                                  worker_id: p.worker_id,
                                  amount: Number(p.amount),
                                  category: p.category,
                                  txn_code: p.txn_code,
                                })
                              }
                            />
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {payments.data.length >= limit ? (
            <div className="no-print mt-4 text-center">
              <Button variant="outline" onClick={() => setLimit((l) => l + 50)}>
                {t("Show more", "আরও দেখুন")}
              </Button>
            </div>
          ) : null}
        </TabsContent>
        <TabsContent value="expenses" className="mt-4">
          {(expenses.data ?? []).length === 0 ? (
            <EmptyState
              icon={Banknote}
              title={t("No expenses yet", "এখনও কোনো খরচ নেই")}
              text={t(
                "Material, transport and other project costs go here.",
                "মালামাল, পরিবহন ও অন্যান্য প্রকল্পের খরচ এখানে থাকবে।",
              )}
            />
          ) : (
            <div className="glass-surface overflow-x-auto rounded-3xl">
              <table className="tabular w-full min-w-[640px] text-sm">
                <thead className="sticky top-0 bg-accent/85 text-left text-xs uppercase tracking-wide text-accent-foreground backdrop-blur">
                  <tr>
                    <th className="px-3 py-2.5 font-medium">{t("Date", "তারিখ")}</th>
                    <th className="px-3 py-2.5 font-medium">{t("Type", "ধরন")}</th>
                    <th className="px-3 py-2.5 font-medium">{t("Project", "প্রকল্প")}</th>
                    <th className="px-3 py-2.5 font-medium">{t("Notes", "নোট")}</th>
                    <th className="px-3 py-2.5 text-right font-medium">{t("Amount", "পরিমাণ")}</th>
                    <th className="no-print px-3 py-2.5" />
                  </tr>
                </thead>
                <tbody>
                  {(expenses.data ?? []).map((e) => (
                    <tr
                      key={e.id}
                      className="border-t border-border/60 transition-colors hover:bg-accent/40"
                    >
                      <td className="whitespace-nowrap px-3 py-2.5">
                        {showDate(e.expense_date, lang)}
                      </td>
                      <td className="px-3 py-2.5">{labelOf(EXPENSE_TYPES, e.category, t)}</td>
                      <td className="px-3 py-2.5">{e.projects?.name ?? "—"}</td>
                      <td className="px-3 py-2.5 text-muted-foreground">{e.notes ?? ""}</td>
                      <td
                        className={`px-3 py-2.5 text-right font-semibold ${Number(e.amount) < 0 ? "text-destructive" : ""}`}
                      >
                        {money(Number(e.amount))}
                      </td>
                      <td className="no-print px-3 py-1.5 text-right">
                        {e.reversal_of ? (
                          <span className="text-xs text-muted-foreground">
                            {t("Reversal", "রিভার্সাল")}
                          </span>
                        ) : reversedExp.has(e.id) ? (
                          <span className="text-xs text-muted-foreground">
                            {t("Reversed", "রিভার্স করা")}
                          </span>
                        ) : (
                          <ConfirmReverse
                            disabled={reverseExpense.isPending}
                            onConfirm={() =>
                              reverseExpense.mutate({ id: e.id, amount: Number(e.amount) })
                            }
                          />
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {(expenses.data ?? []).length >= expLimit ? (
            <div className="no-print mt-4 text-center">
              <Button variant="outline" onClick={() => setExpLimit((l) => l + 50)}>
                {t("Show more", "আরও দেখুন")}
              </Button>
            </div>
          ) : null}
        </TabsContent>
      </Tabs>
    </>
  );
}
