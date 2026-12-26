import { cn } from "@/lib/utils";

export function Logo({ className, onDark = false }: { className?: string; onDark?: boolean }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <span className="relative grid size-8 shrink-0 place-items-center overflow-hidden rounded-xl bg-grad-brand shadow-[0_8px_18px_-8px_oklch(0.6_0.19_232/80%),inset_0_1.5px_0_oklch(1_0_0/70%)] ring-1 ring-white/30">
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/35 to-transparent"
        />
        <svg viewBox="0 0 64 64" className="relative size-6" aria-hidden="true">
          <path d="M16 14h8v14h16V14h8v36h-8V36H24v14h-8z" fill="#ffffff" />
        </svg>
      </span>
      <span
        className={cn(
          "font-display text-lg font-semibold tracking-tight",
          onDark ? "text-white" : "text-foreground",
        )}
      >
        Hisab<span className={onDark ? "text-cyan" : "text-brand"}>Book</span>
      </span>
    </span>
  );
}
