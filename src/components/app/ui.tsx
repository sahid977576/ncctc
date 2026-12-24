import type { LucideIcon } from "lucide-react";
import { animate, motion, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState, type ReactNode } from "react";

import { Label } from "@/components/ui/label";
import { money, num } from "@/lib/format";
import { cn } from "@/lib/utils";

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <h1 className="truncate text-2xl font-semibold text-foreground sm:text-3xl">{title}</h1>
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
    const controls = animate(from.current, value, { duration: 0.9, ease: "easeOut", onUpdate: (v) => setShown(v) });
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
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: index * 0.06, ease: "easeOut" }}
      className={cn("lift relative overflow-hidden rounded-2xl p-5 text-on-color shadow-card", tones[tone])}
    >
      <span aria-hidden="true" className="pointer-events-none absolute -right-8 -top-10 size-32 rounded-full bg-on-color/12" />
      <span aria-hidden="true" className="pointer-events-none absolute -bottom-12 right-10 size-28 rounded-full bg-on-color/8" />
      <div className="relative flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-medium text-on-color/85">{label}</p>
          <p className="tabular mt-2 truncate font-display text-3xl font-semibold">
            <CountUp value={value} kind={kind} />
          </p>
          {hint ? <p className="mt-1.5 truncate text-xs text-on-color/80">{hint}</p> : null}
        </div>
        <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-on-color/18 backdrop-blur">
          <Icon className="size-5" />
        </span>
      </div>
    </motion.div>
  );
}

export function EmptyState({ icon: Icon, title, text, action }: { icon: LucideIcon; title: string; text?: string; action?: ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="relative flex flex-col items-center overflow-hidden rounded-2xl border border-dashed border-brand/30 bg-card px-6 py-14 text-center"
    >
      <span aria-hidden="true" className="pointer-events-none absolute -top-16 size-48 rounded-full bg-grad-brand opacity-10 blur-2xl" />
      <span className="relative grid size-14 place-items-center rounded-2xl bg-grad-brand text-on-color shadow-glow">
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
          <div key={i} className="shimmer h-28 rounded-2xl" />
        ))}
      </div>
      <div className="shimmer h-64 rounded-2xl" />
    </div>
  );
}

export function ErrorNote({ error }: { error: unknown }) {
  const message = error instanceof Error ? error.message : "Something went wrong.";
  return (
    <div role="alert" className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive">
      {message}
    </div>
  );
}

export function Field({ label, htmlFor, children, hint }: { label: string; htmlFor?: string; children: ReactNode; hint?: string | undefined }) {
  return (
    <div className="grid gap-1.5">
      <Label htmlFor={htmlFor}>{label}</Label>
      {children}
      {hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
    </div>
  );
}

export function Panel({ title, actions, children, className }: { title?: string; actions?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={cn("rounded-2xl border bg-card shadow-card", className)}>
      {title || actions ? (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-3">
          {title ? <h2 className="text-base font-semibold text-card-foreground">{title}</h2> : <span />}
          {actions}
        </div>
      ) : null}
      <div className="p-4">{children}</div>
    </section>
  );
}

/** Turns a database error code into words a person can act on. */
export function friendlyError(error: unknown, t: (en: string, bn: string) => string): string {
  const raw = error instanceof Error ? error.message : typeof error === "object" && error && "message" in error ? String(error.message) : "";
  if (raw.includes("PLAN_LIMIT_WORKERS")) return t("Your plan's worker limit is reached. Upgrade the plan to add more workers.", "আপনার প্ল্যানের শ্রমিক সীমা পূর্ণ হয়েছে। আরও যোগ করতে প্ল্যান আপগ্রেড করুন।");
  if (raw.includes("PLAN_LIMIT_PROJECTS")) return t("Your plan's project limit is reached. Upgrade the plan to add more projects.", "আপনার প্ল্যানের প্রকল্প সীমা পূর্ণ হয়েছে। আরও যোগ করতে প্ল্যান আপগ্রেড করুন।");
  if (raw.includes("payments_one_reversal_idx")) return t("This payment was already reversed.", "এই পেমেন্ট আগেই বাতিল করা হয়েছে।");
  if (raw.includes("payments_contractor_id_request_id_key")) return t("This payment was already saved.", "এই পেমেন্ট আগেই সংরক্ষিত হয়েছে।");
  if (raw.includes("AMOUNT_MUST_BE_POSITIVE")) return t("Enter an amount above zero.", "শূন্যের বেশি পরিমাণ লিখুন।");
  if (raw.includes("row-level security")) return t("You don't have permission to do this.", "এটি করার অনুমতি আপনার নেই।");
  return raw || t("Something went wrong. Please try again.", "কিছু ভুল হয়েছে। আবার চেষ্টা করুন।");
}
