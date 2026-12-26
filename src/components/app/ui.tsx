import type { LucideIcon } from "lucide-react";
import { animate, motion, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState, type ReactNode } from "react";

import { Label } from "@/components/ui/label";
import { money, num } from "@/lib/format";
import { cn } from "@/lib/utils";

export function PageHeader({
  title,
  subtitle,
  actions,
}: {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <h1 className="truncate text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
          {title}
        </h1>
        {subtitle ? <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p> : null}
      </div>
      {actions ? <div className="no-print flex flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}

const tones = {
  default: "bg-grad-indigo",
  brand: "bg-grad-brand",
  cyan: "bg-grad-cyan",
  success: "bg-grad-emerald",
  warning: "bg-grad-amber",
  danger: "bg-grad-rose",
} as const;

/** Counts up to the value once, unless the person prefers reduced motion. */
export function CountUp({ value, kind = "num" }: { value: number; kind?: "num" | "money" }) {
  const reduce = useReducedMotion();
  const [shown, setShown] = useState(value);
  const from = useRef(0);
  useEffect(() => {
    if (reduce) {
      setShown(value);
      return;
    }
    const controls = animate(from.current, value, {
      duration: 0.9,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (v) => setShown(v),
    });
    from.current = value;
    return () => controls.stop();
  }, [value, reduce]);
  const rounded = Number.isInteger(value) ? Math.round(shown) : Math.round(shown * 100) / 100;
  return <>{kind === "money" ? money(rounded) : num(rounded)}</>;
}

export function StatCard({
  label,
  value,
  kind = "num",
  hint,
  icon: Icon,
  tone = "default",
  index = 0,
}: {
  label: string;
  value: number;
  kind?: "num" | "money";
  hint?: string;
  icon: LucideIcon;
  tone?: keyof typeof tones;
  index?: number;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 18, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      whileHover={{ y: -4, scale: 1.02 }}
      whileTap={{ scale: 0.96 }}
      transition={{ type: "spring", stiffness: 320, damping: 22, delay: index * 0.05 }}
      className={cn(
        "jelly relative overflow-hidden rounded-3xl border border-white/28 p-5 text-on-color shadow-[0_18px_40px_-18px_oklch(0.35_0.16_238/52%),inset_0_1.5px_0_oklch(1_0_0/48%)]",
        tones[tone],
      )}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/20 to-transparent"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -right-8 -top-10 size-32 rounded-full bg-white/16 blur-md"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-12 right-8 size-28 rounded-full bg-white/10"
      />
      <div className="relative flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-medium text-white/88">{label}</p>
          <p className="tabular mt-2 truncate font-display text-3xl font-semibold tracking-tight">
            <CountUp value={value} kind={kind} />
          </p>
          {hint ? <p className="mt-1.5 truncate text-xs text-white/82">{hint}</p> : null}
        </div>
        <span className="grid size-12 shrink-0 place-items-center rounded-2xl border border-white/30 bg-white/18 shadow-[inset_0_1px_0_oklch(1_0_0/55%)] backdrop-blur-md">
          <Icon className="size-5.5" />
        </span>
      </div>
    </motion.div>
  );
}

export function EmptyState({
  icon: Icon,
  title,
  text,
  action,
}: {
  icon: LucideIcon;
  title: string;
  text?: string;
  action?: ReactNode;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 14, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ type: "spring", stiffness: 280, damping: 24 }}
      className="glass-surface relative flex flex-col items-center overflow-hidden rounded-3xl border-dashed border-brand/35 px-6 py-14 text-center"
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -top-16 size-48 rounded-full bg-grad-brand opacity-18 blur-3xl"
      />
      <span className="relative grid size-15 place-items-center rounded-2xl border border-white/35 bg-grad-brand text-on-color shadow-glow">
        <Icon className="size-7" />
      </span>
      <h3 className="relative mt-5 text-lg font-semibold text-foreground">{title}</h3>
      {text ? <p className="relative mt-1 max-w-sm text-sm text-muted-foreground">{text}</p> : null}
      {action ? <div className="relative mt-5">{action}</div> : null}
    </motion.div>
  );
}

export function Loading({ label }: { label?: string }) {
  return (
    <div role="status" aria-label={label ?? "Loading"} className="grid gap-4">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="shimmer h-28 rounded-3xl border border-white/35" />
        ))}
      </div>
      <div className="shimmer h-64 rounded-3xl border border-white/35" />
    </div>
  );
}

export function ErrorNote({ error }: { error: unknown }) {
  const message = error instanceof Error ? error.message : "Something went wrong.";
  return (
    <div
      role="alert"
      className="glass-surface rounded-2xl border-destructive/40 bg-destructive/12 px-4 py-3 text-sm text-destructive"
    >
      {message}
    </div>
  );
}

export function Field({
  label,
  htmlFor,
  children,
  hint,
}: {
  label: string;
  htmlFor?: string;
  children: ReactNode;
  hint?: string | undefined;
}) {
  return (
    <div className="grid gap-1.5">
      <Label htmlFor={htmlFor}>{label}</Label>
      {children}
      {hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
    </div>
  );
}

export function Panel({
  title,
  actions,
  children,
  className,
}: {
  title?: string;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("glass-surface rounded-3xl", className)}>
      {title || actions ? (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 px-5 py-3.5">
          {title ? (
            <h2 className="text-base font-semibold text-card-foreground">{title}</h2>
          ) : (
            <span />
          )}
          {actions}
        </div>
      ) : null}
      <div className="p-5">{children}</div>
    </section>
  );
}

/** Turns a database error code into words a person can act on. */
export function friendlyError(error: unknown, t: (en: string, bn: string) => string): string {
  const raw =
    error instanceof Error
      ? error.message
      : typeof error === "object" && error && "message" in error
        ? String(error.message)
        : "";
  if (raw.includes("PLAN_LIMIT_WORKERS"))
    return t(
      "Your plan's worker limit is reached. Upgrade the plan to add more workers.",
      "আপনার প্ল্যানের শ্রমিক সীমা পূর্ণ হয়েছে। আরও যোগ করতে প্ল্যান আপগ্রেড করুন।",
    );
  if (raw.includes("PLAN_LIMIT_PROJECTS"))
    return t(
      "Your plan's project limit is reached. Upgrade the plan to add more projects.",
      "আপনার প্ল্যানের প্রকল্প সীমা পূর্ণ হয়েছে। আরও যোগ করতে প্ল্যান আপগ্রেড করুন।",
    );
  if (raw.includes("payments_one_reversal_idx"))
    return t("This payment was already reversed.", "এই পেমেন্ট আগেই বাতিল করা হয়েছে।");
  if (raw.includes("expenses_one_reversal_idx"))
    return t("This expense was already reversed.", "এই খরচ আগেই বাতিল করা হয়েছে।");
  if (raw.includes("payments_contractor_id_request_id_key"))
    return t("This payment was already saved.", "এই পেমেন্ট আগেই সংরক্ষিত হয়েছে।");
  if (raw.includes("team_members_contractor_id_email_key"))
    return t("This email is already on your team.", "এই ইমেইলটি আগেই আপনার টিমে আছে।");
  if (raw.includes("workers_contractor_id_worker_code_key"))
    return t("That worker ID already exists.", "এই শ্রমিক আইডিটি আগেই ব্যবহৃত হয়েছে।");
  if (raw.includes("AMOUNT_MUST_BE_POSITIVE"))
    return t("Enter an amount above zero.", "শূন্যের বেশি পরিমাণ লিখুন।");
  if (raw.includes("row-level security") || raw.includes("FORBIDDEN"))
    return t("You don't have permission to do this.", "এটি করার অনুমতি আপনার নেই।");
  return raw || t("Something went wrong. Please try again.", "কিছু ভুল হয়েছে। আবার চেষ্টা করুন।");
}
