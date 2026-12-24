import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Check } from "lucide-react";

import { Loading } from "@/components/app/ui";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { usePrefs } from "@/lib/prefs";
import { cn } from "@/lib/utils";

export const plansQuery = {
  queryKey: ["plans"],
  queryFn: async () => {
    const res = await supabase.from("plans").select("*").order("sort_order");
    if (res.error) throw res.error;
    return res.data;
  },
  staleTime: 300_000,
};

export function PlanGrid({ currentPlan }: { currentPlan?: string }) {
  const { t } = usePrefs();
  const { data, isPending, isError } = useQuery(plansQuery);
  if (isPending) return <Loading label={t("Loading plans…", "প্ল্যান লোড হচ্ছে…")} />;
  if (isError) return <p className="text-sm text-muted-foreground">{t("Plans could not be loaded.", "প্ল্যান লোড করা যায়নি।")}</p>;
  const unlimited = t("Unlimited", "সীমাহীন");
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {data.map((p) => {
        const featured = p.code === "pro";
        const rows = [
          `${p.max_workers ?? unlimited} ${t("workers", "শ্রমিক")}`,
          `${p.max_projects ?? unlimited} ${t("projects", "প্রকল্প")}`,
          `${p.max_team_members ?? unlimited} ${t("team members", "টিম সদস্য")}`,
          `${p.storage_mb ? (p.storage_mb >= 1024 ? `${p.storage_mb / 1024} GB` : `${p.storage_mb} MB`) : unlimited} ${t("storage", "স্টোরেজ")}`,
          p.advanced_reports ? t("Advanced reports", "অ্যাডভান্সড রিপোর্ট") : t("Standard reports", "সাধারণ রিপোর্ট"),
        ];
        return (
          <div key={p.code} className={cn("lift flex flex-col rounded-2xl border bg-card p-6 shadow-card", featured && "border-transparent bg-grad-indigo text-on-color shadow-glow")}>
            <p className={cn("text-sm font-semibold", featured ? "text-on-color" : "text-brand")}>{p.name}</p>
            <p className="mt-2 font-display text-3xl font-semibold">
              ₹{p.price_monthly}
              <span className={cn("text-sm font-normal", featured ? "text-on-color/75" : "text-muted-foreground")}> / {t("month", "মাস")}</span>
            </p>
            <ul className="mt-5 grid gap-2 text-sm">
              {rows.map((r) => (
                <li key={r} className="flex items-start gap-2">
                  <Check className={cn("mt-0.5 size-4 shrink-0", featured ? "text-on-color" : "text-success")} />
                  <span>{r}</span>
                </li>
              ))}
            </ul>
            <div className="mt-6 pt-2">
              {currentPlan === undefined ? (
                <Button asChild className={cn("w-full", featured && "border-transparent bg-card text-primary hover:bg-card/90")} variant="outline">
                  <Link to="/auth" search={{ mode: "register" }}>
                    {t("Get started", "শুরু করুন")}
                  </Link>
                </Button>
              ) : currentPlan === p.code ? (
                <p className="rounded-md bg-accent px-3 py-2 text-center text-sm font-medium text-accent-foreground">{t("Your current plan", "আপনার বর্তমান প্ল্যান")}</p>
              ) : null}
            </div>
          </div>
        );
      })}
    </div>
  );
}
