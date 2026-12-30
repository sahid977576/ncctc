import { useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Mail, MessageCircle } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";

import { Field } from "@/components/app/ui";
import { PasswordInput } from "@/components/PasswordInput";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { supabase } from "@/integrations/supabase/client";
import type { CodeChannel, StartError, StartResult } from "@/lib/login";
import { resendLoginCode, startPasswordLogin, startPhoneLogin, verifyLoginCode } from "@/lib/login.functions";
import { usePrefs } from "@/lib/prefs";

const RESEND_WAIT = 45;

interface Challenge {
  id: string;
  channel: CodeChannel;
  sentTo: string;
}

/** Sign-in in two steps: a password or a registered mobile number first, then the one-time code. */
export function SignInForm({ onForgot, onRegister }: { onForgot: () => void; onRegister: () => void }) {
  const { t } = usePrefs();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const startPassword = useServerFn(startPasswordLogin);
  const startPhone = useServerFn(startPhoneLogin);
  const resend = useServerFn(resendLoginCode);
  const verify = useServerFn(verifyLoginCode);
  const [who, setWho] = useState<"contractor" | "worker">("contractor");
  const [busy, setBusy] = useState(false);
  const [challenge, setChallenge] = useState<Challenge | null>(null);
  const [code, setCode] = useState("");
  const [wait, setWait] = useState(0);

  useEffect(() => {
    if (wait <= 0) return;
    const timer = window.setTimeout(() => setWait((w) => w - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [wait]);

  function startMessage(error: StartError): string {
    switch (error) {
      case "UNCONFIRMED":
        return t("Please confirm your email first. Check your inbox.", "আগে আপনার ইমেইল নিশ্চিত করুন। ইনবক্স দেখুন।");
      case "USE_PHONE":
        return t("Workers and staff sign in with their mobile number.", "শ্রমিক ও স্টাফ মোবাইল নম্বর দিয়ে সাইন ইন করেন।");
      case "NOT_FOUND":
        return t(
          "This mobile number is not registered. Ask your contractor to add it.",
          "এই মোবাইল নম্বর নিবন্ধিত নয়। আপনার ঠিকাদারকে নম্বরটি যোগ করতে বলুন।",
        );
      case "TOO_SOON":
        return t("A code was just sent. Wait a moment before asking again.", "এইমাত্র কোড পাঠানো হয়েছে। একটু অপেক্ষা করুন।");
      case "TOO_MANY":
        return t("Too many codes requested. Try again in an hour.", "অনেকবার কোড চাওয়া হয়েছে। এক ঘণ্টা পরে চেষ্টা করুন।");
      case "SEND_FAILED":
        return t("The code could not be sent. Please try again.", "কোড পাঠানো যায়নি। আবার চেষ্টা করুন।");
      case "INVALID":
        return t("Wrong login details. Please check and try again.", "লগইন তথ্য ভুল। আবার চেষ্টা করুন।");
    }
  }

  function accept(result: StartResult) {
    if (!result.ok) {
      if (result.error === "USE_PHONE") setWho("worker");
      toast.error(startMessage(result.error));
      return;
    }
    setChallenge({ id: result.challengeId, channel: result.channel, sentTo: result.sentTo });
    setCode("");
    setWait(RESEND_WAIT);
  }

  async function run(action: () => Promise<StartResult>) {
    setBusy(true);
    try {
      accept(await action());
    } catch {
      toast.error(t("Something went wrong. Please try again.", "কিছু একটা সমস্যা হয়েছে। আবার চেষ্টা করুন।"));
    } finally {
      setBusy(false);
    }
  }

  function onStart(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const id = String(fd.get("id") ?? "").trim();
    if (who === "worker") void run(() => startPhone({ data: { phone: id } }));
    else void run(() => startPassword({ data: { email: id, password: String(fd.get("password") ?? "") } }));
  }

  async function onVerify(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!challenge || code.length !== 6) return;
    setBusy(true);
    try {
      const result = await verify({ data: { challengeId: challenge.id, code } });
      if (!result.ok) {
        setCode("");
        if (result.error === "WRONG") {
          toast.error(t("That code is not right. Check it and try again.", "কোডটি ঠিক নয়। দেখে আবার লিখুন।"));
        } else if (result.error === "FAILED") {
          toast.error(t("Sign-in could not be completed. Please try again.", "সাইন ইন সম্পূর্ণ হয়নি। আবার চেষ্টা করুন।"));
          setChallenge(null);
        } else {
          toast.error(
            result.error === "LOCKED"
              ? t("Too many wrong tries. Start again to get a new code.", "অনেকবার ভুল হয়েছে। নতুন কোডের জন্য আবার শুরু করুন।")
              : t("This code has expired. Start again to get a new one.", "কোডের মেয়াদ শেষ। নতুন কোডের জন্য আবার শুরু করুন।"),
          );
          setChallenge(null);
        }
        return;
      }
      const session = await supabase.auth.setSession({ access_token: result.accessToken, refresh_token: result.refreshToken });
      if (session.error) throw session.error;
      qc.removeQueries({ queryKey: ["session"] });
      qc.removeQueries({ queryKey: ["session-verified"] });
      void navigate({ to: "/dashboard" });
    } catch {
      toast.error(t("Something went wrong. Please try again.", "কিছু একটা সমস্যা হয়েছে। আবার চেষ্টা করুন।"));
    } finally {
      setBusy(false);
    }
  }

  if (challenge) {
    const Icon = challenge.channel === "whatsapp" ? MessageCircle : Mail;
    return (
      <form onSubmit={onVerify} className="mt-6 grid gap-5">
        <div className="flex items-start gap-3 rounded-2xl border bg-muted/50 p-4 text-sm">
          <Icon className="mt-0.5 size-5 shrink-0 text-brand" />
          <p className="min-w-0">
            {challenge.channel === "whatsapp"
              ? t("We sent a 6-digit code on WhatsApp to", "আমরা হোয়াটসঅ্যাপে ৬ সংখ্যার কোড পাঠিয়েছি")
              : t("We sent a 6-digit code by email to", "আমরা ইমেইলে ৬ সংখ্যার কোড পাঠিয়েছি")}{" "}
            <span className="font-semibold">{challenge.sentTo}</span>.{" "}
            {t("It works for 10 minutes.", "কোডটি ১০ মিনিট কাজ করবে।")}
          </p>
        </div>
        <div className="grid justify-center gap-2">
          <label htmlFor="login-code" className="text-center text-sm font-medium">
            {t("Sign-in code", "সাইন-ইন কোড")}
          </label>
          <InputOTP id="login-code" maxLength={6} value={code} onChange={setCode} autoFocus inputMode="numeric" autoComplete="one-time-code">
            <InputOTPGroup>
              {[0, 1, 2, 3, 4, 5].map((i) => (
                <InputOTPSlot key={i} index={i} className="size-11 text-lg" />
              ))}
            </InputOTPGroup>
          </InputOTP>
        </div>
        <Button type="submit" disabled={busy || code.length !== 6}>
          {busy ? t("Checking…", "যাচাই হচ্ছে…") : t("Verify and sign in", "যাচাই করে সাইন ইন")}
        </Button>
        <div className="flex flex-wrap justify-between gap-2 text-sm">
          <button type="button" className="text-brand hover:underline" onClick={() => setChallenge(null)}>
            {t("Start again", "আবার শুরু করুন")}
          </button>
          <button
            type="button"
            className="text-brand hover:underline disabled:text-muted-foreground disabled:no-underline"
            disabled={busy || wait > 0}
            onClick={() => void run(() => resend({ data: { challengeId: challenge.id } }))}
          >
            {wait > 0 ? `${t("Send again in", "আবার পাঠান")} ${wait}s` : t("Send the code again", "কোড আবার পাঠান")}
          </button>
        </div>
      </form>
    );
  }

  return (
    <form onSubmit={onStart} className="mt-6 grid gap-4">
      <Tabs value={who} onValueChange={(v) => setWho(v === "worker" ? "worker" : "contractor")}>
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="contractor">{t("Contractor / Admin", "ঠিকাদার / অ্যাডমিন")}</TabsTrigger>
          <TabsTrigger value="worker">{t("Worker / Staff", "শ্রমিক / স্টাফ")}</TabsTrigger>
        </TabsList>
      </Tabs>
      {who === "worker" ? (
        <Field
          label={t("Mobile number", "মোবাইল নম্বর")}
          htmlFor="id"
          hint={t(
            "Use the number your contractor saved. We send a code on WhatsApp — no password needed.",
            "ঠিকাদার যে নম্বর রেখেছেন সেটি দিন। হোয়াটসঅ্যাপে কোড যাবে — পাসওয়ার্ড লাগবে না।",
          )}
        >
          <Input id="id" name="id" type="tel" required inputMode="tel" autoComplete="tel" maxLength={30} key="phone" />
        </Field>
      ) : (
        <>
          <Field label={t("Email", "ইমেইল")} htmlFor="id">
            <Input id="id" name="id" type="email" required autoComplete="email" key="email" />
          </Field>
          <Field
            label={t("Password", "পাসওয়ার্ড")}
            htmlFor="password"
            hint={t("After the password we send a one-time code.", "পাসওয়ার্ডের পরে একটি এককালীন কোড পাঠানো হবে।")}
          >
            <PasswordInput id="password" name="password" required autoComplete="current-password" />
          </Field>
        </>
      )}
      <Button type="submit" disabled={busy}>
        {busy
          ? t("Sending code…", "কোড পাঠানো হচ্ছে…")
          : who === "worker"
            ? t("Send code on WhatsApp", "হোয়াটসঅ্যাপে কোড পাঠান")
            : t("Continue", "এগিয়ে যান")}
      </Button>
      {who === "contractor" ? (
        <div className="flex flex-wrap justify-between gap-2 text-sm">
          <button type="button" className="text-brand hover:underline" onClick={onForgot}>
            {t("Forgot password?", "পাসওয়ার্ড ভুলে গেছেন?")}
          </button>
          <button type="button" className="text-brand hover:underline" onClick={onRegister}>
            {t("Create contractor account", "ঠিকাদার অ্যাকাউন্ট তৈরি করুন")}
          </button>
        </div>
      ) : null}
    </form>
  );
}
