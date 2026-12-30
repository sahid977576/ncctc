import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";

import { isSessionVerified } from "@/lib/login.functions";
import { supabase } from "@/integrations/supabase/client";

// The session lives in the browser, so this gate runs client-side only.
export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async ({ context }) => {
    const { data } = await supabase.auth.getUser();
    if (!data.user) throw redirect({ to: "/auth" });
    // A sign-in that skipped the one-time code (an old session, a confirmation or reset link) is not let in.
    const verified = await context.queryClient.fetchQuery({
      queryKey: ["session-verified", data.user.id],
      queryFn: () => isSessionVerified(),
      staleTime: Infinity,
    });
    if (!verified) {
      context.queryClient.clear();
      await supabase.auth.signOut();
      throw redirect({ to: "/auth" });
    }
  },
  component: AuthenticatedLayout,
});

function AuthenticatedLayout() {
  return <Outlet />;
}
