import { createFileRoute } from "@tanstack/react-router";

import { PageHero, SiteLayout } from "@/components/site/SiteLayout";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { usePrefs } from "@/lib/prefs";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/faq")({
  head: () => seo("FAQ", "Answers about worker logins, wage rate changes, payment corrections and data privacy in HisabBook."),
  component: Faq,
});

function Faq() {
  const { t } = usePrefs();
  const items = [
    { q: t("How does a worker get a login?", "শ্রমিক কীভাবে লগইন পায়?"), a: t("The contractor opens the worker's page and creates a login ID and password, then gives them to the worker.", "ঠিকাদার শ্রমিকের পেজ খুলে লগইন আইডি ও পাসওয়ার্ড তৈরি করে শ্রমিককে দেন।") },
    { q: t("What happens to old work when I change a wage rate?", "মজুরি বদলালে পুরোনো কাজের কী হয়?"), a: t("Nothing. Each day keeps the rate that applied on that day. The new rate is used from the day you change it.", "কিছুই না। প্রতিটি দিনে সেই দিনের রেটই থাকে। নতুন রেট বদলের দিন থেকে প্রযোজ্য।") },
    { q: t("Can I delete a wrong payment?", "ভুল পেমেন্ট মুছতে পারি?"), a: t("Payments are never deleted. You reverse the wrong payment; both entries stay in the history with a log.", "পেমেন্ট কখনও মোছা হয় না। ভুল পেমেন্ট রিভার্স করুন; দুটি এন্ট্রিই লগসহ ইতিহাসে থাকে।") },
    { q: t("Can another contractor see my data?", "অন্য ঠিকাদার কি আমার তথ্য দেখতে পারে?"), a: t("No. Each business's records are separated in the database itself.", "না। প্রতিটি ব্যবসার তথ্য ডাটাবেসেই আলাদা করা থাকে।") },
    { q: t("How is the due calculated?", "বাকি কীভাবে হিসাব হয়?"), a: t("Due = labour amount + approved adjustments − payments. Labour amount is work days × the wage rate of each day.", "বাকি = শ্রমের মোট + অনুমোদিত সমন্বয় − পেমেন্ট। শ্রমের মোট = কাজের দিন × সেই দিনের মজুরি।") },
  ];
  return (
    <SiteLayout>
      <PageHero title={t("Frequently asked questions", "সাধারণ প্রশ্নোত্তর")} text={t("Short answers to common questions.", "সাধারণ প্রশ্নের সংক্ষিপ্ত উত্তর।")} />
      <div className="mx-auto w-full max-w-3xl px-4 py-14">
        <Accordion type="single" collapsible>
          {items.map((i, idx) => (
            <AccordionItem key={i.q} value={`q${idx}`}>
              <AccordionTrigger className="text-left text-base">{i.q}</AccordionTrigger>
              <AccordionContent className="text-muted-foreground">{i.a}</AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>
    </SiteLayout>
  );
}
