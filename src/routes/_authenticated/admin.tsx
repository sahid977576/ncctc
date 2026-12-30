import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import {
  Building2,
  Layers,
  LayoutDashboard,
  MessageCircle,
  MessageSquare,
  ScrollText,
} from "lucide-react";

import { AppShell, type NavItem } from "@/components/app/AppShell";
import { sessionQuery } from "@/hooks/use-session";

export const Route = createFileRoute("/_authenticated/admin")({
  beforeLoad: async ({ context }) => {
    const session = await context.queryClient.ensureQueryData(sessionQuery);
    if (!session?.roles.includes("super_admin") || session.home !== "/admin") {
      throw redirect({ to: "/dashboard" });
    }
  },
  component: AdminLayout,
});

const nav: NavItem[] = [
  { to: "/admin", en: "Overview", bn: "সারসংক্ষেপ", icon: LayoutDashboard, exact: true },
  { to: "/admin/contractors", en: "Contractors", bn: "ঠিকাদার", icon: Building2 },
  { to: "/admin/plans", en: "Plans", bn: "প্ল্যান", icon: Layers },
  { to: "/admin/whatsapp", en: "WhatsApp", bn: "হোয়াটসঅ্যাপ", icon: MessageCircle },
  { to: "/admin/audit", en: "Activity Log", bn: "কার্যকলাপ লগ", icon: ScrollText },
  { to: "/admin/messages", en: "Support", bn: "সাপোর্ট", icon: MessageSquare },
];

function AdminLayout() {
  return (
    <AppShell nav={nav} area={["Super Admin", "সুপার অ্যাডমিন"]}>
      <Outlet />
    </AppShell>
  );
}
