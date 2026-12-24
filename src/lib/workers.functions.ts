import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const input = z.object({
  workerId: z.string().uuid(),
  loginId: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9._-]{3,30}$/),
  password: z.string().min(8).max(72),
});

export type WorkerLoginResult = { ok: true; loginId: string } | { ok: false; error: "FORBIDDEN" | "LOGIN_TAKEN" | "WEAK_PASSWORD" | "FAILED" };

/**
 * Creates the worker's sign-in (or sets a new password when one exists).
 * Only someone working in the worker's own contractor business may call it.
 */
export const setWorkerLogin = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => input.parse(d))
  .handler(async ({ data, context }): Promise<WorkerLoginResult> => {
    const { supabase } = context;
    const cid = await supabase.rpc("current_contractor_id");
    if (cid.error || !cid.data) return { ok: false, error: "FORBIDDEN" };
    const found = await supabase.from("workers").select("id,contractor_id,name,user_id,login_id").eq("id", data.workerId).maybeSingle();
    const worker = found.data;
    if (!worker || worker.contractor_id !== cid.data) return { ok: false, error: "FORBIDDEN" };

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    if (worker.user_id) {
      const upd = await supabaseAdmin.auth.admin.updateUserById(worker.user_id, { password: data.password });
      if (upd.error) {
        console.error("worker password update failed", upd.error.message);
        return { ok: false, error: upd.error.message.toLowerCase().includes("password") ? "WEAK_PASSWORD" : "FAILED" };
      }
      return { ok: true, loginId: worker.login_id ?? "" };
    }

    const created = await supabaseAdmin.auth.admin.createUser({
      email: `${data.loginId}@workers.hisabbook.local`,
      password: data.password,
      email_confirm: true,
      app_metadata: { account_type: "worker" },
      user_metadata: { full_name: worker.name },
    });
    if (created.error || !created.data.user) {
      const msg = (created.error?.message ?? "").toLowerCase();
      console.error("worker login create failed", msg);
      if (msg.includes("already") || msg.includes("registered")) return { ok: false, error: "LOGIN_TAKEN" };
      if (msg.includes("password")) return { ok: false, error: "WEAK_PASSWORD" };
      return { ok: false, error: "FAILED" };
    }
    const newUserId = created.data.user.id;
    const role = await supabaseAdmin.from("user_roles").insert({ user_id: newUserId, role: "worker" });
    const link = role.error
      ? role
      : await supabaseAdmin.from("workers").update({ user_id: newUserId, login_id: data.loginId }).eq("id", worker.id).is("user_id", null).select("id");
    if (link.error || (Array.isArray(link.data) && link.data.length === 0)) {
      await supabaseAdmin.auth.admin.deleteUser(newUserId);
      console.error("worker link failed", link.error?.message);
      return { ok: false, error: "FAILED" };
    }
    return { ok: true, loginId: data.loginId };
  });
