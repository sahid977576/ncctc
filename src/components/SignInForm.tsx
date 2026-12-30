import { useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { AlertTriangle, CheckCircle2, Clock, Mail, MessageCircle } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";

import { Field } from "@/components/app/ui";
import { PasswordInput } from "@/components/PasswordInput";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { supabase } from "@/integrations/supabase/client";
import type { ChallengeDeliveryStatus, CodeChannel, StartError, StartResult } from "@/lib/login";
import {
  getChallengeDeliveryStatus,
  resendLoginCode,
  sendChallengeToEmail,
  startPasswordLogin,
  startPhoneLogin,
  verifyLoginCode,
} from "@/lib/login.functions";
import { usePrefs } from "@/lib/prefs";

const RESEND_WAIT = 45;
const FALLBACK_WAIT = 15;

interface Challenge {
  id: string;
  channel: CodeChannel;
  sentTo: string;
  canFallbackEmail: boolean;
}

/** Sign-in in two steps: a password or a registered mobile number first, then the one-time code. */
export function SignInForm({
  onForgot,
  onRegister,
}: {
  onForgot: () => void;
  onRegister: () => void;
}) {
  const { t } = usePrefs();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const startPassword = useServerFn(startPasswordLogin);
  const startPhone = useServerFn(startPhoneLogin);
  const resend = useServerFn(resendLoginCode);
  const checkStatus = useServerFn(getChallengeDeliveryStatus);
  const fallbackToEmail = useServerFn(sendChallengeToEmail);
  const verify = useServerFn(verifyLoginCode);
  const [who, setWho] = useState<"contractor" | "worker">("contractor");
  const [busy, setBusy] = useState(false);
  const [challenge, setChallenge] = useState<Challenge | null>(null);
  const [delivery, setDelivery] = useState<ChallengeDeliveryStatus | null>(null);
  const [code, setCode] = useState("");
  const [wait, setWait] = useState(0);
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    if (!challenge) return;
    const timer = window.setInterval(() => {
      setWait((w) => (w > 0 ? w - 1 : 0));
      setElapsed((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [challenge]);

  // Poll WhatsApp delivery status so users immediately see Meta acceptance, delivery, or exact failure code.
  useEffect(() => {
    if (!challenge || challenge.channel !== "whatsapp") return;
    let cancelled = false;
    let polls = 0;

    async function poll() {
      if (!challenge || cancelled) return;
      try {
        const next = await checkStatus({ data: { challengeId: challenge.id } });
        if (cancelled) return;
        setDelivery(next);
        if (next.status === "delivered" || next.status === "read" || next.status === "failed") {
          window.clearInterval(interval);
        }
      } catch {
        // Ignore transient polling failures
      }
      polls += 1;
      if (polls >= 12) window.clearInterval(interval);
    }

    void poll();
    const interval = window.setInterval(() => void poll(), 4000);
    return () => {
      cancelled = true;
      window.clearInterval(interval);
    };
  }, [challenge, checkStatus]);

  function startMessage(error: StartError): string {
    switch (error) {
      case "UNCONFIRMED":
        return t(
          "Please confirm your email first. Check your inbox.",
          "আগে আপনার ইমেইল নিশ্চিত করুন। ইনবক্স দেখুন।",
        );
      case "USE_PHONE":
        return t(
          "Workers and staff sign in with their mobile number.",
          "শ্রমিক ও স্টাফ মোবাইল নম্বর দিয়ে সাইন ইন করেন।",
        );
      case "NOT_FOUND":
        return t(
          "This mobile number is not registered. Ask your contractor to add it.",
          "এই মোবাইল নম্বর নিবন্ধিত নয়। আপনার ঠিকাদারকে নম্বরটি যোগ করতে বলুন।",
        );
      case "TOO_SOON":
        return t(
          "A code was just sent. Wait a moment before asking again.",
          "এইমাত্র কোড পাঠানো হয়েছে। একটু অপেক্ষা করুন।",
        );
      case "TOO_MANY":
        return t(
          "Too many codes requested. Try again in an hour.",
          "অনেকবার কোড চাওয়া হয়েছে। এক ঘণ্টা পরে চেষ্টা করুন।",
        );
      case "SEND_FAILED":
        return t(
          "The code could not be sent. Please try again.",
          "কোড পাঠানো যায়নি। আবার চেষ্টা করুন।",
        );
      case "INVALID":
        return t(
          "Wrong login details. Please check and try again.",
          "লগইন তথ্য ভুল। আবার চেষ্টা করুন।",
        );
    }
  }

  function accept(result: StartResult) {
    if (!result.ok) {
      if (result.error === "USE_PHONE") setWho("worker");
      toast.error(startMessage(result.error));
      return;
    }
    setChallenge({
      id: result.challengeId,
      channel: result.channel,
      sentTo: result.sentTo,
      canFallbackEmail: Boolean(result.canFallbackEmail),
    });
    setDelivery(null);
    setCode("");
    setWait(RESEND_WAIT);
    setElapsed(0);
  }

  async function run(action: () => Promise<StartResult>) {
    setBusy(true);
    try {
      accept(await action());
    } catch {
      toast.error(
        t("Something went wrong. Please try again.", "কিছু একটা সমস্যা হয়েছে। আবার চেষ্টা করুন।"),
      );
    } finally {
      setBusy(false);
    }
  }

  function onStart(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const id = String(fd.get("id") ?? "").trim();
    if (who === "worker") void run(() => startPhone({ data: { phone: id } }));
    else
      void run(() =>
        startPassword({ data: { email: id, password: String(fd.get("password") ?? "") } }),
      );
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
          toast.error(
            t("That code is not right. Check it and try again.", "কোডটি ঠিক নয়। দেখে আবার লিখুন।"),
          );
        } else if (result.error === "FAILED") {
          toast.error(
            t(
              "Sign-in could not be completed. Please try again.",
              "সাইন ইন সম্পূর্ণ হয়নি। আবার চেষ্টা করুন।",
            ),
          );
          setChallenge(null);
        } else {
          toast.error(
            result.error === "LOCKED"
              ? t(
                  "Too many wrong tries. Start again to get a new code.",
                  "অনেকবার ভুল হয়েছে। নতুন কোডের জন্য আবার শুরু করুন।",
                )
              : t(
                  "This code has expired. Start again to get a new one.",
                  "কোডের মেয়াদ শেষ। নতুন কোডের জন্য আবার শুরু করুন।",
                ),
          );
          setChallenge(null);
        }
        return;
      }
      const session = await supabase.auth.setSession({
        access_token: result.accessToken,
        refresh_token: result.refreshToken,
      });
      if (session.error) throw session.error;
      qc.removeQueries({ queryKey: ["session"] });
      qc.removeQueries({ queryKey: ["session-verified"] });
      void navigate({ to: "/dashboard" });
    } catch {
      toast.error(
        t("Something went wrong. Please try again.", "কিছু একটা সমস্যা হয়েছে। আবার চেষ্টা করুন।"),
      );
    } finally {
      setBusy(false);
    }
  }

  if (challenge) {
    const Icon = challenge.channel === "whatsapp" ? MessageCircle : Mail;
    const isWhatsApp = challenge.channel === "whatsapp";
    const status = delivery?.status;
    const canFallback = isWhatsApp && (challenge.canFallbackEmail || delivery?.canFallbackEmail);
    const fallbackReady = status === "failed" || elapsed >= FALLBACK_WAIT;

    return (
      <form onSubmit={onVerify} className="mt-6 grid gap-5">
        <div className="flex items-start gap-3 rounded-2xl border bg-muted/50 p-4 text-sm">
          <Icon className="mt-0.5 size-5 shrink-0 text-brand" />
          <div className="min-w-0 space-y-1.5">
            <p>
              {isWhatsApp
                ? t(
                    "We sent a 6-digit code on WhatsApp to",
                    "আমরা হোয়াটসঅ্যাপে ৬ সংখ্যার কোড পাঠিয়েছি",
                  )
                : t(
                    "We sent a 6-digit code by email to",
                    "আমরা ইমেইলে ৬ সংখ্যার কোড পাঠিয়েছি",
                  )}{" "}
              <span className="font-semibold">{challenge.sentTo}</span>.{" "}
              {t("It works for 10 minutes.", "কোডটি ১০ মিনিট কাজ করবে।")}
            </p>
            {isWhatsApp ? (
              <div
                className={`flex items-start gap-1.5 text-xs ${
                  status === "failed"
                    ? "text-destructive"
                    : status === "delivered" || status === "read"
                      ? "text-success"
                      : "text-muted-foreground"
                }`}
              >
                {status === "failed" ? (
                  <AlertTriangle className="mt-0.5 size-3.5 shrink-0" />
                ) : status === "delivered" || status === "read" ? (
                  <CheckCircle2 className="mt-0.5 size-3.5 shrink-0" />
                ) : (
                  <Clock className="mt-0.5 size-3.5 shrink-0" />
                )}
                <span className="min-w-0 flex-1 break-words [overflow-wrap:anywhere]">
                  {status === "failed"
                    ? delivery?.errorCode === "131042"
                      ? t(
                          "WhatsApp delivery paused (Meta #131042): No payment method is set on the WhatsApp Business account. Use email fallback or add billing in Meta Business Suite.",
                          "হোয়াটসঅ্যাপ ডেলিভারি বন্ধ (Meta #131042): WhatsApp Business অ্যাকাউন্টে পেমেন্ট মেথড যোগ করা নেই। ইমেইল কোড ব্যবহার করুন বা Meta Billing-এ পেমেন্ট যোগ করুন।",
                        )
                      : `${t("WhatsApp delivery failed", "হোয়াটসঅ্যাপে কোড পৌঁছায়নি")}${
                          delivery?.errorCode ? ` (Meta #${delivery.errorCode})` : ""
                        }${delivery?.errorMessage ? `: ${delivery.errorMessage}` : ""}`
                    : status === "delivered" || status === "read"
                      ? t("Delivered to WhatsApp.", "হোয়াটসঅ্যাপে পৌঁছে গেছে।")
                      : status === "sent"
                        ? t(
                            "Sent by Meta — waiting to reach your phone…",
                            "মেটা পাঠিয়েছে — ফোনে পৌঁছানোর অপেক্ষায়…",
                          )
                        : t(
                            "Accepted by Meta — waiting for WhatsApp delivery…",
                            "মেটা গ্রহণ করেছে — ডেলিভারির অপেক্ষায়…",
                          )}
                </span>
              </div>
            ) : null}
          </div>
        </div>
        <div className="grid justify-center gap-2">
          <label htmlFor="login-code" className="text-center text-sm font-medium">
            {t("Sign-in code", "সাইন-ইন কোড")}
          </label>
          <InputOTP
            id="login-code"
            maxLength={6}
            value={code}
            onChange={setCode}
            autoFocus
            inputMode="numeric"
            autoComplete="one-time-code"
          >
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
        {canFallback ? (
          <Button
            type="button"
            variant="outline"
            disabled={busy || !fallbackReady}
            onClick={() => void run(() => fallbackToEmail({ data: { challengeId: challenge.id } }))}
          >
            <Mail className="size-4" />
            {fallbackReady
              ? t(
                  "Didn't get WhatsApp code? Send to email",
                  "হোয়াটসঅ্যাপে পাননি? ইমেইলে কোড পাঠান",
                )
              : `${t("Send to email available in", "ইমেইলে পাঠাতে পারবেন")} ${FALLBACK_WAIT - elapsed}s`}
          </Button>
        ) : null}
        <div className="flex flex-wrap justify-between gap-2 text-sm">
          <button
            type="button"
            className="text-brand hover:underline"
            onClick={() => {
              setChallenge(null);
              setDelivery(null);
            }}
          >
            {t("Start again", "আবার শুরু করুন")}
          </button>
          <button
            type="button"
            className="text-brand hover:underline disabled:text-muted-foreground disabled:no-underline"
            disabled={busy || wait > 0}
            onClick={() => void run(() => resend({ data: { challengeId: challenge.id } }))}
          >
            {wait > 0
              ? `${t("Send again in", "আবার পাঠান")} ${wait}s`
              : t("Send the code again", "কোড আবার পাঠান")}
          </button>
        </div>
      </form>
    );
  }

  return (
    <form onSubmit={onStart} className="mt-6 grid gap-4">
      <Tabs value={who} onValueChange={(v) => setWho(v === "worker" ? "worker" : "contractor")}>
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="contractor">
            {t("Contractor / Admin", "ঠিকাদার / অ্যাডমিন")}
          </TabsTrigger>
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
          <Input
            id="id"
            name="id"
            type="tel"
            required
            inputMode="tel"
            autoComplete="tel"
            maxLength={30}
            key="phone"
          />
        </Field>
      ) : (
        <>
          <Field label={t("Email", "ইমেইল")} htmlFor="id">
            <Input id="id" name="id" type="email" required autoComplete="email" key="email" />
          </Field>
          <Field
            label={t("Password", "পাসওয়ার্ড")}
            htmlFor="password"
            hint={t(
              "After the password we send a one-time code.",
              "পাসওয়ার্ডের পরে একটি এককালীন কোড পাঠানো হবে।",
            )}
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
