import { createFileRoute } from "@tanstack/react-router";

import { PlanGrid } from "@/components/site/PlanGrid";
import { PageHero, SiteLayout } from "@/components/site/SiteLayout";
import { usePrefs } from "@/lib/prefs";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/pricing")({
  head: () => seo("Pricing", "HisabBook plans: Free, Basic, Pro and Business, with limits on workers, projects and team members."),
  component: Pricing,
});

function Pricing() {
  const { t } = usePrefs();
  return (
    <SiteLayout>
      <PageHero title={t("Pricing", "মূল্য")} text={t("Four plans. Start free, upgrade when you need more workers and projects.", "চারটি প্ল্যান। ফ্রি শুরু করুন, বেশি শ্রমিক ও প্রকল্প লাগলে আপগ্রেড করুন।")} />
      <div className="mx-auto w-full max-w-6xl px-4 py-14">
        <PlanGrid />
        <p className="mt-6 text-sm text-muted-foreground">
          {t("Every new account starts on the Free plan. Paid plans are switched on by the HisabBook team after payment is confirmed.", "প্রতিটি নতুন অ্যাকাউন্ট ফ্রি প্ল্যানে শুরু হয়। পেমেন্ট নিশ্চিত হওয়ার পর হিসাববুক টিম পেইড প্ল্যান চালু করে।")}
        </p>
      </div>
    </SiteLayout>
  );
}
