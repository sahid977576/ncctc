import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight,
  BarChart3,
  Building2,
  CalendarCheck,
  HardHat,
  IndianRupee,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Table2,
  Users,
  Zap,
} from "lucide-react";
import { motion } from "motion/react";

import { PlanGrid } from "@/components/site/PlanGrid";
import { SiteLayout } from "@/components/site/SiteLayout";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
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
  { name: "Rahim Sheikh", bn: "রহিম শেখ", days: "24", total: "₹14,400", paid: "₹9,000", due: "₹5,400" },
  { name: "Sujon Mondal", bn: "সুজন মণ্ডল", days: "21.5", total: "₹11,825", paid: "₹11,825", due: "₹0" },
  { name: "Kartik Das", bn: "কার্তিক দাস", days: "26", total: "₹16,900", paid: "₹6,500", due: "₹10,400" },
];

function Index() {
  const { t } = usePrefs();
  const features = [
    {
      icon: Users,
      title: t("Workers in one place", "সব শ্রমিক এক জায়গায়"),
      text: t(
        "Worker ID, phone, daily wage, joining date and full work history.",
        "শ্রমিক আইডি, ফোন, দৈনিক মজুরি, যোগদানের তারিখ ও সম্পূর্ণ কাজের ইতিহাস।",
      ),
    },
    {
      icon: CalendarCheck,
      title: t("Fast attendance", "দ্রুত হাজিরা"),
      text: t(
        "Mark Present, Absent, Half Day or Overtime for a whole site in seconds.",
        "কয়েক সেকেন্ডে পুরো সাইটের উপস্থিত, অনুপস্থিত, হাফ ডে বা ওভারটাইম দিন।",
      ),
    },
    {
      icon: Table2,
      title: t("Work register", "কাজের খাতা"),
      text: t(
        "Days, rate, total, Leni, Gari Vara, home payments and due — calculated for you.",
        "দিন, রেট, মোট, লেনি, গাড়ি ভাড়া, বাড়িতে দেওয়া ও বাকি — নিজে থেকেই হিসাব।",
      ),
    },
    {
      icon: IndianRupee,
      title: t("Payments you can trust", "নির্ভরযোগ্য পেমেন্ট"),
      text: t(
        "Every payment has a transaction ID and balance. Mistakes are reversed, never erased.",
        "প্রতিটি পেমেন্টে ট্রানজ্যাকশন আইডি ও ব্যালেন্স। ভুল হলে রিভার্স হয়, মুছে যায় না।",
      ),
    },
    {
      icon: HardHat,
      title: t("Worker login", "শ্রমিকের লগইন"),
      text: t(
        "Workers see their own attendance, earnings, payments and dues — nothing else.",
        "শ্রমিক শুধু নিজের হাজিরা, আয়, পেমেন্ট ও বাকি দেখতে পারে।",
      ),
    },
    {
      icon: BarChart3,
      title: t("Reports & Excel", "রিপোর্ট ও এক্সেল"),
      text: t(
        "Worker-wise and project-wise statements you can print, import or export.",
        "শ্রমিক ও প্রকল্প অনুযায়ী বিবরণী, প্রিন্ট, ইমপোর্ট বা এক্সপোর্ট করুন।",
      ),
    },
  ];
  const roles = [
    {
      icon: ShieldCheck,
      bg: "bg-grad-indigo",
      title: t("Super Admin", "সুপার অ্যাডমিন"),
      text: t(
        "Runs the platform: contractor accounts, plans, support messages, audit logs and platform numbers.",
        "প্ল্যাটফর্ম চালান: ঠিকাদার অ্যাকাউন্ট, প্ল্যান, সাপোর্ট বার্তা, লগ ও প্ল্যাটফর্মের হিসাব।",
      ),
    },
    {
      icon: Building2,
      bg: "bg-grad-brand",
      title: t("Contractor", "ঠিকাদার"),
      text: t(
        "Manages workers, projects, team members, attendance, payments and reports — completely isolated.",
        "নিজের শ্রমিক, প্রকল্প, টিম, হাজিরা, পেমেন্ট ও রিপোর্ট সামলান — সম্পূর্ণ আলাদা ও নিরাপদ।",
      ),
    },
    {
      icon: HardHat,
      bg: "bg-grad-emerald",
      title: t("Worker", "শ্রমিক"),
      text: t(
        "Signs in to see attendance, earnings, payments, remaining due and request corrections.",
        "সাইন ইন করে নিজের হাজিরা, আয়, পেমেন্ট, বাকি দেখেন ও সংশোধনের অনুরোধ জানান।",
      ),
    },
  ];
  const faqs = [
    {
      q: t("How does a worker get a login?", "শ্রমিক কীভাবে লগইন পায়?"),
      a: t(
        "The contractor creates a login ID and password on the worker's page and hands them over.",
        "ঠিকাদার শ্রমিকের পেজে লগইন আইডি ও পাসওয়ার্ড তৈরি করে দেন।",
      ),
    },
    {
      q: t("What happens to old work when a wage changes?", "মজুরি বদলালে পুরোনো কাজের কী হয়?"),
      a: t(
        "Nothing. Each day keeps the rate that applied on that day.",
        "কিছুই না। প্রতিটি দিনে সেই দিনের রেটই থাকে।",
      ),
    },
    {
      q: t("Can a wrong payment be deleted?", "ভুল পেমেন্ট কি মোছা যায়?"),
      a: t(
        "No. It is reversed, and both entries stay in the history.",
        "না। সেটি রিভার্স হয়, এবং দুটি এন্ট্রিই ইতিহাসে থাকে।",
      ),
    },
  ];
  const tints = [
    "bg-grad-brand",
    "bg-grad-cyan",
    "bg-grad-indigo",
    "bg-grad-emerald",
    "bg-grad-amber",
    "bg-grad-rose",
  ];

  return (
    <SiteLayout>
      <section className="mx-auto mt-4 w-full max-w-6xl px-4">
        <div className="aurora-bg relative overflow-hidden rounded-[2.25rem] border border-white/30 bg-hero px-6 py-16 text-hero-foreground shadow-glow sm:px-10 lg:px-14 lg:py-24">
          <span
            aria-hidden="true"
            className="blob-liquid pointer-events-none absolute -left-24 -top-24 size-96 bg-cyan/40 blur-3xl"
          />
          <span
            aria-hidden="true"
            className="float-slow pointer-events-none absolute -right-24 top-32 size-[28rem] rounded-full bg-sky/35 blur-3xl [animation-delay:-5s]"
          />
          <span
            aria-hidden="true"
            className="float-slow pointer-events-none absolute left-[46%] top-14 hidden size-16 rotate-12 rounded-2xl border border-white/25 bg-white/10 backdrop-blur lg:block [animation-delay:-2s]"
          />
          <span
            aria-hidden="true"
            className="float-slow pointer-events-none absolute bottom-12 left-[42%] hidden size-10 rounded-full border border-white/30 bg-white/15 backdrop-blur lg:block [animation-delay:-6s]"
          />

          <div className="relative grid items-center gap-12 lg:grid-cols-[1.06fr_1fr]">
            <motion.div
              initial={{ opacity: 0.96, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ type: "spring", stiffness: 280, damping: 26 }}
            >
              <p className="inline-flex items-center gap-2 rounded-full border border-white/30 bg-white/14 px-3.5 py-1.5 text-xs font-semibold shadow-[inset_0_1px_0_oklch(1_0_0/50%)] backdrop-blur-xl">
                <Sparkles className="size-3.5 text-amber" />
                {t("For contractors and their workers", "ঠিকাদার ও শ্রমিকদের জন্য")}
              </p>
              <h1 className="mt-6 text-4xl font-semibold leading-[1.08] tracking-tight sm:text-5xl lg:text-6xl">
                {t("Smart Work Management.", "স্মার্ট কাজের ব্যবস্থাপনা।")}
                <br />
                <span className="text-gradient">{t("Simple Hisab.", "সহজ হিসাব।")}</span>
              </h1>
              <p className="mt-6 max-w-xl text-base text-white/85 sm:text-lg">
                {t(
                  "HisabBook replaces the paper khata with fluid, crystal-clear digital records. Track attendance, wages, advances and dues — in Bengali or English.",
                  "হিসাববুক কাগজের খাতার বদলে। প্রতিটি শ্রমিক ও প্রকল্পের হাজিরা, মজুরি, অগ্রিম ও বাকি রাখুন — বাংলা বা ইংরেজিতে।",
                )}
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Button
                  asChild
                  size="lg"
                  variant="secondary"
                  className="h-12 rounded-2xl border-white/40 bg-white px-8 text-base font-semibold text-primary shadow-[0_14px_34px_-12px_oklch(0.18_0.08_248/50%)] hover:bg-white/94"
                >
                  <Link to="/auth" search={{ mode: "register" }}>
                    {t("Start free", "ফ্রি শুরু করুন")}
                    <ArrowRight className="size-4" />
                  </Link>
                </Button>
                <Button
                  asChild
                  size="lg"
                  variant="glass"
                  className="h-12 rounded-2xl px-8 text-base"
                >
                  <Link to="/features">{t("See features", "ফিচার দেখুন")}</Link>
                </Button>
              </div>
              <div className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-white/82">
                <span className="inline-flex items-center gap-2">
                  <ShieldCheck className="size-4 text-emerald" />
                  {t("Private per business", "প্রতিটি ব্যবসার তথ্য গোপন")}
                </span>
                <span className="inline-flex items-center gap-2">
                  <Smartphone className="size-4 text-cyan" />
                  {t("Web & Android app", "ওয়েব ও অ্যান্ড্রয়েড অ্যাপ")}
                </span>
                <span className="inline-flex items-center gap-2">
                  <Zap className="size-4 text-amber" />
                  {t("Real-time dues", "তাৎক্ষণিক বাকি হিসাব")}
                </span>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0.96, y: 16, scale: 0.985 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              whileHover={{ y: -6, scale: 1.015, rotate: -0.4 }}
              transition={{ type: "spring", stiffness: 260, damping: 24 }}
              className="jelly rounded-[2rem] border border-white/35 bg-white/14 p-3 shadow-[0_32px_70px_-24px_oklch(0.14_0.06_252/65%),inset_0_1.5px_0_oklch(1_0_0/58%)] backdrop-blur-2xl"
            >
              <div className="rounded-[1.5rem] bg-card/92 p-5 text-card-foreground backdrop-blur-xl">
                <div className="flex items-center justify-between">
                  <p className="font-display text-sm font-semibold">
                    {t("Work register", "কাজের খাতা")}
                  </p>
                  <span className="rounded-full bg-accent px-2.5 py-0.5 text-[11px] font-semibold text-accent-foreground">
                    {t("Live preview", "উদাহরণ")}
                  </span>
                </div>
                <div className="mt-4 grid grid-cols-3 gap-2.5 text-on-color">
                  <div className="jelly rounded-2xl bg-grad-brand p-3 shadow-sm">
                    <p className="text-[11px] text-white/85">{t("Total", "মোট")}</p>
                    <p className="tabular font-display text-base font-semibold">₹43,125</p>
                  </div>
                  <div className="jelly rounded-2xl bg-grad-emerald p-3 shadow-sm">
                    <p className="text-[11px] text-white/85">{t("Paid", "দেওয়া")}</p>
                    <p className="tabular font-display text-base font-semibold">₹27,325</p>
                  </div>
                  <div className="jelly rounded-2xl bg-grad-rose p-3 shadow-sm">
                    <p className="text-[11px] text-white/85">{t("Due", "বাকি")}</p>
                    <p className="tabular font-display text-base font-semibold">₹15,800</p>
                  </div>
                </div>
                <div className="mt-4 overflow-hidden rounded-2xl border border-border/70 text-sm">
                  <div className="grid grid-cols-[1.6fr_.6fr_1fr_1fr] bg-accent/80 px-3 py-2 text-xs font-semibold text-accent-foreground">
                    <span>{t("Worker", "শ্রমিক")}</span>
                    <span>{t("Days", "দিন")}</span>
                    <span>{t("Total", "মোট")}</span>
                    <span>{t("Due", "বাকি")}</span>
                  </div>
                  {sample.map((r) => (
                    <div
                      key={r.name}
                      className="tabular grid grid-cols-[1.6fr_.6fr_1fr_1fr] border-t border-border/60 px-3 py-2.5 transition-colors hover:bg-accent/45"
                    >
                      <span className="truncate font-medium">{t(r.name, r.bn)}</span>
                      <span>{r.days}</span>
                      <span>{r.total}</span>
                      <span
                        className={
                          r.due === "₹0"
                            ? "font-semibold text-success"
                            : "font-semibold text-destructive"
                        }
                      >
                        {r.due}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      <section className="mx-auto w-full max-w-6xl px-4 py-20">
        <div className="max-w-2xl">
          <h2 className="text-3xl font-semibold sm:text-4xl">
            {t("Everything a contractor needs", "ঠিকাদারের যা যা দরকার")}
          </h2>
          <p className="mt-3 text-muted-foreground">
            {t(
              "Designed for speed on busy sites — tactile, clear and effortless on phone or desktop.",
              "ব্যস্ত সাইটে দ্রুত কাজের জন্য তৈরি — ফোন ও কম্পিউটারে পরিষ্কার ও সহজ।",
            )}
          </p>
        </div>
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((f, i) => (
            <motion.div
              key={f.title}
              initial={{ opacity: 0, y: 22 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-60px" }}
              transition={{ type: "spring", stiffness: 260, damping: 24, delay: (i % 3) * 0.06 }}
              className="jelly glass-surface rounded-3xl p-6"
            >
              <span
                className={`grid size-12 place-items-center rounded-2xl border border-white/30 text-on-color shadow-md ${tints[i % tints.length]}`}
              >
                <f.icon className="size-6" />
              </span>
              <h3 className="mt-5 text-lg font-semibold">{f.title}</h3>
              <p className="mt-1.5 text-sm text-muted-foreground">{f.text}</p>
            </motion.div>
          ))}
        </div>
      </section>

      <section className="mx-auto w-full max-w-6xl px-4">
        <div className="relative overflow-hidden rounded-[2.25rem] border border-white/15 bg-grad-navy px-6 py-16 text-hero-foreground shadow-glow sm:px-12">
          <span
            aria-hidden="true"
            className="blob-liquid pointer-events-none absolute -right-12 -top-20 size-96 bg-brand/30 blur-3xl"
          />
          <span
            aria-hidden="true"
            className="float-slow pointer-events-none absolute -bottom-24 left-12 size-80 rounded-full bg-cyan/20 blur-3xl"
          />
          <div className="relative">
            <h2 className="text-3xl font-semibold sm:text-4xl">
              {t("One platform, three roles", "এক প্ল্যাটফর্ম, তিনটি ভূমিকা")}
            </h2>
            <p className="mt-3 max-w-2xl text-white/75">
              {t(
                "Each role has its own dashboard and sees only what it is allowed to see.",
                "প্রতিটি ভূমিকার নিজস্ব ড্যাশবোর্ড আছে এবং শুধু অনুমোদিত তথ্যই দেখে।",
              )}
            </p>
            <div className="mt-10 grid gap-5 md:grid-cols-3">
              {roles.map((r, i) => (
                <motion.div
                  key={r.title}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: "-60px" }}
                  transition={{ type: "spring", stiffness: 250, damping: 24, delay: i * 0.08 }}
                  className="jelly rounded-3xl border border-white/18 bg-white/10 p-6 backdrop-blur-xl"
                >
                  <span
                    className={`grid size-12 place-items-center rounded-2xl border border-white/25 text-on-color shadow-glow ${r.bg}`}
                  >
                    <r.icon className="size-6" />
                  </span>
                  <h3 className="mt-5 text-xl font-semibold">{r.title}</h3>
                  <p className="mt-2 text-sm text-white/78">{r.text}</p>
                </motion.div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto w-full max-w-6xl px-4 py-20">
        <h2 className="text-3xl font-semibold sm:text-4xl">{t("Simple plans", "সহজ প্ল্যান")}</h2>
        <p className="mt-3 text-muted-foreground">
          {t(
            "Start on the Free plan and move up when your team grows.",
            "ফ্রি প্ল্যানে শুরু করুন, দল বড় হলে আপগ্রেড করুন।",
          )}
        </p>
        <div className="mt-10">
          <PlanGrid />
        </div>
      </section>

      <section className="mx-auto w-full max-w-3xl px-4 pb-8">
        <div className="glass-surface rounded-[2rem] p-6 sm:p-10">
          <h2 className="text-3xl font-semibold sm:text-4xl">
            {t("Common questions", "সাধারণ প্রশ্ন")}
          </h2>
          <Accordion type="single" collapsible className="mt-6">
            {faqs.map((f, i) => (
              <AccordionItem key={f.q} value={`f${i}`}>
                <AccordionTrigger className="text-left text-base">{f.q}</AccordionTrigger>
                <AccordionContent className="text-muted-foreground">{f.a}</AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
          <Button asChild variant="outline" className="mt-6 rounded-full">
            <Link to="/faq">{t("All questions", "সব প্রশ্ন")}</Link>
          </Button>
        </div>
      </section>

      <section className="mx-auto w-full max-w-6xl px-4 py-12">
        <div className="jelly aurora-bg relative overflow-hidden rounded-[2.25rem] border border-white/30 bg-grad-brand px-6 py-14 text-center text-on-color shadow-glow sm:px-12">
          <span
            aria-hidden="true"
            className="blob-liquid pointer-events-none absolute -left-10 -top-16 size-64 bg-white/18 blur-2xl"
          />
          <span
            aria-hidden="true"
            className="float-slow pointer-events-none absolute -bottom-16 right-6 size-60 rounded-full bg-cyan/35 blur-2xl"
          />
          <h2 className="relative text-3xl font-semibold sm:text-4xl">
            {t("Close the paper khata today", "আজই কাগজের খাতা বন্ধ করুন")}
          </h2>
          <p className="relative mx-auto mt-3 max-w-xl text-white/88">
            {t(
              "Create your contractor account and add your first worker in a few minutes.",
              "ঠিকাদার অ্যাকাউন্ট খুলে কয়েক মিনিটে প্রথম শ্রমিক যোগ করুন।",
            )}
          </p>
          <Button
            asChild
            size="lg"
            variant="secondary"
            className="relative mt-7 h-12 rounded-2xl border-transparent bg-white px-8 text-base font-semibold text-primary shadow-md hover:bg-white/94"
          >
            <Link to="/auth" search={{ mode: "register" }}>
              {t("Start free", "ফ্রি শুরু করুন")}
            </Link>
          </Button>
        </div>
      </section>
    </SiteLayout>
  );
}
