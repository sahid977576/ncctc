import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

export type Lang = "en" | "bn";
export type Theme = "light" | "dark";

interface Prefs {
  lang: Lang;
  theme: Theme;
  setLang: (l: Lang) => void;
  setTheme: (t: Theme) => void;
  /** Pick the English or Bengali wording for the current language. */
  t: (en: string, bn: string) => string;
}

const PrefsContext = createContext<Prefs | null>(null);

export function PrefsProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>("en");
  const [theme, setThemeState] = useState<Theme>("light");

  // Saved choices are read after hydration so server and first client render agree.
  useEffect(() => {
    const savedLang = window.localStorage.getItem("hb.lang");
    if (savedLang === "bn" || savedLang === "en") setLangState(savedLang);
    const savedTheme = window.localStorage.getItem("hb.theme");
    if (savedTheme === "dark" || savedTheme === "light") setThemeState(savedTheme);
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
  }, [theme]);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const setLang = useCallback((l: Lang) => {
    setLangState(l);
    window.localStorage.setItem("hb.lang", l);
  }, []);
  const setTheme = useCallback((t: Theme) => {
    setThemeState(t);
    window.localStorage.setItem("hb.theme", t);
  }, []);

  const value = useMemo<Prefs>(
    () => ({ lang, theme, setLang, setTheme, t: (en, bn) => (lang === "bn" ? bn : en) }),
    [lang, theme, setLang, setTheme],
  );
  return <PrefsContext.Provider value={value}>{children}</PrefsContext.Provider>;
}

export function usePrefs(): Prefs {
  const ctx = useContext(PrefsContext);
  if (!ctx) throw new Error("usePrefs must be used inside PrefsProvider");
  return ctx;
}
