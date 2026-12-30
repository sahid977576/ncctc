import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  View,
} from "react-native";

import { useApp } from "@/components/hisabbook/AppContext";
import {
  JellyButton,
  LiquidCard,
  LiquidScreen,
  LiquidSegmented,
  TopHeader,
} from "@/components/hisabbook/GlassWidgets";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { supabase } from "@/integrations/supabase/client";
import {
  getChallengeStatusApi,
  registerContractorApi,
  requestPasswordResetApi,
  resendLoginCodeApi,
  sendChallengeToEmailApi,
  startPasswordLoginApi,
  startPhoneLoginApi,
  verifyLoginCodeApi,
  type ChallengeDeliveryStatus,
  type CodeChannel,
  type StartError,
  type StartResult,
} from "@/lib/hisabbook";

type Mode = "signin" | "register" | "forgot";

interface Challenge {
  id: string;
  channel: CodeChannel;
  sentTo: string;
  canFallbackEmail: boolean;
}

const RESEND_WAIT = 45;
const FALLBACK_WAIT = 15;

export default function AuthScreen() {
  const { t, session, loading, refreshSession } = useApp();
  const [mode, setMode] = useState<Mode>("signin");
  const [who, setWho] = useState<"contractor" | "worker">("contractor");
  const [id, setId] = useState("");
  const [password, setPassword] = useState("");
  const [businessName, setBusinessName] = useState("");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [challenge, setChallenge] = useState<Challenge | null>(null);
  const [delivery, setDelivery] = useState<ChallengeDeliveryStatus | null>(null);
  const [code, setCode] = useState("");
  const [wait, setWait] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!loading && session?.home) {
      router.replace(session.home);
    }
  }, [loading, session]);

  useEffect(() => {
    if (!challenge) return;
    const timer = setInterval(() => {
      setWait((w) => (w > 0 ? w - 1 : 0));
      setElapsed((s) => s + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [challenge]);

  useEffect(() => {
    if (!challenge || challenge.channel !== "whatsapp") return;
    let cancelled = false;
    let polls = 0;

    async function poll() {
      if (!challenge || cancelled) return;
      try {
        const next = await getChallengeStatusApi(challenge.id);
        if (cancelled) return;
        setDelivery(next);
        if (next.status === "delivered" || next.status === "read" || next.status === "failed") {
          clearInterval(interval);
        }
      } catch {
        // Ignore transient network errors
      }
      polls += 1;
      if (polls >= 12) clearInterval(interval);
    }

    void poll();
    const interval = setInterval(() => void poll(), 4000);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [challenge]);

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

  function acceptChallenge(result: StartResult) {
    if (!result.ok) {
      if (result.error === "USE_PHONE") {
        setWho("worker");
        setPassword("");
      }
      Alert.alert(t("Sign in", "সাইন ইন"), startMessage(result.error));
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

  async function handleStartSignIn() {
    if (who === "worker") {
      if (!id.trim()) {
        Alert.alert(
          t("Missing number", "নম্বর নেই"),
          t("Enter your registered mobile number.", "আপনার নিবন্ধিত মোবাইল নম্বর দিন।"),
        );
        return;
      }
      setBusy(true);
      try {
        acceptChallenge(await startPhoneLoginApi(id.trim()));
      } catch {
        Alert.alert(
          t("Error", "ত্রুটি"),
          t(
            "Could not reach the server. Please try again.",
            "সার্ভারের সাথে সংযোগ হয়নি। আবার চেষ্টা করুন।",
          ),
        );
      } finally {
        setBusy(false);
      }
      return;
    }

    if (!id.trim() || !password) {
      Alert.alert(
        t("Missing details", "তথ্য অসম্পূর্ণ"),
        t("Enter your email and password.", "ইমেইল ও পাসওয়ার্ড দিন।"),
      );
      return;
    }
    setBusy(true);
    try {
      acceptChallenge(await startPasswordLoginApi(id.trim(), password));
    } catch {
      Alert.alert(
        t("Error", "ত্রুটি"),
        t(
          "Could not reach the server. Please try again.",
          "সার্ভারের সাথে সংযোগ হয়নি। আবার চেষ্টা করুন।",
        ),
      );
    } finally {
      setBusy(false);
    }
  }

  async function handleResend() {
    if (!challenge || wait > 0) return;
    setBusy(true);
    try {
      acceptChallenge(await resendLoginCodeApi(challenge.id));
    } catch {
      Alert.alert(
        t("Error", "ত্রুটি"),
        t(
          "Could not resend the code. Please try again.",
          "কোড আবার পাঠানো যায়নি। আবার চেষ্টা করুন।",
        ),
      );
    } finally {
      setBusy(false);
    }
  }

  async function handleFallbackEmail() {
    if (!challenge) return;
    setBusy(true);
    try {
      acceptChallenge(await sendChallengeToEmailApi(challenge.id));
    } catch {
      Alert.alert(
        t("Error", "ত্রুটি"),
        t(
          "Could not send the code by email. Please try again.",
          "ইমেইলে কোড পাঠানো যায়নি। আবার চেষ্টা করুন।",
        ),
      );
    } finally {
      setBusy(false);
    }
  }

  async function handleVerify() {
    const clean = code.replace(/\D/g, "").slice(0, 6);
    if (!challenge || clean.length !== 6) {
      Alert.alert(
        t("Enter 6-digit code", "৬ সংখ্যার কোড দিন"),
        t("Type the full 6-digit code you received.", "আপনার পাওয়া ৬ সংখ্যার কোড লিখুন।"),
      );
      return;
    }
    setBusy(true);
    try {
      const result = await verifyLoginCodeApi(challenge.id, clean);
      if (!result.ok) {
        setCode("");
        if (result.error === "WRONG") {
          Alert.alert(
            t("Wrong code", "ভুল কোড"),
            t("That code is not right. Check it and try again.", "কোডটি ঠিক নয়। দেখে আবার লিখুন।"),
          );
        } else if (result.error === "FAILED") {
          Alert.alert(
            t("Sign-in failed", "সাইন ইন ব্যর্থ"),
            t(
              "Sign-in could not be completed. Please try again.",
              "সাইন ইন সম্পূর্ণ হয়নি। আবার চেষ্টা করুন।",
            ),
          );
          setChallenge(null);
        } else {
          Alert.alert(
            result.error === "LOCKED"
              ? t("Too many wrong tries", "অনেকবার ভুল হয়েছে")
              : t("Code expired", "কোডের মেয়াদ শেষ"),
            t("Start again to get a new code.", "নতুন কোডের জন্য আবার শুরু করুন।"),
          );
          setChallenge(null);
        }
        return;
      }
      const { error } = await supabase.auth.setSession({
        access_token: result.accessToken,
        refresh_token: result.refreshToken,
      });
      if (error) throw error;
      const next = await refreshSession();
      if (next?.home) router.replace(next.home);
    } catch {
      Alert.alert(
        t("Error", "ত্রুটি"),
        t("Something went wrong. Please try again.", "কিছু ভুল হয়েছে। আবার চেষ্টা করুন।"),
      );
    } finally {
      setBusy(false);
    }
  }

  async function handleRegister() {
    if (!businessName.trim() || !fullName.trim() || !id.trim() || password.length < 8) {
      Alert.alert(
        t("Check details", "তথ্য যাচাই করুন"),
        t(
          "Fill business name, your name, email and a password of at least 8 characters.",
          "ব্যবসার নাম, আপনার নাম, ইমেইল ও কমপক্ষে ৮ অক্ষরের পাসওয়ার্ড দিন।",
        ),
      );
      return;
    }
    setBusy(true);
    try {
      const res = await registerContractorApi({
        email: id.trim(),
        password,
        fullName: fullName.trim(),
        businessName: businessName.trim(),
        phone: phone.trim(),
      });
      if (!res.ok) {
        Alert.alert(
          t("Registration failed", "নিবন্ধন ব্যর্থ"),
          res.error === "WEAK_PASSWORD"
            ? t("Choose a stronger password.", "আরও শক্তিশালী পাসওয়ার্ড দিন।")
            : t(
                "The account could not be created. Please try again.",
                "অ্যাকাউন্ট তৈরি করা যায়নি। আবার চেষ্টা করুন।",
              ),
        );
        return;
      }
      Alert.alert(
        t("Confirm your email", "ইমেইল নিশ্চিত করুন"),
        t(
          "Check your email and tap the confirmation button, then sign in.",
          "ইমেইলে পাঠানো বোতামে ক্লিক করে নিশ্চিত করুন, তারপর সাইন ইন করুন।",
        ),
      );
      setMode("signin");
      setPassword("");
    } catch {
      Alert.alert(
        t("Error", "ত্রুটি"),
        t(
          "Could not reach the server. Please try again.",
          "সার্ভারের সাথে সংযোগ হয়নি। আবার চেষ্টা করুন।",
        ),
      );
    } finally {
      setBusy(false);
    }
  }

  async function handleForgot() {
    if (!id.trim()) return;
    setBusy(true);
    try {
      await requestPasswordResetApi(id.trim());
      Alert.alert(
        t("Reset link sent", "রিসেট লিংক পাঠানো হয়েছে"),
        t(
          "If this email has an account, a reset link is on its way.",
          "এই ইমেইলে অ্যাকাউন্ট থাকলে রিসেট লিংক পাঠানো হয়েছে।",
        ),
      );
      setMode("signin");
    } catch {
      Alert.alert(
        t("Error", "ত্রুটি"),
        t("Please check the email and try again.", "ইমেইলটি দেখে আবার চেষ্টা করুন।"),
      );
    } finally {
      setBusy(false);
    }
  }

  if (loading) {
    return (
      <LiquidScreen>
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color="#0284c7" />
        </View>
      </LiquidScreen>
    );
  }

  const isWhatsApp = challenge?.channel === "whatsapp";
  const status = delivery?.status;
  const canFallback =
    Boolean(isWhatsApp) && Boolean(challenge?.canFallbackEmail || delivery?.canFallbackEmail);
  const fallbackReady = status === "failed" || elapsed >= FALLBACK_WAIT;

  return (
    <LiquidScreen>
      <TopHeader
        title="HisabBook"
        subtitle={t("Smart Work Management", "স্মার্ট কাজের ব্যবস্থাপনা")}
      />
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={{ flex: 1 }}
      >
        <ScrollView
          contentContainerStyle={{ padding: 20, gap: 18, paddingBottom: 40 }}
          keyboardShouldPersistTaps="handled"
        >
          <View className="items-center py-2">
            <LinearGradient
              colors={["#0284c7", "#06b6d4"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={{
                width: 68,
                height: 68,
                borderRadius: 22,
                alignItems: "center",
                justifyContent: "center",
                borderWidth: 1,
                borderColor: "rgba(255,255,255,0.45)",
              }}
            >
              <Text className="text-3xl font-bold" style={{ color: "#ffffff" }}>
                H
              </Text>
            </LinearGradient>
            <Text variant="title" className="mt-3 text-center">
              {challenge
                ? t("Enter verification code", "যাচাই কোড লিখুন")
                : mode === "signin"
                  ? t("Welcome back", "আবার স্বাগতম")
                  : mode === "register"
                    ? t("Create account", "অ্যাকাউন্ট তৈরি করুন")
                    : t("Reset password", "পাসওয়ার্ড রিসেট")}
            </Text>
            <Text variant="caption" className="mt-1 text-center">
              {t("Simple Hisab for contractors & workers.", "ঠিকাদার ও শ্রমিকদের সহজ হিসাব।")}
            </Text>
          </View>

          <LiquidCard className="gap-4">
            {challenge ? (
              <>
                <View className="gap-1.5 rounded-2xl bg-primary/10 px-4 py-3">
                  <Text className="text-sm leading-5">
                    {isWhatsApp
                      ? t(
                          "We sent a 6-digit code on WhatsApp to",
                          "আমরা হোয়াটসঅ্যাপে ৬ সংখ্যার কোড পাঠিয়েছি",
                        )
                      : t(
                          "We sent a 6-digit code by email to",
                          "আমরা ইমেইলে ৬ সংখ্যার কোড পাঠিয়েছি",
                        )}{" "}
                    <Text className="font-bold">{challenge.sentTo}</Text>.{" "}
                    {t("It works for 10 minutes.", "কোডটি ১০ মিনিট কাজ করবে।")}
                  </Text>
                  {isWhatsApp ? (
                    <Text
                      className={`text-xs ${
                        status === "failed"
                          ? "font-semibold text-destructive"
                          : status === "delivered" || status === "read"
                            ? "font-semibold text-primary"
                            : "text-muted-foreground"
                      }`}
                    >
                      {status === "failed"
                        ? delivery?.errorCode === "131042"
                          ? t(
                              "WhatsApp delivery paused (Meta #131042): No payment method is set on the WhatsApp Business account.",
                              "হোয়াটসঅ্যাপ ডেলিভারি বন্ধ (Meta #131042): WhatsApp Business অ্যাকাউন্টে পেমেন্ট মেথড যোগ করা নেই।",
                            )
                          : `${t("WhatsApp delivery failed", "হোয়াটসঅ্যাপে কোড পৌঁছায়নি")}${
                              delivery?.errorCode ? ` (Meta #${delivery.errorCode})` : ""
                            }${delivery?.errorMessage ? `: ${delivery.errorMessage}` : ""}`
                        : status === "delivered" || status === "read"
                          ? t("Delivered to WhatsApp ✓", "হোয়াটসঅ্যাপে পৌঁছে গেছে ✓")
                          : status === "sent"
                            ? t(
                                "Sent by Meta — waiting to reach your phone…",
                                "মেটা পাঠিয়েছে — ফোনে পৌঁছানোর অপেক্ষায়…",
                              )
                            : t(
                                "Accepted by Meta — waiting for WhatsApp delivery…",
                                "মেটা গ্রহণ করেছে — ডেলিভারির অপেক্ষায়…",
                              )}
                    </Text>
                  ) : null}
                </View>

                <Input
                  placeholder={t("6-digit code", "৬ সংখ্যার কোড")}
                  value={code}
                  onChangeText={(v) => setCode(v.replace(/\D/g, "").slice(0, 6))}
                  keyboardType="number-pad"
                  maxLength={6}
                  autoFocus
                />

                <JellyButton
                  label={
                    busy
                      ? t("Checking…", "যাচাই হচ্ছে…")
                      : t("Verify and sign in", "যাচাই করে সাইন ইন")
                  }
                  disabled={busy || code.length !== 6}
                  onPress={() => void handleVerify()}
                />

                {canFallback ? (
                  <JellyButton
                    variant="glass"
                    label={
                      fallbackReady
                        ? t("Send code to email instead", "ইমেইলে কোড পাঠান")
                        : `${t("Email option in", "ইমেইল অপশন")} ${FALLBACK_WAIT - elapsed}s`
                    }
                    disabled={busy || !fallbackReady}
                    onPress={() => void handleFallbackEmail()}
                  />
                ) : null}

                <View className="flex-row flex-wrap justify-between gap-2 pt-1">
                  <Pressable
                    onPress={() => {
                      setChallenge(null);
                      setDelivery(null);
                      setCode("");
                    }}
                  >
                    <Text className="text-xs font-semibold text-primary">
                      {t("Start again", "আবার শুরু করুন")}
                    </Text>
                  </Pressable>
                  <Pressable disabled={busy || wait > 0} onPress={() => void handleResend()}>
                    <Text
                      className={`text-xs font-semibold ${
                        wait > 0 ? "text-muted-foreground" : "text-primary"
                      }`}
                    >
                      {wait > 0
                        ? `${t("Send again in", "আবার পাঠান")} ${wait}s`
                        : t("Send code again", "কোড আবার পাঠান")}
                    </Text>
                  </Pressable>
                </View>
              </>
            ) : (
              <>
                {mode === "signin" ? (
                  <LiquidSegmented
                    value={who}
                    onChange={(next) => {
                      setWho(next);
                      setId("");
                      setPassword("");
                    }}
                    options={[
                      { id: "contractor", label: t("Contractor / Admin", "ঠিকাদার / অ্যাডমিন") },
                      { id: "worker", label: t("Worker / Staff", "শ্রমিক / স্টাফ") },
                    ]}
                  />
                ) : null}

                {mode === "register" ? (
                  <>
                    <Input
                      placeholder={t("Business name", "ব্যবসার নাম")}
                      value={businessName}
                      onChangeText={setBusinessName}
                    />
                    <Input
                      placeholder={t("Your name", "আপনার নাম")}
                      value={fullName}
                      onChangeText={setFullName}
                    />
                    <Input
                      placeholder={t("Mobile number", "মোবাইল নম্বর")}
                      value={phone}
                      onChangeText={setPhone}
                      keyboardType="phone-pad"
                    />
                  </>
                ) : null}

                <Input
                  placeholder={
                    mode === "signin" && who === "worker"
                      ? t("Registered mobile number", "নিবন্ধিত মোবাইল নম্বর")
                      : t("Email address", "ইমেইল")
                  }
                  value={id}
                  onChangeText={setId}
                  autoCapitalize="none"
                  keyboardType={
                    mode === "signin" && who === "worker" ? "phone-pad" : "email-address"
                  }
                />

                {mode === "signin" && who === "worker" ? (
                  <Text variant="caption">
                    {t(
                      "Use the number your contractor saved. We send a code on WhatsApp — no password needed.",
                      "ঠিকাদার যে নম্বর রেখেছেন সেটি দিন। হোয়াটসঅ্যাপে কোড যাবে — পাসওয়ার্ড লাগবে না।",
                    )}
                  </Text>
                ) : null}

                {mode !== "forgot" && !(mode === "signin" && who === "worker") ? (
                  <Input
                    placeholder={t("Password", "পাসওয়ার্ড")}
                    value={password}
                    onChangeText={setPassword}
                    secureTextEntry
                    autoCapitalize="none"
                  />
                ) : null}

                {mode === "signin" && who === "contractor" ? (
                  <Text variant="caption">
                    {t(
                      "Contractors get the code by email; admin gets it on WhatsApp.",
                      "ঠিকাদার ইমেইলে এবং অ্যাডমিন হোয়াটসঅ্যাপে কোড পাবেন।",
                    )}
                  </Text>
                ) : null}

                <JellyButton
                  label={
                    busy
                      ? t("Sending…", "পাঠানো হচ্ছে…")
                      : mode === "signin"
                        ? who === "worker"
                          ? t("Send code on WhatsApp", "হোয়াটসঅ্যাপে কোড পাঠান")
                          : t("Continue", "এগিয়ে যান")
                        : mode === "register"
                          ? t("Create contractor account", "ঠিকাদার অ্যাকাউন্ট তৈরি করুন")
                          : t("Send reset link", "রিসেট লিংক পাঠান")
                  }
                  disabled={busy}
                  onPress={() =>
                    void (mode === "signin"
                      ? handleStartSignIn()
                      : mode === "register"
                        ? handleRegister()
                        : handleForgot())
                  }
                />

                <View className="flex-row flex-wrap justify-between gap-2 pt-1">
                  {mode === "signin" ? (
                    who === "contractor" ? (
                      <>
                        <Pressable onPress={() => setMode("forgot")}>
                          <Text className="text-xs font-semibold text-primary">
                            {t("Forgot password?", "পাসওয়ার্ড ভুলে গেছেন?")}
                          </Text>
                        </Pressable>
                        <Pressable onPress={() => setMode("register")}>
                          <Text className="text-xs font-semibold text-primary">
                            {t("Create account", "অ্যাকাউন্ট তৈরি করুন")}
                          </Text>
                        </Pressable>
                      </>
                    ) : null
                  ) : (
                    <Pressable onPress={() => setMode("signin")}>
                      <Text className="text-xs font-semibold text-primary">
                        {t("Back to sign in", "সাইন ইনে ফিরুন")}
                      </Text>
                    </Pressable>
                  )}
                </View>
              </>
            )}
          </LiquidCard>
        </ScrollView>
      </KeyboardAvoidingView>
    </LiquidScreen>
  );
}
