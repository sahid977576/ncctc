import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { Banknote, CalendarCheck, LayoutDashboard, UserRound } from "lucide-react";

import { WorkerShell, type WorkerNavItem } from "@/components/worker/WorkerShell";
import { sessionQuery } from "@/hooks/use-session";

export const Route = createFileRoute("/_authenticated/worker")({
  beforeLoad: async ({ context }) => {
    const session = await context.queryClient.ensureQueryData(sessionQuery);
    if (!session?.worker || session.home !== "/worker") throw redirect({ to: "/dashboard" });
  },
  component: WorkerLayout,
});

const nav: WorkerNavItem[] = [
  { to: "/worker", en: "My Hisab", bn: "আমার হিসাব", icon: LayoutDashboard, exact: true },
  { to: "/worker/attendance", en: "Attendance", bn: "হাজিরা", icon: CalendarCheck },
  { to: "/worker/payments", en: "Payments", bn: "পেমেন্ট", icon: Banknote },
  { to: "/worker/profile", en: "My Profile", bn: "আমার প্রোফাইল", icon: UserRound },
];

function WorkerLayout() {
  return (
    <WorkerShell nav={nav}>
      <Outlet />
    </WorkerShell>
  );
}
