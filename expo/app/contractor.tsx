import { router } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { Alert, Modal, Pressable, RefreshControl, ScrollView, View } from "react-native";

import { useApp } from "@/components/hisabbook/AppContext";
import {
  EmptyView,
  GlassTabBar,
  JellyButton,
  LiquidCard,
  LiquidMenuRow,
  LiquidMenuSheet,
  LiquidScreen,
  LiquidSegmented,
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
  money,
  showDate,
  STATUSES,
  type AttendanceStatus,
  type SummaryRow,
  type WorkerRow,
} from "@/lib/hisabbook";

type Tab = "home" | "attendance" | "workers" | "payments" | "projects" | "settings";

interface ProjectItem {
  id: string;
  name: string;
  location: string | null;
  status: string;
}

interface PaymentItem {
  id: string;
  txn_code: string;
  payment_date: string;
  amount: number;
  category: string;
  method: string;
  reversal_of: string | null;
  worker_id: string;
  workers: { name: string } | null;
}

interface CorrectionItem {
  id: string;
  worker_id: string;
  work_date: string;
  requested_status: string;
  note: string | null;
  workers: { name: string; worker_code: string } | null;
}

export default function ContractorScreen() {
  const { t, lang, setLang, dark, toggleTheme, session, signOut } = useApp();
  const cid = session?.contractor?.id ?? "";
  const [tab, setTab] = useState<Tab>("home");
  const [moreOpen, setMoreOpen] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const [summaries, setSummaries] = useState<SummaryRow[]>([]);
  const [workers, setWorkers] = useState<WorkerRow[]>([]);
  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [payments, setPayments] = useState<PaymentItem[]>([]);
  const [corrections, setCorrections] = useState<CorrectionItem[]>([]);
  const [marks, setMarks] = useState<Record<string, AttendanceStatus>>({});

  const [search, setSearch] = useState("");
  const [showWorkerModal, setShowWorkerModal] = useState(false);
  const [wName, setWName] = useState("");
  const [wPhone, setWPhone] = useState("");
  const [wRate, setWRate] = useState("");

  const [showPayModal, setShowPayModal] = useState(false);
  const [payWorkerId, setPayWorkerId] = useState("");
  const [payAmount, setPayAmount] = useState("");
  const [payCategory, setPayCategory] = useState("installment");

  const [showProjectModal, setShowProjectModal] = useState(false);
  const [pName, setPName] = useState("");
  const [pLocation, setPLocation] = useState("");

  const today = isoDate();

  const loadAll = useCallback(async () => {
    if (!cid) return;
    const [sumRes, wRes, pRes, payRes, attRes, corRes] = await Promise.all([
      supabase.rpc("worker_summaries"),
      supabase.from("workers").select("*").eq("contractor_id", cid).order("worker_code").limit(500),
      supabase
        .from("projects")
        .select("id,name,location,status")
        .eq("contractor_id", cid)
        .order("created_at", { ascending: false })
        .limit(200),
      supabase
        .from("payments")
        .select(
          "id,txn_code,payment_date,amount,category,method,reversal_of,worker_id,workers(name)",
        )
        .eq("contractor_id", cid)
        .order("created_at", { ascending: false })
        .limit(100),
      supabase
        .from("attendance")
        .select("worker_id,status")
        .eq("contractor_id", cid)
        .eq("work_date", today)
        .limit(500),
      supabase
        .from("attendance_corrections")
        .select("id,worker_id,work_date,requested_status,note,workers(name,worker_code)")
        .eq("contractor_id", cid)
        .eq("status", "pending")
        .limit(50),
    ]);
    if (sumRes.data) setSummaries(sumRes.data as SummaryRow[]);
    if (wRes.data) setWorkers(wRes.data as WorkerRow[]);
    if (pRes.data) setProjects(pRes.data as ProjectItem[]);
    if (payRes.data) setPayments(payRes.data as unknown as PaymentItem[]);
    if (corRes.data) setCorrections(corRes.data as unknown as CorrectionItem[]);
    const nextMarks: Record<string, AttendanceStatus> = {};
    for (const row of (attRes.data ?? []) as { worker_id: string; status: AttendanceStatus }[]) {
      nextMarks[row.worker_id] = row.status;
    }
    setMarks(nextMarks);
  }, [cid, today]);

  useEffect(() => {
    if (!session) {
      router.replace("/");
      return;
    }
    if (session.home !== "/contractor") {
      router.replace(session.home ?? "/");
      return;
    }
    void loadAll();
  }, [session, loadAll]);

  async function onRefresh() {
    setRefreshing(true);
    await loadAll();
    setRefreshing(false);
  }

  async function saveAttendance() {
    const entries = Object.entries(marks);
    if (entries.length === 0) {
      Alert.alert(
        t("Nothing marked", "কিছু নির্বাচন করা হয়নি"),
        t("Tap a status for at least one worker.", "কমপক্ষে একজন শ্রমিকের হাজিরা দিন।"),
      );
      return;
    }

    const workerIds = entries.map(([worker_id]) => worker_id);
    const found = await supabase
      .from("attendance")
      .select("id,worker_id")
      .eq("contractor_id", cid)
      .eq("work_date", today)
      .in("worker_id", workerIds);

    if (found.error) {
      Alert.alert(t("Error", "ত্রুটি"), friendlyError(found.error, t));
      return;
    }

    const existingIdByWorker = new Map(
      ((found.data ?? []) as { id: string; worker_id: string }[]).map((row) => [
        row.worker_id,
        row.id,
      ]),
    );

    const toInsert: {
      contractor_id: string;
      worker_id: string;
      work_date: string;
      status: AttendanceStatus;
    }[] = [];
    const toUpdate: { id: string; status: AttendanceStatus }[] = [];

    for (const [worker_id, status] of entries) {
      const existingId = existingIdByWorker.get(worker_id);
      if (existingId) {
        toUpdate.push({ id: existingId, status });
      } else {
        toInsert.push({ contractor_id: cid, worker_id, work_date: today, status });
      }
    }

    if (toInsert.length > 0) {
      const ins = await supabase.from("attendance").insert(toInsert);
      if (ins.error) {
        Alert.alert(t("Error", "ত্রুটি"), friendlyError(ins.error, t));
        return;
      }
    }

    // Only update columns granted to `authenticated` (status, overtime_hours, project_id, note).
    if (toUpdate.length > 0) {
      const results = await Promise.all(
        toUpdate.map((u) =>
          supabase.from("attendance").update({ status: u.status }).eq("id", u.id),
        ),
      );
      const failed = results.find((r) => r.error);
      if (failed?.error) {
        Alert.alert(t("Error", "ত্রুটি"), friendlyError(failed.error, t));
        return;
      }
    }

    Alert.alert(
      t("Saved", "সংরক্ষিত"),
      t(
        `Attendance saved for ${entries.length} workers.`,
        `${entries.length} জনের হাজিরা সংরক্ষিত হয়েছে।`,
      ),
    );
    await loadAll();
  }

  async function reviewCorrection(c: CorrectionItem, approve: boolean) {
    if (!approve) {
      const upd = await supabase
        .from("attendance_corrections")
        .update({
          status: "rejected",
          reviewed_by: session?.userId ?? null,
          reviewed_at: new Date().toISOString(),
        })
        .eq("id", c.id)
        .eq("status", "pending");
      if (upd.error) Alert.alert(t("Error", "ত্রুটি"), friendlyError(upd.error, t));
      else await loadAll();
      return;
    }

    // Update correction status first so a failed attendance write can be retried cleanly.
    const mark = await supabase
      .from("attendance_corrections")
      .update({
        status: "approved",
        reviewed_by: session?.userId ?? null,
        reviewed_at: new Date().toISOString(),
      })
      .eq("id", c.id)
      .eq("status", "pending")
      .select("id")
      .maybeSingle();
    if (mark.error) {
      Alert.alert(t("Error", "ত্রুটি"), friendlyError(mark.error, t));
      return;
    }
    if (!mark.data) {
      Alert.alert(
        t("Already reviewed", "আগেই পর্যালোচনা হয়েছে"),
        t("This request was already reviewed.", "এই অনুরোধ আগেই পর্যালোচনা করা হয়েছে।"),
      );
      await loadAll();
      return;
    }

    const existingRow = await supabase
      .from("attendance")
      .select("id")
      .eq("contractor_id", cid)
      .eq("worker_id", c.worker_id)
      .eq("work_date", c.work_date)
      .maybeSingle();

    const att = existingRow.error
      ? existingRow
      : existingRow.data
        ? await supabase
            .from("attendance")
            .update({ status: c.requested_status })
            .eq("id", (existingRow.data as { id: string }).id)
        : await supabase.from("attendance").insert({
            contractor_id: cid,
            worker_id: c.worker_id,
            work_date: c.work_date,
            status: c.requested_status,
          });

    if (att.error) {
      await supabase
        .from("attendance_corrections")
        .update({ status: "pending", reviewed_by: null, reviewed_at: null })
        .eq("id", c.id);
      Alert.alert(t("Error", "ত্রুটি"), friendlyError(att.error, t));
      return;
    }

    await loadAll();
  }

  async function addWorker() {
    const rate = Number(wRate);
    if (!wName.trim() || !Number.isFinite(rate) || rate < 0) {
      Alert.alert(
        t("Invalid input", "ভুল তথ্য"),
        t("Enter worker name and valid daily wage.", "নাম ও সঠিক দৈনিক মজুরি দিন।"),
      );
      return;
    }
    const { error } = await supabase.from("workers").insert({
      contractor_id: cid,
      name: wName.trim(),
      phone: wPhone.trim() || null,
      daily_rate: rate,
      joining_date: today,
      status: "active",
    });
    if (error) Alert.alert(t("Error", "ত্রুটি"), friendlyError(error, t));
    else {
      setWName("");
      setWPhone("");
      setWRate("");
      setShowWorkerModal(false);
      await loadAll();
    }
  }

  async function addPayment() {
    const amount = Number(payAmount);
    if (!payWorkerId || !Number.isFinite(amount) || amount <= 0) {
      Alert.alert(
        t("Invalid input", "ভুল তথ্য"),
        t("Choose a worker and enter an amount above 0.", "শ্রমিক ও শূন্যের বেশি পরিমাণ দিন।"),
      );
      return;
    }
    const { error } = await supabase.from("payments").insert({
      txn_code: "",
      contractor_id: cid,
      worker_id: payWorkerId,
      payment_date: today,
      amount,
      category: payCategory,
      method: "cash",
    });
    if (error) Alert.alert(t("Error", "ত্রুটি"), friendlyError(error, t));
    else {
      setPayAmount("");
      setShowPayModal(false);
      await loadAll();
    }
  }

  async function addProject() {
    if (!pName.trim()) return;
    const { error } = await supabase.from("projects").insert({
      contractor_id: cid,
      name: pName.trim(),
      location: pLocation.trim() || null,
      status: "active",
    });
    if (error) Alert.alert(t("Error", "ত্রুটি"), friendlyError(error, t));
    else {
      setPName("");
      setPLocation("");
      setShowProjectModal(false);
      await loadAll();
    }
  }

  const totalDue = summaries.reduce((s, r) => s + Number(r.due), 0);
  const totalWork = summaries.reduce(
    (s, r) => s + Number(r.labour_amount) + Number(r.adjustments),
    0,
  );
  const totalPaid = summaries.reduce((s, r) => s + Number(r.total_paid), 0);
  const activeWorkers = workers.filter((w) => w.status === "active");
  const filteredWorkers = workers.filter(
    (w) =>
      !search.trim() ||
      w.name.toLowerCase().includes(search.toLowerCase()) ||
      w.worker_code.toLowerCase().includes(search.toLowerCase()),
  );
  const reversedIds = new Set(payments.map((p) => p.reversal_of).filter(Boolean));

  return (
    <LiquidScreen>
      <TopHeader
        title={session?.contractor?.business_name ?? "HisabBook"}
        subtitle={`${t("Contractor", "ঠিকাদার")} · ${showDate(today)}`}
      />

      <ScrollView
        contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 32 }}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={() => void onRefresh()} />
        }
      >
        {session?.contractor?.status === "suspended" ? (
          <LiquidCard className="border-destructive">
            <Text variant="subtitle" className="text-destructive">
              {t("Account suspended", "অ্যাকাউন্ট স্থগিত")}
            </Text>
            <Text variant="caption" className="mt-1">
              {t(
                "Contact HisabBook support to restore access.",
                "অ্যাক্সেস ফিরে পেতে সাপোর্টে যোগাযোগ করুন।",
              )}
            </Text>
          </LiquidCard>
        ) : tab === "home" ? (
          <>
            <View className="flex-row flex-wrap gap-3">
              <StatTile
                label={t("Workers", "শ্রমিক")}
                value={String(workers.length)}
                hint={`${activeWorkers.length} ${t("active", "সক্রিয়")}`}
                tone="sky"
              />
              <StatTile label={t("Due", "বাকি")} value={money(totalDue)} tone="rose" />
            </View>
            <View className="flex-row flex-wrap gap-3">
              <StatTile
                label={t("Total earned", "মোট কাজ")}
                value={money(totalWork)}
                tone="indigo"
              />
              <StatTile
                label={t("Total paid", "মোট পেমেন্ট")}
                value={money(totalPaid)}
                tone="emerald"
              />
            </View>
            <View className="flex-row gap-3">
              <JellyButton
                className="flex-1"
                label={t("Attendance", "হাজিরা")}
                onPress={() => setTab("attendance")}
              />
              <JellyButton
                className="flex-1"
                variant="glass"
                label={t("Add payment", "পেমেন্ট")}
                onPress={() => {
                  setPayWorkerId(activeWorkers[0]?.id ?? "");
                  setShowPayModal(true);
                }}
              />
            </View>
            <LiquidCard className="gap-3">
              <Text variant="subtitle">{t("Top pending dues", "বকেয়া তালিকা")}</Text>
              {summaries.filter((s) => Number(s.due) > 0).length === 0 ? (
                <Text variant="caption">{t("Everyone is settled!", "কোনো বাকি নেই।")}</Text>
              ) : (
                summaries
                  .filter((s) => Number(s.due) > 0)
                  .sort((a, b) => Number(b.due) - Number(a.due))
                  .slice(0, 6)
                  .map((r) => (
                    <View
                      key={r.worker_id}
                      className="flex-row items-center justify-between border-t border-border/60 pt-2.5"
                    >
                      <View className="flex-1 pr-2">
                        <Text className="font-semibold" numberOfLines={1}>
                          {r.worker_name}
                        </Text>
                        <Text variant="caption">
                          {r.worker_code} · {Number(r.total_days)} {t("days", "দিন")}
                        </Text>
                      </View>
                      <Text className="font-bold text-destructive">{money(Number(r.due))}</Text>
                    </View>
                  ))
              )}
            </LiquidCard>
          </>
        ) : tab === "attendance" ? (
          <>
            {corrections.length > 0 ? (
              <LiquidCard className="gap-3">
                <Text variant="subtitle">{t("Correction requests", "সংশোধনের অনুরোধ")}</Text>
                {corrections.map((c) => (
                  <View key={c.id} className="gap-2 border-t border-border/60 pt-2.5">
                    <Text className="font-medium">
                      {c.workers?.name} · {showDate(c.work_date)} →{" "}
                      {labelOf(STATUSES, c.requested_status, t)}
                    </Text>
                    <View className="flex-row gap-2">
                      <JellyButton
                        className="flex-1"
                        label={t("Approve", "অনুমোদন")}
                        onPress={() => void reviewCorrection(c, true)}
                      />
                      <JellyButton
                        className="flex-1"
                        variant="danger"
                        label={t("Reject", "বাতিল")}
                        onPress={() => void reviewCorrection(c, false)}
                      />
                    </View>
                  </View>
                ))}
              </LiquidCard>
            ) : null}
            <View className="flex-row gap-2">
              <JellyButton
                className="flex-1"
                variant="glass"
                label={t("All present", "সবাই উপস্থিত")}
                onPress={() => {
                  const next: Record<string, AttendanceStatus> = {};
                  for (const w of activeWorkers) next[w.id] = "present";
                  setMarks(next);
                }}
              />
              <JellyButton
                className="flex-1"
                variant="glass"
                label={t("All absent", "সবাই অনুপস্থিত")}
                onPress={() => {
                  const next: Record<string, AttendanceStatus> = {};
                  for (const w of activeWorkers) next[w.id] = "absent";
                  setMarks(next);
                }}
              />
            </View>
            {activeWorkers.length === 0 ? (
              <EmptyView
                title={t("No active workers", "সক্রিয় শ্রমিক নেই")}
                subtitle={t("Add workers first.", "আগে শ্রমিক যোগ করুন।")}
              />
            ) : (
              activeWorkers.map((w) => (
                <LiquidCard key={w.id} className="gap-2.5">
                  <View className="flex-row items-center justify-between">
                    <Text className="font-semibold">{w.name}</Text>
                    <Text variant="caption">
                      {w.worker_code} · ₹{Number(w.daily_rate)}
                    </Text>
                  </View>
                  <LiquidSegmented
                    value={marks[w.id] ?? ""}
                    onChange={(status) => setMarks((prev) => ({ ...prev, [w.id]: status }))}
                    options={STATUSES.map((s) => ({ id: s.value, label: s.short }))}
                  />
                </LiquidCard>
              ))
            )}
            {activeWorkers.length > 0 ? (
              <JellyButton
                label={t("Save attendance", "হাজিরা সংরক্ষণ")}
                onPress={() => void saveAttendance()}
              />
            ) : null}
          </>
        ) : tab === "workers" ? (
          <>
            <JellyButton
              label={t("+ Add worker", "+ শ্রমিক যোগ করুন")}
              onPress={() => setShowWorkerModal(true)}
            />
            <Input
              placeholder={t("Search workers…", "শ্রমিক খুঁজুন…")}
              value={search}
              onChangeText={setSearch}
            />
            {filteredWorkers.length === 0 ? (
              <EmptyView title={t("No workers found", "কোনো শ্রমিক পাওয়া যায়নি")} />
            ) : (
              filteredWorkers.map((w) => {
                const due = Number(summaries.find((s) => s.worker_id === w.id)?.due ?? 0);
                return (
                  <LiquidCard key={w.id} className="flex-row items-center justify-between">
                    <View className="flex-1 pr-2">
                      <Text className="font-semibold">{w.name}</Text>
                      <Text selectable className="allow-copy text-xs text-muted-foreground">
                        {w.worker_code} · ₹{Number(w.daily_rate)}/{t("day", "দিন")}
                      </Text>
                    </View>
                    <View className="items-end">
                      <Text
                        className={`font-bold ${due > 0 ? "text-destructive" : "text-primary"}`}
                      >
                        {money(due)}
                      </Text>
                      <Pressable
                        onPress={() => {
                          setPayWorkerId(w.id);
                          setShowPayModal(true);
                        }}
                      >
                        <Text className="mt-0.5 text-xs font-semibold text-primary">
                          {t("Pay", "দিন")}
                        </Text>
                      </Pressable>
                    </View>
                  </LiquidCard>
                );
              })
            )}
          </>
        ) : tab === "payments" ? (
          <>
            <JellyButton
              label={t("+ Add payment", "+ পেমেন্ট যোগ করুন")}
              onPress={() => {
                setPayWorkerId(activeWorkers[0]?.id ?? "");
                setShowPayModal(true);
              }}
            />
            {payments.length === 0 ? (
              <EmptyView title={t("No payments yet", "কোনো পেমেন্ট নেই")} />
            ) : (
              payments.map((p) => (
                <LiquidCard key={p.id} className="gap-1.5">
                  <View className="flex-row items-center justify-between">
                    <Text className="font-semibold">{p.workers?.name ?? "—"}</Text>
                    <Text className={`font-bold ${Number(p.amount) < 0 ? "text-destructive" : ""}`}>
                      {money(Number(p.amount))}
                    </Text>
                  </View>
                  <Text variant="caption">
                    {labelOf(CATEGORIES, p.category, t)} · {showDate(p.payment_date)}
                  </Text>
                  <Text selectable className="allow-copy font-mono text-xs text-muted-foreground">
                    {p.txn_code}
                  </Text>
                  {!p.reversal_of && !reversedIds.has(p.id) ? (
                    <View className="pt-1">
                      <JellyButton
                        variant="danger"
                        label={t("Reverse", "রিভার্স")}
                        onPress={() =>
                          Alert.alert(t("Reverse payment?", "পেমেন্ট রিভার্স করবেন?"), p.txn_code, [
                            { text: t("Cancel", "বাতিল"), style: "cancel" },
                            {
                              text: t("Reverse", "রিভার্স"),
                              style: "destructive",
                              onPress: async () => {
                                const { error } = await supabase.from("payments").insert({
                                  txn_code: "",
                                  contractor_id: cid,
                                  worker_id: p.worker_id,
                                  amount: -Number(p.amount),
                                  category: p.category,
                                  reversal_of: p.id,
                                  notes: `Reversal of ${p.txn_code}`,
                                });
                                if (error)
                                  Alert.alert(t("Error", "ত্রুটি"), friendlyError(error, t));
                                else await loadAll();
                              },
                            },
                          ])
                        }
                      />
                    </View>
                  ) : null}
                </LiquidCard>
              ))
            )}
          </>
        ) : tab === "projects" ? (
          <>
            <JellyButton
              label={t("+ New project", "+ নতুন প্রকল্প")}
              onPress={() => setShowProjectModal(true)}
            />
            {projects.length === 0 ? (
              <EmptyView title={t("No projects yet", "কোনো প্রকল্প নেই")} />
            ) : (
              projects.map((p) => (
                <LiquidCard key={p.id}>
                  <View className="flex-row items-center justify-between">
                    <Text className="font-semibold">{p.name}</Text>
                    <Text className="text-xs font-semibold capitalize text-primary">
                      {p.status}
                    </Text>
                  </View>
                  <Text variant="caption" className="mt-1">
                    {p.location ?? t("No location", "লোকেশন নেই")}
                  </Text>
                </LiquidCard>
              ))
            )}
          </>
        ) : (
          <>
            <LiquidCard className="gap-1.5">
              <Text variant="subtitle">{session?.contractor?.business_name}</Text>
              <Text selectable className="allow-copy text-xs text-muted-foreground">
                {session?.email}
              </Text>
              <Text className="text-sm font-medium capitalize text-primary">
                {t("Plan", "প্ল্যান")}: {session?.contractor?.plan_code ?? "free"}
              </Text>
            </LiquidCard>
            <LiquidCard className="p-2">
              <LiquidMenuRow
                icon="folder"
                tint="#0284c7"
                label={t("Projects / Sites", "প্রকল্প / সাইট")}
                value={String(projects.length)}
                onPress={() => setTab("projects")}
              />
              <LiquidMenuRow
                icon="globe"
                tint="#0891b2"
                label={t("Language", "ভাষা")}
                value={lang === "en" ? "English" : "বাংলা"}
                onPress={() => setLang(lang === "en" ? "bn" : "en")}
              />
              <LiquidMenuRow
                icon={dark ? "sun" : "moon"}
                tint="#2563eb"
                label={t("Appearance", "থিম")}
                value={dark ? t("Dark", "ডার্ক") : t("Light", "লাইট")}
                onPress={toggleTheme}
              />
              <LiquidMenuRow
                icon="logout"
                destructive
                label={t("Sign out", "সাইন আউট")}
                onPress={() => void signOut().then(() => router.replace("/"))}
              />
            </LiquidCard>
          </>
        )}
      </ScrollView>

      <GlassTabBar
        active={tab}
        onSelect={setTab}
        moreActive={tab === "projects" || tab === "settings"}
        moreLabel={t("More", "আরও")}
        onMorePress={() => setMoreOpen(true)}
        tabs={[
          { id: "home", label: t("Home", "হোম"), icon: "home" },
          { id: "attendance", label: t("Attend", "হাজিরা"), icon: "calendar" },
          { id: "workers", label: t("Workers", "শ্রমিক"), icon: "users" },
          { id: "payments", label: t("Pay", "পেমেন্ট"), icon: "wallet" },
        ]}
      />

      <LiquidMenuSheet
        visible={moreOpen}
        title={t("More menu", "আরও মেনু")}
        onClose={() => setMoreOpen(false)}
      >
        <LiquidMenuRow
          icon="folder"
          tint="#0284c7"
          label={t("Projects / Sites", "প্রকল্প / সাইট")}
          value={String(projects.length)}
          onPress={() => {
            setMoreOpen(false);
            setTab("projects");
          }}
        />
        <LiquidMenuRow
          icon="settings"
          tint="#0284c7"
          label={t("Account & Plan", "অ্যাকাউন্ট ও প্ল্যান")}
          value={(session?.contractor?.plan_code ?? "free").toUpperCase()}
          onPress={() => {
            setMoreOpen(false);
            setTab("settings");
          }}
        />
        <LiquidMenuRow
          icon="globe"
          tint="#0891b2"
          label={t("Language", "ভাষা")}
          value={lang === "en" ? "English" : "বাংলা"}
          onPress={() => setLang(lang === "en" ? "bn" : "en")}
        />
        <LiquidMenuRow
          icon={dark ? "sun" : "moon"}
          tint="#2563eb"
          label={t("Appearance", "থিম")}
          value={dark ? t("Dark", "ডার্ক") : t("Light", "লাইট")}
          onPress={toggleTheme}
        />
        <LiquidMenuRow
          icon="logout"
          destructive
          label={t("Sign out", "সাইন আউট")}
          onPress={() => {
            setMoreOpen(false);
            void signOut().then(() => router.replace("/"));
          }}
        />
      </LiquidMenuSheet>

      <Modal visible={showWorkerModal} transparent animationType="slide">
        <View className="flex-1 justify-end bg-black/40 p-4">
          <LiquidCard className="gap-3">
            <Text variant="subtitle">{t("Add worker", "শ্রমিক যোগ করুন")}</Text>
            <Input placeholder={t("Full name", "পুরো নাম")} value={wName} onChangeText={setWName} />
            <Input
              placeholder={t("Phone (optional)", "ফোন")}
              value={wPhone}
              onChangeText={setWPhone}
              keyboardType="phone-pad"
            />
            <Input
              placeholder={t("Daily wage (₹)", "দৈনিক মজুরি (₹)")}
              value={wRate}
              onChangeText={setWRate}
              keyboardType="numeric"
            />
            <View className="flex-row gap-2">
              <JellyButton
                className="flex-1"
                variant="glass"
                label={t("Cancel", "বাতিল")}
                onPress={() => setShowWorkerModal(false)}
              />
              <JellyButton
                className="flex-1"
                label={t("Save", "সংরক্ষণ")}
                onPress={() => void addWorker()}
              />
            </View>
          </LiquidCard>
        </View>
      </Modal>

      <Modal visible={showPayModal} transparent animationType="slide">
        <View className="flex-1 justify-end bg-black/40 p-4">
          <LiquidCard className="gap-3">
            <Text variant="subtitle">{t("Add payment", "পেমেন্ট যোগ করুন")}</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: 6 }}
            >
              {activeWorkers.map((w) => (
                <Pressable
                  key={w.id}
                  onPress={() => setPayWorkerId(w.id)}
                  className={`rounded-full px-3 py-2 ${payWorkerId === w.id ? "bg-primary" : "bg-secondary"}`}
                >
                  <Text
                    className="text-xs font-semibold"
                    style={{ color: payWorkerId === w.id ? "#ffffff" : "#0c4a6e" }}
                  >
                    {w.name}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: 6 }}
            >
              {CATEGORIES.slice(0, 5).map((c) => (
                <Pressable
                  key={c.value}
                  onPress={() => setPayCategory(c.value)}
                  className={`rounded-full px-3 py-1.5 ${payCategory === c.value ? "bg-primary" : "bg-secondary"}`}
                >
                  <Text
                    className="text-xs"
                    style={{ color: payCategory === c.value ? "#ffffff" : "#0c4a6e" }}
                  >
                    {t(c.en, c.bn)}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
            <Input
              placeholder={t("Amount (₹)", "পরিমাণ (₹)")}
              value={payAmount}
              onChangeText={setPayAmount}
              keyboardType="numeric"
            />
            <View className="flex-row gap-2">
              <JellyButton
                className="flex-1"
                variant="glass"
                label={t("Cancel", "বাতিল")}
                onPress={() => setShowPayModal(false)}
              />
              <JellyButton
                className="flex-1"
                label={t("Save", "সংরক্ষণ")}
                onPress={() => void addPayment()}
              />
            </View>
          </LiquidCard>
        </View>
      </Modal>

      <Modal visible={showProjectModal} transparent animationType="slide">
        <View className="flex-1 justify-end bg-black/40 p-4">
          <LiquidCard className="gap-3">
            <Text variant="subtitle">{t("New project", "নতুন প্রকল্প")}</Text>
            <Input
              placeholder={t("Project name", "প্রকল্পের নাম")}
              value={pName}
              onChangeText={setPName}
            />
            <Input
              placeholder={t("Location (optional)", "লোকেশন")}
              value={pLocation}
              onChangeText={setPLocation}
            />
            <View className="flex-row gap-2">
              <JellyButton
                className="flex-1"
                variant="glass"
                label={t("Cancel", "বাতিল")}
                onPress={() => setShowProjectModal(false)}
              />
              <JellyButton
                className="flex-1"
                label={t("Save", "সংরক্ষণ")}
                onPress={() => void addProject()}
              />
            </View>
          </LiquidCard>
        </View>
      </Modal>
    </LiquidScreen>
  );
}
