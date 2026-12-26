import { useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { MailCheck } from "lucide-react";
import { motion } from "motion/react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { Field } from "@/components/app/ui";
import { Logo } from "@/components/Logo";
import { PrefsControls } from "@/components/PrefsControls";
import { Button } from "@/components/ui/button";
import { PasswordInput } from "@/components/PasswordInput";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useSession, workerLoginEmail } from "@/hooks/use-session";
import { supabase } from "@/integrations/supabase/client";
import { usePrefs } from "@/lib/prefs";
import { seo } from "@/lib/seo";

type Mode = "signin" | "register" | "forgot";

export const Route = createFileRoute("/auth")({
  validateSearch: (s: Record<string, unknown>): { mode?: "register" | "forgot" } => {
    const m = s["mode"];
    return m === "register" || m === "forgot" ? { mode: m } : {};
  },
  head: () =>
    seo(
      "Sign in",
      "Sign in to HisabBook as a contractor, worker or administrator, or create a contractor account.",
    ),
  component: AuthPage,
});

function AuthPage() {
  const { t } = usePrefs();
  const search = Route.useSearch();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { data: session } = useSession();
  const mode: Mode = search.mode ?? "signin";
  const [who, setWho] = useState<"contractor" | "worker">("contractor");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  function go(next: Mode) {
    setNotice(null);
    void navigate({ to: "/auth", search: next === "signin" ? {} : { mode: next }, replace: true });
  }

  async function onSignIn(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const id = String(fd.get("id") ?? "").trim();
    const password = String(fd.get("password") ?? "");
    setBusy(true);
    const res = await supabase.auth.signInWithPassword({
      email: who === "worker" ? workerLoginEmail(id) : id,
      password,
    });
    setBusy(false);
    if (res.error) {
      toast.error(
        res.error.message.toLowerCase().includes("confirm")
          ? t(
              "Please confirm your email first. Check your inbox.",
              "আগে আপনার ইমেইল নিশ্চিত করুন। ইনবক্স দেখুন।",
            )
          : t(
              "Wrong login details. Please check and try again.",
              "লগইন তথ্য ভুল। আবার চেষ্টা করুন।",
            ),
      );
      return;
    }
    qc.removeQueries({ queryKey: ["session"] });
    void navigate({ to: "/dashboard" });
  }

  async function onRegister(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const password = String(fd.get("password") ?? "");
    if (password.length < 8) {
      toast.error(
        t("Use a password of at least 8 characters.", "কমপক্ষে ৮ অক্ষরের পাসওয়ার্ড দিন।"),
      );
      return;
    }
    setBusy(true);
    const res = await supabase.auth.signUp({
      email: String(fd.get("email") ?? "").trim(),
      password,
      options: {
        emailRedirectTo: window.location.origin,
        data: {
          full_name: String(fd.get("full_name") ?? "")
            .trim()
            .slice(0, 120),
          business_name: String(fd.get("business_name") ?? "")
            .trim()
            .slice(0, 160),
          phone: String(fd.get("phone") ?? "")
            .trim()
            .slice(0, 30),
        },
      },
    });
    setBusy(false);
    if (res.error) {
      toast.error(res.error.message);
      return;
    }
    if (res.data.session) {
      qc.removeQueries({ queryKey: ["session"] });
      void navigate({ to: "/dashboard" });
      return;
    }
    setNotice(
      t(
        "Account created. Check your email and click the confirmation link, then sign in.",
        "অ্যাকাউন্ট তৈরি হয়েছে। ইমেইলে পাঠানো লিংকে ক্লিক করে নিশ্চিত করুন, তারপর সাইন ইন করুন।",
      ),
    );
  }

  async function onForgot(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    setBusy(true);
    const res = await supabase.auth.resetPasswordForEmail(String(fd.get("email") ?? "").trim(), {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    setBusy(false);
    if (res.error) {
      toast.error(res.error.message);
      return;
    }
    setNotice(
      t(
        "If this email has an account, a reset link is on its way.",
        "এই ইমেইলে অ্যাকাউন্ট থাকলে রিসেট লিংক পাঠানো হয়েছে।",
      ),
    );
  }

  return (
    <div className="aurora-bg relative min-h-screen overflow-hidden bg-hero text-hero-foreground">
      <span
        aria-hidden="true"
        className="blob-liquid pointer-events-none absolute -left-24 top-10 size-96 bg-cyan/40 blur-3xl"
      />
      <span
        aria-hidden="true"
        className="float-slow pointer-events-none absolute -right-20 bottom-0 size-[28rem] rounded-full bg-sky/35 blur-3xl [animation-delay:-4s]"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute left-[12%] top-[58%] hidden size-24 rotate-12 rounded-3xl border border-white/25 bg-white/10 backdrop-blur lg:block"
      />
      <span
        aria-hidden="true"
        className="float-slow pointer-events-none absolute right-[14%] top-[14%] hidden size-16 rounded-full border border-white/30 bg-white/12 backdrop-blur lg:block [animation-delay:-2s]"
      />
      <div className="relative mx-auto grid min-h-screen w-full max-w-6xl gap-8 px-4 py-6 lg:grid-cols-[1fr_1.05fr] lg:items-center lg:gap-16">
        <aside className="hidden lg:block">
          <Link to="/">
            <Logo onDark />
          </Link>
          <h2 className="mt-10 text-5xl font-semibold leading-tight">
            {t("Smart Work Management.", "স্মার্ট কাজের ব্যবস্থাপনা।")}
            <br />
            <span className="text-gradient">{t("Simple Hisab.", "সহজ হিসাব।")}</span>
          </h2>
          <p className="mt-5 max-w-md text-white/82">
            {t(
              "Attendance, wages, advances and dues for every worker — clear for the contractor and the worker.",
              "প্রতিটি শ্রমিকের হাজিরা, মজুরি, অগ্রিম ও বাকি — ঠিকাদার ও শ্রমিক দু'জনের কাছেই পরিষ্কার।",
            )}
          </p>
        </aside>
        <main className="flex flex-col">
          <div className="mb-6 flex items-center justify-between">
            <Link to="/" className="lg:invisible">
              <Logo onDark />
            </Link>
            <PrefsControls />
          </div>
          <motion.div
            initial={{ opacity: 0, y: 26, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ type: "spring", stiffness: 240, damping: 22 }}
            className="mx-auto w-full max-w-md rounded-[2rem] border border-white/35 bg-card/88 p-6 text-card-foreground shadow-[0_32px_70px_-24px_oklch(0.14_0.06_252/60%),inset_0_1.5px_0_oklch(1_0_0/75%)] backdrop-blur-2xl sm:p-8"
          >
            {session ? (
              <div className="text-center">
                <p className="text-sm text-muted-foreground">
                  {t("You are signed in as", "আপনি সাইন ইন আছেন")}
                </p>
                <p className="mt-1 font-medium">{session.worker?.login_id ?? session.email}</p>
                <Button asChild className="mt-4">
                  <Link to="/dashboard">{t("Go to dashboard", "ড্যাশবোর্ডে যান")}</Link>
                </Button>
              </div>
            ) : notice ? (
              <div className="text-center">
                <MailCheck className="mx-auto size-10 text-brand" />
                <p className="mt-4 text-sm">{notice}</p>
                <Button className="mt-4" variant="outline" onClick={() => go("signin")}>
                  {t("Back to sign in", "সাইন ইনে ফিরুন")}
                </Button>
              </div>
            ) : (
              <>
                <h1 className="text-2xl font-semibold">
                  {mode === "signin"
                    ? t("Sign in", "সাইন ইন")
                    : mode === "register"
                      ? t("Create contractor account", "ঠিকাদার অ্যাকাউন্ট তৈরি করুন")
                      : t("Reset password", "পাসওয়ার্ড রিসেট")}
                </h1>
                {mode === "signin" ? (
                  <form onSubmit={onSignIn} className="mt-6 grid gap-4">
                    <Tabs
                      value={who}
                      onValueChange={(v) => setWho(v === "worker" ? "worker" : "contractor")}
                    >
                      <TabsList className="grid w-full grid-cols-2">
                        <TabsTrigger value="contractor">
                          {t("Contractor / Admin", "ঠিকাদার / অ্যাডমিন")}
                        </TabsTrigger>
                        <TabsTrigger value="worker">{t("Worker", "শ্রমিক")}</TabsTrigger>
                      </TabsList>
                    </Tabs>
                    {who === "worker" ? (
                      <Field
                        label={t("Worker login ID", "শ্রমিক লগইন আইডি")}
                        htmlFor="id"
                        hint={t(
                          "Your contractor gives you this ID.",
                          "এই আইডি আপনার ঠিকাদার দেবেন।",
                        )}
                      >
                        <Input
                          id="id"
                          name="id"
                          required
                          autoComplete="username"
                          autoCapitalize="none"
                          key="worker"
                        />
                      </Field>
                    ) : (
                      <Field label={t("Email", "ইমেইল")} htmlFor="id">
                        <Input
                          id="id"
                          name="id"
                          type="email"
                          required
                          autoComplete="email"
                          key="email"
                        />
                      </Field>
                    )}
                    <Field label={t("Password", "পাসওয়ার্ড")} htmlFor="password">
                      <PasswordInput
                        id="password"
                        name="password"
                        required
                        autoComplete="current-password"
                      />
                    </Field>
                    <Button type="submit" disabled={busy}>
                      {busy ? t("Signing in…", "সাইন ইন হচ্ছে…") : t("Sign in", "সাইন ইন")}
                    </Button>
                    <div className="flex flex-wrap justify-between gap-2 text-sm">
                      <button
                        type="button"
                        className="text-brand hover:underline"
                        onClick={() => go("forgot")}
                      >
                        {t("Forgot password?", "পাসওয়ার্ড ভুলে গেছেন?")}
                      </button>
                      <button
                        type="button"
                        className="text-brand hover:underline"
                        onClick={() => go("register")}
                      >
                        {t("Create contractor account", "ঠিকাদার অ্যাকাউন্ট তৈরি করুন")}
                      </button>
                    </div>
                  </form>
                ) : mode === "register" ? (
                  <form onSubmit={onRegister} className="mt-6 grid gap-4">
                    <Field label={t("Business name", "ব্যবসার নাম")} htmlFor="business_name">
                      <Input
                        id="business_name"
                        name="business_name"
                        required
                        maxLength={160}
                        autoComplete="organization"
                      />
                    </Field>
                    <Field label={t("Your name", "আপনার নাম")} htmlFor="full_name">
                      <Input
                        id="full_name"
                        name="full_name"
                        required
                        maxLength={120}
                        autoComplete="name"
                      />
                    </Field>
                    <Field label={t("Mobile number", "মোবাইল নম্বর")} htmlFor="phone">
                      <Input id="phone" name="phone" type="tel" maxLength={30} autoComplete="tel" />
                    </Field>
                    <Field label={t("Email", "ইমেইল")} htmlFor="email">
                      <Input id="email" name="email" type="email" required autoComplete="email" />
                    </Field>
                    <Field
                      label={t("Password", "পাসওয়ার্ড")}
                      htmlFor="password"
                      hint={t("At least 8 characters.", "কমপক্ষে ৮ অক্ষর।")}
                    >
                      <PasswordInput
                        id="password"
                        name="password"
                        required
                        minLength={8}
                        autoComplete="new-password"
                      />
                    </Field>
                    <Button type="submit" disabled={busy}>
                      {busy
                        ? t("Creating…", "তৈরি হচ্ছে…")
                        : t("Create account", "অ্যাকাউন্ট তৈরি করুন")}
                    </Button>
                    <button
                      type="button"
                      className="text-sm text-brand hover:underline"
                      onClick={() => go("signin")}
                    >
                      {t("Already have an account? Sign in", "অ্যাকাউন্ট আছে? সাইন ইন করুন")}
                    </button>
                  </form>
                ) : (
                  <form onSubmit={onForgot} className="mt-6 grid gap-4">
                    <p className="text-sm text-muted-foreground">
                      {t(
                        "Enter your account email. Workers should ask their contractor for a new password.",
                        "আপনার অ্যাকাউন্টের ইমেইল দিন। শ্রমিকরা নতুন পাসওয়ার্ডের জন্য ঠিকাদারকে বলুন।",
                      )}
                    </p>
                    <Field label={t("Email", "ইমেইল")} htmlFor="email">
                      <Input id="email" name="email" type="email" required autoComplete="email" />
                    </Field>
                    <Button type="submit" disabled={busy}>
                      {busy
                        ? t("Sending…", "পাঠানো হচ্ছে…")
                        : t("Send reset link", "রিসেট লিংক পাঠান")}
                    </Button>
                    <button
                      type="button"
                      className="text-sm text-brand hover:underline"
                      onClick={() => go("signin")}
                    >
                      {t("Back to sign in", "সাইন ইনে ফিরুন")}
                    </button>
                  </form>
                )}
              </>
            )}
          </motion.div>
        </main>
      </div>
    </div>
  );
}
