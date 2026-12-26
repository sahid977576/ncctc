import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { ArrowLeft, KeyRound, Pencil, Plus } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { PaymentDialog } from "@/components/app/PaymentDialog";
import { WorkerDialog } from "@/components/app/WorkerDialog";
import {
  ErrorNote,
  Field,
  friendlyError,
  Loading,
  PageHeader,
  Panel,
  StatCard,
} from "@/components/app/ui";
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
import { isoDate, money, num, showDate } from "@/lib/format";
import { usePrefs } from "@/lib/prefs";
import { CATEGORIES, labelOf, refreshMoney, STATUSES, summariesQuery } from "@/lib/queries";
import { setWorkerLogin } from "@/lib/workers.functions";
import { Banknote, CalendarCheck, Wallet } from "lucide-react";

export const Route = createFileRoute("/_authenticated/app/workers/$workerId")({
  head: () => ({ meta: [{ title: "Worker | HisabBook" }] }),
  component: WorkerDetail,
});

function LoginDialog({ workerId, loginId }: { workerId: string; loginId: string | null }) {
  const { t } = usePrefs();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const call = useServerFn(setWorkerLogin);
  const save = useMutation({
    mutationFn: async (fd: FormData) => {
      const res = await call({
        data: {
          workerId,
          loginId: loginId ?? String(fd.get("login_id") ?? ""),
          password: String(fd.get("password") ?? ""),
        },
      });
      if (!res.ok) {
        throw new Error(
          res.error === "LOGIN_TAKEN"
            ? t(
                "This login ID is already used. Choose another.",
                "এই লগইন আইডি আগেই ব্যবহৃত। অন্যটি দিন।",
              )
            : res.error === "WEAK_PASSWORD"
              ? t("Choose a stronger password.", "আরও শক্তিশালী পাসওয়ার্ড দিন।")
              : res.error === "FORBIDDEN"
                ? t("You don't have permission to do this.", "এটি করার অনুমতি আপনার নেই।")
                : t(
                    "The login could not be saved. Please try again.",
                    "লগইন সংরক্ষণ করা যায়নি। আবার চেষ্টা করুন।",
                  ),
        );
      }
    },
    onSuccess: () => {
      toast.success(
        t(
          "Worker login saved. Give the ID and password to the worker.",
          "শ্রমিকের লগইন সংরক্ষিত। আইডি ও পাসওয়ার্ড শ্রমিককে দিন।",
        ),
      );
      void qc.invalidateQueries({ queryKey: ["worker"] });
      void qc.invalidateQueries({ queryKey: ["workers"] });
      setOpen(false);
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : ""),
  });
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline">
          <KeyRound className="size-4" />
          {loginId
            ? t("Set new password", "নতুন পাসওয়ার্ড দিন")
            : t("Create login", "লগইন তৈরি করুন")}
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t("Worker login", "শ্রমিকের লগইন")}</DialogTitle>
          <DialogDescription>
            {t(
              "The worker signs in with this ID and password and sees only their own records.",
              "শ্রমিক এই আইডি ও পাসওয়ার্ড দিয়ে সাইন ইন করে শুধু নিজের তথ্য দেখবে।",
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
          <Field
            label={t("Login ID", "লগইন আইডি")}
            htmlFor="l-id"
            hint={
              loginId
                ? undefined
                : t(
                    "3–30 lowercase letters, numbers, dot, dash or underscore.",
                    "৩–৩০টি ছোট হাতের অক্ষর, সংখ্যা, ডট, ড্যাশ বা আন্ডারস্কোর।",
                  )
            }
          >
            {loginId ? (
              <Input id="l-id" value={loginId} readOnly />
            ) : (
              <Input
                id="l-id"
                name="login_id"
                required
                pattern="[a-z0-9._\-]{3,30}"
                autoCapitalize="none"
                autoComplete="off"
                onChange={(e) => {
                  e.currentTarget.value = e.currentTarget.value.toLowerCase();
                }}
              />
            )}
          </Field>
          <Field
            label={t("Password", "পাসওয়ার্ড")}
            htmlFor="l-pw"
            hint={t("At least 8 characters.", "কমপক্ষে ৮ অক্ষর।")}
          >
            <Input
              id="l-pw"
              name="password"
              type="text"
              required
              minLength={8}
              maxLength={72}
              autoComplete="off"
            />
          </Field>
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

function AdjustmentDialog({ workerId }: { workerId: string }) {
  const { t } = usePrefs();
  const cid = useContractorId();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState("bonus");
  const save = useMutation({
    mutationFn: async (fd: FormData) => {
      const amount = Number(fd.get("amount") ?? 0);
      if (!Number.isFinite(amount) || amount <= 0) throw new Error("AMOUNT_MUST_BE_POSITIVE");
      const note = String(fd.get("note") ?? "").trim();
      const r = await supabase
        .from("work_adjustments")
        .insert({
          contractor_id: cid,
          worker_id: workerId,
          kind,
          amount: kind === "deduction" ? -amount : amount,
          adj_date: String(fd.get("adj_date") ?? "") || isoDate(),
          note: note === "" ? null : note.slice(0, 300),
        });
      if (r.error) throw r.error;
    },
    onSuccess: () => {
      toast.success(t("Saved.", "সংরক্ষিত হয়েছে।"));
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
          {t("Bonus / deduction", "বোনাস / কর্তন")}
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t("Bonus or deduction", "বোনাস বা কর্তন")}</DialogTitle>
          <DialogDescription>
            {t(
              "A bonus raises the worker's due; a deduction lowers it. Saved entries cannot be edited or deleted — add an opposite entry to correct a mistake.",
              "বোনাস শ্রমিকের বাকি বাড়ায়; কর্তন কমায়। সংরক্ষিত এন্ট্রি মোছা যায় না — ভুল হলে বিপরীত এন্ট্রি যোগ করুন।",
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
          <Field label={t("Type", "ধরন")}>
            <Select value={kind} onValueChange={setKind}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="bonus">{t("Bonus", "বোনাস")}</SelectItem>
                <SelectItem value="deduction">{t("Deduction", "কর্তন")}</SelectItem>
              </SelectContent>
            </Select>
          </Field>
          <Field label={t("Amount (₹)", "পরিমাণ (₹)")} htmlFor="a-amount">
            <Input id="a-amount" name="amount" type="number" min={0.01} step="0.01" required />
          </Field>
          <Field label={t("Date", "তারিখ")} htmlFor="a-date">
            <Input id="a-date" name="adj_date" type="date" defaultValue={isoDate()} />
          </Field>
          <Field label={t("Note", "নোট")} htmlFor="a-note">
            <Input id="a-note" name="note" maxLength={300} />
          </Field>
          <DialogFooter>
            <Button type="submit" disabled={save.isPending}>
              {t("Save", "সংরক্ষণ")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function WorkerDetail() {
  const { t } = usePrefs();
  const cid = useContractorId();
  const { workerId } = Route.useParams();
  const worker = useQuery({
    queryKey: ["worker", cid, workerId],
    queryFn: async () => {
      const [w, att, pay, rates, adj] = await Promise.all([
        supabase.from("workers").select("*").eq("id", workerId).maybeSingle(),
        supabase
          .from("attendance")
          .select("id,work_date,status,rate_applied,amount,overtime_hours")
          .eq("worker_id", workerId)
          .order("work_date", { ascending: false })
          .limit(60),
        supabase
          .from("payments")
          .select("id,txn_code,payment_date,amount,category,remaining_balance")
          .eq("worker_id", workerId)
          .order("created_at", { ascending: false })
          .limit(60),
        supabase
          .from("worker_rate_history")
          .select("id,rate,effective_from")
          .eq("worker_id", workerId)
          .order("effective_from", { ascending: false }),
        supabase
          .from("work_adjustments")
          .select("id,adj_date,kind,amount,note")
          .eq("worker_id", workerId)
          .order("adj_date", { ascending: false })
          .limit(30),
      ]);
      for (const r of [w, att, pay, rates, adj]) if (r.error) throw r.error;
      return {
        worker: w.data,
        attendance: att.data ?? [],
        payments: pay.data ?? [],
        rates: rates.data ?? [],
        adjustments: adj.data ?? [],
      };
    },
    enabled: cid !== "",
  });
  const summaries = useQuery(summariesQuery(null, null, null, cid));
  if (worker.isPending) return <Loading />;
  if (worker.isError) return <ErrorNote error={worker.error} />;
  const w = worker.data.worker;
  if (!w) return <ErrorNote error={new Error(t("Worker not found.", "শ্রমিক পাওয়া যায়নি।"))} />;
  const s = summaries.data?.find((x) => x.worker_id === w.id);
  return (
    <>
      <Link
        to="/app/workers"
        className="mb-3 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" />
        {t("Workers", "শ্রমিক")}
      </Link>
      <PageHeader
        title={w.name}
        subtitle={`${w.worker_code} · ${w.phone ?? t("no phone", "ফোন নেই")} · ${t("joined", "যোগদান")} ${showDate(w.joining_date)}`}
        actions={
          <>
            <WorkerDialog
              worker={w}
              trigger={
                <Button variant="outline">
                  <Pencil className="size-4" />
                  {t("Edit", "সম্পাদনা")}
                </Button>
              }
            />
            <LoginDialog workerId={w.id} loginId={w.login_id} />
            <AdjustmentDialog workerId={w.id} />
            <PaymentDialog
              workerId={w.id}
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
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          label={t("Total working days", "মোট কাজের দিন")}
          value={Number(s?.total_days ?? 0)}
          hint={`${t("Daily wage", "দৈনিক মজুরি")}: ${money(Number(w.daily_rate))}`}
          icon={CalendarCheck}
          tone="brand"
        />
        <StatCard
          label={t("Earned", "আয়")}
          value={Number(s?.labour_amount ?? 0) + Number(s?.adjustments ?? 0)}
          kind="money"
          hint={`${t("Paid", "দেওয়া")}: ${money(Number(s?.total_paid ?? 0))}`}
          icon={Banknote}
          tone="success"
        />
        <StatCard
          label={t("Due", "বাকি")}
          value={Number(s?.due ?? 0)}
          kind="money"
          hint={
            w.login_id
              ? `${t("Login ID", "লগইন আইডি")}: ${w.login_id}`
              : t("No login yet", "এখনও লগইন নেই")
          }
          icon={Wallet}
          tone={Number(s?.due ?? 0) > 0 ? "warning" : "success"}
        />
      </div>
      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <Panel title={t("Attendance (latest 60 days)", "হাজিরা (সর্বশেষ ৬০ দিন)")}>
          {worker.data.attendance.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">
              {t("No attendance yet.", "এখনও কোনো হাজিরা নেই।")}
            </p>
          ) : (
            <table className="tabular w-full text-sm">
              <tbody>
                {worker.data.attendance.map((a) => (
                  <tr key={a.id} className="border-b last:border-b-0">
                    <td className="py-2">{showDate(a.work_date)}</td>
                    <td className="py-2">
                      {labelOf(STATUSES, a.status, t)}
                      {Number(a.overtime_hours) > 0 ? ` +${Number(a.overtime_hours)}h` : ""}
                    </td>
                    <td className="py-2 text-right text-muted-foreground">
                      @ {num(Number(a.rate_applied))}
                    </td>
                    <td className="py-2 text-right font-medium">{money(Number(a.amount))}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Panel>
        <div className="grid content-start gap-6">
          <Panel title={t("Payments", "পেমেন্ট")}>
            {worker.data.payments.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">
                {t("No payments yet.", "এখনও কোনো পেমেন্ট নেই।")}
              </p>
            ) : (
              <table className="tabular w-full text-sm">
                <tbody>
                  {worker.data.payments.map((p) => (
                    <tr key={p.id} className="border-b last:border-b-0">
                      <td className="py-2">
                        {showDate(p.payment_date)}
                        <span className="allow-copy block font-mono text-[11px] text-muted-foreground">
                          {p.txn_code}
                        </span>
                      </td>
                      <td className="py-2">{labelOf(CATEGORIES, p.category, t)}</td>
                      <td
                        className={`py-2 text-right font-medium ${Number(p.amount) < 0 ? "text-destructive" : ""}`}
                      >
                        {money(Number(p.amount))}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </Panel>
          <Panel title={t("Wage rate history", "মজুরির ইতিহাস")}>
            <table className="tabular w-full text-sm">
              <tbody>
                {worker.data.rates.map((r) => (
                  <tr key={r.id} className="border-b last:border-b-0">
                    <td className="py-2">
                      {t("From", "থেকে")} {showDate(r.effective_from)}
                    </td>
                    <td className="py-2 text-right font-medium">{money(Number(r.rate))}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Panel>
          {worker.data.adjustments.length > 0 ? (
            <Panel title={t("Bonuses and deductions", "বোনাস ও কর্তন")}>
              <table className="tabular w-full text-sm">
                <tbody>
                  {worker.data.adjustments.map((a) => (
                    <tr key={a.id} className="border-b last:border-b-0">
                      <td className="py-2">{showDate(a.adj_date)}</td>
                      <td className="py-2 text-muted-foreground">{a.note ?? ""}</td>
                      <td
                        className={`py-2 text-right font-medium ${Number(a.amount) < 0 ? "text-destructive" : "text-success"}`}
                      >
                        {money(Number(a.amount))}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Panel>
          ) : null}
        </div>
      </div>
    </>
  );
}
