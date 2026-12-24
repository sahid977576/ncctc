import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, BarChart3, Building2, CalendarCheck, HardHat, IndianRupee, ShieldCheck, Smartphone, Sparkles, Table2, Users } from "lucide-react";
import { motion } from "motion/react";

import { PlanGrid } from "@/components/site/PlanGrid";
import { SiteLayout } from "@/components/site/SiteLayout";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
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
  const roles = [
    { icon: ShieldCheck, bg: "bg-grad-indigo", title: t("Super Admin", "সুপার অ্যাডমিন"), text: t("Runs the platform: contractor accounts, plans, support messages and platform numbers.", "প্ল্যাটফর্ম চালান: ঠিকাদার অ্যাকাউন্ট, প্ল্যান, সাপোর্ট বার্তা ও প্ল্যাটফর্মের হিসাব।") },
    { icon: Building2, bg: "bg-grad-brand", title: t("Contractor", "ঠিকাদার"), text: t("Manages their own workers, projects, attendance, payments and reports — and nothing of anyone else's.", "নিজের শ্রমিক, প্রকল্প, হাজিরা, পেমেন্ট ও রিপোর্ট সামলান — অন্য কারও কিছু নয়।") },
    { icon: HardHat, bg: "bg-grad-emerald", title: t("Worker", "শ্রমিক"), text: t("Signs in to see their own attendance, earnings, payments and remaining due.", "সাইন ইন করে নিজের হাজিরা, আয়, পেমেন্ট ও বাকি দেখেন।") },
  ];
  const faqs = [
    { q: t("How does a worker get a login?", "শ্রমিক কীভাবে লগইন পায়?"), a: t("The contractor creates a login ID and password on the worker's page and hands them over.", "ঠিকাদার শ্রমিকের পেজে লগইন আইডি ও পাসওয়ার্ড তৈরি করে দেন।") },
    { q: t("What happens to old work when a wage changes?", "মজুরি বদলালে পুরোনো কাজের কী হয়?"), a: t("Nothing. Each day keeps the rate that applied on that day.", "কিছুই না। প্রতিটি দিনে সেই দিনের রেটই থাকে।") },
    { q: t("Can a wrong payment be deleted?", "ভুল পেমেন্ট কি মোছা যায়?"), a: t("No. It is reversed, and both entries stay in the history.", "না। সেটি রিভার্স হয়, এবং দুটি এন্ট্রিই ইতিহাসে থাকে।") },
  ];
  const tints = ["bg-grad-brand", "bg-grad-cyan", "bg-grad-indigo", "bg-grad-emerald", "bg-grad-amber", "bg-grad-rose"];
  return (
    <SiteLayout>
      <section className="relative overflow-hidden bg-hero text-hero-foreground">
        <span aria-hidden="true" className="float-slow pointer-events-none absolute -left-24 -top-24 size-96 rounded-full bg-grad-cyan opacity-35 blur-3xl" />
        <span aria-hidden="true" className="float-slow pointer-events-none absolute -right-24 top-40 size-[28rem] rounded-full bg-grad-rose opacity-25 blur-3xl [animation-delay:-5s]" />
        <span aria-hidden="true" className="float-slow pointer-events-none absolute left-[46%] top-16 hidden size-14 rotate-12 rounded-2xl border border-hero-foreground/25 lg:block [animation-delay:-2s]" />
        <div className="relative mx-auto grid w-full max-w-6xl items-center gap-12 px-4 py-16 lg:grid-cols-[1.05fr_1fr] lg:py-28">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full border border-hero-foreground/25 bg-hero-foreground/10 px-3 py-1 text-xs font-medium backdrop-blur">
              <Sparkles className="size-3.5 text-amber" />
              {t("For contractors and their workers", "ঠিকাদার ও শ্রমিকদের জন্য")}
            </p>
            <h1 className="mt-6 text-4xl font-semibold leading-[1.1] sm:text-5xl lg:text-6xl">
              {t("Smart Work Management.", "স্মার্ট কাজের ব্যবস্থাপনা।")}
              <br />
              <span className="text-gradient">{t("Simple Hisab.", "সহজ হিসাব।")}</span>
            </h1>
            <p className="mt-6 max-w-xl text-base text-hero-foreground/80 sm:text-lg">
              {t(
                "HisabBook replaces the paper khata. Keep attendance, wages, advances and dues for every worker and every project — in Bengali or English.",
                "হিসাববুক কাগজের খাতার বদলে। প্রতিটি শ্রমিক ও প্রকল্পের হাজিরা, মজুরি, অগ্রিম ও বাকি রাখুন — বাংলা বা ইংরেজিতে।",
              )}
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild size="lg" className="h-12 px-8 text-base">
                <Link to="/auth" search={{ mode: "register" }}>
                  {t("Start free", "ফ্রি শুরু করুন")}<ArrowRight className="size-4" />
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline" className="h-12 border-hero-foreground/30 bg-hero-foreground/10 px-8 text-base text-hero-foreground backdrop-blur hover:bg-hero-foreground/20 hover:text-hero-foreground">
                <Link to="/features">{t("See features", "ফিচার দেখুন")}</Link>
              </Button>
            </div>
            <div className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-hero-foreground/75">
              <span className="inline-flex items-center gap-2"><ShieldCheck className="size-4 text-emerald" />{t("Each business's data stays private", "প্রতিটি ব্যবসার তথ্য আলাদা ও গোপন")}</span>
              <span className="inline-flex items-center gap-2"><Smartphone className="size-4 text-cyan" />{t("Phone, tablet and computer", "ফোন, ট্যাব ও কম্পিউটার")}</span>
            </div>
          </div>
          <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease: "easeOut" }} className="rounded-3xl border border-hero-foreground/20 bg-hero-foreground/10 p-3 shadow-glow backdrop-blur-xl">
            <div className="rounded-2xl bg-card p-4 text-card-foreground">
              <div className="flex items-center justify-between">
                <p className="font-display text-sm font-semibold">{t("Work register", "কাজের খাতা")}</p>
                <span className="rounded-full bg-accent px-2 py-0.5 text-[11px] font-medium text-accent-foreground">{t("Example", "উদাহরণ")}</span>
              </div>
              <div className="mt-3 grid grid-cols-3 gap-2 text-on-color">
                <div className="rounded-xl bg-grad-brand p-3"><p className="text-[11px] text-on-color/80">{t("Total", "মোট")}</p><p className="tabular font-display text-base font-semibold">₹43,125</p></div>
                <div className="rounded-xl bg-grad-emerald p-3"><p className="text-[11px] text-on-color/80">{t("Paid", "দেওয়া")}</p><p className="tabular font-display text-base font-semibold">₹27,325</p></div>
                <div className="rounded-xl bg-grad-rose p-3"><p className="text-[11px] text-on-color/80">{t("Due", "বাকি")}</p><p className="tabular font-display text-base font-semibold">₹15,800</p></div>
              </div>
              <div className="mt-3 overflow-hidden rounded-xl border text-sm">
                <div className="grid grid-cols-[1.6fr_.6fr_1fr_1fr] bg-accent px-3 py-2 text-xs font-medium text-accent-foreground">
                  <span>{t("Worker", "শ্রমিক")}</span><span>{t("Days", "দিন")}</span><span>{t("Total", "মোট")}</span><span>{t("Due", "বাকি")}</span>
                </div>
                {sample.map((r) => (
                  <div key={r.name} className="tabular grid grid-cols-[1.6fr_.6fr_1fr_1fr] border-t px-3 py-2.5 transition-colors hover:bg-accent/50">
                    <span className="truncate font-medium">{r.name}</span><span>{r.days}</span><span>{r.total}</span>
                    <span className={r.due === "₹0" ? "text-success" : "font-semibold text-destructive"}>{r.due}</span>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      <section className="mx-auto w-full max-w-6xl px-4 py-20">
        <h2 className="text-3xl font-semibold sm:text-4xl">{t("Everything a contractor needs", "ঠিকাদারের যা যা দরকার")}</h2>
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((f, i) => (
            <motion.div key={f.title} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "-60px" }} transition={{ duration: 0.4, delay: (i % 3) * 0.08 }} className="lift rounded-2xl border bg-card p-6 shadow-card">
              <span className={`grid size-12 place-items-center rounded-xl text-on-color ${tints[i % tints.length]}`}><f.icon className="size-6" /></span>
              <h3 className="mt-5 text-lg font-semibold">{f.title}</h3>
              <p className="mt-1.5 text-sm text-muted-foreground">{f.text}</p>
            </motion.div>
          ))}
        </div>
      </section>

      <section className="relative overflow-hidden bg-grad-navy text-hero-foreground">
        <span aria-hidden="true" className="pointer-events-none absolute right-0 top-0 size-96 rounded-full bg-grad-brand opacity-25 blur-3xl" />
        <div className="relative mx-auto w-full max-w-6xl px-4 py-20">
          <h2 className="text-3xl font-semibold sm:text-4xl">{t("One platform, three roles", "এক প্ল্যাটফর্ম, তিনটি ভূমিকা")}</h2>
          <p className="mt-3 max-w-2xl text-hero-foreground/75">{t("Each role has its own dashboard and sees only what it is allowed to see.", "প্রতিটি ভূমিকার নিজস্ব ড্যাশবোর্ড আছে এবং শুধু অনুমোদিত তথ্যই দেখে।")}</p>
          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {roles.map((r, i) => (
              <motion.div key={r.title} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "-60px" }} transition={{ duration: 0.4, delay: i * 0.1 }} className="rounded-2xl border border-hero-foreground/15 bg-hero-foreground/8 p-6 backdrop-blur">
                <span className={`grid size-12 place-items-center rounded-xl text-on-color shadow-glow ${r.bg}`}><r.icon className="size-6" /></span>
                <h3 className="mt-5 text-xl font-semibold">{r.title}</h3>
                <p className="mt-2 text-sm text-hero-foreground/75">{r.text}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto w-full max-w-6xl px-4 py-20">
        <h2 className="text-3xl font-semibold sm:text-4xl">{t("Simple plans", "সহজ প্ল্যান")}</h2>
        <p className="mt-3 text-muted-foreground">{t("Start on the Free plan and move up when your team grows.", "ফ্রি প্ল্যানে শুরু করুন, দল বড় হলে আপগ্রেড করুন।")}</p>
        <div className="mt-10"><PlanGrid /></div>
      </section>

      <section className="border-t bg-card">
        <div className="mx-auto w-full max-w-3xl px-4 py-20">
          <h2 className="text-3xl font-semibold sm:text-4xl">{t("Common questions", "সাধারণ প্রশ্ন")}</h2>
          <Accordion type="single" collapsible className="mt-6">
            {faqs.map((f, i) => (
              <AccordionItem key={f.q} value={`f${i}`}>
                <AccordionTrigger className="text-left text-base">{f.q}</AccordionTrigger>
                <AccordionContent className="text-muted-foreground">{f.a}</AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
          <Button asChild variant="outline" className="mt-6"><Link to="/faq">{t("All questions", "সব প্রশ্ন")}</Link></Button>
        </div>
      </section>

      <section className="mx-auto w-full max-w-6xl px-4 py-16">
        <div className="relative overflow-hidden rounded-3xl bg-grad-brand px-6 py-12 text-center text-on-color shadow-glow sm:px-12">
          <span aria-hidden="true" className="pointer-events-none absolute -left-10 -top-16 size-56 rounded-full bg-on-color/12" />
          <h2 className="relative text-3xl font-semibold">{t("Close the paper khata today", "আজই কাগজের খাতা বন্ধ করুন")}</h2>
          <p className="relative mx-auto mt-3 max-w-xl text-on-color/85">{t("Create your contractor account and add your first worker in a few minutes.", "ঠিকাদার অ্যাকাউন্ট খুলে কয়েক মিনিটে প্রথম শ্রমিক যোগ করুন।")}</p>
          <Button asChild size="lg" variant="outline" className="relative mt-6 h-12 border-transparent bg-card px-8 text-base text-primary hover:bg-card/90">
            <Link to="/auth" search={{ mode: "register" }}>{t("Start free", "ফ্রি শুরু করুন")}</Link>
          </Button>
        </div>
      </section>
    </SiteLayout>
  );
}
