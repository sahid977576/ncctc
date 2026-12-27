// Which Razorpay subscription states keep a paid plan switched on.
const RENEWING = new Set(["active", "pending"]);
const ENDED = new Set(["cancelled", "completed", "expired"]);

/** True while the subscription is renewing by itself (last charge worked, or Razorpay is retrying one). */
export function subscriptionRenews(status: string): boolean {
  return RENEWING.has(status);
}

/**
 * A plan is on while the subscription is active or a failed charge is being retried, and after it
 * ends only until the period already paid for is over. A mandate that was never completed, or one
 * whose retries all failed, gives nothing.
 */
export function subscriptionGrantsAccess(status: string, currentEnd: string | null, now: Date = new Date()): boolean {
  if (RENEWING.has(status)) return true;
  if (ENDED.has(status)) return currentEnd !== null && new Date(currentEnd).getTime() > now.getTime();
  return false;
}

/** Razorpay takes amounts in paise. */
export function rupeesToPaise(rupees: number): number {
  return Math.round(rupees * 100);
}
