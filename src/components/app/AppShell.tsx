import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useLocation, useNavigate, type LinkProps } from "@tanstack/react-router";
import {
  Bell,
  ChevronsLeft,
  ChevronsRight,
  Crown,
  Download,
  FolderKanban,
  LayoutGrid,
  LogOut,
  Menu,
  Search,
  Users,
  type LucideIcon,
} from "lucide-react";
import { motion } from "motion/react";
import { useEffect, useState, type ReactNode } from "react";

import { Logo } from "@/components/Logo";
import { PrefsControls } from "@/components/PrefsControls";
import { Button } from "@/components/ui/button";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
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
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { useSession } from "@/hooks/use-session";
import { supabase } from "@/integrations/supabase/client";
import { showDateTime } from "@/lib/format";
import { usePrefs } from "@/lib/prefs";
import { projectsQuery, workersQuery } from "@/lib/queries";
import { cn } from "@/lib/utils";

export interface NavItem {
  to: NonNullable<LinkProps["to"]>;
  en: string;
  bn: string;
  icon: LucideIcon;
  exact?: boolean;
}

const iconTints = [
  "text-cyan",
  "text-emerald",
  "text-amber",
  "text-rose",
  "text-sky",
  "text-coral",
  "text-teal",
  "text-white",
] as const;

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

function NavLinks({
  nav,
  collapsed = false,
  onPick,
  group,
}: {
  nav: NavItem[];
  collapsed?: boolean;
  onPick?: () => void;
  group: string;
}) {
  const { t } = usePrefs();
  const pathname = useLocation({ select: (l) => l.pathname });
  return (
    <nav className="grid gap-1">
      {nav.map((item, i) => {
        const active = item.exact
          ? pathname === item.to || pathname === `${item.to}/`
          : pathname.startsWith(item.to);
        const link = (
          <Link
            key={item.to}
            to={item.to}
            aria-current={active ? "page" : undefined}
            className={cn(
              "jelly-btn relative flex min-h-11 items-center gap-3 rounded-2xl px-3.5 text-sm font-medium",
              collapsed && "justify-center px-0",
              active
                ? "text-white"
                : "text-sidebar-foreground/80 hover:bg-white/10 hover:text-white",
            )}
            {...(onPick ? { onClick: onPick } : {})}
          >
            {active ? (
              <motion.span
                layoutId={`nav-active-${group}`}
                className="absolute inset-0 rounded-2xl border border-white/25 bg-grad-brand shadow-[0_10px_28px_-10px_oklch(0.66_0.175_222/75%),inset_0_1px_0_oklch(1_0_0/50%)]"
                transition={{ type: "spring", stiffness: 360, damping: 28 }}
              />
            ) : null}
            <item.icon
              className={cn(
                "relative size-4.5 shrink-0",
                active ? "text-white" : iconTints[i % iconTints.length],
              )}
            />
            {collapsed ? (
              <span className="sr-only">{t(item.en, item.bn)}</span>
            ) : (
              <span className="relative truncate">{t(item.en, item.bn)}</span>
            )}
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

function QuickSearch({ nav }: { nav: NavItem[] }) {
  const { t } = usePrefs();
  const navigate = useNavigate();
  const { data: session } = useSession();
  const cid = session?.contractor?.id ?? "";
  const [open, setOpen] = useState(false);

  const workers = useQuery({ ...workersQuery(cid), enabled: open && cid !== "" });
  const projects = useQuery({ ...projectsQuery(cid), enabled: open && cid !== "" });

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((v) => !v);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="glass-pill jelly-btn hidden h-8 items-center gap-2 rounded-full px-3 text-xs text-muted-foreground hover:text-foreground sm:inline-flex"
        aria-label={t("Quick search", "দ্রুত খুঁজুন")}
      >
        <Search className="size-3.5 text-brand" />
        <span>{t("Search…", "খুঁজুন…")}</span>
        <kbd className="rounded bg-accent px-1.5 py-0.5 font-mono text-[10px] font-medium text-accent-foreground">
          ⌘K
        </kbd>
      </button>
      <Button
        variant="ghost"
        size="icon"
        className="rounded-full sm:hidden"
        onClick={() => setOpen(true)}
        aria-label={t("Quick search", "দ্রুত খুঁজুন")}
      >
        <Search className="size-4" />
      </Button>
      <CommandDialog open={open} onOpenChange={setOpen}>
        <CommandInput
          placeholder={t("Jump to a page, worker or project…", "পাতা, শ্রমিক বা প্রকল্প খুঁজুন…")}
        />
        <CommandList>
          <CommandEmpty>{t("No matches found.", "কিছু পাওয়া যায়নি।")}</CommandEmpty>
          <CommandGroup heading={t("Pages", "পাতা")}>
            {nav.map((item) => (
              <CommandItem
                key={item.to}
                value={`${item.en} ${item.bn}`}
                onSelect={() => {
                  setOpen(false);
                  void navigate({ to: item.to });
                }}
              >
                <item.icon className="size-4 text-brand" />
                <span>{t(item.en, item.bn)}</span>
              </CommandItem>
            ))}
          </CommandGroup>
          {(workers.data ?? []).length > 0 ? (
            <CommandGroup heading={t("Workers", "শ্রমিক")}>
              {(workers.data ?? []).slice(0, 20).map((w) => (
                <CommandItem
                  key={w.id}
                  value={`${w.worker_code} ${w.name} ${w.phone ?? ""}`}
                  onSelect={() => {
                    setOpen(false);
                    void navigate({ to: "/app/workers/$workerId", params: { workerId: w.id } });
                  }}
                >
                  <Users className="size-4 text-cyan" />
                  <span>{w.name}</span>
                  <span className="ml-auto font-mono text-xs text-muted-foreground">
                    {w.worker_code}
                  </span>
                </CommandItem>
              ))}
            </CommandGroup>
          ) : null}
          {(projects.data ?? []).length > 0 ? (
            <CommandGroup heading={t("Projects", "প্রকল্প")}>
              {(projects.data ?? []).slice(0, 12).map((p) => (
                <CommandItem
                  key={p.id}
                  value={`${p.name} ${p.location ?? ""}`}
                  onSelect={() => {
                    setOpen(false);
                    void navigate({ to: "/app/projects" });
                  }}
                >
                  <FolderKanban className="size-4 text-emerald" />
                  <span>{p.name}</span>
                </CommandItem>
              ))}
            </CommandGroup>
          ) : null}
        </CommandList>
      </CommandDialog>
    </>
  );
}

function Notifications({ userId }: { userId: string }) {
  const { t, lang } = usePrefs();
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
    await supabase
      .from("notifications")
      .update({ read_at: new Date().toISOString() })
      .eq("user_id", userId)
      .is("read_at", null);
    void qc.invalidateQueries({ queryKey: ["notifications", userId] });
  }

  return (
    <Popover onOpenChange={(open) => (open ? void markRead() : undefined)}>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="relative rounded-full"
          aria-label={t("Notifications", "নোটিফিকেশন")}
        >
          <Bell className="size-4" />
          {unread > 0 ? (
            <span className="absolute -right-0.5 -top-0.5 grid min-w-4 place-items-center rounded-full bg-destructive px-1 text-[10px] font-semibold text-destructive-foreground shadow-sm">
              {unread}
            </span>
          ) : null}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="glass-strong w-80 rounded-2xl p-0">
        <div className="border-b border-border/60 px-4 py-3 text-sm font-semibold">
          {t("Notifications", "নোটিফিকেশন")}
        </div>
        <div className="max-h-80 overflow-y-auto">
          {(data ?? []).length === 0 ? (
            <p className="px-4 py-8 text-center text-sm text-muted-foreground">
              {t("No notifications yet.", "এখনও কোনো নোটিফিকেশন নেই।")}
            </p>
          ) : (
            (data ?? []).map((n) => (
              <div key={n.id} className="border-b border-border/50 px-4 py-3 last:border-b-0">
                <p className="text-sm font-medium">{n.title}</p>
                <p className="text-xs text-muted-foreground">{n.body}</p>
                <p className="mt-1 text-[11px] text-muted-foreground">
                  {showDateTime(n.created_at, lang)}
                </p>
              </div>
            ))
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}

function InstallAppButton() {
  const { t } = usePrefs();
  const [promptEvent, setPromptEvent] = useState<BeforeInstallPromptEvent | null>(null);

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setPromptEvent(e as BeforeInstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", handler);
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  if (!promptEvent) return null;

  return (
    <Button
      variant="outline"
      size="sm"
      className="hidden rounded-full md:inline-flex"
      onClick={async () => {
        await promptEvent.prompt();
        await promptEvent.userChoice;
        setPromptEvent(null);
      }}
    >
      <Download className="size-3.5 text-brand" />
      {t("Install app", "অ্যাপ ইনস্টল")}
    </Button>
  );
}

export function AppShell({
  nav,
  area,
  children,
}: {
  nav: NavItem[];
  area: [string, string];
  children: ReactNode;
}) {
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
  const overflowNav = nav.slice(4);
  const pathname = useLocation({ select: (l) => l.pathname });
  const [moreOpen, setMoreOpen] = useState(false);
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
  const isContractorWorkspace = session?.home === "/app";
  const plan = isContractorWorkspace ? session?.contractor?.plan_code : undefined;

  return (
    <TooltipProvider delayDuration={150}>
      <div
        className={cn(
          "min-h-screen transition-[padding] duration-300",
          collapsed ? "lg:pl-24" : "lg:pl-68",
        )}
      >
        <aside
          className={cn(
            "no-print fixed inset-y-3 left-3 z-30 hidden flex-col overflow-hidden rounded-[1.75rem] border border-white/15 bg-grad-navy text-sidebar-foreground shadow-glow backdrop-blur-2xl transition-[width] duration-300 lg:flex",
            collapsed ? "w-20" : "w-64",
          )}
        >
          <span
            aria-hidden="true"
            className="blob-liquid pointer-events-none absolute -left-16 top-20 size-48 bg-cyan/28 blur-3xl"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-16 -right-12 size-44 rounded-full bg-brand/28 blur-3xl"
          />
          <div
            className={cn(
              "relative flex items-center justify-between gap-2 px-4 py-5",
              collapsed && "flex-col px-0",
            )}
          >
            <Link to="/" className="text-white" aria-label="HisabBook">
              {collapsed ? <Logo onDark className="[&>span:last-child]:hidden" /> : <Logo onDark />}
            </Link>
            <button
              type="button"
              onClick={toggleSidebar}
              aria-label={
                collapsed
                  ? t("Open sidebar", "সাইডবার খুলুন")
                  : t("Collapse sidebar", "সাইডবার ছোট করুন")
              }
              className="jelly-btn grid size-8 place-items-center rounded-xl text-sidebar-foreground/75 hover:bg-white/12 hover:text-white"
            >
              {collapsed ? (
                <ChevronsRight className="size-4" />
              ) : (
                <ChevronsLeft className="size-4" />
              )}
            </button>
          </div>
          {collapsed ? null : (
            <p className="relative px-5 pb-2 text-[11px] font-semibold uppercase tracking-widest text-white/50">
              {t(area[0], area[1])}
            </p>
          )}
          <div className="relative flex-1 overflow-y-auto px-3 pb-4">
            <NavLinks nav={nav} collapsed={collapsed} group="desktop" />
          </div>
          <div
            className={cn(
              "relative m-3 rounded-2xl border border-white/15 bg-white/10 p-3 backdrop-blur-xl",
              collapsed && "grid place-items-center p-2",
            )}
          >
            <div className="flex items-center gap-3">
              <span className="grid size-9 shrink-0 place-items-center rounded-full bg-grad-cyan text-sm font-semibold uppercase text-white shadow-sm">
                {displayName.slice(0, 1) || "U"}
              </span>
              {collapsed ? null : (
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-white">{displayName}</p>
                  {plan ? (
                    <p className="mt-0.5 inline-flex items-center gap-1 rounded-full bg-amber/22 px-2 py-0.5 text-[11px] font-semibold capitalize text-amber">
                      <Crown className="size-3" />
                      {plan} {t("plan", "প্ল্যান")}
                    </p>
                  ) : (
                    <p className="truncate text-xs text-white/65">{t(area[0], area[1])}</p>
                  )}
                </div>
              )}
            </div>
          </div>
        </aside>

        <div className="no-print sticky top-0 z-20 px-3 pt-3 lg:px-8">
          <header className="glass-strong flex h-14 items-center justify-between gap-2 rounded-full px-3 sm:px-4">
            <div className="flex min-w-0 items-center gap-2">
              <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
                <SheetTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="rounded-full lg:hidden"
                    aria-label={t("Menu", "মেনু")}
                  >
                    <Menu className="size-5" />
                  </Button>
                </SheetTrigger>
                <SheetContent
                  side="left"
                  className="w-72 border-white/15 bg-grad-navy p-4 text-sidebar-foreground"
                >
                  <SheetHeader className="mb-4 p-0 text-left">
                    <SheetTitle className="text-white">
                      <Logo onDark />
                    </SheetTitle>
                  </SheetHeader>
                  <NavLinks nav={nav} group="mobile" onPick={() => setMenuOpen(false)} />
                </SheetContent>
              </Sheet>
              <span className="truncate text-sm font-semibold text-foreground/85">
                {isContractorWorkspace
                  ? (session?.contractor?.business_name ?? t(area[0], area[1]))
                  : t(area[0], area[1])}
              </span>
            </div>
            <div className="flex items-center gap-1.5 text-foreground">
              {isContractorWorkspace ? <QuickSearch nav={nav} /> : null}
              <InstallAppButton />
              <PrefsControls />
              <Notifications userId={session?.userId ?? ""} />
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="outline"
                    size="sm"
                    className="max-w-40 gap-2 rounded-full pl-1.5 pr-3"
                  >
                    <span className="grid size-6 shrink-0 place-items-center rounded-full bg-grad-brand text-[10px] font-semibold uppercase text-white">
                      {displayName.slice(0, 1) || "U"}
                    </span>
                    <span className="hidden truncate sm:inline">{displayName}</span>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="glass-strong w-56 rounded-2xl">
                  <DropdownMenuLabel className="truncate">{session?.email}</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onSelect={() => void signOut()} className="rounded-xl">
                    <LogOut className="size-4" />
                    {t("Sign out", "সাইন আউট")}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </header>
        </div>

        <main className="mx-auto w-full max-w-7xl px-3.5 pb-[calc(6.75rem+env(safe-area-inset-bottom))] pt-5 sm:px-4 sm:pt-6 lg:px-8 lg:pb-12">
          <motion.div
            key={pathname}
            initial={{ opacity: 0.94, y: 10, scale: 0.992 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ type: "spring", stiffness: 280, damping: 26 }}
          >
            {children}
          </motion.div>
        </main>

        {/* iOS 26 / 27 Floating Liquid Glass Mobile Dock */}
        <nav
          aria-label={t("Primary mobile navigation", "মোবাইল নেভিগেশন")}
          className={cn(
            "no-print fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-30 mx-auto grid max-w-md items-center gap-1 rounded-[2rem] p-1.5 glass-strong shadow-[0_18px_44px_-16px_oklch(0.28_0.15_240/45%),inset_0_1.5px_0_oklch(1_0_0/85%)] lg:hidden",
            overflowNav.length > 0 ? "grid-cols-5" : "grid-cols-4",
          )}
        >
          {bottom.map((item) => {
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
                  "jelly-btn relative flex min-h-13 min-w-0 flex-col items-center justify-center gap-0.5 rounded-[1.5rem] px-1 text-[10.5px] font-semibold tracking-tight transition-colors",
                  active ? "text-white" : "text-muted-foreground hover:text-foreground",
                )}
              >
                {active ? (
                  <motion.span
                    layoutId="mobile-dock-active"
                    className="absolute inset-0 rounded-[1.5rem] border border-white/30 bg-grad-brand shadow-[0_8px_22px_-8px_oklch(0.6_0.19_228/75%),inset_0_1px_0_oklch(1_0_0/55%)]"
                    transition={{ type: "spring", stiffness: 380, damping: 28 }}
                  />
                ) : null}
                <item.icon
                  className={cn("relative size-4.5 transition-transform", active && "scale-105")}
                />
                <span className="relative max-w-full truncate">{t(item.en, item.bn)}</span>
              </Link>
            );
          })}
          {overflowNav.length > 0 ? (
            <button
              type="button"
              onClick={() => setMoreOpen(true)}
              aria-label={t("More pages", "আরও পাতা")}
              className={cn(
                "jelly-btn relative flex min-h-13 min-w-0 flex-col items-center justify-center gap-0.5 rounded-[1.5rem] px-1 text-[10.5px] font-semibold tracking-tight transition-colors",
                overflowNav.some((item) => pathname.startsWith(item.to))
                  ? "text-white"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {overflowNav.some((item) => pathname.startsWith(item.to)) ? (
                <motion.span
                  layoutId="mobile-dock-active"
                  className="absolute inset-0 rounded-[1.5rem] border border-white/30 bg-grad-brand shadow-[0_8px_22px_-8px_oklch(0.6_0.19_228/75%),inset_0_1px_0_oklch(1_0_0/55%)]"
                  transition={{ type: "spring", stiffness: 380, damping: 28 }}
                />
              ) : null}
              <LayoutGrid className="relative size-4.5" />
              <span className="relative max-w-full truncate">{t("More", "আরও")}</span>
            </button>
          ) : null}
        </nav>

        <Sheet open={moreOpen} onOpenChange={setMoreOpen}>
          <SheetContent
            side="bottom"
            className="glass-strong mx-auto max-w-md rounded-t-[2rem] border-t border-white/40 px-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-4 lg:hidden"
          >
            <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-muted-foreground/30" />
            <SheetHeader className="mb-3 p-0 text-left">
              <SheetTitle className="text-base font-semibold">
                {t("More menu", "আরও মেনু")}
              </SheetTitle>
            </SheetHeader>
            <div className="grid grid-cols-2 gap-2.5">
              {overflowNav.map((item) => {
                const active = pathname.startsWith(item.to);
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    onClick={() => setMoreOpen(false)}
                    className={cn(
                      "jelly glass-surface flex min-h-14 items-center gap-3 rounded-2xl px-3.5 text-sm font-medium",
                      active
                        ? "border-white/30 bg-grad-brand text-white shadow-glow"
                        : "text-foreground hover:bg-accent/70",
                    )}
                  >
                    <item.icon
                      className={cn("size-5 shrink-0", active ? "text-white" : "text-brand")}
                    />
                    <span className="truncate">{t(item.en, item.bn)}</span>
                  </Link>
                );
              })}
            </div>
          </SheetContent>
        </Sheet>
      </div>
    </TooltipProvider>
  );
}
