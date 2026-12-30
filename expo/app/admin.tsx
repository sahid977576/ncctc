import { router } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { Alert, RefreshControl, ScrollView, View } from "react-native";

import { useApp } from "@/components/hisabbook/AppContext";
import {
  EmptyView,
  GlassTabBar,
  JellyButton,
  LiquidCard,
  LiquidMenuRow,
  LiquidScreen,
  LiquidSegmented,
  StatTile,
  TopHeader,
} from "@/components/hisabbook/GlassWidgets";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { supabase } from "@/integrations/supabase/client";
import { friendlyError, showDate } from "@/lib/hisabbook";

type Tab = "overview" | "contractors" | "messages" | "settings";

interface AdminStats {
  contractors: number;
  active: number;
  suspended: number;
  workers: number;
  projects: number;
  open_messages: number;
}

interface ContractorRow {
  id: string;
  business_name: string;
  owner_name: string;
  email: string | null;
  status: string;
  plan_code: string;
  plan_expires_at: string | null;
  worker_count: number;
  project_count: number;
}

interface MessageRow {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  message: string;
  status: string;
  created_at: string;
}

export default function AdminScreen() {
  const { t, lang, setLang, dark, toggleTheme, session, signOut } = useApp();
  const [tab, setTab] = useState<Tab>("overview");
  const [refreshing, setRefreshing] = useState(false);
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [contractors, setContractors] = useState<ContractorRow[]>([]);
  const [messages, setMessages] = useState<MessageRow[]>([]);
  const [query, setQuery] = useState("");

  const loadAll = useCallback(async () => {
    const [st, c, m] = await Promise.all([
      supabase.rpc("admin_stats"),
      supabase.rpc("admin_contractors"),
      supabase
        .from("contact_messages")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(100),
    ]);
    if (st.data) setStats(st.data as AdminStats);
    if (c.data) setContractors(c.data as ContractorRow[]);
    if (m.data) setMessages(m.data as MessageRow[]);
  }, []);

  useEffect(() => {
    if (!session) {
      router.replace("/");
      return;
    }
    if (session.home !== "/admin") {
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

  async function toggleContractor(c: ContractorRow) {
    const nextStatus = c.status === "active" ? "suspended" : "active";
    const { error } = await supabase.rpc("admin_set_contractor", {
      p_id: c.id,
      p_status: nextStatus,
      p_plan: c.plan_code,
      p_expires: c.plan_expires_at as string,
    });
    if (error) Alert.alert(t("Error", "ত্রুটি"), friendlyError(error, t));
    else await loadAll();
  }

  async function setMsgStatus(id: string, status: string) {
    const { error } = await supabase.from("contact_messages").update({ status }).eq("id", id);
    if (error) Alert.alert(t("Error", "ত্রুটি"), friendlyError(error, t));
    else await loadAll();
  }

  const filtered = contractors.filter(
    (c) =>
      !query.trim() ||
      c.business_name.toLowerCase().includes(query.toLowerCase()) ||
      (c.email ?? "").toLowerCase().includes(query.toLowerCase()),
  );

  return (
    <LiquidScreen>
      <TopHeader title={t("Super Admin", "সুপার অ্যাডমিন")} subtitle={session?.email ?? ""} />
      <ScrollView
        contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 24 }}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={() => void onRefresh()} />
        }
      >
        {tab === "overview" ? (
          <>
            <View className="flex-row flex-wrap gap-3">
              <StatTile
                label={t("Contractors", "ঠিকাদার")}
                value={String(stats?.contractors ?? 0)}
                hint={`${stats?.active ?? 0} ${t("active", "সক্রিয়")}`}
                tone="sky"
              />
              <StatTile
                label={t("Suspended", "স্থগিত")}
                value={String(stats?.suspended ?? 0)}
                tone="rose"
              />
            </View>
            <View className="flex-row flex-wrap gap-3">
              <StatTile
                label={t("Workers", "শ্রমিক")}
                value={String(stats?.workers ?? 0)}
                tone="emerald"
              />
              <StatTile
                label={t("Open support", "খোলা বার্তা")}
                value={String(stats?.open_messages ?? 0)}
                tone="amber"
              />
            </View>
          </>
        ) : tab === "contractors" ? (
          <>
            <Input
              placeholder={t("Search business or email…", "ব্যবসা বা ইমেইল…")}
              value={query}
              onChangeText={setQuery}
            />
            {filtered.length === 0 ? (
              <EmptyView title={t("No contractors found", "ঠিকাদার পাওয়া যায়নি")} />
            ) : (
              filtered.map((c) => (
                <LiquidCard key={c.id} className="gap-2">
                  <View className="flex-row items-center justify-between">
                    <Text className="font-semibold">{c.business_name}</Text>
                    <Text
                      className={`text-xs font-bold ${c.status === "active" ? "text-primary" : "text-destructive"}`}
                    >
                      {c.status}
                    </Text>
                  </View>
                  <Text selectable className="allow-copy text-xs text-muted-foreground">
                    {c.owner_name} · {c.email}
                  </Text>
                  <Text variant="caption">
                    {c.plan_code.toUpperCase()} · {Number(c.worker_count)} {t("workers", "শ্রমিক")}{" "}
                    · {showDate(c.plan_expires_at)}
                  </Text>
                  <JellyButton
                    variant={c.status === "active" ? "danger" : "primary"}
                    label={
                      c.status === "active"
                        ? t("Suspend", "স্থগিত করুন")
                        : t("Activate", "সক্রিয় করুন")
                    }
                    onPress={() => void toggleContractor(c)}
                  />
                </LiquidCard>
              ))
            )}
          </>
        ) : tab === "messages" ? (
          messages.length === 0 ? (
            <EmptyView title={t("No messages yet", "কোনো বার্তা নেই")} />
          ) : (
            messages.map((m) => (
              <LiquidCard key={m.id} className="gap-2.5">
                <Text className="font-semibold">{m.name}</Text>
                <Text selectable className="allow-copy text-xs text-muted-foreground">
                  {m.email} · {showDate(m.created_at)}
                </Text>
                <Text className="text-sm">{m.message}</Text>
                <LiquidSegmented
                  value={m.status as "new" | "in_progress" | "closed"}
                  onChange={(s) => void setMsgStatus(m.id, s)}
                  options={[
                    { id: "new", label: t("New", "নতুন") },
                    { id: "in_progress", label: t("Active", "চলমান") },
                    { id: "closed", label: t("Closed", "বন্ধ") },
                  ]}
                />
              </LiquidCard>
            ))
          )
        ) : (
          <LiquidCard className="p-2">
            <LiquidMenuRow
              icon="shield"
              tint="#0284c7"
              label={t("Admin account", "অ্যাডমিন অ্যাকাউন্ট")}
              value={session?.email ?? ""}
              onPress={() => {}}
            />
            <LiquidMenuRow
              icon="globe"
              tint="#0284c7"
              label={t("Language", "ভাষা")}
              value={lang === "en" ? "English" : "বাংলা"}
              onPress={() => setLang(lang === "en" ? "bn" : "en")}
            />
            <LiquidMenuRow
              icon={dark ? "sun" : "moon"}
              tint="#0891b2"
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
        )}
      </ScrollView>
      <GlassTabBar
        active={tab}
        onSelect={setTab}
        tabs={[
          { id: "overview", label: t("Stats", "হিসাব"), icon: "chart" },
          { id: "contractors", label: t("Sites", "ঠিকাদার"), icon: "folder" },
          { id: "messages", label: t("Support", "সাপোর্ট"), icon: "message" },
          { id: "settings", label: t("More", "আরও"), icon: "settings" },
        ]}
      />
    </LiquidScreen>
  );
}
