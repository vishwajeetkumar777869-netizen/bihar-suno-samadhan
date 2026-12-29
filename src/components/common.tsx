import { type LucideIcon, Moon, Sun, CheckCircle2, Circle } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { BIHAR_DISTRICT_SHAPES, BIHAR_MAP_VIEWBOX } from "@/lib/bihar-map";
import { formatDateTime, isStatus, STATUS_CLASS, STATUS_VAR } from "@/lib/domain";
import { cn } from "@/lib/utils";

export function Logo({ className, compact = false, tone = "dark" }: { className?: string; compact?: boolean; tone?: "dark" | "light" }) {
  return (
    <span className={cn("flex min-w-0 items-center gap-2.5", className)}>
      <svg viewBox="0 0 64 64" className="size-9 shrink-0" aria-hidden="true">
        <rect width="64" height="64" rx="14" className={tone === "light" ? "fill-white/12" : "fill-navy"} />
        <path d="M32 12c9 6 14 13 14 21 0 8-6 14-14 14s-14-6-14-14c0-8 5-15 14-21z" fill="none" stroke="#fff" strokeWidth="3.5" strokeLinejoin="round" />
        <path d="M25.5 33.5l5 5 9-10" fill="none" className="stroke-saffron" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M32 47v6" stroke="#fff" strokeWidth="3.5" strokeLinecap="round" />
      </svg>
      {!compact && (
        <span className="min-w-0 leading-tight">
          <span className={cn("block truncate font-display text-[15px] font-semibold", tone === "light" ? "text-white" : "text-foreground")}>
            Bihar Grievance Management System
          </span>
          <span className={cn("block truncate text-[11px] uppercase tracking-[0.14em]", tone === "light" ? "text-white/60" : "text-muted-foreground")}>
            Public Grievance Redressal Portal
          </span>
        </span>
      )}
    </span>
  );
}

export function StatusBadge({ status, className }: { status: string; className?: string }) {
  const cls = isStatus(status) ? STATUS_CLASS[status] : "bg-muted text-muted-foreground border-border";
  return (
    <span className={cn("inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-medium", cls, className)}>
      <span className="size-1.5 rounded-full bg-current" />
      {status}
    </span>
  );
}

const PRIORITY_CLASS: Record<string, string> = {
  Low: "text-muted-foreground",
  Medium: "text-st-submitted",
  High: "text-st-progress",
  Critical: "text-st-rejected",
};
export function PriorityTag({ priority }: { priority: string }) {
  return <span className={cn("text-xs font-semibold", PRIORITY_CLASS[priority] ?? "text-muted-foreground")}>{priority}</span>;
}

export function StatCard({
  label,
  value,
  icon: Icon,
  tone = "royal",
  hint,
}: {
  label: string;
  value: ReactNode;
  icon: LucideIcon;
  tone?: "royal" | "success" | "warning" | "danger" | "navy" | "purple";
  hint?: string | undefined;
}) {
  const tones = {
    royal: "bg-royal/12 text-royal",
    success: "bg-st-resolved/14 text-st-resolved",
    warning: "bg-st-progress/16 text-st-progress",
    danger: "bg-st-rejected/14 text-st-rejected",
    navy: "bg-navy/10 text-navy dark:bg-white/10 dark:text-foreground",
    purple: "bg-st-review/14 text-st-review",
  } as const;
  const frames = {
    royal: "border-t-royal from-royal/10",
    success: "border-t-st-resolved from-st-resolved/10",
    warning: "border-t-st-progress from-st-progress/12",
    danger: "border-t-st-rejected from-st-rejected/10",
    navy: "border-t-navy from-navy/8",
    purple: "border-t-st-review from-st-review/10",
  } as const;
  return (
    <div className={cn("rounded-xl border border-t-[3px] bg-card bg-linear-to-br to-transparent to-60% p-4 shadow-card sm:p-5", frames[tone])}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</p>
          <p className="mt-2 font-display text-2xl font-semibold tabular-nums text-foreground sm:text-3xl">{value}</p>
        </div>
        <span className={cn("grid size-10 shrink-0 place-items-center rounded-lg", tones[tone])}>
          <Icon className="size-5" />
        </span>
      </div>
      {hint && <p className="mt-2 truncate text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

export function Panel({ title, description, action, children, className }: { title?: string; description?: string | undefined; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={cn("rounded-xl border bg-card shadow-card", className)}>
      {(title || action) && (
        <header className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 border-b px-4 py-3 sm:px-5">
          <div className="min-w-0">
            {title && <h2 className="truncate text-sm font-semibold text-foreground">{title}</h2>}
            {description && <p className="truncate text-xs text-muted-foreground">{description}</p>}
          </div>
          {action}
        </header>
      )}
      <div className="p-4 sm:p-5">{children}</div>
    </section>
  );
}

export function EmptyState({ icon: Icon, title, text, action }: { icon: LucideIcon; title: string; text?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center px-4 py-12 text-center">
      <span className="grid size-12 place-items-center rounded-full bg-muted text-muted-foreground">
        <Icon className="size-6" />
      </span>
      <p className="mt-3 text-sm font-semibold text-foreground">{title}</p>
      {text && <p className="mt-1 max-w-sm text-sm text-muted-foreground">{text}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function LoadingBlock({ label = "Loading…" }: { label?: string }) {
  return (
    <div role="status" className="flex items-center justify-center gap-3 py-16 text-sm text-muted-foreground">
      <span className="size-4 animate-spin rounded-full border-2 border-muted-foreground/30 border-t-royal" />
      {label}
    </div>
  );
}

export function ErrorBlock({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-6 text-center text-sm text-destructive">
      {message}
      {onRetry && (
        <div className="mt-3">
          <Button size="sm" variant="outline" onClick={onRetry}>
            Try again
          </Button>
        </div>
      )}
    </div>
  );
}

export type TimelineEvent = { status: string; title: string; created_at: string; note?: string; actor_name?: string; actor_role?: string };

export function Timeline({ events }: { events: TimelineEvent[] }) {
  if (!events.length) return <p className="text-sm text-muted-foreground">No activity recorded yet.</p>;
  return (
    <ol className="relative space-y-5">
      {events.map((e, i) => {
        const last = i === events.length - 1;
        const color = isStatus(e.status) ? STATUS_VAR[e.status] : "var(--muted-foreground)";
        return (
          <li key={`${e.created_at}-${i}`} className="relative grid grid-cols-[auto_minmax(0,1fr)] gap-3">
            {!last && <span className="absolute left-[11px] top-6 h-[calc(100%+0.25rem)] w-px bg-border" aria-hidden="true" />}
            <span className="relative z-10 mt-0.5 grid size-6 place-items-center rounded-full bg-card" style={{ color }}>
              {last ? <CheckCircle2 className="size-5" /> : <Circle className="size-4 fill-current" />}
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <p className="text-sm font-semibold text-foreground">{e.title}</p>
                <StatusBadge status={e.status} className="px-2 py-0 text-[11px]" />
              </div>
              {e.note && <p className="mt-1 whitespace-pre-wrap break-words text-sm text-muted-foreground">{e.note}</p>}
              <p className="mt-1 text-xs text-muted-foreground">
                {formatDateTime(e.created_at)}
                {e.actor_name ? ` · ${e.actor_name}${e.actor_role ? ` (${e.actor_role})` : ""}` : ""}
              </p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

/** Bihar district map. Shade follows the value given for each district. */
export function BiharMap({
  values,
  selected,
  onSelect,
  tone = "light",
  className,
}: {
  values?: Record<string, number> | undefined;
  selected?: string | null | undefined;
  onSelect?: ((id: string) => void) | undefined;
  tone?: "light" | "onDark";
  className?: string;
}) {
  const [hover, setHover] = useState<string | null>(null);
  const max = Math.max(1, ...Object.values(values ?? {}));
  const active = hover ?? selected ?? null;
  const activeShape = BIHAR_DISTRICT_SHAPES.find((s) => s.id === active);
  return (
    <div className={cn("relative", className)}>
      <svg viewBox={BIHAR_MAP_VIEWBOX} className="h-auto w-full" role="img" aria-label="Map of the 38 districts of Bihar">
        {BIHAR_DISTRICT_SHAPES.map((s, index) => {
          const v = values?.[s.id] ?? 0;
          const strength = values ? 0.12 + 0.78 * (v / max) : 0.22;
          const isActive = s.id === active;
          const fill =
            tone === "onDark"
              ? isActive
                ? "oklch(1 0 0 / 92%)"
                : `color-mix(in oklab, var(--map-${(index % 5) + 1}) ${Math.round((0.5 + strength * 0.5) * 100)}%, transparent)`
              : `color-mix(in oklab, var(--royal) ${Math.round((isActive ? 1 : strength) * 100)}%, var(--card))`;
          return (
            <path
              key={s.id}
              d={s.d}
              fill={fill}
              stroke={tone === "onDark" ? "var(--navy)" : "var(--card)"}
              strokeWidth={isActive ? 2 : 1}
              className={cn("transition-[fill] duration-150", onSelect && "cursor-pointer outline-hidden")}
              onMouseEnter={() => setHover(s.id)}
              onMouseLeave={() => setHover(null)}
              {...(onSelect
                ? {
                    role: "button",
                    tabIndex: 0,
                    "aria-label": `${s.name}${values ? `: ${v} complaints` : ""}`,
                    onClick: () => onSelect(s.id),
                    onFocus: () => setHover(s.id),
                    onBlur: () => setHover(null),
                    onKeyDown: (e: React.KeyboardEvent) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        onSelect(s.id);
                      }
                    },
                  }
                : {})}
            >
              <title>{`${s.name}${values ? `: ${v}` : ""}`}</title>
            </path>
          );
        })}
      </svg>
      {activeShape && (
        <div
          className={cn(
            "pointer-events-none absolute left-3 top-3 rounded-md px-2.5 py-1.5 text-xs font-medium shadow-card",
            tone === "onDark" ? "bg-white/15 text-white backdrop-blur-sm" : "border bg-card text-foreground",
          )}
        >
          {activeShape.name}
          {values && <span className="ml-1.5 tabular-nums opacity-70">{values[activeShape.id] ?? 0}</span>}
        </div>
      )}
    </div>
  );
}

export function ThemeToggle({ className }: { className?: string }) {
  const [dark, setDark] = useState(false);
  useEffect(() => setDark(document.documentElement.classList.contains("dark")), []);
  const toggle = () => {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle("dark", next);
    try {
      localStorage.setItem("bgms-theme", next ? "dark" : "light");
    } catch {
      /* storage unavailable */
    }
  };
  return (
    <Button variant="ghost" size="icon" onClick={toggle} aria-label={dark ? "Switch to light mode" : "Switch to dark mode"} className={className}>
      {dark ? <Sun className="size-4.5" /> : <Moon className="size-4.5" />}
    </Button>
  );
}
