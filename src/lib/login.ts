// Sign-in rules shared by the website, the phone app's endpoints and the tests.
export type AccountKind = "super_admin" | "contractor" | "team_member" | "worker";
export type CodeChannel = "email" | "whatsapp";

export const WORKER_EMAIL_DOMAIN = "workers.hisabbook.local";
export const CODE_MINUTES = 10;
export const MAX_CODE_ATTEMPTS = 5;

/** Contractors and the admin type a password first; workers and staff never do. */
export function needsPassword(kind: AccountKind): boolean {
  return kind === "super_admin" || kind === "contractor";
}

/** Where the one-time code goes: email for contractors, WhatsApp for everyone else. */
export function codeChannelFor(kind: AccountKind): CodeChannel {
  return kind === "contractor" ? "email" : "whatsapp";
}

/** Digits WhatsApp accepts (country code, no +). A bare 10-digit number is taken as Indian. */
export function whatsappNumber(raw: string): string | null {
  let d = raw.replace(/\D/g, "");
  if (d.startsWith("00")) d = d.slice(2);
  if (d.length === 11 && d.startsWith("0")) d = d.slice(1);
  if (d.length === 10) d = `91${d}`;
  return d.length >= 11 && d.length <= 15 ? d : null;
}

export function maskPhone(digits: string): string {
  return `••••${digits.slice(-4)}`;
}

export function maskEmail(email: string): string {
  const at = email.indexOf("@");
  if (at < 1) return "•••";
  return `${email.slice(0, 1)}•••${email.slice(at)}`;
}

export type StartError =
  "INVALID" | "UNCONFIRMED" | "USE_PHONE" | "NOT_FOUND" | "TOO_SOON" | "TOO_MANY" | "SEND_FAILED";
export type StartResult =
  | {
      ok: true;
      challengeId: string;
      channel: CodeChannel;
      sentTo: string;
      canFallbackEmail?: boolean;
    }
  | { ok: false; error: StartError };
export type VerifyResult =
  | { ok: true; accessToken: string; refreshToken: string }
  | { ok: false; error: "EXPIRED" | "WRONG" | "LOCKED" | "FAILED" };

export type DeliveryStatus = "accepted" | "sent" | "delivered" | "read" | "failed" | "unknown";
export interface ChallengeDeliveryStatus {
  status: DeliveryStatus;
  errorCode: string | null;
  errorMessage: string | null;
  canFallbackEmail: boolean;
}
