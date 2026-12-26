import { BlurView } from "expo-blur";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  Animated,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  type LayoutChangeEvent,
  type ViewStyle,
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Circle, Path, Rect } from "react-native-svg";

import { Text } from "@/components/ui/Text";
import { useAppColorScheme, useThemeColors } from "@/lib/theme";
import { cn } from "@/lib/utils";

import { useApp } from "./AppContext";

export type GlassIconName =
  | "home"
  | "calendar"
  | "users"
  | "wallet"
  | "folder"
  | "grid"
  | "chart"
  | "message"
  | "user"
  | "settings"
  | "shield"
  | "chevron"
  | "logout"
  | "globe"
  | "sun"
  | "moon";

export function GlassIcon({
  name,
  color = "#0284c7",
  size = 21,
  strokeWidth = 1.9,
}: {
  name: GlassIconName;
  color?: string;
  size?: number;
  strokeWidth?: number;
}) {
  const common = {
    stroke: color,
    strokeWidth,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    fill: "none",
  };
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {name === "home" ? (
        <Path
          d="M3 10.5L12 3l9 7.5V20a1 1 0 0 1-1 1h-5.5v-6.5h-5V21H4a1 1 0 0 1-1-1z"
          {...common}
        />
      ) : name === "calendar" ? (
        <>
          <Rect x="3" y="5" width="18" height="16" rx="3" {...common} />
          <Path d="M8 3v4M16 3v4M3 10h18M9 15l2 2 4-4" {...common} />
        </>
      ) : name === "users" ? (
        <>
          <Circle cx="9" cy="8" r="3.5" {...common} />
          <Path d="M2.5 19.5c0-3 2.9-5.5 6.5-5.5s6.5 2.5 6.5 5.5" {...common} />
          <Circle cx="17" cy="9" r="2.5" {...common} />
          <Path d="M18.5 14.3c1.8.6 3 2.1 3 4.2" {...common} />
        </>
      ) : name === "wallet" ? (
        <>
          <Rect x="3" y="5" width="18" height="14" rx="3" {...common} />
          <Path d="M16 12h5M3 9h18" {...common} />
          <Circle cx="16.5" cy="12" r="0.8" fill={color} />
        </>
      ) : name === "folder" ? (
        <Path
          d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"
          {...common}
        />
      ) : name === "grid" ? (
        <>
          <Rect x="4" y="4" width="6.5" height="6.5" rx="2" {...common} />
          <Rect x="13.5" y="4" width="6.5" height="6.5" rx="2" {...common} />
          <Rect x="4" y="13.5" width="6.5" height="6.5" rx="2" {...common} />
          <Rect x="13.5" y="13.5" width="6.5" height="6.5" rx="2" {...common} />
        </>
      ) : name === "chart" ? (
        <>
          <Path d="M4 20V10M10 20V4M16 20v-7M22 20H2" {...common} />
        </>
      ) : name === "message" ? (
        <Path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1.1-4.8A8 8 0 1 1 21 12z" {...common} />
      ) : name === "user" ? (
        <>
          <Circle cx="12" cy="8" r="4" {...common} />
          <Path d="M4.5 20c0-3.6 3.4-6.5 7.5-6.5s7.5 2.9 7.5 6.5" {...common} />
        </>
      ) : name === "settings" ? (
        <>
          <Circle cx="12" cy="12" r="3" {...common} />
          <Path
            d="M19.4 15a1.6 1.6 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.6 1.6 0 0 0-1.8-.3 1.6 1.6 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.6 1.6 0 0 0-1-1.5 1.6 1.6 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.6 1.6 0 0 0 .3-1.8 1.6 1.6 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.6 1.6 0 0 0 1.5-1 1.6 1.6 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.6 1.6 0 0 0 1.8.3H9a1.6 1.6 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.6 1.6 0 0 0 1 1.5 1.6 1.6 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.6 1.6 0 0 0-.3 1.8V9a1.6 1.6 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.6 1.6 0 0 0-1.5 1z"
            {...common}
          />
        </>
      ) : name === "shield" ? (
        <Path d="M12 3l7 3v5c0 5-3.2 8.7-7 10-3.8-1.3-7-5-7-10V6l7-3z" {...common} />
      ) : name === "chevron" ? (
        <Path d="M9 6l6 6-6 6" {...common} />
      ) : name === "logout" ? (
        <Path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" {...common} />
      ) : name === "globe" ? (
        <>
          <Circle cx="12" cy="12" r="9" {...common} />
          <Path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" {...common} />
        </>
      ) : name === "sun" ? (
        <>
          <Circle cx="12" cy="12" r="4" {...common} />
          <Path
            d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"
            {...common}
          />
        </>
      ) : (
        <Path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" {...common} />
      )}
    </Svg>
  );
}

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
          backgroundColor: dark ? "rgba(16, 36, 66, 0.72)" : "rgba(255, 255, 255, 0.78)",
          borderWidth: 1,
          borderColor: dark ? "rgba(125, 211, 252, 0.24)" : "rgba(255, 255, 255, 0.92)",
        },
        Platform.OS === "web"
          ? ({
              backdropFilter: "blur(24px) saturate(190%)",
              WebkitBackdropFilter: "blur(24px) saturate(190%)",
            } as ViewStyle)
          : {
              shadowColor: "#0284c7",
              shadowOpacity: dark ? 0.26 : 0.14,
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
        borderRadius: 26,
        padding: 16,
        borderWidth: 1,
        borderColor: "rgba(255,255,255,0.34)",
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
      speed: 42,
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
              borderRadius: 22,
              alignItems: "center",
              justifyContent: "center",
              paddingHorizontal: 18,
              borderWidth: 1,
              borderColor: "rgba(255,255,255,0.38)",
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
              borderRadius: 22,
              alignItems: "center",
              justifyContent: "center",
              paddingHorizontal: 16,
              borderWidth: 1,
              backgroundColor:
                variant === "danger"
                  ? "rgba(225,29,72,0.14)"
                  : dark
                    ? "rgba(255,255,255,0.1)"
                    : "rgba(255,255,255,0.8)",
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

/** iOS 26 / 27 sliding glass segmented control with spring pill thumb. */
export function LiquidSegmented<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { id: T; label: string }[];
  value: T | "";
  onChange: (id: T) => void;
}) {
  const dark = useAppColorScheme() === "dark";
  const [width, setWidth] = useState(0);
  const rawIdx = options.findIndex((o) => o.id === value);
  const hasSelection = rawIdx >= 0;
  const idx = hasSelection ? rawIdx : 0;
  const translateX = useRef(new Animated.Value(0)).current;
  const segWidth = width > 0 ? (width - 8) / options.length : 0;

  useEffect(() => {
    if (segWidth <= 0 || !hasSelection) return;
    Animated.spring(translateX, {
      toValue: idx * segWidth,
      useNativeDriver: true,
      speed: 28,
      bounciness: 10,
    }).start();
  }, [idx, segWidth, hasSelection, translateX]);

  return (
    <View
      onLayout={(e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width)}
      style={{
        flexDirection: "row",
        borderRadius: 999,
        padding: 4,
        backgroundColor: dark ? "rgba(12, 30, 56, 0.72)" : "rgba(219, 238, 252, 0.85)",
        borderWidth: 1,
        borderColor: dark ? "rgba(125, 211, 252, 0.2)" : "rgba(255, 255, 255, 0.9)",
        position: "relative",
      }}
    >
      {segWidth > 0 && hasSelection ? (
        <Animated.View
          pointerEvents="none"
          style={{
            position: "absolute",
            top: 4,
            bottom: 4,
            left: 4,
            width: segWidth,
            borderRadius: 999,
            transform: [{ translateX }],
            backgroundColor: dark ? "rgba(56, 189, 248, 0.95)" : "#0284c7",
            shadowColor: "#0284c7",
            shadowOpacity: 0.35,
            shadowRadius: 8,
            shadowOffset: { width: 0, height: 3 },
            elevation: 3,
          }}
        />
      ) : null}
      {options.map((opt) => {
        const active = opt.id === value;
        return (
          <Pressable
            key={opt.id}
            onPress={() => {
              if (Platform.OS !== "web") void Haptics.selectionAsync();
              onChange(opt.id);
            }}
            style={{
              flex: 1,
              alignItems: "center",
              justifyContent: "center",
              paddingVertical: 9,
              borderRadius: 999,
            }}
          >
            <Text
              className="text-xs font-semibold"
              numberOfLines={1}
              style={{
                color: active ? (dark ? "#061426" : "#ffffff") : dark ? "#cde6f8" : "#0c4a6e",
              }}
            >
              {opt.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/** iOS 26 / 27 Settings-style grouped menu row. */
export function LiquidMenuRow({
  icon,
  label,
  value,
  tint = "#0284c7",
  destructive = false,
  onPress,
}: {
  icon: GlassIconName;
  label: string;
  value?: string;
  tint?: string;
  destructive?: boolean;
  onPress: () => void;
}) {
  const dark = useAppColorScheme() === "dark";
  return (
    <Pressable
      onPress={() => {
        if (Platform.OS !== "web") void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        onPress();
      }}
      style={({ pressed }) => ({
        flexDirection: "row",
        alignItems: "center",
        paddingVertical: 12,
        paddingHorizontal: 14,
        borderRadius: 18,
        backgroundColor: pressed
          ? dark
            ? "rgba(56,189,248,0.14)"
            : "rgba(2,132,199,0.08)"
          : "transparent",
      })}
    >
      <View
        style={{
          width: 34,
          height: 34,
          borderRadius: 11,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: destructive ? "rgba(225,29,72,0.16)" : tint,
          marginRight: 12,
        }}
      >
        <GlassIcon name={icon} color={destructive ? "#e11d48" : "#ffffff"} size={18} />
      </View>
      <Text
        className="flex-1 text-sm font-semibold"
        style={{ color: destructive ? "#e11d48" : dark ? "#f0f8ff" : "#0f1c30" }}
      >
        {label}
      </Text>
      {value ? (
        <Text className="mr-2 text-xs font-medium text-muted-foreground">{value}</Text>
      ) : null}
      {!destructive ? (
        <GlassIcon name="chevron" color={dark ? "#7da8cc" : "#6b8aa6"} size={16} />
      ) : null}
    </Pressable>
  );
}

/** iOS 26 / 27 frosted bottom Action Sheet / Menu. */
export function LiquidMenuSheet({
  visible,
  title,
  onClose,
  children,
}: {
  visible: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const dark = useAppColorScheme() === "dark";
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable
        onPress={onClose}
        style={{ flex: 1, justifyContent: "flex-end", backgroundColor: "rgba(6, 17, 33, 0.42)" }}
      >
        <Pressable
          onPress={(e) => e.stopPropagation()}
          style={[
            {
              borderTopLeftRadius: 34,
              borderTopRightRadius: 34,
              paddingTop: 10,
              paddingHorizontal: 18,
              paddingBottom: Math.max(22, insets.bottom + 14),
              backgroundColor: dark ? "rgba(14, 31, 56, 0.94)" : "rgba(244, 250, 255, 0.95)",
              borderTopWidth: 1,
              borderColor: dark ? "rgba(125,211,252,0.28)" : "rgba(255,255,255,0.95)",
              overflow: "hidden",
            },
            Platform.OS === "web"
              ? ({
                  backdropFilter: "blur(32px) saturate(210%)",
                  WebkitBackdropFilter: "blur(32px) saturate(210%)",
                } as ViewStyle)
              : null,
          ]}
        >
          <View
            style={{
              width: 38,
              height: 5,
              borderRadius: 99,
              backgroundColor: dark ? "rgba(255,255,255,0.28)" : "rgba(15,28,48,0.18)",
              alignSelf: "center",
              marginBottom: 14,
            }}
          />
          <Text variant="subtitle" className="mb-2 px-2">
            {title}
          </Text>
          <ScrollView style={{ maxHeight: 420 }}>{children}</ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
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
      <View
        className="flex-row items-center gap-1 rounded-full p-1"
        style={[
          {
            backgroundColor: dark ? "rgba(16, 36, 66, 0.78)" : "rgba(255, 255, 255, 0.86)",
            borderWidth: 1,
            borderColor: dark ? "rgba(125, 211, 252, 0.28)" : "rgba(255, 255, 255, 0.96)",
          },
          Platform.OS === "web"
            ? ({
                backdropFilter: "blur(20px) saturate(190%)",
                WebkitBackdropFilter: "blur(20px) saturate(190%)",
              } as ViewStyle)
            : null,
        ]}
      >
        <Pressable
          onPress={() => setLang(lang === "en" ? "bn" : "en")}
          className="rounded-full px-2.5 py-1.5"
        >
          <Text className="text-xs font-semibold text-primary">
            {lang === "en" ? "বাংলা" : "EN"}
          </Text>
        </Pressable>
        <Pressable
          onPress={toggleTheme}
          style={{
            width: 30,
            height: 30,
            borderRadius: 15,
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: dark ? "rgba(56,189,248,0.16)" : "rgba(2,132,199,0.08)",
          }}
        >
          <GlassIcon name={dark ? "sun" : "moon"} color={dark ? "#fbbf24" : "#0284c7"} size={15} />
        </Pressable>
      </View>
    </View>
  );
}

/**
 * Authentic iOS 26 / 27 Floating Liquid Glass Capsule Tab Bar.
 * Uses native BlurView + animated sliding active pill + crisp vector icons + safe-area inset.
 */
export function GlassTabBar<T extends string>({
  tabs,
  active,
  onSelect,
  onMorePress,
  moreActive = false,
  moreLabel = "More",
}: {
  tabs: { id: T; label: string; icon: GlassIconName }[];
  active: T;
  onSelect: (id: T) => void;
  onMorePress?: () => void;
  moreActive?: boolean;
  moreLabel?: string;
}) {
  const dark = useAppColorScheme() === "dark";
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const [barWidth, setBarWidth] = useState(0);
  const slotCount = tabs.length + (onMorePress ? 1 : 0);
  const activeIndex = moreActive
    ? tabs.length
    : Math.max(
        0,
        tabs.findIndex((t) => t.id === active),
      );
  const pillWidth = barWidth > 0 ? (barWidth - 12) / slotCount : 0;
  const translateX = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (pillWidth <= 0) return;
    Animated.parallel([
      Animated.spring(translateX, {
        toValue: activeIndex * pillWidth,
        useNativeDriver: true,
        speed: 28,
        bounciness: 11,
      }),
      Animated.sequence([
        Animated.timing(scaleAnim, { toValue: 0.92, duration: 75, useNativeDriver: true }),
        Animated.spring(scaleAnim, {
          toValue: 1,
          useNativeDriver: true,
          speed: 30,
          bounciness: 14,
        }),
      ]),
    ]).start();
  }, [activeIndex, pillWidth, translateX, scaleAnim]);

  const innerContent = (
    <View
      onLayout={(e: LayoutChangeEvent) => setBarWidth(e.nativeEvent.layout.width)}
      style={{
        flexDirection: "row",
        alignItems: "center",
        padding: 6,
        position: "relative",
      }}
    >
      {pillWidth > 0 ? (
        <Animated.View
          pointerEvents="none"
          style={{
            position: "absolute",
            top: 6,
            left: 6,
            height: 50,
            width: pillWidth,
            borderRadius: 999,
            backgroundColor: dark ? "#0ea5e9" : "#0284c7",
            transform: [{ translateX }, { scale: scaleAnim }],
            overflow: "hidden",
          }}
        >
          <LinearGradient
            colors={dark ? ["#0ea5e9", "#06b6d4"] : ["#0284c7", "#06b6d4"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[
              StyleSheet.absoluteFillObject,
              { borderRadius: 999, borderWidth: 1, borderColor: "rgba(255,255,255,0.35)" },
            ]}
          />
        </Animated.View>
      ) : null}

      {tabs.map((tab) => {
        const isActive = !moreActive && tab.id === active;
        const tint = isActive ? "#ffffff" : colors.mutedForeground;
        return (
          <Pressable
            key={tab.id}
            accessibilityRole="tab"
            accessibilityState={{ selected: isActive }}
            onPress={() => {
              if (Platform.OS !== "web") void Haptics.selectionAsync();
              onSelect(tab.id);
            }}
            style={{
              flex: 1,
              minHeight: 50,
              alignItems: "center",
              justifyContent: "center",
              gap: 3,
              borderRadius: 999,
            }}
          >
            <GlassIcon name={tab.icon} color={tint} size={20} strokeWidth={isActive ? 2.2 : 1.8} />
            <Text
              numberOfLines={1}
              style={{
                fontSize: 10.5,
                fontWeight: isActive ? "700" : "600",
                color: tint,
              }}
            >
              {tab.label}
            </Text>
          </Pressable>
        );
      })}

      {onMorePress ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={moreLabel}
          onPress={() => {
            if (Platform.OS !== "web") void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            onMorePress();
          }}
          style={{
            flex: 1,
            minHeight: 50,
            alignItems: "center",
            justifyContent: "center",
            gap: 3,
            borderRadius: 999,
          }}
        >
          <GlassIcon
            name="grid"
            color={moreActive ? "#ffffff" : colors.mutedForeground}
            size={20}
            strokeWidth={moreActive ? 2.2 : 1.8}
          />
          <Text
            numberOfLines={1}
            style={{
              fontSize: 10.5,
              fontWeight: moreActive ? "700" : "600",
              color: moreActive ? "#ffffff" : colors.mutedForeground,
            }}
          >
            {moreLabel}
          </Text>
        </Pressable>
      ) : null}
    </View>
  );

  return (
    <View
      style={{
        paddingHorizontal: 14,
        paddingTop: 6,
        paddingBottom: Math.max(12, insets.bottom + 6),
        backgroundColor: "transparent",
      }}
    >
      <View
        style={[
          {
            borderRadius: 999,
            overflow: "hidden",
            borderWidth: 1,
            borderColor: dark ? "rgba(125, 211, 252, 0.3)" : "rgba(255, 255, 255, 0.94)",
            backgroundColor: dark ? "rgba(12, 30, 56, 0.8)" : "rgba(255, 255, 255, 0.86)",
          },
          Platform.OS === "web"
            ? ({
                backdropFilter: "blur(32px) saturate(210%)",
                WebkitBackdropFilter: "blur(32px) saturate(210%)",
                boxShadow: dark
                  ? "0 18px 42px -12px rgba(0,0,0,0.65), inset 0 1px 0 rgba(255,255,255,0.22)"
                  : "0 16px 36px -12px rgba(2,132,199,0.28), inset 0 1.5px 0 rgba(255,255,255,0.95)",
              } as ViewStyle)
            : {
                shadowColor: "#0284c7",
                shadowOpacity: dark ? 0.45 : 0.22,
                shadowRadius: 20,
                shadowOffset: { width: 0, height: 10 },
                elevation: 10,
              },
        ]}
      >
        {Platform.OS !== "web" ? (
          <BlurView
            pointerEvents="none"
            intensity={dark ? 55 : 70}
            tint={dark ? "dark" : "light"}
            style={StyleSheet.absoluteFillObject}
          />
        ) : null}
        {innerContent}
      </View>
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
