import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";

import { Field } from "@/components/app/ui";
import { Logo } from "@/components/Logo";
import { Button } from "@/components/ui/button";
import { PasswordInput } from "@/components/PasswordInput";
import { supabase } from "@/integrations/supabase/client";
import { usePrefs } from "@/lib/prefs";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/reset-password")({
  head: () => ({ meta: [...seo("Set a new password", "Choose a new password for your HisabBook account.").meta, { name: "robots", content: "noindex" }] }),
  component: ResetPassword,
});

function ResetPassword() {
  const { t } = usePrefs();
  const navigate = useNavigate();
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);

  // The emailed link signs the person in for recovery only; wait for that before showing the form.
  useEffect(() => {
    const isRecovery = window.location.hash.includes("type=recovery");
    const token = new URLSearchParams(window.location.search).get("token");
    if (token) {
      void supabase.auth.verifyOtp({ token_hash: token, type: "recovery" }).then((res) => {
        if (!res.error) setReady(true);
      });
    }
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") setReady(true);
    });
    void supabase.auth.getSession().then((res) => {
      if (res.data.session && isRecovery) setReady(true);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const password = String(fd.get("password") ?? "");
    if (password.length < 8 || password !== String(fd.get("confirm") ?? "")) {
      toast.error(t("Passwords must match and be at least 8 characters.", "পাসওয়ার্ড দুটি একই এবং কমপক্ষে ৮ অক্ষরের হতে হবে।"));
      return;
    }
    setBusy(true);
    const res = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (res.error) {
      toast.error(res.error.message);
      return;
    }
    await supabase.auth.signOut();
    toast.success(t("Password changed. Sign in with the new password.", "পাসওয়ার্ড পরিবর্তন হয়েছে। নতুন পাসওয়ার্ড দিয়ে সাইন ইন করুন।"));
    void navigate({ to: "/auth" });
  }

  return (
    <div className="grid min-h-screen place-items-center bg-background px-4">
      <div className="w-full max-w-md rounded-xl border bg-card p-8 shadow-card">
        <Link to="/"><Logo /></Link>
        <h1 className="mt-6 text-2xl font-semibold">{t("Set a new password", "নতুন পাসওয়ার্ড দিন")}</h1>
        {ready ? (
          <form onSubmit={onSubmit} className="mt-6 grid gap-4">
            <Field label={t("New password", "নতুন পাসওয়ার্ড")} htmlFor="password"><PasswordInput id="password" name="password" required minLength={8} autoComplete="new-password" /></Field>
            <Field label={t("Repeat password", "পাসওয়ার্ড আবার লিখুন")} htmlFor="confirm"><PasswordInput id="confirm" name="confirm" required minLength={8} autoComplete="new-password" /></Field>
            <Button type="submit" disabled={busy}>{busy ? t("Saving…", "সংরক্ষণ হচ্ছে…") : t("Save password", "পাসওয়ার্ড সংরক্ষণ")}</Button>
          </form>
        ) : (
          <p className="mt-4 text-sm text-muted-foreground">
            {t("Open this page from the reset link in your email. If the link has expired, ask for a new one.", "ইমেইলের রিসেট লিংক থেকে এই পাতা খুলুন। লিংকের মেয়াদ শেষ হলে নতুন লিংক চান।")}{" "}
            <Link to="/auth" search={{ mode: "forgot" }} className="text-brand hover:underline">{t("Send a new link", "নতুন লিংক পাঠান")}</Link>
          </p>
        )}
      </div>
    </div>
  );
}
