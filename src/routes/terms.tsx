import { createFileRoute } from "@tanstack/react-router";

import { PageHero, SiteLayout } from "@/components/site/SiteLayout";
import { usePrefs } from "@/lib/prefs";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/terms")({
  head: () => seo("Terms & Conditions", "The terms for using the HisabBook contractor and labour management service."),
  component: Terms,
});

function Terms() {
  const { t } = usePrefs();
  const sections = SECTIONS_Terms(t);
  return (
    <SiteLayout>
      <PageHero title={t("Terms & Conditions", "শর্তাবলী")} text={t("Please read this page carefully.", "অনুগ্রহ করে এই পাতাটি মনোযোগ দিয়ে পড়ুন।")} />
      <div className="mx-auto grid w-full max-w-3xl gap-8 px-4 py-14">
        {sections.map((s) => (
          <section key={s.h}>
            <h2 className="text-xl font-semibold">{s.h}</h2>
            <p className="mt-2 leading-relaxed text-muted-foreground">{s.p}</p>
          </section>
        ))}
      </div>
    </SiteLayout>
  );
}

function SECTIONS_Terms(t: (en: string, bn: string) => string) {
  return [
    { h: t("Using HisabBook", "হিসাববুক ব্যবহার"), p: t("You are responsible for the accuracy of the records you enter and for keeping your login details safe.", "আপনার দেওয়া তথ্যের সঠিকতা এবং লগইন তথ্য নিরাপদ রাখার দায়িত্ব আপনার।") },
    { h: t("Accounts", "অ্যাকাউন্ট"), p: t("Contractors create their own account. Worker logins are created by the contractor. Accounts that misuse the service may be suspended.", "ঠিকাদার নিজের অ্যাকাউন্ট তৈরি করেন। শ্রমিকের লগইন ঠিকাদার তৈরি করেন। অপব্যবহার করলে অ্যাকাউন্ট স্থগিত হতে পারে।") },
    { h: t("Plans", "প্ল্যান"), p: t("Each plan has limits on workers, projects and team members. Paid plans start only after payment is confirmed.", "প্রতিটি প্ল্যানে শ্রমিক, প্রকল্প ও টিম সদস্যের সীমা আছে। পেমেন্ট নিশ্চিত হওয়ার পরই পেইড প্ল্যান শুরু হয়।") },
    { h: t("Financial records", "আর্থিক রেকর্ড"), p: t("Payment records are not deleted. Corrections are made with reversal entries so the history stays complete.", "পেমেন্ট রেকর্ড মোছা হয় না। সংশোধন রিভার্স এন্ট্রি দিয়ে করা হয় যাতে ইতিহাস সম্পূর্ণ থাকে।") },
  ];
}
