import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Lock } from "lucide-react";
import type { FormEvent } from "react";
import { toast } from "sonner";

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
  const { t, lang } = usePrefs();
  const qc = useQueryClient();
  const { data: session } = useSession();
  const w = session?.worker;
  const save = useMutation({
    mutationFn: async (fd: FormData) => {
      const r = await supabase.rpc("worker_update_profile", {
        p_phone: String(fd.get("phone") ?? ""),
        p_address: String(fd.get("address") ?? ""),
      });
      if (r.error) throw r.error;
    },
    onSuccess: () => {
      toast.success(t("Details saved.", "আপনার তথ্য সংরক্ষিত হয়েছে।"));
      void qc.invalidateQueries({ queryKey: ["session"] });
    },
    onError: (e) => toast.error(friendlyError(e, t)),
  });
  if (!w) return null;
  return (
    <>
      <PageHeader
        title={t("My profile", "আমার প্রোফাইল")}
        subtitle={t(
          "You can only update your mobile number and address.",
          "আপনি শুধুমাত্র আপনার মোবাইল নম্বর ও ঠিকানা পরিবর্তন করতে পারবেন।",
        )}
      />
      <div className="grid gap-6">
        <Panel title={w.name}>
          <div className="mb-5 flex items-start gap-2 rounded-2xl border border-emerald/25 bg-emerald/10 px-3.5 py-2.5 text-xs text-foreground">
            <Lock className="mt-0.5 size-3.5 shrink-0 text-emerald" />
            <span>
              {t(
                "Wages, attendance, and payment records are read-only. Contact your contractor if anything needs to be changed.",
                "মজুরি, হাজিরা ও পেমেন্টের তথ্য শুধু দেখার জন্য। কোনো কিছু পরিবর্তনের প্রয়োজন হলে আপনার ঠিকাদারের সাথে যোগাযোগ করুন।",
              )}
            </span>
          </div>
          <dl className="grid gap-4 text-sm sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <dt className="text-xs text-muted-foreground">{t("Worker ID", "শ্রমিক আইডি")}</dt>
              <dd className="allow-copy font-mono font-semibold">{w.worker_code}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">{t("Sign-in", "সাইন-ইন")}</dt>
              <dd className="font-medium">{t("WhatsApp code", "হোয়াটসঅ্যাপ কোড")}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">{t("Daily wage", "দৈনিক মজুরি")}</dt>
              <dd className="font-semibold">{money(Number(w.daily_rate))}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">{t("Joined", "যোগদান")}</dt>
              <dd className="font-medium">{showDate(w.joining_date, lang)}</dd>
            </div>
          </dl>
          <form
            className="mt-6 grid max-w-md gap-4 border-t border-border/60 pt-6"
            onSubmit={(e: FormEvent<HTMLFormElement>) => {
              e.preventDefault();
              save.mutate(new FormData(e.currentTarget));
            }}
          >
            <Field
              label={t("Mobile number", "মোবাইল নম্বর")}
              htmlFor="wp-phone"
              hint={t(
                "Used to receive your WhatsApp login code.",
                "হোয়াটসঅ্যাপে লগইন কোড পাওয়ার জন্য ব্যবহৃত হয়।",
              )}
            >
              <Input
                id="wp-phone"
                name="phone"
                type="tel"
                maxLength={30}
                defaultValue={w.phone ?? ""}
              />
            </Field>
            <Field label={t("Address", "ঠিকানা")} htmlFor="wp-address">
              <Input
                id="wp-address"
                name="address"
                maxLength={300}
                defaultValue={w.address ?? ""}
              />
            </Field>
            <div>
              <Button type="submit" disabled={save.isPending}>
                {save.isPending
                  ? t("Saving…", "সংরক্ষণ হচ্ছে…")
                  : t("Save my details", "তথ্য সংরক্ষণ করুন")}
              </Button>
            </div>
          </form>
        </Panel>
      </div>
    </>
  );
}
