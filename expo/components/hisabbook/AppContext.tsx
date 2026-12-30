import AsyncStorage from "@react-native-async-storage/async-storage";
import { colorScheme } from "nativewind";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import { supabase } from "@/integrations/supabase/client";
import {
  checkSessionVerifiedApi,
  loadMobileSession,
  type Lang,
  type MobileSession,
} from "@/lib/hisabbook";
import { useAppColorScheme } from "@/lib/theme";

interface AppCtx {
  lang: Lang;
  setLang: (l: Lang) => void;
  dark: boolean;
  toggleTheme: () => void;
  t: (en: string, bn: string) => string;
  session: MobileSession | null;
  loading: boolean;
  refreshSession: () => Promise<MobileSession | null>;
  signOut: () => Promise<void>;
}

const AppContext = createContext<AppCtx | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const scheme = useAppColorScheme();
  const [lang, setLangState] = useState<Lang>("en");
  const [session, setSession] = useState<MobileSession | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshSession = useCallback(async () => {
    try {
      const { data } = await supabase.auth.getSession();
      const accessToken = data.session?.access_token;
      if (accessToken) {
        const verified = await checkSessionVerifiedApi(accessToken);
        if (verified === false) {
          await supabase.auth.signOut();
          setSession(null);
          return null;
        }
      }
      const next = await loadMobileSession();
      setSession(next);
      return next;
    } catch {
      setSession(null);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void AsyncStorage.getItem("hb.lang").then((saved) => {
      if (saved === "bn" || saved === "en") setLangState(saved);
    });
    void refreshSession();
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_IN" || event === "USER_UPDATED") {
        void refreshSession();
      } else if (event === "SIGNED_OUT") {
        setSession(null);
        setLoading(false);
      }
    });
    return () => data.subscription.unsubscribe();
  }, [refreshSession]);

  const setLang = useCallback((l: Lang) => {
    setLangState(l);
    void AsyncStorage.setItem("hb.lang", l);
  }, []);

  const toggleTheme = useCallback(() => {
    colorScheme.set(scheme === "dark" ? "light" : "dark");
  }, [scheme]);

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
    setSession(null);
  }, []);

  const value = useMemo<AppCtx>(
    () => ({
      lang,
      setLang,
      dark: scheme === "dark",
      toggleTheme,
      t: (en, bn) => (lang === "bn" ? bn : en),
      session,
      loading,
      refreshSession,
      signOut,
    }),
    [lang, setLang, scheme, toggleTheme, session, loading, refreshSession, signOut],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppCtx {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside AppProvider");
  return ctx;
}
