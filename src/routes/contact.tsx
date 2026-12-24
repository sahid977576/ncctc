import { useMutation } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { CheckCircle2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { z } from "zod";

import { Field, friendlyError } from "@/components/app/ui";
import { PageHero, SiteLayout } from "@/components/site/SiteLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { usePrefs } from "@/lib/prefs";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/contact")({
  head: () => seo("Contact", "Send a message to the HisabBook team about your account, plans or support."),
  component: Contact,
});

const schema = z.object({
  name: z.string().trim().min(1).max(120),
  email: z.string().trim().email().max(200),
  phone: z.string().trim().max(30),
  message: z.string().trim().min(1).max(4000),
});

function Contact() {
  const { t } = usePrefs();
  const [sent, setSent] = useState(false);
  const send = useMutation({
    mutationFn: async (input: z.infer<typeof schema>) => {
      const res = await supabase.from("contact_messages").insert({
        name: input.name,
        email: input.email,
        phone: input.phone === "" ? null : input.phone,
        message: input.message,
      });
      if (res.error) throw res.error;
    },
    onSuccess: () => setSent(true),
    onError: (e) => toast.error(friendlyError(e, t)),
  });

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const parsed = schema.safeParse({
      name: String(fd.get("name") ?? ""),
      email: String(fd.get("email") ?? ""),
      phone: String(fd.get("phone") ?? ""),
      message: String(fd.get("message") ?? ""),
    });
    if (!parsed.success) {
      toast.error(t("Please fill in your name, a valid email and a message.", "নাম, সঠিক ইমেইল ও বার্তা লিখুন।"));
      return;
    }
    send.mutate(parsed.data);
  }

  return (
    <SiteLayout>
      <PageHero title={t("Contact us", "যোগাযোগ করুন")} text={t("Questions about your account, plans or support? Write to us.", "অ্যাকাউন্ট, প্ল্যান বা সহায়তা নিয়ে প্রশ্ন? আমাদের লিখুন।")} />
      <div className="mx-auto w-full max-w-xl px-4 py-14">
        {sent ? (
          <div className="rounded-xl border bg-card p-8 text-center shadow-card">
            <CheckCircle2 className="mx-auto size-10 text-success" />
            <h2 className="mt-4 text-xl font-semibold">{t("Message received", "বার্তা পাওয়া গেছে")}</h2>
            <p className="mt-2 text-sm text-muted-foreground">{t("Your message has been saved for the HisabBook team.", "আপনার বার্তা হিসাববুক টিমের জন্য সংরক্ষিত হয়েছে।")}</p>
          </div>
        ) : (
          <form onSubmit={onSubmit} className="grid gap-4 rounded-2xl border bg-card p-6 shadow-card">
            <Field label={t("Name", "নাম")} htmlFor="name"><Input id="name" name="name" required maxLength={120} autoComplete="name" /></Field>
            <Field label={t("Email", "ইমেইল")} htmlFor="email"><Input id="email" name="email" type="email" required maxLength={200} autoComplete="email" /></Field>
            <Field label={t("Phone (optional)", "ফোন (ঐচ্ছিক)")} htmlFor="phone"><Input id="phone" name="phone" type="tel" maxLength={30} autoComplete="tel" /></Field>
            <Field label={t("Message", "বার্তা")} htmlFor="message"><Textarea id="message" name="message" required rows={5} maxLength={4000} /></Field>
            <Button type="submit" disabled={send.isPending}>{send.isPending ? t("Sending…", "পাঠানো হচ্ছে…") : t("Send message", "বার্তা পাঠান")}</Button>
          </form>
        )}
      </div>
    </SiteLayout>
  );
}
