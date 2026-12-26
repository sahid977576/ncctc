import { router } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { Alert, Pressable, RefreshControl, ScrollView, View } from "react-native";

import { useApp } from "@/components/hisabbook/AppContext";
import {
  EmptyView,
  GlassTabBar,
  JellyButton,
  LiquidCard,
  LiquidScreen,
  StatTile,
  TopHeader,
} from "@/components/hisabbook/GlassWidgets";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { supabase } from "@/integrations/supabase/client";
import {
  CATEGORIES,
  friendlyError,
  isoDate,
  labelOf,
  METHODS,
  money,
  showDate,
  STATUSES,
  type AttendanceStatus,
  type SummaryRow,
} from "@/lib/hisabbook";

type Tab = "home" | "attendance" | "payments" | "profile";

interface AttRow {
  work_date: string;
  status: string;
  day_value: number;
  amount: number;
}

interface PayRow {
  id: string;
  txn_code: string;
  payment_date: string;
  amount: number;
  category: string;
  method: string;
  remaining_balance: number;
}

export default function WorkerScreen() {
  const { t, session, refreshSession, signOut } = useApp();
  const w = session?.worker;
  const [tab, setTab] = useState<Tab>("home");
  const [refreshing, setRefreshing] = useState(false);

  const [summary, setSummary] = useState<SummaryRow | null>(null);
  const [attendance, setAttendance] = useState<AttRow[]>([]);
  const [payments, setPayments] = useState<PayRow[]>([]);

  const [reqDate, setReqDate] = useState(isoDate());
  const [reqStatus, setReqStatus] = useState<AttendanceStatus>("present");
  const [reqNote, setReqNote] = useState("");
  const [phone, setPhone] = useState(w?.phone ?? "");
  const [address, setAddress] = useState(w?.address ?? "");

  const loadAll = useCallback(async () => {
    if (!w) return;
    const [sumRes, attRes, payRes] = await Promise.all([
      supabase.rpc("worker_summaries"),
      supabase
        .from("attendance")
        .select("work_date,status,day_value,amount")
        .eq("worker_id", w.id)
        .order("work_date", { ascending: false })
        .limit(60),
      supabase
        .from("payments")
        .select("id,txn_code,payment_date,amount,category,method,remaining_balance")
        .eq("worker_id", w.id)
        .order("created_at", { ascending: false })
        .limit(60),
    ]);
    const list = (sumRes.data ?? []) as SummaryRow[];
    setSummary(list.find((x) => x.worker_id === w.id) ?? null);
    setAttendance((attRes.data ?? []) as AttRow[]);
    setPayments((payRes.data ?? []) as PayRow[]);
  }, [w]);

  useEffect(() => {
    if (!session) {
      router.replace("/");
      return;
    }
    void loadAll();
  }, [session, loadAll]);

  async function onRefresh() {
    setRefreshing(true);
    await loadAll();
    setRefreshing(false);
  }

  async function submitCorrection() {
    if (!w || !/^\d{4}-\d{2}-\d{2}$/.test(reqDate)) {
      Alert.alert(
        t("Invalid date", "ভুল তারিখ"),
        t("Use YYYY-MM-DD format.", "YYYY-MM-DD ফরম্যাট ব্যবহার করুন।"),
      );
      return;
    }
    const { error } = await supabase.from("attendance_corrections").insert({
      contractor_id: w.contractor_id,
      worker_id: w.id,
      work_date: reqDate,
      requested_status: reqStatus,
      note: reqNote.trim() || null,
    });
    if (error) Alert.alert(t("Error", "ত্রুটি"), friendlyError(error, t));
    else {
      setReqNote("");
      Alert.alert(
        t("Sent", "পাঠানো হয়েছে"),
        t(
          "Correction request sent to your contractor.",
          "সংশোধনের অনুরোধ ঠিকাদারের কাছে পাঠানো হয়েছে।",
        ),
      );
    }
  }

  async function saveProfile() {
    const { error } = await supabase.rpc("worker_update_profile", {
      p_phone: phone,
      p_address: address,
    });
    if (error) Alert.alert(t("Error", "ত্রুটি"), friendlyError(error, t));
    else {
      await refreshSession();
      Alert.alert(t("Saved", "সংরক্ষিত"), t("Profile updated.", "প্রোফাইল হালনাগাদ হয়েছে।"));
    }
  }

  const earned = Number(summary?.labour_amount ?? 0) + Number(summary?.adjustments ?? 0);

  return (
    <LiquidScreen>
      <TopHeader
        title={w?.name ?? t("Worker", "শ্রমিক")}
        subtitle={`${t("Worker ID", "আইডি")}: ${w?.worker_code ?? ""}`}
      />
      <ScrollView
        contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 32 }}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={() => void onRefresh()} />
        }
      >
        {tab === "home" ? (
          <>
            <View className="flex-row flex-wrap gap-3">
              <StatTile
                label={t("Remaining due", "বাকি পাওনা")}
                value={money(Number(summary?.due ?? 0))}
                tone="rose"
              />
              <StatTile
                label={t("Days worked", "কাজের দিন")}
                value={String(Number(summary?.total_days ?? 0))}
                hint={`₹${Number(w?.daily_rate ?? 0)}/${t("day", "দিন")}`}
                tone="sky"
              />
            </View>
            <View className="flex-row flex-wrap gap-3">
              <StatTile label={t("Earned", "মোট আয়")} value={money(earned)} tone="indigo" />
              <StatTile
                label={t("Paid", "মোট পেয়েছেন")}
                value={money(Number(summary?.total_paid ?? 0))}
                tone="emerald"
              />
            </View>
            <LiquidCard className="gap-1.5">
              <Text variant="subtitle">{t("Advance taken", "নেওয়া অগ্রিম")}</Text>
              <Text className="text-xl font-bold text-primary">
                {money(Number(summary?.advance ?? 0))}
              </Text>
              <Text variant="caption">
                {t("Joined", "যোগদান")}: {showDate(w?.joining_date)}
              </Text>
            </LiquidCard>
          </>
        ) : tab === "attendance" ? (
          <>
            <LiquidCard className="gap-3">
              <Text variant="subtitle">{t("Ask for a correction", "সংশোধনের অনুরোধ")}</Text>
              <Input placeholder="YYYY-MM-DD" value={reqDate} onChangeText={setReqDate} />
              <View className="flex-row gap-1.5">
                {STATUSES.map((s) => (
                  <Pressable
                    key={s.value}
                    onPress={() => setReqStatus(s.value)}
                    className={`flex-1 items-center rounded-xl py-2 ${reqStatus === s.value ? "bg-primary" : "bg-secondary"}`}
                  >
                    <Text
                      className="text-xs font-semibold"
                      style={{ color: reqStatus === s.value ? "#ffffff" : "#0c4a6e" }}
                    >
                      {s.short}
                    </Text>
                  </Pressable>
                ))}
              </View>
              <Input
                placeholder={t("Note (optional)", "নোট")}
                value={reqNote}
                onChangeText={setReqNote}
              />
              <JellyButton
                label={t("Send request", "অনুরোধ পাঠান")}
                onPress={() => void submitCorrection()}
              />
            </LiquidCard>
            {attendance.length === 0 ? (
              <EmptyView title={t("No attendance yet", "কোনো হাজিরা নেই")} />
            ) : (
              attendance.map((a) => (
                <LiquidCard key={a.work_date} className="flex-row items-center justify-between">
                  <View>
                    <Text className="font-semibold">{showDate(a.work_date)}</Text>
                    <Text variant="caption">{labelOf(STATUSES, a.status, t)}</Text>
                  </View>
                  <Text className="font-bold text-primary">{money(Number(a.amount))}</Text>
                </LiquidCard>
              ))
            )}
          </>
        ) : tab === "payments" ? (
          payments.length === 0 ? (
            <EmptyView title={t("No payments yet", "কোনো পেমেন্ট নেই")} />
          ) : (
            payments.map((p) => (
              <LiquidCard key={p.id} className="gap-1">
                <View className="flex-row items-center justify-between">
                  <Text className="font-semibold">{labelOf(CATEGORIES, p.category, t)}</Text>
                  <Text className={`font-bold ${Number(p.amount) < 0 ? "text-destructive" : ""}`}>
                    {money(Number(p.amount))}
                  </Text>
                </View>
                <Text variant="caption">
                  {showDate(p.payment_date)} · {labelOf(METHODS, p.method, t)}
                </Text>
                <Text className="font-mono text-xs text-muted-foreground">{p.txn_code}</Text>
                <Text variant="caption">
                  {t("Due after", "পরে বাকি")}: {money(Number(p.remaining_balance))}
                </Text>
              </LiquidCard>
            ))
          )
        ) : (
          <LiquidCard className="gap-3">
            <Text variant="subtitle">{w?.name}</Text>
            <Text variant="caption">
              {t("Login ID", "লগইন আইডি")}: {w?.login_id ?? "—"}
            </Text>
            <Input
              placeholder={t("Phone", "ফোন")}
              value={phone}
              onChangeText={setPhone}
              keyboardType="phone-pad"
            />
            <Input placeholder={t("Address", "ঠিকানা")} value={address} onChangeText={setAddress} />
            <JellyButton
              label={t("Save profile", "প্রোফাইল সংরক্ষণ")}
              onPress={() => void saveProfile()}
            />
            <JellyButton
              variant="danger"
              label={t("Sign out", "সাইন আউট")}
              onPress={() => void signOut().then(() => router.replace("/"))}
            />
          </LiquidCard>
        )}
      </ScrollView>
      <GlassTabBar
        active={tab}
        onSelect={setTab}
        tabs={[
          { id: "home", label: t("Home", "হোম") },
          { id: "attendance", label: t("Attend", "হাজিরা") },
          { id: "payments", label: t("Payments", "পেমেন্ট") },
          { id: "profile", label: t("Profile", "প্রোফাইল") },
        ]}
      />
    </LiquidScreen>
  );
}
