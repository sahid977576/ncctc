import { createFileRoute } from "@tanstack/react-router";

import { PageHero, SiteLayout } from "@/components/site/SiteLayout";
import { usePrefs } from "@/lib/prefs";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/features")({
  head: () =>
    seo(
      "Features",
      "Worker records, attendance, work register, payments, dues, worker login and reports for contractors.",
    ),
  component: Features,
});

function Features() {
  const { t } = usePrefs();
  const groups = [
    {
      title: t("For the contractor", "ঠিকাদারের জন্য"),
      items: [
        t(
          "Add workers with ID, phone, address, daily wage and joining date",
          "আইডি, ফোন, ঠিকানা, দৈনিক মজুরি ও যোগদানের তারিখসহ শ্রমিক যোগ করুন",
        ),
        t(
          "Create projects with client, location and dates, and assign workers",
          "ক্লায়েন্ট, লোকেশন ও তারিখসহ প্রকল্প তৈরি করুন এবং শ্রমিক নিযুক্ত করুন",
        ),
        t(
          "Bulk attendance: Present, Absent, Half Day, Overtime",
          "বাল্ক হাজিরা: উপস্থিত, অনুপস্থিত, হাফ ডে, ওভারটাইম",
        ),
        t("Work register with automatic totals and dues", "স্বয়ংক্রিয় মোট ও বাকিসহ কাজের খাতা"),
        t(
          "Advance, installment, home and travel payments with transaction IDs",
          "ট্রানজ্যাকশন আইডিসহ অগ্রিম, কিস্তি, বাড়ির ও গাড়ি ভাড়ার পেমেন্ট",
        ),
        t("Project expenses kept in a separate ledger", "প্রকল্পের খরচ আলাদা খাতায়"),
        t(
          "Worker-wise and project-wise reports, with export",
          "শ্রমিক ও প্রকল্প অনুযায়ী রিপোর্ট, এক্সপোর্টসহ",
        ),
      ],
    },
    {
      title: t("For the worker", "শ্রমিকের জন্য"),
      items: [
        t("Own login given by the contractor", "ঠিকাদারের দেওয়া নিজস্ব লগইন"),
        t("See attendance, working days and wage rate", "হাজিরা, কাজের দিন ও মজুরি দেখুন"),
        t(
          "See earnings, advances, payments and remaining due",
          "আয়, অগ্রিম, পেমেন্ট ও বাকি দেখুন",
        ),
        t("Ask for an attendance correction", "হাজিরা সংশোধনের অনুরোধ করুন"),
        t("Get a notification for every payment", "প্রতিটি পেমেন্টে নোটিফিকেশন পান"),
      ],
    },
    {
      title: t("Safe by design", "নিরাপদ নকশা"),
      items: [
        t(
          "A contractor can never see another contractor's data",
          "এক ঠিকাদার অন্য ঠিকাদারের তথ্য দেখতে পারে না",
        ),
        t("A worker can only see their own records", "শ্রমিক শুধু নিজের তথ্য দেখতে পারে"),
        t(
          "Old days keep their old wage rate when the rate changes",
          "মজুরি বদলালেও পুরোনো দিনের রেট একই থাকে",
        ),
        t(
          "Payments are never deleted — corrections are reversal entries with a log",
          "পেমেন্ট কখনও মোছা হয় না — সংশোধন হয় রিভার্স এন্ট্রি ও লগসহ",
        ),
      ],
    },
  ];
  return (
    <SiteLayout>
      <PageHero
        title={t("Features", "ফিচার")}
        text={t(
          "From the first attendance mark to the final settlement.",
          "প্রথম হাজিরা থেকে চূড়ান্ত হিসাব পর্যন্ত।",
        )}
      />
      <div className="mx-auto grid w-full max-w-6xl gap-6 px-4 py-14 lg:grid-cols-3">
        {groups.map((g) => (
          <section key={g.title} className="jelly glass-surface rounded-3xl p-6">
            <h2 className="text-lg font-semibold text-foreground">{g.title}</h2>
            <ul className="mt-4 grid gap-3 text-sm text-muted-foreground">
              {g.items.map((i) => (
                <li key={i} className="flex gap-2.5">
                  <span className="mt-2 size-2 shrink-0 rounded-full bg-grad-brand" />
                  {i}
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </SiteLayout>
  );
}
