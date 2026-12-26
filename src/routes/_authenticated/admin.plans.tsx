import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Save } from "lucide-react";
import { type FormEvent } from "react";
import { toast } from "sonner";

import { ErrorNote, Field, friendlyError, Loading, PageHeader } from "@/components/app/ui";
import { plansQuery } from "@/components/site/PlanGrid";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { usePrefs } from "@/lib/prefs";

export const Route = createFileRoute("/_authenticated/admin/plans")({
  head: () => ({ meta: [{ title: "Plans | HisabBook Admin" }] }),
  component: AdminPlans,
});

function PlanEditor({ plan }: { plan: Tables<"plans"> }) {
  const { t } = usePrefs();
  const qc = useQueryClient();
  const save = useMutation({
    mutationFn: async (fd: FormData) => {
      const toOptInt = (v: FormDataEntryValue | null) => {
        const s = String(v ?? "").trim();
        if (s === "") return null;
        const n = Number(s);
        if (!Number.isInteger(n) || n < 0)
          throw new Error(t("Enter a valid non-negative integer.", "সঠিক সংখ্যা লিখুন।"));
        return n;
      };
      const price = Number(fd.get("price_monthly") ?? 0);
      if (!Number.isInteger(price) || price < 0)
        throw new Error(t("Enter a valid price.", "সঠিক মূল্য লিখুন।"));
      const r = await supabase
        .from("plans")
        .update({
          name: String(fd.get("name") ?? plan.name).trim(),
          price_monthly: price,
          max_workers: toOptInt(fd.get("max_workers")),
          max_projects: toOptInt(fd.get("max_projects")),
          max_team_members: toOptInt(fd.get("max_team_members")),
          storage_mb: toOptInt(fd.get("storage_mb")),
          advanced_reports: fd.get("advanced_reports") === "on",
        })
        .eq("code", plan.code);
      if (r.error) throw r.error;
    },
    onSuccess: () => {
      toast.success(t(`${plan.name} plan updated.`, `${plan.name} প্ল্যান হালনাগাদ হয়েছে।`));
      void qc.invalidateQueries({ queryKey: ["plans"] });
    },
    onError: (e) => toast.error(friendlyError(e, t)),
  });

  return (
    <form
      className="glass-surface grid gap-4 rounded-3xl p-5"
      onSubmit={(e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        save.mutate(new FormData(e.currentTarget));
      }}
    >
      <div className="flex items-center justify-between">
        <span className="rounded-full bg-accent px-3 py-1 font-mono text-xs font-semibold uppercase text-accent-foreground">
          {plan.code}
        </span>
        <Button type="submit" size="sm" disabled={save.isPending}>
          <Save className="size-3.5" />
          {t("Save", "সংরক্ষণ")}
        </Button>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label={t("Name", "নাম")} htmlFor={`n-${plan.code}`}>
          <Input id={`n-${plan.code}`} name="name" defaultValue={plan.name} required />
        </Field>
        <Field label={t("Monthly price (₹)", "মাসিক মূল্য (₹)")} htmlFor={`p-${plan.code}`}>
          <Input
            id={`p-${plan.code}`}
            name="price_monthly"
            type="number"
            min={0}
            defaultValue={plan.price_monthly}
            required
          />
        </Field>
        <Field
          label={t("Max workers (empty = unlimited)", "সর্বোচ্চ শ্রমিক")}
          htmlFor={`w-${plan.code}`}
        >
          <Input
            id={`w-${plan.code}`}
            name="max_workers"
            type="number"
            min={0}
            defaultValue={plan.max_workers ?? ""}
            placeholder="∞"
          />
        </Field>
        <Field
          label={t("Max projects (empty = unlimited)", "সর্বোচ্চ প্রকল্প")}
          htmlFor={`pr-${plan.code}`}
        >
          <Input
            id={`pr-${plan.code}`}
            name="max_projects"
            type="number"
            min={0}
            defaultValue={plan.max_projects ?? ""}
            placeholder="∞"
          />
        </Field>
        <Field label={t("Max team members", "সর্বোচ্চ টিম সদস্য")} htmlFor={`tm-${plan.code}`}>
          <Input
            id={`tm-${plan.code}`}
            name="max_team_members"
            type="number"
            min={0}
            defaultValue={plan.max_team_members ?? ""}
            placeholder="∞"
          />
        </Field>
        <Field label={t("Storage (MB)", "স্টোরেজ (MB)")} htmlFor={`st-${plan.code}`}>
          <Input
            id={`st-${plan.code}`}
            name="storage_mb"
            type="number"
            min={0}
            defaultValue={plan.storage_mb ?? ""}
            placeholder="∞"
          />
        </Field>
      </div>
      <label className="flex items-center gap-2 text-sm">
        <Checkbox name="advanced_reports" defaultChecked={plan.advanced_reports} />
        <span>{t("Includes advanced reports", "অ্যাডভান্সড রিপোর্ট অন্তর্ভুক্ত")}</span>
      </label>
    </form>
  );
}

function AdminPlans() {
  const { t } = usePrefs();
  const plans = useQuery(plansQuery);
  if (plans.isPending) return <Loading />;
  if (plans.isError) return <ErrorNote error={plans.error} />;
  return (
    <>
      <PageHeader
        title={t("Manage plans", "প্ল্যান পরিচালনা")}
        subtitle={t(
          "Changes apply immediately to public pricing and plan limits.",
          "পরিবর্তনগুলো তাৎক্ষণিকভাবে মূল্য ও সীমায় প্রযোজ্য হবে।",
        )}
      />
      <div className="grid gap-5 lg:grid-cols-2">
        {plans.data.map((p) => (
          <PlanEditor key={p.code} plan={p} />
        ))}
      </div>
    </>
  );
}
