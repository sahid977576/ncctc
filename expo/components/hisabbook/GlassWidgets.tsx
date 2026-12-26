import { LinearGradient } from "expo-linear-gradient";
import * as Haptics from "expo-haptics";
import { useRef, type ReactNode } from "react";
import { Animated, Platform, Pressable, ScrollView, View, type ViewStyle } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { Text } from "@/components/ui/Text";
import { useAppColorScheme, useThemeColors } from "@/lib/theme";
import { cn } from "@/lib/utils";

import { useApp } from "./AppContext";

export function LiquidScreen({ children }: { children: ReactNode }) {
  const dark = useAppColorScheme() === "dark";
  return (
    <LinearGradient
      colors={dark ? ["#061121", "#0c2240", "#08172d"] : ["#dff1ff", "#eff8ff", "#d4ecff"]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={{ flex: 1 }}
    >
      <View
        pointerEvents="none"
        style={{
          position: "absolute",
          top: -70,
          right: -60,
          width: 240,
          height: 240,
          borderRadius: 120,
          backgroundColor: dark ? "rgba(56,189,248,0.2)" : "rgba(14,165,233,0.22)",
        }}
      />
      <View
        pointerEvents="none"
        style={{
          position: "absolute",
          bottom: 40,
          left: -70,
          width: 220,
          height: 220,
          borderRadius: 110,
          backgroundColor: dark ? "rgba(34,211,238,0.14)" : "rgba(56,189,248,0.18)",
        }}
      />
      <SafeAreaView style={{ flex: 1 }} edges={["top", "left", "right"]}>
        {children}
      </SafeAreaView>
    </LinearGradient>
  );
}

export function LiquidCard({
  children,
  className,
  style,
}: {
  children: ReactNode;
  className?: string;
  style?: ViewStyle;
}) {
  const dark = useAppColorScheme() === "dark";
  return (
    <View
      className={cn("rounded-3xl p-4", className)}
      style={[
        {
          backgroundColor: dark ? "rgba(16, 36, 66, 0.68)" : "rgba(255, 255, 255, 0.72)",
          borderWidth: 1,
          borderColor: dark ? "rgba(125, 211, 252, 0.22)" : "rgba(255, 255, 255, 0.88)",
        },
        Platform.OS === "web"
          ? ({ backdropFilter: "blur(22px) saturate(185%)" } as ViewStyle)
          : {
              shadowColor: "#0284c7",
              shadowOpacity: dark ? 0.25 : 0.14,
              shadowRadius: 18,
              shadowOffset: { width: 0, height: 8 },
              elevation: 4,
            },
        style,
      ]}
    >
      {children}
    </View>
  );
}

const TILE_GRADIENTS = {
  sky: ["#0284c7", "#06b6d4"] as const,
  indigo: ["#1d4ed8", "#0284c7"] as const,
  emerald: ["#059669", "#0d9488"] as const,
  amber: ["#d97706", "#ea580c"] as const,
  rose: ["#e11d48", "#be123c"] as const,
  cyan: ["#0891b2", "#2563eb"] as const,
};

export function StatTile({
  label,
  value,
  hint,
  tone = "sky",
}: {
  label: string;
  value: string;
  hint?: string;
  tone?: keyof typeof TILE_GRADIENTS;
}) {
  return (
    <LinearGradient
      colors={TILE_GRADIENTS[tone]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={{
        flex: 1,
        minWidth: 145,
        borderRadius: 24,
        padding: 16,
        borderWidth: 1,
        borderColor: "rgba(255,255,255,0.32)",
      }}
    >
      <Text className="text-xs font-medium" style={{ color: "rgba(255,255,255,0.88)" }}>
        {label}
      </Text>
      <Text className="mt-1.5 text-2xl font-bold" style={{ color: "#ffffff" }} numberOfLines={1}>
        {value}
      </Text>
      {hint ? (
        <Text className="mt-1 text-xs" style={{ color: "rgba(255,255,255,0.8)" }} numberOfLines={1}>
          {hint}
        </Text>
      ) : null}
    </LinearGradient>
  );
}

export function JellyButton({
  label,
  onPress,
  variant = "primary",
  disabled = false,
  className,
}: {
  label: string;
  onPress: () => void;
  variant?: "primary" | "glass" | "danger";
  disabled?: boolean;
  className?: string;
}) {
  const scale = useRef(new Animated.Value(1)).current;
  const dark = useAppColorScheme() === "dark";

  const onPressIn = () => {
    Animated.spring(scale, {
      toValue: 0.93,
      useNativeDriver: true,
      speed: 40,
      bounciness: 10,
    }).start();
  };
  const onPressOut = () => {
    Animated.spring(scale, {
      toValue: 1,
      useNativeDriver: true,
      speed: 24,
      bounciness: 14,
    }).start();
  };

  return (
    <Animated.View
      style={{ transform: [{ scale }], opacity: disabled ? 0.55 : 1 }}
      className={className}
    >
      <Pressable
        accessibilityRole="button"
        disabled={disabled}
        onPressIn={onPressIn}
        onPressOut={onPressOut}
        onPress={() => {
          if (Platform.OS !== "web") void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          onPress();
        }}
      >
        {variant === "primary" ? (
          <LinearGradient
            colors={["#0284c7", "#06b6d4"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={{
              minHeight: 46,
              borderRadius: 18,
              alignItems: "center",
              justifyContent: "center",
              paddingHorizontal: 18,
              borderWidth: 1,
              borderColor: "rgba(255,255,255,0.35)",
            }}
          >
            <Text className="text-sm font-semibold" style={{ color: "#ffffff" }}>
              {label}
            </Text>
          </LinearGradient>
        ) : (
          <View
            style={{
              minHeight: 44,
              borderRadius: 18,
              alignItems: "center",
              justifyContent: "center",
              paddingHorizontal: 16,
              borderWidth: 1,
              backgroundColor:
                variant === "danger"
                  ? "rgba(225,29,72,0.14)"
                  : dark
                    ? "rgba(255,255,255,0.09)"
                    : "rgba(255,255,255,0.75)",
              borderColor:
                variant === "danger"
                  ? "rgba(225,29,72,0.35)"
                  : dark
                    ? "rgba(125,211,252,0.28)"
                    : "rgba(2,132,199,0.22)",
            }}
          >
            <Text
              className="text-sm font-semibold"
              style={{ color: variant === "danger" ? "#e11d48" : dark ? "#e0f2fe" : "#0c4a6e" }}
            >
              {label}
            </Text>
          </View>
        )}
      </Pressable>
    </Animated.View>
  );
}

export function TopHeader({ title, subtitle }: { title: string; subtitle?: string }) {
  const { lang, setLang, dark, toggleTheme } = useApp();
  return (
    <View className="flex-row items-center justify-between gap-2 px-5 pb-3 pt-2">
      <View className="flex-1">
        <Text variant="title" numberOfLines={1}>
          {title}
        </Text>
        {subtitle ? (
          <Text variant="caption" numberOfLines={1}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      <View className="flex-row items-center gap-2">
        <Pressable
          onPress={() => setLang(lang === "en" ? "bn" : "en")}
          className="rounded-full px-3 py-1.5"
          style={{
            backgroundColor: dark ? "rgba(56,189,248,0.16)" : "rgba(255,255,255,0.8)",
            borderWidth: 1,
            borderColor: dark ? "rgba(56,189,248,0.35)" : "rgba(2,132,199,0.2)",
          }}
        >
          <Text className="text-xs font-semibold text-primary">
            {lang === "en" ? "বাংলা" : "EN"}
          </Text>
        </Pressable>
        <Pressable
          onPress={toggleTheme}
          className="rounded-full px-3 py-1.5"
          style={{
            backgroundColor: dark ? "rgba(56,189,248,0.16)" : "rgba(255,255,255,0.8)",
            borderWidth: 1,
            borderColor: dark ? "rgba(56,189,248,0.35)" : "rgba(2,132,199,0.2)",
          }}
        >
          <Text className="text-xs font-semibold text-primary">{dark ? "☀" : "☾"}</Text>
        </Pressable>
      </View>
    </View>
  );
}

export function GlassTabBar<T extends string>({
  tabs,
  active,
  onSelect,
}: {
  tabs: { id: T; label: string }[];
  active: T;
  onSelect: (id: T) => void;
}) {
  const dark = useAppColorScheme() === "dark";
  const colors = useThemeColors();
  return (
    <View className="px-3 pb-3 pt-2">
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: 6, paddingHorizontal: 4, paddingVertical: 4 }}
        style={{
          borderRadius: 999,
          backgroundColor: dark ? "rgba(12, 30, 56, 0.84)" : "rgba(255, 255, 255, 0.82)",
          borderWidth: 1,
          borderColor: dark ? "rgba(125, 211, 252, 0.25)" : "rgba(255, 255, 255, 0.92)",
        }}
      >
        {tabs.map((tab) => {
          const isActive = tab.id === active;
          return (
            <Pressable
              key={tab.id}
              onPress={() => {
                if (Platform.OS !== "web") void Haptics.selectionAsync();
                onSelect(tab.id);
              }}
              style={{
                borderRadius: 999,
                paddingHorizontal: 14,
                paddingVertical: 10,
                backgroundColor: isActive ? colors.primary : "transparent",
              }}
            >
              <Text
                className="text-xs font-semibold"
                style={{ color: isActive ? colors.primaryForeground : colors.mutedForeground }}
              >
                {tab.label}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

export function EmptyView({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <LiquidCard className="items-center py-8">
      <Text variant="subtitle" className="text-center">
        {title}
      </Text>
      {subtitle ? (
        <Text variant="caption" className="mt-1 text-center">
          {subtitle}
        </Text>
      ) : null}
    </LiquidCard>
  );
}
