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
      <Button asChild size="sm">
        <Link to="/dashboard">{t("Dashboard", "ড্যাশবোর্ড")}</Link>
      </Button>
    );
  }
  return (
    <>
      <Button asChild variant="ghost" size="sm" className="hidden sm:inline-flex">
        <Link to="/auth">{t("Sign in", "সাইন ইন")}</Link>
      </Button>
      <Button asChild size="sm">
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
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <header className="sticky top-0 z-30 border-b bg-background/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-3 px-4">
          <Link to="/" aria-label="HisabBook">
            <Logo />
          </Link>
          <nav className="hidden items-center gap-1 md:flex">
            {links.map((l) => (
              <Link
                key={l.to}
                to={l.to}
                className="rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground data-[status=active]:text-foreground"
              >
                {t(l.en, l.bn)}
              </Link>
            ))}
          </nav>
          <div className="flex items-center gap-1">
            <PrefsControls className="hidden items-center gap-1 sm:flex" />
            <AccountButton />
            <Sheet open={open} onOpenChange={setOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" className="md:hidden" aria-label={t("Menu", "মেনু")}>
                  <Menu className="size-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="right" className="w-72 p-5">
                <SheetHeader className="mb-4 p-0 text-left">
                  <SheetTitle>
                    <Logo />
                  </SheetTitle>
                </SheetHeader>
                <nav className="grid gap-1">
                  {links.map((l) => (
                    <Link key={l.to} to={l.to} onClick={() => setOpen(false)} className="flex min-h-11 items-center rounded-md px-3 text-sm font-medium hover:bg-accent">
                      {t(l.en, l.bn)}
                    </Link>
                  ))}
                  <Link to="/auth" onClick={() => setOpen(false)} className="flex min-h-11 items-center rounded-md px-3 text-sm font-medium hover:bg-accent">
                    {t("Sign in", "সাইন ইন")}
                  </Link>
                </nav>
                <PrefsControls className="mt-4 flex items-center gap-1" />
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </header>
      <main className="flex-1">{children}</main>
      <footer className="bg-grad-navy text-hero-foreground">
        <div className="mx-auto grid w-full max-w-6xl gap-6 px-4 py-10 sm:grid-cols-[1.5fr_1fr_1fr]">
          <div>
            <Logo onDark />
            <p className="mt-3 max-w-xs text-sm text-hero-foreground/70">
              {t("Smart Work Management. Simple Hisab.", "স্মার্ট কাজের ব্যবস্থাপনা। সহজ হিসাব।")}
            </p>
          </div>
          <div className="grid content-start gap-2 text-sm">
            <p className="font-semibold">{t("Product", "প্রোডাক্ট")}</p>
            {links.slice(0, 3).map((l) => (
              <Link key={l.to} to={l.to} className="text-hero-foreground/70 hover:text-hero-foreground">
                {t(l.en, l.bn)}
              </Link>
            ))}
          </div>
          <div className="grid content-start gap-2 text-sm">
            <p className="font-semibold">{t("Help", "সহায়তা")}</p>
            <Link to="/faq" className="text-hero-foreground/70 hover:text-hero-foreground">{t("FAQ", "প্রশ্নোত্তর")}</Link>
            <Link to="/contact" className="text-hero-foreground/70 hover:text-hero-foreground">{t("Contact", "যোগাযোগ")}</Link>
            <Link to="/privacy" className="text-hero-foreground/70 hover:text-hero-foreground">{t("Privacy Policy", "গোপনীয়তা নীতি")}</Link>
            <Link to="/terms" className="text-hero-foreground/70 hover:text-hero-foreground">{t("Terms & Conditions", "শর্তাবলী")}</Link>
          </div>
        </div>
        <div className="border-t border-hero-foreground/10 py-4 text-center text-xs text-hero-foreground/60">© {new Date().getFullYear()} HisabBook</div>
      </footer>
    </div>
  );
}

export function PageHero({ title, text }: { title: string; text: string }) {
  return (
    <section className="relative overflow-hidden bg-hero text-hero-foreground">
      <span aria-hidden="true" className="float-slow pointer-events-none absolute -right-20 -top-24 size-80 rounded-full bg-grad-cyan opacity-30 blur-3xl" />
      <div className="relative mx-auto w-full max-w-6xl px-4 py-14 sm:py-20">
        <h1 className="max-w-3xl text-3xl font-semibold sm:text-5xl">{title}</h1>
        <p className="mt-4 max-w-2xl text-base text-hero-foreground/80 sm:text-lg">{text}</p>
      </div>
    </section>
  );
}
