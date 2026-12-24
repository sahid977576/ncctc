import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { Field } from "@/components/app/ui";
import { Button } from "@/components/ui/button";
import { PasswordInput } from "@/components/PasswordInput";
import { supabase } from "@/integrations/supabase/client";
import { usePrefs } from "@/lib/prefs";

export function PasswordForm() {
  const { t } = usePrefs();
  const [busy, setBusy] = useState(false);
  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const fd = new FormData(form);
    const password = String(fd.get("new") ?? "");
    if (password.length < 8) {
      toast.error(t("Use a password of at least 8 characters.", "কমপক্ষে ৮ অক্ষরের পাসওয়ার্ড দিন।"));
      return;
    }
    setBusy(true);
    const res = await supabase.auth.updateUser({ password, current_password: String(fd.get("current") ?? "") });
    setBusy(false);
    if (res.error) {
      toast.error(t("The password was not changed. Check your current password.", "পাসওয়ার্ড বদলানো যায়নি। বর্তমান পাসওয়ার্ড যাচাই করুন।"));
      return;
    }
    toast.success(t("Password changed.", "পাসওয়ার্ড পরিবর্তন হয়েছে।"));
    form.reset();
  }
  return (
    <form onSubmit={onSubmit} className="grid max-w-md gap-4">
      <Field label={t("Current password", "বর্তমান পাসওয়ার্ড")} htmlFor="pw-current"><PasswordInput id="pw-current" name="current" required autoComplete="current-password" /></Field>
      <Field label={t("New password", "নতুন পাসওয়ার্ড")} htmlFor="pw-new" hint={t("At least 8 characters.", "কমপক্ষে ৮ অক্ষর।")}><PasswordInput id="pw-new" name="new" required minLength={8} autoComplete="new-password" /></Field>
      <div><Button type="submit" disabled={busy}>{busy ? t("Saving…", "সংরক্ষণ হচ্ছে…") : t("Change password", "পাসওয়ার্ড বদলান")}</Button></div>
    </form>
  );
}
