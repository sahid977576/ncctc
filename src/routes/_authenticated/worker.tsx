import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { Banknote, CalendarCheck, LayoutDashboard, UserRound } from "lucide-react";

import { AppShell, type NavItem } from "@/components/app/AppShell";
import { sessionQuery } from "@/hooks/use-session";

export const Route = createFileRoute("/_authenticated/worker")({
  beforeLoad: async ({ context }) => {
    const session = await context.queryClient.ensureQueryData(sessionQuery);
    if (!session?.worker || session.home !== "/worker") throw redirect({ to: "/dashboard" });
  },
  component: WorkerLayout,
});

const nav: NavItem[] = [
  { to: "/worker", en: "Home", bn: "হোম", icon: LayoutDashboard, exact: true },
  { to: "/worker/attendance", en: "Attendance", bn: "হাজিরা", icon: CalendarCheck },
  { to: "/worker/payments", en: "Payments", bn: "পেমেন্ট", icon: Banknote },
  { to: "/worker/profile", en: "Profile", bn: "প্রোফাইল", icon: UserRound },
];

function WorkerLayout() {
  return (
    <AppShell nav={nav} area={["Worker", "শ্রমিক"]}>
      <Outlet />
    </AppShell>
  );
}
