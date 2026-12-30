import { useQueryClient } from "@tanstack/react-query";
import { Link, useLocation, useNavigate, type LinkProps } from "@tanstack/react-router";
import { Lock, LogOut, type LucideIcon } from "lucide-react";
import { motion } from "motion/react";
import type { ReactNode } from "react";

import { Logo } from "@/components/Logo";
import { PrefsControls } from "@/components/PrefsControls";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useSession } from "@/hooks/use-session";
import { supabase } from "@/integrations/supabase/client";
import { usePrefs } from "@/lib/prefs";
import { cn } from "@/lib/utils";

export interface WorkerNavItem {
  to: NonNullable<LinkProps["to"]>;
  en: string;
  bn: string;
  icon: LucideIcon;
  exact?: boolean;
}

/**
 * Dedicated personal portal layout for Workers.
 * Visually and structurally separate from the Contractor Business Workspace and Super Admin Console:
 * no business sidebar, no quick search, no plan/billing badges, and no management controls.
 */
export function WorkerShell({ nav, children }: { nav: WorkerNavItem[]; children: ReactNode }) {
  const { t } = usePrefs();
  const { data: session } = useSession();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const pathname = useLocation({ select: (l) => l.pathname });
  const worker = session?.worker;

  async function signOut() {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    void navigate({ to: "/auth", replace: true });
  }

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top_left,oklch(0.92_0.06_175/55%),transparent_48%),radial-gradient(circle_at_bottom_right,oklch(0.91_0.05_225/55%),transparent_50%)] dark:bg-[radial-gradient(circle_at_top_left,oklch(0.24_0.06_175/40%),transparent_50%),radial-gradient(circle_at_bottom_right,oklch(0.22_0.06_230/45%),transparent_55%)]">
      {/* Top Personal Header */}
      <div className="no-print sticky top-0 z-20 px-3 pt-3 sm:px-6">
        <header className="glass-strong mx-auto flex h-15 max-w-4xl items-center justify-between gap-3 rounded-full border-emerald/25 px-3.5 sm:px-5">
          <div className="flex min-w-0 items-center gap-2.5">
            <Link to="/worker" aria-label="HisabBook" className="shrink-0">
              <Logo className="[&>span:last-child]:hidden sm:[&>span:last-child]:inline" />
            </Link>
            <span className="hidden h-5 w-px bg-border sm:block" />
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald">
              <Lock className="size-3" />
              {t("Worker Portal", "শ্রমিক পোর্টাল")}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <PrefsControls />
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="outline"
                  size="sm"
                  className="max-w-44 gap-2 rounded-full pl-1.5 pr-3"
                >
                  <span className="grid size-6 shrink-0 place-items-center rounded-full bg-emerald text-[11px] font-bold uppercase text-white">
                    {(worker?.name ?? "W").slice(0, 1)}
                  </span>
                  <span className="hidden truncate sm:inline">{worker?.name ?? ""}</span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="glass-strong w-56 rounded-2xl">
                <DropdownMenuLabel className="space-y-0.5">
                  <p className="truncate font-semibold">{worker?.name}</p>
                  <p className="allow-copy truncate font-mono text-xs font-normal text-muted-foreground">
                    {worker?.worker_code}
                  </p>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onSelect={() => void signOut()} className="rounded-xl">
                  <LogOut className="size-4" />
                  {t("Sign out", "সাইন আউট")}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        {/* Desktop Pill Tabs */}
        <nav
          aria-label={t("Worker navigation", "শ্রমিক মেনু")}
          className="glass-surface mx-auto mt-3 hidden max-w-4xl grid-cols-4 gap-1.5 rounded-full p-1.5 md:grid"
        >
          {nav.map((item) => {
            const active = item.exact
              ? pathname === item.to || pathname === `${item.to}/`
              : pathname.startsWith(item.to);
            return (
              <Link
                key={item.to}
                to={item.to}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "jelly-btn relative flex h-10 items-center justify-center gap-2 rounded-full px-4 text-sm font-semibold transition-colors",
                  active ? "text-white" : "text-muted-foreground hover:text-foreground",
                )}
              >
                {active ? (
                  <motion.span
                    layoutId="worker-desktop-active"
                    className="absolute inset-0 rounded-full bg-gradient-to-r from-emerald to-teal shadow-sm"
                    transition={{ type: "spring", stiffness: 360, damping: 28 }}
                  />
                ) : null}
                <item.icon className="relative size-4 shrink-0" />
                <span className="relative truncate">{t(item.en, item.bn)}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Main Worker Content */}
      <main className="mx-auto w-full max-w-4xl px-3.5 pb-[calc(6.5rem+env(safe-area-inset-bottom))] pt-5 sm:px-6 md:pb-12">
        <motion.div
          key={pathname}
          initial={{ opacity: 0.94, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ type: "spring", stiffness: 280, damping: 26 }}
        >
          {children}
        </motion.div>
      </main>

      {/* Mobile Floating Dock (4 personal tabs only) */}
      <nav
        aria-label={t("Worker mobile navigation", "শ্রমিক মোবাইল মেনু")}
        className="no-print glass-strong fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-30 mx-auto grid max-w-md grid-cols-4 items-center gap-1 rounded-[2rem] border-emerald/25 p-1.5 shadow-[0_18px_44px_-16px_oklch(0.32_0.12_175/40%)] md:hidden"
      >
        {nav.map((item) => {
          const active = item.exact
            ? pathname === item.to || pathname === `${item.to}/`
            : pathname.startsWith(item.to);
          return (
            <Link
              key={item.to}
              to={item.to}
              activeOptions={{ exact: item.exact ?? false }}
              aria-current={active ? "page" : undefined}
              className={cn(
                "jelly-btn relative flex min-h-13 min-w-0 flex-col items-center justify-center gap-0.5 rounded-[1.5rem] px-1 text-[10.5px] font-semibold",
                active ? "text-white" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {active ? (
                <motion.span
                  layoutId="worker-mobile-dock-active"
                  className="absolute inset-0 rounded-[1.5rem] bg-gradient-to-r from-emerald to-teal shadow-sm"
                  transition={{ type: "spring", stiffness: 380, damping: 28 }}
                />
              ) : null}
              <item.icon className="relative size-4.5" />
              <span className="relative max-w-full truncate">{t(item.en, item.bn)}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
