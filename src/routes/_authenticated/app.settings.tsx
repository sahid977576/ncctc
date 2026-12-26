import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Download } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { PasswordForm } from "@/components/app/PasswordForm";
import { Field, friendlyError, PageHeader, Panel } from "@/components/app/ui";
import { PlanGrid } from "@/components/site/PlanGrid";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useSession } from "@/hooks/use-session";
import { supabase } from "@/integrations/supabase/client";
import { downloadJson, isoDate, showDate, showDateTime } from "@/lib/format";
import { usePrefs } from "@/lib/prefs";

export const Route = createFileRoute("/_authenticated/app/settings")({
  head: () => ({ meta: [{ title: "Settings | HisabBook" }] }),
  component: SettingsPage,
});

const ENTITY: Record<string, [string, string]> = {
  workers: ["Worker", "শ্রমিক"],
  attendance: ["Attendance", "হাজিরা"],
  payments: ["Payment", "পেমেন্ট"],
  work_adjustments: ["Bonus / deduction", "বোনাস / কর্তন"],
  expenses: ["Expense", "খরচ"],
  contractors: ["Account", "অ্যাকাউন্ট"],
};
const ACTION: Record<string, [string, string]> = {
  insert: ["added", "যোগ"],
  update: ["changed", "পরিবর্তন"],
  admin_update: ["changed by HisabBook", "হিসাববুক দ্বারা পরিবর্তন"],
};

function SettingsPage() {
  const { t, lang } = usePrefs();
  const qc = useQueryClient();
  const { data: session } = useSession();
  const c = session?.contractor;
  const isOwner = c?.owner_user_id === session?.userId;
  const [exporting, setExporting] = useState(false);

  const log = useQuery({
    queryKey: ["audit", c?.id],
    queryFn: async () => {
      const r = await supabase
        .from("audit_logs")
        .select("id,action,entity,created_at")
        .eq("contractor_id", c?.id ?? "")
        .order("created_at", { ascending: false })
        .limit(30);
      if (r.error) throw r.error;
      return r.data;
    },
    enabled: !!c,
  });

  const save = useMutation({
    mutationFn: async (fd: FormData) => {
      const business_name = String(fd.get("business_name") ?? "").trim();
      if (business_name === "")
        throw new Error(t("Enter the business name.", "ব্যবসার নাম লিখুন।"));
      const phone = String(fd.get("phone") ?? "").trim();
      const address = String(fd.get("address") ?? "").trim();
      const r = await supabase
        .from("contractors")
        .update({
          business_name: business_name.slice(0, 160),
          owner_name: String(fd.get("owner_name") ?? "")
            .trim()
            .slice(0, 120),
          phone: phone === "" ? null : phone.slice(0, 30),
          address: address === "" ? null : address.slice(0, 300),
        })
        .eq("id", c?.id ?? "");
      if (r.error) throw r.error;
    },
    onSuccess: () => {
      toast.success(t("Business profile saved.", "ব্যবসার প্রোফাইল সংরক্ষিত হয়েছে।"));
      void qc.invalidateQueries({ queryKey: ["session"] });
    },
    onError: (e) => toast.error(friendlyError(e, t)),
  });

  async function exportBackup() {
    if (!c) return;
    setExporting(true);
    try {
      const [workers, projects, clients, attendance, payments, expenses, adjustments] =
        await Promise.all([
          supabase.from("workers").select("*").eq("contractor_id", c.id).limit(5000),
          supabase.from("projects").select("*").eq("contractor_id", c.id).limit(2000),
          supabase.from("clients").select("*").eq("contractor_id", c.id).limit(2000),
          supabase.from("attendance").select("*").eq("contractor_id", c.id).limit(10000),
          supabase.from("payments").select("*").eq("contractor_id", c.id).limit(10000),
          supabase.from("expenses").select("*").eq("contractor_id", c.id).limit(5000),
          supabase.from("work_adjustments").select("*").eq("contractor_id", c.id).limit(5000),
        ]);
      for (const r of [workers, projects, clients, attendance, payments, expenses, adjustments]) {
        if (r.error) throw r.error;
      }
      downloadJson(`hisabbook-backup-${isoDate()}.json`, {
        exportedAt: new Date().toISOString(),
        contractor: c,
        workers: workers.data,
        projects: projects.data,
        clients: clients.data,
        attendance: attendance.data,
        payments: payments.data,
        expenses: expenses.data,
        adjustments: adjustments.data,
      });
      toast.success(t("Backup downloaded.", "ব্যাকআপ ডাউনলোড হয়েছে।"));
    } catch (e) {
      toast.error(friendlyError(e, t));
    } finally {
      setExporting(false);
    }
  }

  if (!c) return null;
  return (
    <>
      <PageHeader title={t("Settings", "সেটিংস")} />
      <div className="grid gap-6">
        <Panel title={t("Business profile", "ব্যবসার প্রোফাইল")}>
          <form
            className="grid max-w-2xl gap-4 sm:grid-cols-2"
            onSubmit={(e: FormEvent<HTMLFormElement>) => {
              e.preventDefault();
              save.mutate(new FormData(e.currentTarget));
            }}
          >
            <Field label={t("Business name", "ব্যবসার নাম")} htmlFor="s-bn">
              <Input
                id="s-bn"
                name="business_name"
                required
                maxLength={160}
                defaultValue={c.business_name}
                disabled={!isOwner}
              />
            </Field>
            <Field label={t("Owner name", "মালিকের নাম")} htmlFor="s-on">
              <Input
                id="s-on"
                name="owner_name"
                maxLength={120}
                defaultValue={c.owner_name}
                disabled={!isOwner}
              />
            </Field>
            <Field label={t("Phone", "ফোন")} htmlFor="s-ph">
              <Input
                id="s-ph"
                name="phone"
                type="tel"
                maxLength={30}
                defaultValue={c.phone ?? ""}
                disabled={!isOwner}
              />
            </Field>
            <Field label={t("Email", "ইমেইল")} htmlFor="s-em">
              <Input id="s-em" value={c.email ?? ""} readOnly />
            </Field>
            <div className="sm:col-span-2">
              <Field label={t("Address", "ঠিকানা")} htmlFor="s-ad">
                <Input
                  id="s-ad"
                  name="address"
                  maxLength={300}
                  defaultValue={c.address ?? ""}
                  disabled={!isOwner}
                />
              </Field>
            </div>
            {isOwner ? (
              <div>
                <Button type="submit" disabled={save.isPending}>
                  {save.isPending ? t("Saving…", "সংরক্ষণ হচ্ছে…") : t("Save", "সংরক্ষণ")}
                </Button>
              </div>
            ) : null}
          </form>
        </Panel>
        <Panel title={t("Plan", "প্ল্যান")}>
          <p className="mb-4 text-sm text-muted-foreground">
            {c.plan_expires_at
              ? `${t("Valid until", "মেয়াদ")} ${showDate(c.plan_expires_at, lang)}. `
              : ""}
            {t(
              "Online payment for plans is not available yet. To change your plan,",
              "প্ল্যানের অনলাইন পেমেন্ট এখনও চালু হয়নি। প্ল্যান বদলাতে",
            )}{" "}
            <Link to="/contact" className="text-brand hover:underline">
              {t("contact us", "যোগাযোগ করুন")}
            </Link>
            .
          </p>
          <PlanGrid currentPlan={c.plan_code} />
        </Panel>
        <Panel title={t("Account data export", "তথ্য ব্যাকআপ ও এক্সপোর্ট")}>
          <p className="mb-4 text-sm text-muted-foreground">
            {t(
              "Download a full JSON backup of your workers, projects, clients, attendance, payments, expenses and adjustments.",
              "আপনার শ্রমিক, প্রকল্প, ক্লায়েন্ট, হাজিরা, পেমেন্ট, খরচ ও বোনাসের সম্পূর্ণ JSON ব্যাকআপ ডাউনলোড করুন।",
            )}
          </p>
          <Button variant="outline" onClick={() => void exportBackup()} disabled={exporting}>
            <Download className="size-4" />
            {exporting
              ? t("Preparing backup…", "ব্যাকআপ তৈরি হচ্ছে…")
              : t("Export JSON backup", "JSON ব্যাকআপ এক্সপোর্ট")}
          </Button>
        </Panel>
        <Panel title={t("Change password", "পাসওয়ার্ড বদলান")}>
          <PasswordForm />
        </Panel>
        <Panel title={t("Activity log (latest 30)", "কার্যকলাপের লগ (সর্বশেষ ৩০)")}>
          {(log.data ?? []).length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">
              {t("No activity yet.", "এখনও কোনো কার্যকলাপ নেই।")}
            </p>
          ) : (
            <ul className="divide-y divide-border/60 text-sm">
              {(log.data ?? []).map((l) => {
                const e = ENTITY[l.entity];
                const a = ACTION[l.action];
                return (
                  <li key={l.id} className="grid grid-cols-[minmax(0,1fr)_auto] gap-3 py-2.5">
                    <span>
                      {e ? t(e[0], e[1]) : l.entity} · {a ? t(a[0], a[1]) : l.action}
                    </span>
                    <span className="tabular text-xs text-muted-foreground">
                      {showDateTime(l.created_at, lang)}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </Panel>
      </div>
    </>
  );
}
