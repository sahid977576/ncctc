import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { MessageSquare } from "lucide-react";
import { toast } from "sonner";

import { EmptyState, ErrorNote, friendlyError, Loading, PageHeader } from "@/components/app/ui";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { usePrefs } from "@/lib/prefs";

export const Route = createFileRoute("/_authenticated/admin/messages")({
  head: () => ({ meta: [{ title: "Support | HisabBook Admin" }] }),
  component: AdminMessages,
});

function AdminMessages() {
  const { t } = usePrefs();
  const qc = useQueryClient();
  const list = useQuery({
    queryKey: ["admin", "messages"],
    queryFn: async () => {
      const r = await supabase.from("contact_messages").select("*").order("created_at", { ascending: false }).limit(200);
      if (r.error) throw r.error;
      return r.data;
    },
  });
  const setStatus = useMutation({
    mutationFn: async (v: { id: string; status: string }) => {
      const r = await supabase.from("contact_messages").update({ status: v.status }).eq("id", v.id);
      if (r.error) throw r.error;
    },
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["admin"] }),
    onError: (e) => toast.error(friendlyError(e, t)),
  });
  if (list.isPending) return <Loading />;
  if (list.isError) return <ErrorNote error={list.error} />;
  return (
    <>
      <PageHeader title={t("Support messages", "সাপোর্ট বার্তা")} subtitle={t("Messages sent from the Contact page.", "যোগাযোগ পাতা থেকে পাঠানো বার্তা।")} />
      {list.data.length === 0 ? <EmptyState icon={MessageSquare} title={t("No messages yet", "এখনও কোনো বার্তা নেই")} /> : (
        <ul className="grid gap-3">
          {list.data.map((m) => (
            <li key={m.id} className="rounded-xl border bg-card p-4 shadow-card">
              <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_11rem] sm:items-start">
                <div className="min-w-0">
                  <p className="font-medium">{m.name}</p>
                  <p className="truncate text-sm text-muted-foreground">{m.email}{m.phone ? ` · ${m.phone}` : ""} · {new Date(m.created_at).toLocaleString("en-GB")}</p>
                </div>
                <Select value={m.status} onValueChange={(status) => setStatus.mutate({ id: m.id, status })}>
                  <SelectTrigger aria-label={t("Status", "অবস্থা")}><SelectValue /></SelectTrigger>
                  <SelectContent><SelectItem value="new">{t("New", "নতুন")}</SelectItem><SelectItem value="in_progress">{t("In progress", "চলমান")}</SelectItem><SelectItem value="closed">{t("Closed", "বন্ধ")}</SelectItem></SelectContent>
                </Select>
              </div>
              <p className="mt-3 whitespace-pre-wrap text-sm">{m.message}</p>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
