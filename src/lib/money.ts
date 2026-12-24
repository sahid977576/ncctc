// The same rules the database applies; used for on-screen previews and totals.
export type AttendanceStatus = "present" | "absent" | "half_day" | "overtime";

export function dayValue(status: AttendanceStatus): number {
  if (status === "present" || status === "overtime") return 1;
  if (status === "half_day") return 0.5;
  return 0;
}

/** One day's earnings at the wage rate that applied on that day. Overtime is paid per hour at rate / 8. */
export function attendanceAmount(status: AttendanceStatus, rate: number, overtimeHours = 0): number {
  const ot = status === "overtime" ? overtimeHours : 0;
  return Math.round((dayValue(status) * rate + (ot * rate) / 8) * 100) / 100;
}

/** Total Labour Amount = sum of (work days x the rate of that day). */
export function labourAmount(days: { status: AttendanceStatus; rate: number; overtimeHours?: number }[]): number {
  return days.reduce((sum, d) => sum + attendanceAmount(d.status, d.rate, d.overtimeHours ?? 0), 0);
}

/** Labour Due = Labour Amount + Approved Adjustments - Allocated Labour Payments. */
export function labourDue(labour: number, approvedAdjustments: number, payments: number): number {
  return Math.round((labour + approvedAdjustments - payments) * 100) / 100;
}

export type PaymentStatus = "paid" | "partial" | "unpaid" | "overpaid" | "none";

export function paymentStatus(earned: number, paid: number): PaymentStatus {
  const due = earned - paid;
  if (earned === 0 && paid === 0) return "none";
  if (due < 0) return "overpaid";
  if (due === 0) return "paid";
  return paid > 0 ? "partial" : "unpaid";
}
