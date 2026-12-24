import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Building2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { EmptyState, ErrorNote, Field, friendlyError, Loading, PageHeader } from "@/components/app/ui";
import { plansQuery } from "@/components/site/PlanGrid";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { showDate } from "@/lib/format";
import { usePrefs } from "@/lib/prefs";

export const Route = createFileRoute("/_authenticated/admin/contractors")({
  head: () => ({ meta: [{ title: "Contractors | HisabBook Admin" }] }),
  component: AdminContractors,
});

interface Row { id: string; business_name: string; status: string; plan_code: string; plan_expires_at: string | null }

function ManageDialog({ row }: { row: Row }) {
  const { t } = usePrefs();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState(row.status);
  const [plan, setPlan] = useState(row.plan_code);
  const [expires, setExpires] = useState(row.plan_expires_at?.slice(0, 10) ?? "");
  const plans = useQuery(plansQuery);
  const save = useMutation({
    mutationFn: async () => {
      // The typed signature marks the expiry as required; an empty date clears it.
      const r = await supabase.rpc("admin_set_contractor", { p_id: row.id, p_status: status, p_plan: plan, p_expires: (expires === "" ? null : `${expires}T23:59:59Z`) as string });
      if (r.error) throw r.error;
    },
    onSuccess: () => { toast.success(t("Contractor updated.", "ঠিকাদার হালনাগাদ হয়েছে।")); void qc.invalidateQueries({ queryKey: ["admin"] }); setOpen(false); },
    onError: (e) => toast.error(friendlyError(e, t)),
  });
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild><Button size="sm" variant="outline">{t("Manage", "পরিচালনা")}</Button></DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader><DialogTitle>{row.business_name}</DialogTitle><DialogDescription>{t("Change a paid plan only after the payment is confirmed. Every change is logged.", "পেমেন্ট নিশ্চিত হওয়ার পরই পেইড প্ল্যান দিন। প্রতিটি পরিবর্তন লগ হয়।")}</DialogDescription></DialogHeader>
        <div className="grid gap-4">
          <Field label={t("Account status", "অ্যাকাউন্টের অবস্থা")}>
            <Select value={status} onValueChange={setStatus}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="active">{t("Active", "সক্রিয়")}</SelectItem><SelectItem value="suspended">{t("Suspended", "স্থগিত")}</SelectItem></SelectContent></Select>
          </Field>
          <Field label={t("Plan", "প্ল্যান")}>
            <Select value={plan} onValueChange={setPlan}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{(plans.data ?? []).map((p) => <SelectItem key={p.code} value={p.code}>{p.name}</SelectItem>)}</SelectContent></Select>
          </Field>
          <Field label={t("Plan valid until (optional)", "প্ল্যানের মেয়াদ (ঐচ্ছিক)")} htmlFor="m-exp"><Input id="m-exp" type="date" value={expires} onChange={(e) => setExpires(e.target.value)} /></Field>
        </div>
        <DialogFooter><Button onClick={() => save.mutate()} disabled={save.isPending}>{t("Save", "সংরক্ষণ")}</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function AdminContractors() {
  const { t } = usePrefs();
  const [q, setQ] = useState("");
  const list = useQuery({
    queryKey: ["admin", "contractors"],
    queryFn: async () => {
      const r = await supabase.rpc("admin_contractors");
      if (r.error) throw r.error;
      return r.data;
    },
  });
  if (list.isPending) return <Loading />;
  if (list.isError) return <ErrorNote error={list.error} />;
  const needle = q.trim().toLowerCase();
  const rows = list.data.filter((c) => needle === "" || c.business_name.toLowerCase().includes(needle) || (c.email ?? "").toLowerCase().includes(needle));
  return (
    <>
      <PageHeader title={t("Contractors", "ঠিকাদার")} subtitle={`${list.data.length} ${t("accounts", "অ্যাকাউন্ট")}`} />
      {list.data.length === 0 ? <EmptyState icon={Building2} title={t("No contractors yet", "এখনও কোনো ঠিকাদার নেই")} /> : (
        <>
          <Input className="mb-4 max-w-sm" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("Search by business or email", "ব্যবসা বা ইমেইল দিয়ে খুঁজুন")} aria-label={t("Search contractors", "ঠিকাদার খুঁজুন")} />
          <div className="overflow-x-auto rounded-2xl border bg-card shadow-card">
            <table className="tabular w-full min-w-[820px] text-sm">
              <thead className="sticky top-0 bg-accent text-left text-xs uppercase tracking-wide text-accent-foreground"><tr>
                <th className="px-3 py-2.5 font-medium">{t("Business", "ব্যবসা")}</th><th className="px-3 py-2.5 font-medium">{t("Plan", "প্ল্যান")}</th><th className="px-3 py-2.5 font-medium">{t("Status", "অবস্থা")}</th>
                <th className="px-3 py-2.5 text-right font-medium">{t("Workers", "শ্রমিক")}</th><th className="px-3 py-2.5 text-right font-medium">{t("Projects", "প্রকল্প")}</th><th className="px-3 py-2.5 font-medium">{t("Joined", "যোগদান")}</th><th className="px-3 py-2.5" />
              </tr></thead>
              <tbody>
                {rows.map((c) => (
                  <tr key={c.id} className="border-t">
                    <td className="px-3 py-2.5"><span className="font-medium">{c.business_name}</span><span className="block text-xs text-muted-foreground">{c.owner_name} · {c.email}</span></td>
                    <td className="px-3 py-2.5 capitalize">{c.plan_code}{c.plan_expires_at ? <span className="block text-xs text-muted-foreground">{showDate(c.plan_expires_at)}</span> : null}</td>
                    <td className="px-3 py-2.5"><span className={`rounded-full px-2 py-0.5 text-xs font-medium ${c.status === "active" ? "bg-success/15 text-success" : "bg-destructive/15 text-destructive"}`}>{c.status === "active" ? t("Active", "সক্রিয়") : t("Suspended", "স্থগিত")}</span></td>
                    <td className="px-3 py-2.5 text-right">{Number(c.worker_count)}</td><td className="px-3 py-2.5 text-right">{Number(c.project_count)}</td>
                    <td className="whitespace-nowrap px-3 py-2.5">{showDate(c.created_at)}</td>
                    <td className="px-3 py-1.5 text-right"><ManageDialog row={c} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </>
  );
}
