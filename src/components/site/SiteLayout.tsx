import { Link } from "@tanstack/react-router";
import { Menu } from "lucide-react";
import { useState, type ReactNode } from "react";

import { Logo } from "@/components/Logo";
import { PrefsControls } from "@/components/PrefsControls";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { useSession } from "@/hooks/use-session";
import { usePrefs } from "@/lib/prefs";

const links = [
  { to: "/features", en: "Features", bn: "ফিচার" },
  { to: "/pricing", en: "Pricing", bn: "মূল্য" },
  { to: "/about", en: "About", bn: "আমাদের কথা" },
  { to: "/faq", en: "FAQ", bn: "প্রশ্নোত্তর" },
  { to: "/contact", en: "Contact", bn: "যোগাযোগ" },
] as const;

function AccountButton() {
  const { t } = usePrefs();
  const { data: session } = useSession();
  if (session) {
    return (
      <Button asChild size="sm" className="rounded-full px-4">
        <Link to="/dashboard">{t("Dashboard", "ড্যাশবোর্ড")}</Link>
      </Button>
    );
  }
  return (
    <>
      <Button asChild variant="ghost" size="sm" className="hidden rounded-full sm:inline-flex">
        <Link to="/auth">{t("Sign in", "সাইন ইন")}</Link>
      </Button>
      <Button asChild size="sm" className="rounded-full px-4">
        <Link to="/auth" search={{ mode: "register" }}>
          {t("Start free", "ফ্রি শুরু করুন")}
        </Link>
      </Button>
    </>
  );
}

export function SiteLayout({ children }: { children: ReactNode }) {
  const { t } = usePrefs();
  const [open, setOpen] = useState(false);
  return (
    <div className="flex min-h-screen flex-col text-foreground">
      <div className="sticky top-0 z-30 px-3 pt-3 sm:px-4">
        <header className="glass-strong mx-auto flex h-15 w-full max-w-6xl items-center justify-between gap-3 rounded-full px-4 sm:px-5">
          <Link to="/" aria-label="HisabBook" className="jelly-btn shrink-0 rounded-xl">
            <Logo />
          </Link>
          <nav className="hidden items-center gap-1 md:flex">
            {links.map((l) => (
              <Link
                key={l.to}
                to={l.to}
                className="jelly-btn rounded-full px-3.5 py-1.5 text-sm font-medium text-muted-foreground hover:bg-accent/75 hover:text-foreground data-[status=active]:bg-grad-brand data-[status=active]:text-on-color data-[status=active]:shadow-sm"
              >
                {t(l.en, l.bn)}
              </Link>
            ))}
          </nav>
          <div className="flex items-center gap-1.5">
            <PrefsControls className="hidden items-center gap-0.5 sm:inline-flex" />
            <AccountButton />
            <Sheet open={open} onOpenChange={setOpen}>
              <SheetTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="rounded-full md:hidden"
                  aria-label={t("Menu", "মেনু")}
                >
                  <Menu className="size-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="right" className="glass-strong w-72 border-l border-white/30 p-5">
                <SheetHeader className="mb-4 p-0 text-left">
                  <SheetTitle>
                    <Logo />
                  </SheetTitle>
                </SheetHeader>
                <nav className="grid gap-1">
                  {links.map((l) => (
                    <Link
                      key={l.to}
                      to={l.to}
                      onClick={() => setOpen(false)}
                      className="jelly-btn flex min-h-11 items-center rounded-2xl px-3.5 text-sm font-medium hover:bg-accent/80"
                    >
                      {t(l.en, l.bn)}
                    </Link>
                  ))}
                  <Link
                    to="/auth"
                    onClick={() => setOpen(false)}
                    className="jelly-btn flex min-h-11 items-center rounded-2xl px-3.5 text-sm font-medium text-brand hover:bg-accent/80"
                  >
                    {t("Sign in", "সাইন ইন")}
                  </Link>
                </nav>
                <PrefsControls className="mt-4 inline-flex items-center gap-1" />
              </SheetContent>
            </Sheet>
          </div>
        </header>
      </div>
      <main className="flex-1">{children}</main>
      <footer className="relative mt-10 overflow-hidden bg-grad-navy text-hero-foreground">
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -left-24 -top-24 size-72 rounded-full bg-cyan/25 blur-3xl"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 right-10 size-80 rounded-full bg-brand/25 blur-3xl"
        />
        <div className="relative mx-auto grid w-full max-w-6xl gap-6 px-4 py-12 sm:grid-cols-[1.5fr_1fr_1fr]">
          <div>
            <Logo onDark />
            <p className="mt-3 max-w-xs text-sm text-white/75">
              {t("Smart Work Management. Simple Hisab.", "স্মার্ট কাজের ব্যবস্থাপনা। সহজ হিসাব।")}
            </p>
          </div>
          <div className="grid content-start gap-2 text-sm">
            <p className="font-semibold text-white">{t("Product", "প্রোডাক্ট")}</p>
            {links.slice(0, 3).map((l) => (
              <Link
                key={l.to}
                to={l.to}
                className="text-white/70 transition-colors hover:text-cyan"
              >
                {t(l.en, l.bn)}
              </Link>
            ))}
          </div>
          <div className="grid content-start gap-2 text-sm">
            <p className="font-semibold text-white">{t("Help", "সহায়তা")}</p>
            <Link to="/faq" className="text-white/70 transition-colors hover:text-cyan">
              {t("FAQ", "প্রশ্নোত্তর")}
            </Link>
            <Link to="/contact" className="text-white/70 transition-colors hover:text-cyan">
              {t("Contact", "যোগাযোগ")}
            </Link>
            <Link to="/privacy" className="text-white/70 transition-colors hover:text-cyan">
              {t("Privacy Policy", "গোপনীয়তা নীতি")}
            </Link>
            <Link to="/terms" className="text-white/70 transition-colors hover:text-cyan">
              {t("Terms & Conditions", "শর্তাবলী")}
            </Link>
          </div>
        </div>
        <div className="relative border-t border-white/10 py-4 text-center text-xs text-white/60">
          © {new Date().getFullYear()} HisabBook ·{" "}
          {t("Built with Liquid Glass precision", "স্মার্ট কাজের ব্যবস্থাপনা")}
        </div>
      </footer>
    </div>
  );
}

export function PageHero({ title, text }: { title: string; text: string }) {
  return (
    <section className="mx-auto mt-4 w-full max-w-6xl px-4">
      <div className="aurora-bg relative overflow-hidden rounded-[2rem] border border-white/25 bg-hero px-6 py-14 text-hero-foreground shadow-glow sm:px-12 sm:py-20">
        <span
          aria-hidden="true"
          className="blob-liquid pointer-events-none absolute -right-20 -top-24 size-80 bg-cyan/35 blur-3xl"
        />
        <span
          aria-hidden="true"
          className="float-slow pointer-events-none absolute -bottom-24 left-10 size-72 rounded-full bg-white/15 blur-3xl"
        />
        <div className="relative">
          <h1 className="max-w-3xl text-3xl font-semibold sm:text-5xl">{title}</h1>
          <p className="mt-4 max-w-2xl text-base text-white/85 sm:text-lg">{text}</p>
        </div>
      </div>
    </section>
  );
}
