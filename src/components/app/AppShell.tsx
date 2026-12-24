import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate, type LinkProps } from "@tanstack/react-router";
import { Bell, LogOut, Menu, type LucideIcon } from "lucide-react";
import { useState, type ReactNode } from "react";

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
import { usePrefs } from "@/lib/prefs";

export interface NavItem {
  to: NonNullable<LinkProps["to"]>;
  en: string;
  bn: string;
  icon: LucideIcon;
  exact?: boolean;
}

const sideLink =
  "flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium text-sidebar-foreground/80 transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground data-[status=active]:bg-sidebar-accent data-[status=active]:text-sidebar-accent-foreground";

function NavLinks({ nav, onPick }: { nav: NavItem[]; onPick?: () => void }) {
  const { t } = usePrefs();
  return (
    <nav className="grid gap-1">
      {nav.map((item) => (
        <Link
          key={item.to}
          to={item.to}
          activeOptions={{ exact: item.exact ?? false }}
          className={sideLink}
          {...(onPick ? { onClick: onPick } : {})}
        >
          <item.icon className="size-4.5 shrink-0" />
          <span className="truncate">{t(item.en, item.bn)}</span>
        </Link>
      ))}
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

  return (
    <div className="min-h-screen bg-background lg:pl-64">
      <aside className="no-print fixed inset-y-0 left-0 z-30 hidden w-64 flex-col bg-sidebar text-sidebar-foreground lg:flex">
        <div className="px-5 py-5">
          <Link to="/" className="text-sidebar-accent-foreground">
            <Logo onDark />
          </Link>
          <p className="mt-2 text-xs uppercase tracking-wider text-sidebar-foreground/60">{t(area[0], area[1])}</p>
        </div>
        <div className="flex-1 overflow-y-auto px-3 pb-4">
          <NavLinks nav={nav} />
        </div>
        <div className="border-t border-sidebar-border px-5 py-4 text-xs text-sidebar-foreground/60">
          {t("Smart Work Management. Simple Hisab.", "স্মার্ট কাজের ব্যবস্থাপনা। সহজ হিসাব।")}
        </div>
      </aside>

      <header className="no-print sticky top-0 z-20 flex h-14 items-center justify-between gap-2 border-b bg-background/90 px-4 backdrop-blur lg:px-8">
        <div className="flex min-w-0 items-center gap-2">
          <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="lg:hidden" aria-label={t("Menu", "মেনু")}>
                <Menu className="size-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-72 border-sidebar-border bg-sidebar p-4 text-sidebar-foreground">
              <SheetHeader className="mb-4 p-0 text-left">
                <SheetTitle className="text-sidebar-accent-foreground">
                  <Logo onDark />
                </SheetTitle>
              </SheetHeader>
              <NavLinks nav={nav} onPick={() => setMenuOpen(false)} />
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
                <span className="grid size-5 shrink-0 place-items-center rounded-full bg-primary text-[10px] font-semibold uppercase text-primary-foreground">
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

      <main className="mx-auto w-full max-w-7xl px-4 pb-28 pt-6 lg:px-8 lg:pb-12">{children}</main>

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
  );
}
