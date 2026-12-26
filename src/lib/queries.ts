import { queryOptions, type QueryClient } from "@tanstack/react-query";

import { supabase } from "@/integrations/supabase/client";
import { paymentStatus, type PaymentStatus } from "@/lib/money";

export const workersQuery = (cid: string) =>
  queryOptions({
    queryKey: ["workers", cid],
    queryFn: async () => {
      const r = await supabase
        .from("workers")
        .select("*")
        .eq("contractor_id", cid)
        .order("worker_code")
        .limit(1000);
      if (r.error) throw r.error;
      return r.data;
    },
    enabled: cid !== "",
  });

export const projectsQuery = (cid: string) =>
  queryOptions({
    queryKey: ["projects", cid],
    queryFn: async () => {
      const r = await supabase
        .from("projects")
        .select("*, clients(name)")
        .eq("contractor_id", cid)
        .order("created_at", { ascending: false })
        .limit(1000);
      if (r.error) throw r.error;
      return r.data;
    },
    enabled: cid !== "",
  });

export const clientsQuery = (cid: string) =>
  queryOptions({
    queryKey: ["clients", cid],
    queryFn: async () => {
      const r = await supabase
        .from("clients")
        .select("*")
        .eq("contractor_id", cid)
        .order("name")
        .limit(1000);
      if (r.error) throw r.error;
      return r.data;
    },
    enabled: cid !== "",
  });

export const teamMembersQuery = (cid: string) =>
  queryOptions({
    queryKey: ["team", cid],
    queryFn: async () => {
      const r = await supabase
        .from("team_members")
        .select("*")
        .eq("contractor_id", cid)
        .order("created_at", { ascending: false })
        .limit(200);
      if (r.error) throw r.error;
      return r.data;
    },
    enabled: cid !== "",
  });

export const summariesQuery = (
  from: string | null,
  to: string | null,
  project: string | null,
  scopeKey = "current",
) =>
  queryOptions({
    queryKey: ["summaries", scopeKey, from, to, project],
    queryFn: async () => {
      const r = await supabase.rpc("worker_summaries", {
        ...(from ? { p_from: from } : {}),
        ...(to ? { p_to: to } : {}),
        ...(project ? { p_project: project } : {}),
      });
      if (r.error) throw r.error;
      return r.data;
    },
    enabled: scopeKey !== "",
  });

export type SummaryRow = Awaited<
  ReturnType<NonNullable<ReturnType<typeof summariesQuery>["queryFn"]>>
>[number];

export const projectSummariesQuery = (scopeKey = "current") =>
  queryOptions({
    queryKey: ["projectSummaries", scopeKey],
    queryFn: async () => {
      const r = await supabase.rpc("project_summaries");
      if (r.error) throw r.error;
      return r.data;
    },
    enabled: scopeKey !== "",
  });

export const projectAdjustmentsQuery = (cid: string) =>
  queryOptions({
    queryKey: ["projectAdjustments", cid],
    queryFn: async () => {
      const r = await supabase
        .from("work_adjustments")
        .select("project_id,amount,status")
        .eq("contractor_id", cid)
        .eq("status", "approved")
        .not("project_id", "is", null)
        .limit(2000);
      if (r.error) throw r.error;
      return r.data;
    },
    enabled: cid !== "",
  });

/** Call after anything that changes days, payments, adjustments or team records. */
export function refreshMoney(qc: QueryClient): void {
  for (const key of [
    "summaries",
    "payments",
    "attendance",
    "projectSummaries",
    "projectAdjustments",
    "dashboard",
    "worker",
    "expenses",
    "audit",
    "corrections",
    "team",
  ]) {
    void qc.invalidateQueries({ queryKey: [key] });
  }
}

export const CATEGORIES = [
  { value: "advance", en: "Leni (Advance)", bn: "লেনি (অগ্রিম)" },
  { value: "installment", en: "Installment", bn: "কিস্তি" },
  { value: "travel", en: "Gari Vara (Travel)", bn: "গাড়ি ভাড়া" },
  { value: "home_payment", en: "Paid at home", bn: "বাড়িতে দেওয়া হয়েছে" },
  { value: "home_next", en: "At home – next payment", bn: "বাড়িতে পরের পেমেন্ট" },
  { value: "home_final", en: "At home – final payment", bn: "বাড়িতে চূড়ান্ত পেমেন্ট" },
  { value: "final_settlement", en: "Final settlement", bn: "চূড়ান্ত হিসাব" },
  { value: "other", en: "Other", bn: "অন্যান্য" },
] as const;

export const METHODS = [
  { value: "cash", en: "Cash", bn: "নগদ" },
  { value: "bank", en: "Bank", bn: "ব্যাংক" },
  { value: "upi", en: "UPI", bn: "ইউপিআই" },
  { value: "other", en: "Other", bn: "অন্যান্য" },
] as const;

export const STATUSES = [
  { value: "present", en: "Present", bn: "উপস্থিত", short: "P" },
  { value: "absent", en: "Absent", bn: "অনুপস্থিত", short: "A" },
  { value: "half_day", en: "Half Day", bn: "হাফ ডে", short: "½" },
  { value: "overtime", en: "Overtime", bn: "ওভারটাইম", short: "OT" },
] as const;

export function labelOf(
  list: readonly { value: string; en: string; bn: string }[],
  value: string,
  t: (en: string, bn: string) => string,
): string {
  const hit = list.find((x) => x.value === value);
  return hit ? t(hit.en, hit.bn) : value;
}

export const statusLabel: Record<PaymentStatus, [string, string]> = {
  paid: ["Paid", "পরিশোধিত"],
  partial: ["Partial", "আংশিক"],
  unpaid: ["Unpaid", "অপরিশোধিত"],
  overpaid: ["Overpaid", "অতিরিক্ত দেওয়া"],
  none: ["—", "—"],
};

export function rowStatus(r: SummaryRow): PaymentStatus {
  return paymentStatus(Number(r.labour_amount) + Number(r.adjustments), Number(r.total_paid));
}
