import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useLocation, useNavigate, type LinkProps } from "@tanstack/react-router";
import { Bell, ChevronsLeft, ChevronsRight, Crown, LogOut, Menu, type LucideIcon } from "lucide-react";
import { motion } from "motion/react";
import { useEffect, useState, type ReactNode } from "react";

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
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { useSession } from "@/hooks/use-session";
import { supabase } from "@/integrations/supabase/client";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { usePrefs } from "@/lib/prefs";
import { cn } from "@/lib/utils";

export interface NavItem {
  to: NonNullable<LinkProps["to"]>;
  en: string;
  bn: string;
  icon: LucideIcon;
  exact?: boolean;
}

const iconTints = ["text-cyan", "text-emerald", "text-amber", "text-rose", "text-violet", "text-coral", "text-teal", "text-brand"] as const;

function NavLinks({ nav, collapsed = false, onPick, group }: { nav: NavItem[]; collapsed?: boolean; onPick?: () => void; group: string }) {
  const { t } = usePrefs();
  const pathname = useLocation({ select: (l) => l.pathname });
  return (
    <nav className="grid gap-1">
      {nav.map((item, i) => {
        const active = item.exact ? pathname === item.to || pathname === `${item.to}/` : pathname.startsWith(item.to);
        const link = (
          <Link
            key={item.to}
            to={item.to}
            aria-current={active ? "page" : undefined}
            className={cn(
              "relative flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium transition-colors",
              collapsed && "justify-center px-0",
              active ? "text-sidebar-accent-foreground" : "text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
            )}
            {...(onPick ? { onClick: onPick } : {})}
          >
            {active ? (
              <motion.span layoutId={`nav-active-${group}`} className="absolute inset-0 rounded-xl bg-grad-brand shadow-glow" transition={{ type: "spring", duration: 0.45, bounce: 0.15 }} />
            ) : null}
            <item.icon className={cn("relative size-4.5 shrink-0", active ? "text-on-color" : iconTints[i % iconTints.length])} />
            {collapsed ? <span className="sr-only">{t(item.en, item.bn)}</span> : <span className="relative truncate">{t(item.en, item.bn)}</span>}
          </Link>
        );
        return collapsed ? (
          <Tooltip key={item.to}>
            <TooltipTrigger asChild>{link}</TooltipTrigger>
            <TooltipContent side="right">{t(item.en, item.bn)}</TooltipContent>
          </Tooltip>
        ) : (
          link
        );
      })}
    </nav>
  );
}

function Notifications({ userId }: { userId: string }) {
  const { t } = usePrefs();
  const qc = useQueryClient();
  const { data } = useQuery({
    queryKey: ["notifications", userId],
    queryFn: async () => {
      const res = await supabase
        .from("notifications")
        .select("id,title,body,read_at,created_at")
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .limit(20);
      if (res.error) throw res.error;
      return res.data;
    },
    enabled: userId !== "",
  });
  const unread = (data ?? []).filter((n) => !n.read_at).length;

  async function markRead() {
    if (unread === 0) return;
    await supabase.from("notifications").update({ read_at: new Date().toISOString() }).eq("user_id", userId).is("read_at", null);
    void qc.invalidateQueries({ queryKey: ["notifications", userId] });
  }

  return (
    <Popover onOpenChange={(open) => (open ? void markRead() : undefined)}>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" className="relative" aria-label={t("Notifications", "নোটিফিকেশন")}>
          <Bell className="size-4" />
          {unread > 0 ? (
            <span className="absolute -right-0.5 -top-0.5 grid min-w-4 place-items-center rounded-full bg-destructive px-1 text-[10px] font-semibold text-destructive-foreground">
              {unread}
            </span>
          ) : null}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 p-0">
        <div className="border-b px-4 py-3 text-sm font-semibold">{t("Notifications", "নোটিফিকেশন")}</div>
        <div className="max-h-80 overflow-y-auto">
          {(data ?? []).length === 0 ? (
            <p className="px-4 py-8 text-center text-sm text-muted-foreground">{t("No notifications yet.", "এখনও কোনো নোটিফিকেশন নেই।")}</p>
          ) : (
            (data ?? []).map((n) => (
              <div key={n.id} className="border-b px-4 py-3 last:border-b-0">
                <p className="text-sm font-medium">{n.title}</p>
                <p className="text-xs text-muted-foreground">{n.body}</p>
                <p className="mt-1 text-[11px] text-muted-foreground">{new Date(n.created_at).toLocaleString("en-GB")}</p>
              </div>
            ))
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}

export function AppShell({ nav, area, children }: { nav: NavItem[]; area: [string, string]; children: ReactNode }) {
  const { t } = usePrefs();
  const { data: session } = useSession();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [menuOpen, setMenuOpen] = useState(false);

  async function signOut() {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    void navigate({ to: "/auth", replace: true });
  }

  const displayName = session?.fullName || session?.email || "";
  const bottom = nav.slice(0, 4);
  const pathname = useLocation({ select: (l) => l.pathname });
  const [collapsed, setCollapsed] = useState(false);
  useEffect(() => {
    setCollapsed(window.localStorage.getItem("hb.sidebar") === "collapsed");
  }, []);
  function toggleSidebar() {
    setCollapsed((c) => {
      window.localStorage.setItem("hb.sidebar", c ? "open" : "collapsed");
      return !c;
    });
  }
  const plan = session?.contractor?.plan_code;

  return (
    <TooltipProvider delayDuration={150}>
    <div className={cn("min-h-screen bg-background transition-[padding] duration-300", collapsed ? "lg:pl-20" : "lg:pl-64")}>
      <aside className={cn("no-print fixed inset-y-0 left-0 z-30 hidden flex-col bg-grad-navy text-sidebar-foreground transition-[width] duration-300 lg:flex", collapsed ? "w-20" : "w-64")}>
        <span aria-hidden="true" className="pointer-events-none absolute -left-16 top-24 size-48 rounded-full bg-grad-brand opacity-25 blur-3xl" />
        <div className={cn("relative flex items-center justify-between gap-2 px-5 py-5", collapsed && "flex-col px-0")}>
          <Link to="/" className="text-sidebar-accent-foreground" aria-label="HisabBook">
            {collapsed ? <Logo onDark className="[&>span:last-child]:hidden" /> : <Logo onDark />}
          </Link>
          <button type="button" onClick={toggleSidebar} aria-label={collapsed ? t("Open sidebar", "সাইডবার খুলুন") : t("Collapse sidebar", "সাইডবার ছোট করুন")} className="grid size-8 place-items-center rounded-lg text-sidebar-foreground/70 transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground">
            {collapsed ? <ChevronsRight className="size-4" /> : <ChevronsLeft className="size-4" />}
          </button>
        </div>
        {collapsed ? null : <p className="relative px-5 pb-2 text-[11px] font-semibold uppercase tracking-widest text-sidebar-foreground/55">{t(area[0], area[1])}</p>}
        <div className="relative flex-1 overflow-y-auto px-3 pb-4">
          <NavLinks nav={nav} collapsed={collapsed} group="desktop" />
        </div>
        <div className={cn("relative m-3 rounded-2xl border border-sidebar-border bg-sidebar-accent p-3", collapsed && "grid place-items-center p-2")}>
          <div className="flex items-center gap-3">
            <span className="grid size-9 shrink-0 place-items-center rounded-full bg-grad-cyan text-sm font-semibold uppercase text-on-color">{displayName.slice(0, 1) || "U"}</span>
            {collapsed ? null : (
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-sidebar-accent-foreground">{displayName}</p>
                {plan ? (
                  <p className="mt-0.5 inline-flex items-center gap-1 rounded-full bg-amber/20 px-2 py-0.5 text-[11px] font-semibold capitalize text-amber"><Crown className="size-3" />{plan} {t("plan", "প্ল্যান")}</p>
                ) : (
                  <p className="truncate text-xs text-sidebar-foreground/65">{t(area[0], area[1])}</p>
                )}
              </div>
            )}
          </div>
        </div>
      </aside>

      <header className="no-print sticky top-0 z-20 flex h-14 items-center justify-between gap-2 border-b bg-background/80 px-4 backdrop-blur-xl lg:px-8">
        <div className="flex min-w-0 items-center gap-2">
          <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="lg:hidden" aria-label={t("Menu", "মেনু")}>
                <Menu className="size-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-72 border-sidebar-border bg-grad-navy p-4 text-sidebar-foreground">
              <SheetHeader className="mb-4 p-0 text-left">
                <SheetTitle className="text-sidebar-accent-foreground">
                  <Logo onDark />
                </SheetTitle>
              </SheetHeader>
              <NavLinks nav={nav} group="mobile" onPick={() => setMenuOpen(false)} />
            </SheetContent>
          </Sheet>
          <span className="truncate text-sm font-medium text-muted-foreground">
            {session?.contractor?.business_name ?? t(area[0], area[1])}
          </span>
        </div>
        <div className="flex items-center gap-1 text-foreground">
          <PrefsControls />
          <Notifications userId={session?.userId ?? ""} />
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm" className="max-w-40 gap-2">
                <span className="grid size-5 shrink-0 place-items-center rounded-full bg-grad-brand text-[10px] font-semibold uppercase text-on-color">
                  {displayName.slice(0, 1) || "U"}
                </span>
                <span className="hidden truncate sm:inline">{displayName}</span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuLabel className="truncate">{session?.worker?.login_id ?? session?.email}</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem onSelect={() => void signOut()}>
                <LogOut className="size-4" />
                {t("Sign out", "সাইন আউট")}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl px-4 pb-28 pt-6 lg:px-8 lg:pb-12">
        <motion.div key={pathname} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, ease: "easeOut" }}>
          {children}
        </motion.div>
      </main>

      <nav className="no-print fixed inset-x-0 bottom-0 z-20 grid grid-cols-4 border-t bg-background/95 backdrop-blur lg:hidden">
        {bottom.map((item) => (
          <Link
            key={item.to}
            to={item.to}
            activeOptions={{ exact: item.exact ?? false }}
            className="flex min-h-14 flex-col items-center justify-center gap-0.5 px-1 text-[11px] font-medium text-muted-foreground data-[status=active]:text-brand"
          >
            <item.icon className="size-5" />
            <span className="max-w-full truncate">{t(item.en, item.bn)}</span>
          </Link>
        ))}
      </nav>
    </div>
    </TooltipProvider>
  );
}
