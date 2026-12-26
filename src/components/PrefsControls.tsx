import { Languages, Moon, Sun } from "lucide-react";

import { usePrefs } from "@/lib/prefs";
import { cn } from "@/lib/utils";

export function PrefsControls({ className }: { className?: string }) {
  const { lang, setLang, theme, setTheme, t } = usePrefs();
  return (
    <div className={cn("glass-pill inline-flex items-center gap-0.5 rounded-full p-1", className)}>
      <button
        type="button"
        onClick={() => setLang(lang === "en" ? "bn" : "en")}
        aria-label={t("Switch to Bengali", "ইংরেজিতে দেখুন")}
        className="jelly-btn inline-flex h-7 items-center gap-1.5 rounded-full px-2.5 text-xs font-semibold text-foreground/85 hover:bg-accent/70 hover:text-foreground"
      >
        <Languages className="size-3.5 text-brand" />
        <span>{lang === "en" ? "বাংলা" : "EN"}</span>
      </button>
      <button
        type="button"
        onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
        aria-label={theme === "dark" ? t("Light mode", "লাইট মোড") : t("Dark mode", "ডার্ক মোড")}
        className="jelly-btn grid size-7 place-items-center rounded-full text-foreground/85 hover:bg-accent/70 hover:text-foreground"
      >
        {theme === "dark" ? (
          <Sun className="size-3.5 text-amber" />
        ) : (
          <Moon className="size-3.5 text-primary" />
        )}
      </button>
    </div>
  );
}
