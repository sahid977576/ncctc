import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Shield, Trash2, UserPlus, UsersRound } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import {
  EmptyState,
  ErrorNote,
  Field,
  friendlyError,
  Loading,
  PageHeader,
} from "@/components/app/ui";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useContractorId, useSession } from "@/hooks/use-session";
import { supabase } from "@/integrations/supabase/client";
import { showDate } from "@/lib/format";
import { whatsappNumber } from "@/lib/login";
import { usePrefs } from "@/lib/prefs";
import { teamMembersQuery } from "@/lib/queries";

export const Route = createFileRoute("/_authenticated/app/team")({
  head: () => ({ meta: [{ title: "Team | HisabBook" }] }),
  component: TeamPage,
});

function AddMemberDialog({ cid }: { cid: string }) {
  const { t } = usePrefs();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [role, setRole] = useState<"supervisor" | "accountant">("supervisor");

  const save = useMutation({
    mutationFn: async (fd: FormData) => {
      const name = String(fd.get("name") ?? "").trim();
      const email = String(fd.get("email") ?? "")
        .trim()
        .toLowerCase();
      if (!name || !email.includes("@")) {
        throw new Error(t("Enter a valid name and email.", "সঠিক নাম ও ইমেইল লিখুন।"));
      }
      const phone = whatsappNumber(String(fd.get("phone") ?? ""));
      if (!phone) {
        throw new Error(t("Enter a valid WhatsApp mobile number.", "সঠিক হোয়াটসঅ্যাপ মোবাইল নম্বর লিখুন।"));
      }
      const permissions =
        role === "supervisor"
          ? { attendance: true, workers: true, payments: false, reports: true }
          : { attendance: false, workers: false, payments: true, reports: true };
      const r = await supabase.from("team_members").insert({
        contractor_id: cid,
        name: name.slice(0, 120),
        email: email.slice(0, 200),
        phone,
        role,
        permissions,
      });
      if (r.error) throw r.error;
    },
    onSuccess: () => {
      toast.success(t("Team member added.", "টিম সদস্য যোগ হয়েছে।"));
      void qc.invalidateQueries({ queryKey: ["team", cid] });
      setOpen(false);
    },
    onError: (e) => toast.error(friendlyError(e, t)),
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <UserPlus className="size-4" />
          {t("Add member", "সদস্য যোগ করুন")}
        </Button>
      </DialogTrigger>
      <DialogContent className="glass-strong sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t("Add team member", "টিম সদস্য যোগ করুন")}</DialogTitle>
          <DialogDescription>
            {t(
              "Invite a supervisor or accountant. Default permissions match the selected role.",
              "একজন সুপারভাইজার বা হিসাবরক্ষক যোগ করুন। ভূমিকা অনুযায়ী অনুমতি সেট হবে।",
            )}
          </DialogDescription>
        </DialogHeader>
        <form
          className="grid gap-4"
          onSubmit={(e: FormEvent<HTMLFormElement>) => {
            e.preventDefault();
            save.mutate(new FormData(e.currentTarget));
          }}
        >
          <Field label={t("Full name", "পুরো নাম")} htmlFor="tm-name">
            <Input id="tm-name" name="name" required maxLength={120} />
          </Field>
          <Field label={t("Email", "ইমেইল")} htmlFor="tm-email">
            <Input id="tm-email" name="email" type="email" required maxLength={200} />
          </Field>
          <Field
            label={t("WhatsApp mobile number", "হোয়াটসঅ্যাপ মোবাইল নম্বর")}
            htmlFor="tm-phone"
            hint={t(
              "They sign in with a code sent to this number — no password.",
              "এই নম্বরে পাঠানো কোড দিয়ে তাঁরা সাইন ইন করবেন — পাসওয়ার্ড লাগবে না।",
            )}
          >
            <Input id="tm-phone" name="phone" type="tel" required maxLength={30} />
          </Field>
          <Field label={t("Role", "ভূমিকা")}>
            <Select
              value={role}
              onValueChange={(v) => setRole(v === "accountant" ? "accountant" : "supervisor")}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="supervisor">
                  {t("Supervisor (Attendance & Workers)", "সুপারভাইজার (হাজিরা ও শ্রমিক)")}
                </SelectItem>
                <SelectItem value="accountant">
                  {t("Accountant (Payments & Reports)", "হিসাবরক্ষক (পেমেন্ট ও রিপোর্ট)")}
                </SelectItem>
              </SelectContent>
            </Select>
          </Field>
          <DialogFooter>
            <Button type="submit" disabled={save.isPending}>
              {save.isPending ? t("Saving…", "সংরক্ষণ হচ্ছে…") : t("Add member", "সদস্য যোগ করুন")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function TeamPage() {
  const { t, lang } = usePrefs();
  const cid = useContractorId();
  const qc = useQueryClient();
  const { data: session } = useSession();
  const isOwner = session?.contractor?.owner_user_id === session?.userId;
  const list = useQuery(teamMembersQuery(cid));

  const updateStatus = useMutation({
    mutationFn: async (v: { id: string; status: string }) => {
      const r = await supabase.from("team_members").update({ status: v.status }).eq("id", v.id);
      if (r.error) throw r.error;
    },
    onSuccess: () => {
      toast.success(t("Member updated.", "সদস্য হালনাগাদ হয়েছে।"));
      void qc.invalidateQueries({ queryKey: ["team", cid] });
    },
    onError: (e) => toast.error(friendlyError(e, t)),
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const r = await supabase.from("team_members").delete().eq("id", id);
      if (r.error) throw r.error;
    },
    onSuccess: () => {
      toast.success(t("Member removed.", "সদস্য সরানো হয়েছে।"));
      void qc.invalidateQueries({ queryKey: ["team", cid] });
    },
    onError: (e) => toast.error(friendlyError(e, t)),
  });

  if (list.isPending) return <Loading />;
  if (list.isError) return <ErrorNote error={list.error} />;

  return (
    <>
      <PageHeader
        title={t("Team members", "টিম সদস্য")}
        subtitle={t(
          "Supervisors and accountants who help manage your sites.",
          "সুপারভাইজার ও হিসাবরক্ষক যাঁরা আপনার সাইট পরিচালনায় সাহায্য করেন।",
        )}
        actions={isOwner ? <AddMemberDialog cid={cid} /> : undefined}
      />
      {list.data.length === 0 ? (
        <EmptyState
          icon={UsersRound}
          title={t("No team members yet", "এখনও কোনো টিম সদস্য নেই")}
          text={t(
            "Add supervisors or accountants to share daily attendance and payment tasks.",
            "হাজিরা ও পেমেন্টের কাজ ভাগ করতে সুপারভাইজার বা হিসাবরক্ষক যোগ করুন।",
          )}
          action={isOwner ? <AddMemberDialog cid={cid} /> : undefined}
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {list.data.map((m) => (
            <article key={m.id} className="jelly glass-surface flex flex-col gap-3 rounded-3xl p-5">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate font-semibold">{m.name}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {m.email}
                    {m.phone ? ` · +${m.phone}` : ""}
                  </p>
                </div>
                <span
                  className={
                    m.status === "active"
                      ? "rounded-full bg-success/15 px-2.5 py-0.5 text-[11px] font-semibold text-success"
                      : m.status === "disabled"
                        ? "rounded-full bg-destructive/15 px-2.5 py-0.5 text-[11px] font-semibold text-destructive"
                        : "rounded-full bg-accent px-2.5 py-0.5 text-[11px] font-semibold text-accent-foreground"
                  }
                >
                  {m.status === "active"
                    ? t("Active", "সক্রিয়")
                    : m.status === "disabled"
                      ? t("Disabled", "বন্ধ")
                      : t("Invited", "আমন্ত্রিত")}
                </span>
              </div>
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <Shield className="size-3.5 text-brand" />
                <span className="capitalize font-medium text-foreground">
                  {m.role === "accountant"
                    ? t("Accountant", "হিসাবরক্ষক")
                    : t("Supervisor", "সুপারভাইজার")}
                </span>
                <span className="ml-auto">{showDate(m.created_at, lang)}</span>
              </div>
              {isOwner ? (
                <div className="mt-1 flex items-center gap-2 border-t border-border/60 pt-3">
                  <Select
                    value={m.status}
                    onValueChange={(status) => updateStatus.mutate({ id: m.id, status })}
                  >
                    <SelectTrigger className="h-8 text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="invited">{t("Invited", "আমন্ত্রিত")}</SelectItem>
                      <SelectItem value="active">{t("Active", "সক্রিয়")}</SelectItem>
                      <SelectItem value="disabled">{t("Disabled", "বন্ধ")}</SelectItem>
                    </SelectContent>
                  </Select>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="h-8 w-8 text-destructive hover:bg-destructive/12"
                    aria-label={t("Remove", "সরান")}
                    disabled={remove.isPending}
                    onClick={() => remove.mutate(m.id)}
                  >
                    <Trash2 className="size-4" />
                  </Button>
                </div>
              ) : null}
            </article>
          ))}
        </div>
      )}
    </>
  );
}
