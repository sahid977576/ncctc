import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent, type ReactNode } from "react";
import { toast } from "sonner";

import { Field, friendlyError } from "@/components/app/ui";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useContractorId } from "@/hooks/use-session";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { isoDate } from "@/lib/format";
import { usePrefs } from "@/lib/prefs";
import { refreshMoney } from "@/lib/queries";

export function WorkerDialog({ worker, trigger }: { worker?: Tables<"workers">; trigger: ReactNode }) {
  const { t } = usePrefs();
  const cid = useContractorId();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState(worker?.status ?? "active");

  const save = useMutation({
    mutationFn: async (fd: FormData) => {
      const name = String(fd.get("name") ?? "").trim();
      const rate = Number(fd.get("daily_rate") ?? 0);
      if (name === "" || !Number.isFinite(rate) || rate < 0) throw new Error(t("Enter a name and a valid daily wage.", "নাম ও সঠিক দৈনিক মজুরি লিখুন।"));
      const phone = String(fd.get("phone") ?? "").trim();
      const address = String(fd.get("address") ?? "").trim();
      const base = {
        name: name.slice(0, 120),
        phone: phone === "" ? null : phone.slice(0, 30),
        address: address === "" ? null : address.slice(0, 300),
        daily_rate: rate,
        joining_date: String(fd.get("joining_date") ?? "") || isoDate(),
        status,
      };
      const res = worker
        ? await supabase.from("workers").update(base).eq("id", worker.id)
        : await supabase.from("workers").insert({ ...base, contractor_id: cid });
      if (res.error) throw res.error;
    },
    onSuccess: () => {
      toast.success(worker ? t("Worker updated.", "শ্রমিকের তথ্য হালনাগাদ হয়েছে।") : t("Worker added.", "শ্রমিক যোগ হয়েছে।"));
      void qc.invalidateQueries({ queryKey: ["workers"] });
      refreshMoney(qc);
      setOpen(false);
    },
    onError: (e) => toast.error(friendlyError(e, t)),
  });

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    save.mutate(new FormData(e.currentTarget));
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{worker ? t("Edit worker", "শ্রমিক সম্পাদনা") : t("Add worker", "শ্রমিক যোগ করুন")}</DialogTitle>
          <DialogDescription>
            {worker
              ? t("A new daily wage applies from today. Earlier days keep their old rate.", "নতুন দৈনিক মজুরি আজ থেকে প্রযোজ্য। আগের দিনগুলোতে পুরোনো রেট থাকবে।")
              : t("The worker ID is created automatically.", "শ্রমিক আইডি স্বয়ংক্রিয়ভাবে তৈরি হবে।")}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={onSubmit} className="grid gap-4">
          <Field label={t("Name", "নাম")} htmlFor="w-name"><Input id="w-name" name="name" required maxLength={120} defaultValue={worker?.name ?? ""} /></Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={t("Phone", "ফোন")} htmlFor="w-phone"><Input id="w-phone" name="phone" type="tel" maxLength={30} defaultValue={worker?.phone ?? ""} /></Field>
            <Field label={t("Daily wage (₹)", "দৈনিক মজুরি (₹)")} htmlFor="w-rate"><Input id="w-rate" name="daily_rate" type="number" min={0} step="0.01" required defaultValue={worker?.daily_rate ?? ""} /></Field>
            <Field label={t("Joining date", "যোগদানের তারিখ")} htmlFor="w-join"><Input id="w-join" name="joining_date" type="date" defaultValue={worker?.joining_date ?? isoDate()} /></Field>
            <Field label={t("Status", "অবস্থা")}>
              <Select value={status} onValueChange={setStatus}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="active">{t("Active", "সক্রিয়")}</SelectItem>
                  <SelectItem value="inactive">{t("Inactive", "নিষ্ক্রিয়")}</SelectItem>
                </SelectContent>
              </Select>
            </Field>
          </div>
          <Field label={t("Address", "ঠিকানা")} htmlFor="w-address"><Input id="w-address" name="address" maxLength={300} defaultValue={worker?.address ?? ""} /></Field>
          <DialogFooter>
            <Button type="submit" disabled={save.isPending}>{save.isPending ? t("Saving…", "সংরক্ষণ হচ্ছে…") : t("Save", "সংরক্ষণ")}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
