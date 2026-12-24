import { queryOptions, useQuery } from "@tanstack/react-query";

import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";

export type Role = "super_admin" | "contractor" | "team_member" | "worker";
export type HomePath = "/admin" | "/app" | "/worker";

export interface SessionInfo {
  userId: string;
  email: string;
  fullName: string;
  roles: Role[];
  contractor: Tables<"contractors"> | null;
  worker: Tables<"workers"> | null;
  home: HomePath | null;
}

async function loadSession(): Promise<SessionInfo | null> {
  const { data } = await supabase.auth.getUser();
  const user = data.user;
  if (!user) return null;

  const [rolesRes, profileRes, ownRes, memberRes, workerRes] = await Promise.all([
    supabase.from("user_roles").select("role").eq("user_id", user.id),
    supabase.from("profiles").select("full_name").eq("id", user.id).maybeSingle(),
    supabase.from("contractors").select("*").eq("owner_user_id", user.id).maybeSingle(),
    supabase.rpc("current_contractor_id"),
    supabase.from("workers").select("*").eq("user_id", user.id).maybeSingle(),
  ]);

  const roles = (rolesRes.data ?? []).map((r) => r.role as Role);
  let contractor = ownRes.data ?? null;
  if (!contractor && memberRes.data) {
    const res = await supabase.from("contractors").select("*").eq("id", memberRes.data).maybeSingle();
    contractor = res.data ?? null;
  }
  const worker = workerRes.data ?? null;

  let home: HomePath | null = null;
  if (roles.includes("super_admin")) home = "/admin";
  else if (contractor) home = "/app";
  else if (worker) home = "/worker";

  return {
    userId: user.id,
    email: user.email ?? "",
    fullName: profileRes.data?.full_name || worker?.name || "",
    roles,
    contractor,
    worker,
    home,
  };
}

export const sessionQuery = queryOptions({
  queryKey: ["session"],
  queryFn: loadSession,
  staleTime: 60_000,
});

export function useSession() {
  return useQuery(sessionQuery);
}

/** Inside the contractor area: the business the signed-in person works in. */
export function useContractorId(): string {
  const { data } = useSession();
  return data?.contractor?.id ?? "";
}

export const WORKER_EMAIL_DOMAIN = "workers.hisabbook.local";

export function workerLoginEmail(loginId: string): string {
  return `${loginId.trim().toLowerCase()}@${WORKER_EMAIL_DOMAIN}`;
}
