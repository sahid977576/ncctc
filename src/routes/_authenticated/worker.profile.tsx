import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import type { FormEvent } from "react";
import { toast } from "sonner";

import { PasswordForm } from "@/components/app/PasswordForm";
import { Field, friendlyError, PageHeader, Panel } from "@/components/app/ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useSession } from "@/hooks/use-session";
import { supabase } from "@/integrations/supabase/client";
import { money, showDate } from "@/lib/format";
import { usePrefs } from "@/lib/prefs";

export const Route = createFileRoute("/_authenticated/worker/profile")({
  head: () => ({ meta: [{ title: "My profile | HisabBook" }] }),
  component: WorkerProfile,
});

function WorkerProfile() {
  const { t } = usePrefs();
  const qc = useQueryClient();
  const { data: session } = useSession();
  const w = session?.worker;
  const save = useMutation({
    mutationFn: async (fd: FormData) => {
      const r = await supabase.rpc("worker_update_profile", { p_phone: String(fd.get("phone") ?? ""), p_address: String(fd.get("address") ?? "") });
      if (r.error) throw r.error;
    },
    onSuccess: () => { toast.success(t("Profile saved.", "প্রোফাইল সংরক্ষিত হয়েছে।")); void qc.invalidateQueries({ queryKey: ["session"] }); },
    onError: (e) => toast.error(friendlyError(e, t)),
  });
  if (!w) return null;
  return (
    <>
      <PageHeader title={t("My profile", "আমার প্রোফাইল")} />
      <div className="grid gap-6">
        <Panel title={w.name}>
          <dl className="grid gap-3 text-sm sm:grid-cols-4">
            <div><dt className="text-xs text-muted-foreground">{t("Worker ID", "শ্রমিক আইডি")}</dt><dd className="allow-copy font-medium">{w.worker_code}</dd></div>
            <div><dt className="text-xs text-muted-foreground">{t("Login ID", "লগইন আইডি")}</dt><dd className="allow-copy font-medium">{w.login_id}</dd></div>
            <div><dt className="text-xs text-muted-foreground">{t("Daily wage", "দৈনিক মজুরি")}</dt><dd className="font-medium">{money(Number(w.daily_rate))}</dd></div>
            <div><dt className="text-xs text-muted-foreground">{t("Joined", "যোগদান")}</dt><dd className="font-medium">{showDate(w.joining_date)}</dd></div>
          </dl>
          <form className="mt-6 grid max-w-md gap-4" onSubmit={(e: FormEvent<HTMLFormElement>) => { e.preventDefault(); save.mutate(new FormData(e.currentTarget)); }}>
            <Field label={t("Phone", "ফোন")} htmlFor="wp-phone"><Input id="wp-phone" name="phone" type="tel" maxLength={30} defaultValue={w.phone ?? ""} /></Field>
            <Field label={t("Address", "ঠিকানা")} htmlFor="wp-address"><Input id="wp-address" name="address" maxLength={300} defaultValue={w.address ?? ""} /></Field>
            <div><Button type="submit" disabled={save.isPending}>{t("Save", "সংরক্ষণ")}</Button></div>
          </form>
        </Panel>
        <Panel title={t("Change password", "পাসওয়ার্ড বদলান")}><PasswordForm /></Panel>
      </div>
    </>
  );
}
