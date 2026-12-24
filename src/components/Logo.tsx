import { cn } from "@/lib/utils";

export function Logo({ className, onDark = false }: { className?: string; onDark?: boolean }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <svg viewBox="0 0 64 64" className="size-8 shrink-0" aria-hidden="true">
        <rect width="64" height="64" rx="15" className={onDark ? "fill-sidebar-primary" : "fill-primary"} />
        <path d="M18 17h7v12h14V17h7v30h-7V35H25v12h-7z" className={onDark ? "fill-sidebar-primary-foreground" : "fill-primary-foreground"} />
      </svg>
      <span className="font-display text-lg font-semibold tracking-tight">HisabBook</span>
    </span>
  );
}
