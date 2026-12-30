import { queryOptions, useQuery } from "@tanstack/react-query";

import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";

export type Role = "super_admin" | "contractor" | "team_member" | "worker";
export type HomePath = "/admin" | "/app" | "/worker";

export interface TeamPermissions {
  attendance?: boolean;
  workers?: boolean;
  payments?: boolean;
  reports?: boolean;
}

export interface SessionInfo {
  userId: string;
  email: string;
  fullName: string;
  roles: Role[];
  contractor: Tables<"contractors"> | null;
  worker: Tables<"workers"> | null;
  isOwner: boolean;
  teamRole: string | null;
  teamPermissions: TeamPermissions | null;
  home: HomePath | null;
}

export const WORKER_EMAIL_DOMAIN = "workers.hisabbook.local";

export function workerLoginEmail(loginId: string): string {
  return `${loginId.trim().toLowerCase()}@${WORKER_EMAIL_DOMAIN}`;
}

export function isWorkerOnlyEmail(email: string): boolean {
  return email.trim().toLowerCase().endsWith(`@${WORKER_EMAIL_DOMAIN}`);
}

async function loadSession(): Promise<SessionInfo | null> {
  const { data } = await supabase.auth.getUser();
  const user = data.user;
  if (!user) return null;

  const email = user.email ?? "";
  const workerEmail = isWorkerOnlyEmail(email);

  const [rolesRes, profileRes, ownRes, memberRes, workerRes, teamRes] = await Promise.all([
    supabase.from("user_roles").select("role").eq("user_id", user.id),
    supabase.from("profiles").select("full_name").eq("id", user.id).maybeSingle(),
    supabase.from("contractors").select("*").eq("owner_user_id", user.id).maybeSingle(),
    supabase.rpc("current_contractor_id"),
    supabase.from("workers").select("*").eq("user_id", user.id).maybeSingle(),
    supabase
      .from("team_members")
      .select("role,permissions,status")
      .eq("user_id", user.id)
      .eq("status", "active")
      .maybeSingle(),
  ]);

  const roles = (rolesRes.data ?? []).map((r) => r.role as Role);
  const worker = workerRes.data ?? null;
  const isAdmin = !workerEmail && roles.includes("super_admin");
  const isOwner = !workerEmail && Boolean(ownRes.data);
  const isStaff =
    !workerEmail && !isOwner && (Boolean(teamRes.data) || roles.includes("team_member"));

  // Workers must NEVER inherit a contractor workspace, even if a stray contractors row exists.
  const isPureWorker =
    workerEmail ||
    (Boolean(worker) &&
      !isAdmin &&
      !isOwner &&
      !isStaff &&
      !roles.includes("contractor") &&
      !roles.includes("team_member"));

  let contractor: Tables<"contractors"> | null = null;
  if (!isPureWorker) {
    contractor = ownRes.data ?? null;
    if (!contractor && memberRes.data) {
      const res = await supabase
        .from("contractors")
        .select("*")
        .eq("id", memberRes.data)
        .maybeSingle();
      contractor = res.data ?? null;
    }
  }

  let home: HomePath | null = null;
  if (isPureWorker && worker) home = "/worker";
  else if (isAdmin) home = "/admin";
  else if (contractor) home = "/app";
  else if (worker) home = "/worker";

  const rawPerms = teamRes.data?.permissions;
  const teamPermissions: TeamPermissions | null =
    isStaff && rawPerms && typeof rawPerms === "object" && !Array.isArray(rawPerms)
      ? (rawPerms as TeamPermissions)
      : null;

  return {
    userId: user.id,
    email,
    fullName: profileRes.data?.full_name || worker?.name || "",
    roles,
    contractor: home === "/app" ? contractor : null,
    worker,
    isOwner: home === "/app" && isOwner,
    teamRole: home === "/app" && isStaff ? (teamRes.data?.role ?? "staff") : null,
    teamPermissions: home === "/app" ? teamPermissions : null,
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
  return data?.home === "/app" ? (data.contractor?.id ?? "") : "";
}
