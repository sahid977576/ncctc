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
  TopHeader,
} from "@/components/hisabbook/GlassWidgets";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { supabase } from "@/integrations/supabase/client";
import { workerLoginEmail } from "@/lib/hisabbook";

type Mode = "signin" | "register" | "forgot";

export default function AuthScreen() {
  const { t, session, loading, refreshSession } = useApp();
  const [mode, setMode] = useState<Mode>("signin");
  const [who, setWho] = useState<"contractor" | "worker">("contractor");
  const [id, setId] = useState("");
  const [password, setPassword] = useState("");
  const [businessName, setBusinessName] = useState("");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!loading && session?.home) {
      router.replace(session.home);
    }
  }, [loading, session]);

  async function handleSignIn() {
    if (!id.trim() || !password) {
      Alert.alert(
        t("Missing details", "তথ্য অসম্পূর্ণ"),
        t("Enter your login ID and password.", "লগইন আইডি ও পাসওয়ার্ড দিন।"),
      );
      return;
    }
    setBusy(true);
    const email = who === "worker" ? workerLoginEmail(id) : id.trim();
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      setBusy(false);
      Alert.alert(
        t("Sign in failed", "সাইন ইন ব্যর্থ"),
        t("Wrong login details. Please try again.", "লগইন তথ্য ভুল। আবার চেষ্টা করুন।"),
      );
      return;
    }
    const next = await refreshSession();
    setBusy(false);
    if (next?.home) router.replace(next.home);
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
    const { data, error } = await supabase.auth.signUp({
      email: id.trim(),
      password,
      options: {
        data: {
          full_name: fullName.trim(),
          business_name: businessName.trim(),
          phone: phone.trim(),
        },
      },
    });
    setBusy(false);
    if (error) {
      Alert.alert(t("Registration failed", "নিবন্ধন ব্যর্থ"), error.message);
      return;
    }
    if (data.session) {
      const next = await refreshSession();
      if (next?.home) router.replace(next.home);
    } else {
      Alert.alert(
        t("Confirm your email", "ইমেইল নিশ্চিত করুন"),
        t(
          "Check your inbox and tap the confirmation link, then sign in.",
          "ইনবক্সে পাঠানো লিংকে ক্লিক করে সাইন ইন করুন।",
        ),
      );
      setMode("signin");
    }
  }

  async function handleForgot() {
    if (!id.trim()) return;
    setBusy(true);
    const { error } = await supabase.auth.resetPasswordForEmail(id.trim());
    setBusy(false);
    if (error) Alert.alert(t("Error", "ত্রুটি"), error.message);
    else {
      Alert.alert(
        t("Reset link sent", "রিসেট লিংক পাঠানো হয়েছে"),
        t(
          "Check your email for password reset instructions.",
          "পাসওয়ার্ড রিসেটের জন্য ইমেইল দেখুন।",
        ),
      );
      setMode("signin");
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
              {mode === "signin"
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
            {mode === "signin" ? (
              <View className="flex-row gap-2 rounded-2xl bg-secondary/70 p-1">
                <Pressable
                  onPress={() => setWho("contractor")}
                  className={`flex-1 items-center rounded-xl py-2.5 ${who === "contractor" ? "bg-primary" : ""}`}
                >
                  <Text
                    className="text-xs font-semibold"
                    style={{ color: who === "contractor" ? "#ffffff" : "#0c4a6e" }}
                  >
                    {t("Contractor / Admin", "ঠিকাদার / অ্যাডমিন")}
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => setWho("worker")}
                  className={`flex-1 items-center rounded-xl py-2.5 ${who === "worker" ? "bg-primary" : ""}`}
                >
                  <Text
                    className="text-xs font-semibold"
                    style={{ color: who === "worker" ? "#ffffff" : "#0c4a6e" }}
                  >
                    {t("Worker", "শ্রমিক")}
                  </Text>
                </Pressable>
              </View>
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
                  ? t("Worker login ID", "শ্রমিক লগইন আইডি")
                  : t("Email address", "ইমেইল")
              }
              value={id}
              onChangeText={setId}
              autoCapitalize="none"
              keyboardType={mode === "signin" && who === "worker" ? "default" : "email-address"}
            />

            {mode !== "forgot" ? (
              <Input
                placeholder={t("Password", "পাসওয়ার্ড")}
                value={password}
                onChangeText={setPassword}
                secureTextEntry
                autoCapitalize="none"
              />
            ) : null}

            <JellyButton
              label={
                busy
                  ? t("Please wait…", "অপেক্ষা করুন…")
                  : mode === "signin"
                    ? t("Sign in", "সাইন ইন")
                    : mode === "register"
                      ? t("Create contractor account", "ঠিকাদার অ্যাকাউন্ট তৈরি করুন")
                      : t("Send reset link", "রিসেট লিংক পাঠান")
              }
              disabled={busy}
              onPress={() =>
                void (mode === "signin"
                  ? handleSignIn()
                  : mode === "register"
                    ? handleRegister()
                    : handleForgot())
              }
            />

            <View className="flex-row flex-wrap justify-between gap-2 pt-1">
              {mode === "signin" ? (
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
              ) : (
                <Pressable onPress={() => setMode("signin")}>
                  <Text className="text-xs font-semibold text-primary">
                    {t("Back to sign in", "সাইন ইনে ফিরুন")}
                  </Text>
                </Pressable>
              )}
            </View>
          </LiquidCard>
        </ScrollView>
      </KeyboardAvoidingView>
    </LiquidScreen>
  );
}
