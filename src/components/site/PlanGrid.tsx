import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Check, Sparkles } from "lucide-react";

import { Loading } from "@/components/app/ui";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { money, num } from "@/lib/format";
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

export function PlanGrid({
  currentPlan,
  onChoose,
  busyPlan,
}: {
  currentPlan?: string;
  /** Signed-in owner: start paying for this plan. */
  onChoose?: (plan: { code: string; name: string }) => void;
  busyPlan?: string | null;
}) {
  const { t } = usePrefs();
  const { data, isPending, isError } = useQuery(plansQuery);
  if (isPending) return <Loading label={t("Loading plans…", "প্ল্যান লোড হচ্ছে…")} />;
  if (isError)
    return (
      <p className="text-sm text-muted-foreground">
        {t("Plans could not be loaded.", "প্ল্যান লোড করা যায়নি।")}
      </p>
    );
  const unlimited = t("Unlimited", "সীমাহীন");
  return (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
      {data.map((p) => {
        const featured = p.code === "pro";
        const rows = [
          `${p.max_workers != null ? num(p.max_workers) : unlimited} ${t("workers", "শ্রমিক")}`,
          `${p.max_projects != null ? num(p.max_projects) : unlimited} ${t("projects", "প্রকল্প")}`,
          `${p.max_team_members != null ? num(p.max_team_members) : unlimited} ${t("team members", "টিম সদস্য")}`,
          `${p.storage_mb ? (p.storage_mb >= 1024 ? `${num(p.storage_mb / 1024)} GB` : `${num(p.storage_mb)} MB`) : unlimited} ${t("storage", "স্টোরেজ")}`,
          p.advanced_reports
            ? t("Advanced reports", "অ্যাডভান্সড রিপোর্ট")
            : t("Standard reports", "সাধারণ রিপোর্ট"),
        ];
        return (
          <div
            key={p.code}
            className={cn(
              "jelly relative flex flex-col rounded-3xl p-6",
              featured
                ? "border border-white/35 bg-grad-brand text-on-color shadow-glow"
                : "glass-surface text-card-foreground",
            )}
          >
            {featured ? (
              <span className="mb-3 inline-flex w-fit items-center gap-1 rounded-full border border-white/35 bg-white/20 px-2.5 py-0.5 text-[11px] font-semibold backdrop-blur">
                <Sparkles className="size-3" />
                {t("Popular", "জনপ্রিয়")}
              </span>
            ) : null}
            <p className={cn("text-sm font-semibold", featured ? "text-white" : "text-brand")}>
              {p.name}
            </p>
            <p className="tabular mt-2 font-display text-3xl font-semibold">
              {money(p.price_monthly)}
              <span
                className={cn(
                  "text-sm font-normal",
                  featured ? "text-white/80" : "text-muted-foreground",
                )}
              >
                {" "}
                / {t("month", "মাস")}
              </span>
            </p>
            <ul className="mt-5 grid flex-1 gap-2.5 text-sm">
              {rows.map((r) => (
                <li key={r} className="flex items-start gap-2">
                  <Check
                    className={cn(
                      "mt-0.5 size-4 shrink-0",
                      featured ? "text-white" : "text-success",
                    )}
                  />
                  <span>{r}</span>
                </li>
              ))}
            </ul>
            <div className="mt-6 pt-2">
              {currentPlan === undefined ? (
                <Button
                  asChild
                  className={cn(
                    "w-full rounded-2xl",
                    featured &&
                      "border-transparent bg-white text-primary shadow-md hover:bg-white/92",
                  )}
                  variant={featured ? "secondary" : "outline"}
                >
                  <Link to="/auth" search={{ mode: "register" }}>
                    {t("Get started", "শুরু করুন")}
                  </Link>
                </Button>
              ) : currentPlan === p.code ? (
                <p
                  className={cn(
                    "rounded-2xl px-3 py-2 text-center text-sm font-semibold",
                    featured ? "bg-white/20 text-white" : "bg-accent text-accent-foreground",
                  )}
                >
                  {t("Your current plan", "আপনার বর্তমান প্ল্যান")}
                </p>
              ) : onChoose && p.price_monthly > 0 ? (
                <Button
                  className={cn(
                    "w-full rounded-2xl",
                    featured &&
                      "border-transparent bg-white text-primary shadow-md hover:bg-white/92",
                  )}
                  variant={featured ? "secondary" : "outline"}
                  disabled={busyPlan != null}
                  onClick={() => onChoose({ code: p.code, name: p.name })}
                >
                  {busyPlan === p.code
                    ? t("Opening payment…", "পেমেন্ট খুলছে…")
                    : t("Choose this plan", "এই প্ল্যান নিন")}
                </Button>
              ) : null}
            </div>
          </div>
        );
      })}
    </div>
  );
}
