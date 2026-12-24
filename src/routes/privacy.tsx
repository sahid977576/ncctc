import { createFileRoute } from "@tanstack/react-router";

import { PageHero, SiteLayout } from "@/components/site/SiteLayout";
import { usePrefs } from "@/lib/prefs";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/privacy")({
  head: () => seo("Privacy Policy", "How HisabBook collects, uses and protects account, worker and payment information."),
  component: Privacy,
});

function Privacy() {
  const { t } = usePrefs();
  const sections = SECTIONS_Privacy(t);
  return (
    <SiteLayout>
      <PageHero title={t("Privacy Policy", "গোপনীয়তা নীতি")} text={t("Please read this page carefully.", "অনুগ্রহ করে এই পাতাটি মনোযোগ দিয়ে পড়ুন।")} />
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

function SECTIONS_Privacy(t: (en: string, bn: string) => string) {
  return [
    { h: t("What we store", "আমরা কী সংরক্ষণ করি"), p: t("Account details (name, email, phone), your business profile, and the records you enter: workers, projects, attendance, payments and expenses.", "অ্যাকাউন্টের তথ্য (নাম, ইমেইল, ফোন), আপনার ব্যবসার প্রোফাইল এবং আপনার দেওয়া তথ্য: শ্রমিক, প্রকল্প, হাজিরা, পেমেন্ট ও খরচ।") },
    { h: t("Who can see it", "কে দেখতে পারে"), p: t("Only your business's authorised users can see your business records. A worker can only see their own records. Other contractors cannot see your data.", "শুধু আপনার ব্যবসার অনুমোদিত ব্যবহারকারীরা আপনার তথ্য দেখতে পারেন। শ্রমিক শুধু নিজের তথ্য দেখেন। অন্য ঠিকাদার আপনার তথ্য দেখতে পারেন না।") },
    { h: t("How we use it", "আমরা কীভাবে ব্যবহার করি"), p: t("To run the service for you: showing your dashboards, calculating wages and dues, and sending account notifications.", "আপনার জন্য সেবা চালাতে: ড্যাশবোর্ড দেখানো, মজুরি ও বাকি হিসাব করা এবং অ্যাকাউন্ট নোটিফিকেশন পাঠানো।") },
    { h: t("Your choices", "আপনার পছন্দ"), p: t("You can update your profile at any time and contact us to ask about your data.", "আপনি যেকোনো সময় প্রোফাইল হালনাগাদ করতে পারেন এবং আপনার তথ্য সম্পর্কে জানতে আমাদের সাথে যোগাযোগ করতে পারেন।") },
  ];
}
