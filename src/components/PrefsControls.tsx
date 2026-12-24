import { Languages, Moon, Sun } from "lucide-react";

import { Button } from "@/components/ui/button";
import { usePrefs } from "@/lib/prefs";

export function PrefsControls({ className }: { className?: string }) {
  const { lang, setLang, theme, setTheme, t } = usePrefs();
  return (
    <div className={className ?? "flex items-center gap-1"}>
      <Button
        variant="ghost"
        size="sm"
        className="gap-1.5 text-inherit"
        onClick={() => setLang(lang === "en" ? "bn" : "en")}
        aria-label={t("Switch to Bengali", "ইংরেজিতে দেখুন")}
      >
        <Languages className="size-4" />
        {lang === "en" ? "বাংলা" : "English"}
      </Button>
      <Button
        variant="ghost"
        size="icon"
        className="text-inherit"
        onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
        aria-label={theme === "dark" ? t("Light mode", "লাইট মোড") : t("Dark mode", "ডার্ক মোড")}
      >
        {theme === "dark" ? <Sun className="size-4" /> : <Moon className="size-4" />}
      </Button>
    </div>
  );
}
