import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import {
  BarChart3,
  Banknote,
  CalendarCheck,
  FolderKanban,
  LayoutDashboard,
  Settings,
  Table2,
  Users,
  UsersRound,
} from "lucide-react";

import { AppShell, type NavItem } from "@/components/app/AppShell";
import { isWorkerOnlyEmail, sessionQuery, useSession } from "@/hooks/use-session";
import { usePrefs } from "@/lib/prefs";

export const Route = createFileRoute("/_authenticated/app")({
  beforeLoad: async ({ context }) => {
    const session = await context.queryClient.ensureQueryData(sessionQuery);
    if (!session?.contractor || session.home !== "/app" || isWorkerOnlyEmail(session.email)) {
      throw redirect({ to: "/dashboard" });
    }
  },
  component: ContractorLayout,
});

const allNav: NavItem[] = [
  { to: "/app", en: "Dashboard", bn: "ড্যাশবোর্ড", icon: LayoutDashboard, exact: true },
  { to: "/app/attendance", en: "Attendance", bn: "হাজিরা", icon: CalendarCheck },
  { to: "/app/register", en: "Work Register", bn: "কাজের খাতা", icon: Table2 },
  { to: "/app/payments", en: "Payments", bn: "পেমেন্ট", icon: Banknote },
  { to: "/app/workers", en: "Workers", bn: "শ্রমিক", icon: Users },
  { to: "/app/projects", en: "Projects", bn: "প্রকল্প", icon: FolderKanban },
  { to: "/app/team", en: "Team", bn: "টিম", icon: UsersRound },
  { to: "/app/reports", en: "Reports", bn: "রিপোর্ট", icon: BarChart3 },
  { to: "/app/settings", en: "Settings", bn: "সেটিংস", icon: Settings },
];

function ContractorLayout() {
  const { t } = usePrefs();
  const { data: session } = useSession();

  const isOwner = Boolean(session?.isOwner);
  const perms = session?.teamPermissions;

  // Business owners see the full workspace; staff see only their granted modules.
  const nav =
    isOwner || !perms
      ? isOwner
        ? allNav
        : allNav.filter((item) => item.to !== "/app/team" && item.to !== "/app/settings")
      : allNav.filter((item) => {
          if (item.to === "/app") return true;
          if (item.to === "/app/attendance") return Boolean(perms.attendance);
          if (item.to === "/app/workers" || item.to === "/app/projects")
            return Boolean(perms.workers);
          if (item.to === "/app/payments") return Boolean(perms.payments);
          if (item.to === "/app/register" || item.to === "/app/reports")
            return Boolean(perms.reports);
          return false;
        });

  const area: [string, string] = isOwner
    ? ["Business Owner", "ব্যবসার মালিক"]
    : [
        session?.teamRole === "accountant" ? "Accountant" : "Staff",
        session?.teamRole === "accountant" ? "হিসাবরক্ষক" : "স্টাফ",
      ];

  return (
    <AppShell nav={nav} area={area}>
      {session?.contractor?.status === "suspended" ? (
        <div role="alert" className="rounded-xl border border-destructive/40 bg-destructive/10 p-6">
          <h1 className="text-xl font-semibold text-destructive">
            {t("This account is suspended", "এই অ্যাকাউন্ট স্থগিত করা হয়েছে")}
          </h1>
          <p className="mt-2 text-sm text-foreground">
            {t(
              "Your records are safe, but they cannot be opened until the account is active again. Please contact HisabBook support.",
              "আপনার তথ্য নিরাপদ আছে, তবে অ্যাকাউন্ট আবার সক্রিয় না হওয়া পর্যন্ত খোলা যাবে না। হিসাববুক সাপোর্টে যোগাযোগ করুন।",
            )}
          </p>
        </div>
      ) : (
        <Outlet />
      )}
    </AppShell>
  );
}
