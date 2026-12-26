import { createFileRoute } from "@tanstack/react-router";

import { PageHero, SiteLayout } from "@/components/site/SiteLayout";
import { usePrefs } from "@/lib/prefs";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/about")({
  head: () =>
    seo(
      "About",
      "HisabBook is a contractor and labour management system that makes daily hisab simple and clear.",
    ),
  component: About,
});

function About() {
  const { t } = usePrefs();
  return (
    <SiteLayout>
      <PageHero
        title={t("About HisabBook", "হিসাববুক সম্পর্কে")}
        text={t("Smart Work Management. Simple Hisab.", "স্মার্ট কাজের ব্যবস্থাপনা। সহজ হিসাব।")}
      />
      <div className="mx-auto w-full max-w-3xl px-4 py-14">
        <div className="glass-surface grid gap-5 rounded-3xl p-7 text-base leading-relaxed text-muted-foreground sm:p-10">
          <p>
            {t(
              "HisabBook is a Contractor & Labour Management System. It is built for contractors who run sites with daily-wage workers and keep the accounts in a notebook.",
              "হিসাববুক একটি ঠিকাদার ও শ্রমিক ব্যবস্থাপনা সিস্টেম। যাঁরা দৈনিক মজুরির শ্রমিক নিয়ে সাইট চালান এবং খাতায় হিসাব রাখেন, তাঁদের জন্য তৈরি।",
            )}
          </p>
          <p>
            {t(
              "The goal is simple: the contractor and the worker should both see the same clear numbers — days worked, wage, what was paid and what is still due.",
              "লক্ষ্য সহজ: ঠিকাদার ও শ্রমিক দু'জনেই যেন একই পরিষ্কার হিসাব দেখেন — কত দিন কাজ, মজুরি, কত দেওয়া হয়েছে এবং কত বাকি।",
            )}
          </p>
          <p>
            {t(
              "It works in Bengali and English, on a phone, tablet or computer.",
              "এটি বাংলা ও ইংরেজিতে, ফোন, ট্যাব বা কম্পিউটারে চলে।",
            )}
          </p>
        </div>
      </div>
    </SiteLayout>
  );
}
