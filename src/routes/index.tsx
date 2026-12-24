import { createFileRoute, Link } from "@tanstack/react-router";
import { BarChart3, CalendarCheck, HardHat, IndianRupee, ShieldCheck, Smartphone, Table2, Users } from "lucide-react";

import { PlanGrid } from "@/components/site/PlanGrid";
import { SiteLayout } from "@/components/site/SiteLayout";
import { Button } from "@/components/ui/button";
import { usePrefs } from "@/lib/prefs";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/")({
  head: () =>
    seo(
      "Contractor & Labour Management",
      "Track workers, attendance, daily wages, advances and dues in Bengali or English. Smart Work Management. Simple Hisab.",
    ),
  component: Index,
});

const sample = [
  { name: "Rahim Sheikh", days: "24", total: "₹14,400", paid: "₹9,000", due: "₹5,400" },
  { name: "Sujon Mondal", days: "21.5", total: "₹11,825", paid: "₹11,825", due: "₹0" },
  { name: "Kartik Das", days: "26", total: "₹16,900", paid: "₹6,500", due: "₹10,400" },
];

function Index() {
  const { t } = usePrefs();
  const features = [
    { icon: Users, title: t("Workers in one place", "সব শ্রমিক এক জায়গায়"), text: t("Worker ID, phone, daily wage, joining date and full work history.", "শ্রমিক আইডি, ফোন, দৈনিক মজুরি, যোগদানের তারিখ ও সম্পূর্ণ কাজের ইতিহাস।") },
    { icon: CalendarCheck, title: t("Fast attendance", "দ্রুত হাজিরা"), text: t("Mark Present, Absent, Half Day or Overtime for a whole site in seconds.", "কয়েক সেকেন্ডে পুরো সাইটের উপস্থিত, অনুপস্থিত, হাফ ডে বা ওভারটাইম দিন।") },
    { icon: Table2, title: t("Work register", "কাজের খাতা"), text: t("Days, rate, total, Leni, Gari Vara, home payments and due — calculated for you.", "দিন, রেট, মোট, লেনি, গাড়ি ভাড়া, বাড়িতে দেওয়া ও বাকি — নিজে থেকেই হিসাব।") },
    { icon: IndianRupee, title: t("Payments you can trust", "নির্ভরযোগ্য পেমেন্ট"), text: t("Every payment has a transaction ID and balance. Mistakes are reversed, never erased.", "প্রতিটি পেমেন্টে ট্রানজ্যাকশন আইডি ও ব্যালেন্স। ভুল হলে রিভার্স হয়, মুছে যায় না।") },
    { icon: HardHat, title: t("Worker login", "শ্রমিকের লগইন"), text: t("Workers see their own attendance, earnings, payments and dues — nothing else.", "শ্রমিক শুধু নিজের হাজিরা, আয়, পেমেন্ট ও বাকি দেখতে পারে।") },
    { icon: BarChart3, title: t("Reports", "রিপোর্ট"), text: t("Worker-wise and project-wise statements you can print or export.", "শ্রমিক ও প্রকল্প অনুযায়ী বিবরণী, প্রিন্ট বা এক্সপোর্ট করুন।") },
  ];
  return (
    <SiteLayout>
      <section className="bg-hero text-hero-foreground">
        <div className="mx-auto grid w-full max-w-6xl items-center gap-10 px-4 py-16 lg:grid-cols-[1.05fr_1fr] lg:py-24">
          <div>
            <p className="inline-flex rounded-full border border-hero-foreground/25 px-3 py-1 text-xs font-medium text-hero-foreground/85">
              {t("For contractors and their workers", "ঠিকাদার ও শ্রমিকদের জন্য")}
            </p>
            <h1 className="mt-5 text-4xl font-semibold leading-tight sm:text-5xl lg:text-6xl">
              {t("Smart Work Management.", "স্মার্ট কাজের ব্যবস্থাপনা।")}
              <br />
              <span className="text-brand-foreground/70">{t("Simple Hisab.", "সহজ হিসাব।")}</span>
            </h1>
            <p className="mt-5 max-w-xl text-base text-hero-foreground/80 sm:text-lg">
              {t(
                "HisabBook replaces the paper khata. Keep attendance, wages, advances and dues for every worker and every project — in Bengali or English.",
                "হিসাববুক কাগজের খাতার বদলে। প্রতিটি শ্রমিক ও প্রকল্পের হাজিরা, মজুরি, অগ্রিম ও বাকি রাখুন — বাংলা বা ইংরেজিতে।",
              )}
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild size="lg" className="bg-brand text-brand-foreground shadow-glow hover:bg-brand/90">
                <Link to="/auth" search={{ mode: "register" }}>
                  {t("Start free", "ফ্রি শুরু করুন")}
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline" className="border-hero-foreground/30 bg-transparent text-hero-foreground hover:bg-hero-foreground/10 hover:text-hero-foreground">
                <Link to="/features">{t("See features", "ফিচার দেখুন")}</Link>
              </Button>
            </div>
            <div className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-hero-foreground/75">
              <span className="inline-flex items-center gap-2"><ShieldCheck className="size-4" />{t("Each business's data stays private", "প্রতিটি ব্যবসার তথ্য আলাদা ও গোপন")}</span>
              <span className="inline-flex items-center gap-2"><Smartphone className="size-4" />{t("Phone, tablet and computer", "ফোন, ট্যাব ও কম্পিউটার")}</span>
            </div>
          </div>
          <div className="rounded-2xl border border-hero-foreground/15 bg-hero-foreground/8 p-3 shadow-glow backdrop-blur">
            <div className="rounded-xl bg-card p-4 text-card-foreground">
              <div className="flex items-center justify-between">
                <p className="font-display text-sm font-semibold">{t("Work register", "কাজের খাতা")}</p>
                <span className="rounded-full bg-accent px-2 py-0.5 text-[11px] text-accent-foreground">{t("Example", "উদাহরণ")}</span>
              </div>
              <div className="mt-3 overflow-hidden rounded-lg border text-sm">
                <div className="grid grid-cols-[1.6fr_.6fr_1fr_1fr_1fr] bg-muted px-3 py-2 text-xs font-medium text-muted-foreground">
                  <span>{t("Worker", "শ্রমিক")}</span><span>{t("Days", "দিন")}</span><span>{t("Total", "মোট")}</span><span>{t("Paid", "দেওয়া")}</span><span>{t("Due", "বাকি")}</span>
                </div>
                {sample.map((r) => (
                  <div key={r.name} className="tabular grid grid-cols-[1.6fr_.6fr_1fr_1fr_1fr] border-t px-3 py-2.5">
                    <span className="truncate font-medium">{r.name}</span><span>{r.days}</span><span>{r.total}</span><span>{r.paid}</span>
                    <span className={r.due === "₹0" ? "text-success" : "font-semibold text-destructive"}>{r.due}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto w-full max-w-6xl px-4 py-16">
        <h2 className="text-2xl font-semibold sm:text-3xl">{t("Everything a contractor needs", "ঠিকাদারের যা যা দরকার")}</h2>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((f) => (
            <div key={f.title} className="rounded-xl border bg-card p-5 shadow-card">
              <span className="grid size-10 place-items-center rounded-lg bg-brand/12 text-brand"><f.icon className="size-5" /></span>
              <h3 className="mt-4 text-base font-semibold">{f.title}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{f.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="border-y bg-card">
        <div className="mx-auto w-full max-w-6xl px-4 py-16">
          <h2 className="text-2xl font-semibold sm:text-3xl">{t("Simple plans", "সহজ প্ল্যান")}</h2>
          <p className="mt-2 text-muted-foreground">{t("Start on the Free plan and move up when your team grows.", "ফ্রি প্ল্যানে শুরু করুন, দল বড় হলে আপগ্রেড করুন।")}</p>
          <div className="mt-8"><PlanGrid /></div>
        </div>
      </section>
    </SiteLayout>
  );
}
