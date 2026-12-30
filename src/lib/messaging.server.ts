// Server-only: sends email through Resend and login codes through WhatsApp Business, both via the Lovable connector.
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { CODE_MINUTES } from "@/lib/login";

const GATEWAY = "https://connector-gateway.lovable.dev";
const FROM = "HisabBook <no-reply@help.smaile.in>";
const LOGIN_TEMPLATE = "hisabbook_login_code";

function gatewayHeaders(connectionEnv: string): Record<string, string> {
  const lovableKey = process.env["LOVABLE_API_KEY"];
  const connectionKey = process.env[connectionEnv];
  if (!lovableKey || !connectionKey) throw new Error(`${connectionEnv} is not connected`);
  return { Authorization: `Bearer ${lovableKey}`, "X-Connection-Api-Key": connectionKey };
}

export async function sendEmail(mail: { to: string; subject: string; html: string; text: string }): Promise<boolean> {
  try {
    const response = await fetch(`${GATEWAY}/resend/emails`, {
      method: "POST",
      headers: { ...gatewayHeaders("RESEND_API_KEY"), "Content-Type": "application/json" },
      body: JSON.stringify({ from: FROM, to: [mail.to], subject: mail.subject, html: mail.html, text: mail.text }),
    });
    if (!response.ok) {
      console.error(`Resend send failed [${response.status}]: ${await response.text()}`);
      return false;
    }
    return true;
  } catch (e) {
    console.error("Resend send failed", e);
    return false;
  }
}

export function sendCodeEmail(to: string, code: string): Promise<boolean> {
  return sendEmail({
    to,
    subject: `${code} is your HisabBook sign-in code`,
    text: `Your HisabBook sign-in code is ${code}. It works for ${CODE_MINUTES} minutes. If you did not try to sign in, ignore this email.`,
    html: `<div style="font-family:Arial,Helvetica,sans-serif;max-width:480px;margin:0 auto;padding:24px;color:#10172F">
<h1 style="font-size:20px;margin:0 0 4px">HisabBook</h1>
<p style="margin:0 0 20px;color:#5b647a">Smart Work Management. Simple Hisab.</p>
<p style="margin:0 0 12px">Your sign-in code / আপনার সাইন-ইন কোড:</p>
<p style="font-size:34px;font-weight:700;letter-spacing:8px;margin:0 0 16px;color:#2563EB">${code}</p>
<p style="margin:0;color:#5b647a;font-size:14px">The code works for ${CODE_MINUTES} minutes. If you did not try to sign in, ignore this email.</p>
</div>`,
  });
}

/** Sends the code with the approved WhatsApp login template and keeps a record of the message. */
export async function sendWhatsAppCode(toDigits: string, code: string): Promise<boolean> {
  let status = 0;
  let body = "";
  try {
    const response = await fetch(`${GATEWAY}/whatsapp/messages`, {
      method: "POST",
      headers: { ...gatewayHeaders("WHATSAPP_API_KEY"), "Content-Type": "application/json" },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        to: toDigits,
        type: "template",
        template: {
          name: LOGIN_TEMPLATE,
          language: { code: "en" },
          components: [
            { type: "body", parameters: [{ type: "text", text: code }] },
            { type: "button", sub_type: "url", index: "0", parameters: [{ type: "text", text: code }] },
          ],
        },
      }),
    });
    status = response.status;
    body = await response.text();
    if (response.ok) {
      const parsed = JSON.parse(body) as { messages?: { id?: string }[] };
      const id = parsed.messages?.[0]?.id;
      if (id) {
        const saved = await supabaseAdmin
          .from("whatsapp_messages")
          .insert({ wa_message_id: id, to_phone: toDigits, kind: "login_code", status: "accepted" });
        if (saved.error) console.error("whatsapp message record failed", saved.error.message);
        else await supabaseAdmin.rpc("apply_whatsapp_statuses", { p_id: id });
        return true;
      }
    }
  } catch (e) {
    body = e instanceof Error ? e.message : "send failed";
  }
  console.error(`WhatsApp send failed [${status}]: ${body}`);
  await supabaseAdmin.from("whatsapp_messages").insert({
    to_phone: toDigits,
    kind: "login_code",
    status: "failed",
    failed_at: new Date().toISOString(),
    error: { status, body: body.slice(0, 2000) },
  });
  return false;
}

/** An email with one button: confirming a new account or choosing a new password. */
export function sendLinkEmail(to: string, kind: "confirm" | "reset", link: string): Promise<boolean> {
  const copy =
    kind === "confirm"
      ? {
          subject: "Confirm your HisabBook account",
          line: "Welcome to HisabBook. Confirm your email to finish creating your account. / আপনার ইমেইল নিশ্চিত করে অ্যাকাউন্ট তৈরি শেষ করুন।",
          button: "Confirm email",
        }
      : {
          subject: "Choose a new HisabBook password",
          line: "Use the button below to choose a new password. / নতুন পাসওয়ার্ড দিতে নিচের বোতামে চাপুন।",
          button: "Set new password",
        };
  return sendEmail({
    to,
    subject: copy.subject,
    text: `${copy.line}\n\n${link}\n\nIf you did not ask for this, ignore this email.`,
    html: `<div style="font-family:Arial,Helvetica,sans-serif;max-width:480px;margin:0 auto;padding:24px;color:#10172F">
<h1 style="font-size:20px;margin:0 0 4px">HisabBook</h1>
<p style="margin:0 0 20px;color:#5b647a">Smart Work Management. Simple Hisab.</p>
<p style="margin:0 0 20px">${copy.line}</p>
<p style="margin:0 0 20px"><a href="${link}" style="display:inline-block;background:#2563EB;color:#ffffff;text-decoration:none;font-weight:700;padding:12px 22px;border-radius:10px">${copy.button}</a></p>
<p style="margin:0;color:#5b647a;font-size:14px">If you did not ask for this, ignore this email.</p>
</div>`,
  });
}
