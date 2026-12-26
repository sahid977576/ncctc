import { DarkTheme, DefaultTheme, type Theme } from "expo-router";
import { colorScheme, useColorScheme } from "nativewind";
import { type ColorValue, DynamicColorIOS, Platform, StyleSheet } from "react-native";

export { innerRadius, radius } from "./radius";

export const space = { inline: 4, stack: 8, item: 12, inset: 16, margin: 20, group: 32, pause: 48, hero: 96 } as const;

export const hairline = StyleSheet.hairlineWidth;

// Hex mirror of the RGB channels in global.css — Sky Blue Liquid Glass palette.
export const palette = {
  light: {
    background: "#eaf4fc",
    foreground: "#0f1c30",
    card: "#ffffff",
    cardForeground: "#0f1c30",
    primary: "#0284c7",
    primaryForeground: "#ffffff",
    secondary: "#dbeefc",
    secondaryForeground: "#0c4a6e",
    muted: "#deeefa",
    mutedForeground: "#47607a",
    destructive: "#e11d48",
    destructiveForeground: "#ffffff",
    border: "#badcf5",
    input: "#e0f0fc",
  },
  dark: {
    background: "#081324",
    foreground: "#f0f8ff",
    card: "#10223c",
    cardForeground: "#f0f8ff",
    primary: "#38bdf8",
    primaryForeground: "#061426",
    secondary: "#183152",
    secondaryForeground: "#e0f2fe",
    muted: "#142a48",
    mutedForeground: "#94b8da",
    destructive: "#fb7185",
    destructiveForeground: "#100c18",
    border: "#244872",
    input: "#162c4a",
  },
} as const;

export type ColorScheme = keyof typeof palette;
export type ThemeColors = (typeof palette)[ColorScheme];

export function useAppColorScheme(): ColorScheme {
  return useColorScheme().colorScheme === "dark" ? "dark" : "light";
}

export function useThemeColors(): ThemeColors {
  return palette[useAppColorScheme()];
}

export function dynamicColor(light: string, dark: string): ColorValue {
  if (Platform.OS === "ios") return DynamicColorIOS({ light, dark });
  return colorScheme.get() === "dark" ? dark : light;
}

function navigationTheme(scheme: ColorScheme, base: Theme): Theme {
  const colors = palette[scheme];
  return {
    ...base,
    colors: {
      primary: colors.primary,
      background: colors.background,
      card: colors.card,
      text: colors.foreground,
      border: colors.border,
      notification: colors.destructive,
    },
  };
}

export const navigationThemes: Record<ColorScheme, Theme> = {
  light: navigationTheme("light", DefaultTheme),
  dark: navigationTheme("dark", DarkTheme),
};
