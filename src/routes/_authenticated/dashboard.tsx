import { useQueryClient } from "@tanstack/react-query";
import { createFileRoute, redirect, useNavigate } from "@tanstack/react-router";

import { Logo } from "@/components/Logo";
import { Button } from "@/components/ui/button";
import { sessionQuery } from "@/hooks/use-session";
import { supabase } from "@/integrations/supabase/client";
import { usePrefs } from "@/lib/prefs";

// Sends each person to the dashboard of their own role.
export const Route = createFileRoute("/_authenticated/dashboard")({
  beforeLoad: async ({ context }) => {
    const session = await context.queryClient.fetchQuery({ ...sessionQuery, staleTime: 0 });
    if (session?.home) throw redirect({ to: session.home });
  },
  component: NoWorkspace,
});

function NoWorkspace() {
  const { t } = usePrefs();
  const qc = useQueryClient();
  const navigate = useNavigate();
  return (
    <div className="grid min-h-screen place-items-center bg-background px-4">
      <div className="max-w-md rounded-xl border bg-card p-8 text-center shadow-card">
        <Logo />
        <h1 className="mt-6 text-xl font-semibold">{t("No workspace found", "কোনো ওয়ার্কস্পেস পাওয়া যায়নি")}</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {t("This account is not linked to a business or a worker record yet. Ask your contractor to link your account.", "এই অ্যাকাউন্ট এখনও কোনো ব্যবসা বা শ্রমিক রেকর্ডের সাথে যুক্ত নয়। আপনার ঠিকাদারকে অ্যাকাউন্ট যুক্ত করতে বলুন।")}
        </p>
        <Button
          className="mt-6"
          variant="outline"
          onClick={async () => {
            await qc.cancelQueries();
            qc.clear();
            await supabase.auth.signOut();
            void navigate({ to: "/auth", replace: true });
          }}
        >
          {t("Sign out", "সাইন আউট")}
        </Button>
      </div>
    </div>
  );
}
