import { useLanguage } from "@/lib/language";
import { type LucideIcon, Moon, Sun, CheckCircle2, Circle } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { SIWAN_BLOCK_SHAPES, SIWAN_MAP_VIEWBOX } from "@/lib/siwan-map";
import { formatDateTime, isStatus, STATUS_CLASS, STATUS_VAR } from "@/lib/domain";
import { cn } from "@/lib/utils";

const EMBLEM_SPOKES = "M36.00 32.00L47.50 32.00M35.86 33.04L46.97 36.01M35.46 34.00L45.42 39.75M34.83 34.83L42.96 42.96M34.00 35.46L39.75 45.42M33.04 35.86L36.01 46.97M32.00 36.00L32.00 47.50M30.96 35.86L27.99 46.97M30.00 35.46L24.25 45.42M29.17 34.83L21.04 42.96M28.54 34.00L18.58 39.75M28.14 33.04L17.03 36.01M28.00 32.00L16.50 32.00M28.14 30.96L17.03 27.99M28.54 30.00L18.58 24.25M29.17 29.17L21.04 21.04M30.00 28.54L24.25 18.58M30.96 28.14L27.99 17.03M32.00 28.00L32.00 16.50M33.04 28.14L36.01 17.03M34.00 28.54L39.75 18.58M34.83 29.17L42.96 21.04M35.46 30.00L45.42 24.25M35.86 30.96L46.97 27.99";
const EMBLEM_TOP = "M6.32 23.66A27 27 0 0 1 57.68 23.66";
const EMBLEM_BOTTOM = "M57.68 40.34A27 27 0 0 1 6.32 40.34";
const WHEEL_SPOKES = "M39.00 32.00L62.00 32.00M38.76 33.81L60.98 39.76M38.06 35.50L57.98 47.00M36.95 36.95L53.21 53.21M35.50 38.06L47.00 57.98M33.81 38.76L39.76 60.98M32.00 39.00L32.00 62.00M30.19 38.76L24.24 60.98M28.50 38.06L17.00 57.98M27.05 36.95L10.79 53.21M25.94 35.50L6.02 47.00M25.24 33.81L3.02 39.76M25.00 32.00L2.00 32.00M25.24 30.19L3.02 24.24M25.94 28.50L6.02 17.00M27.05 27.05L10.79 10.79M28.50 25.94L17.00 6.02M30.19 25.24L24.24 3.02M32.00 25.00L32.00 2.00M33.81 25.24L39.76 3.02M35.50 25.94L47.00 6.02M36.95 27.05L53.21 10.79M38.06 28.50L57.98 17.00M38.76 30.19L60.98 24.24";

/** Large faint wheel used as a watermark behind banners. */
export function Wheel({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} fill="none" stroke="currentColor" aria-hidden="true">
      <circle cx="32" cy="32" r="30.5" strokeWidth="1.6" />
      <path d={WHEEL_SPOKES} strokeWidth="0.7" />
      <circle cx="32" cy="32" r="7" strokeWidth="1.2" />
    </svg>
  );
}

export function Emblem({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={cn("shrink-0", className)} aria-hidden="true">
      <circle cx="32" cy="32" r="31.5" className="fill-navy-foreground" />
      <path d={EMBLEM_TOP} fill="none" className="stroke-saffron" strokeWidth="5" strokeLinecap="round" />
      <path d={EMBLEM_BOTTOM} fill="none" className="stroke-leaf" strokeWidth="5" strokeLinecap="round" />
      <circle cx="32" cy="32" r="16.5" fill="none" className="stroke-navy" strokeWidth="2.6" />
      <path d={EMBLEM_SPOKES} className="stroke-navy" strokeWidth="1.3" />
      <circle cx="32" cy="32" r="4" className="fill-navy" />
    </svg>
  );
}

export function Logo({ className, compact = false, tone = "dark", size = "md" }: { className?: string; compact?: boolean; tone?: "dark" | "light"; size?: "md" | "lg" }) {
  const { t } = useLanguage();
  return (
    <span className={cn("flex min-w-0 items-center gap-3", className)}>
      <Emblem className={cn("rounded-full", size === "lg" ? "size-11 sm:size-14" : "size-10", tone === "dark" && "ring-1 ring-border")} />
      {!compact && (
        <span className="min-w-0 leading-tight">
          <span className={cn("block truncate text-[11px] font-medium sm:text-xs", tone === "light" ? "text-navy-foreground/65" : "text-muted-foreground")}>
            सीवान लोक शिकायत निवारण प्रणाली
          </span>
          <span className={cn("block truncate font-display font-semibold", size === "lg" ? "text-[15px] sm:text-xl" : "text-[15px]", tone === "light" ? "text-navy-foreground" : "text-foreground")}>
            {t("Siwan Grievance Management System")}</span>
          <span className={cn("block truncate text-[10px] uppercase tracking-[0.14em] sm:text-[11px]", tone === "light" ? "text-navy-foreground/60" : "text-muted-foreground")}>
            {t("Public Grievance Redressal Portal")}</span>
        </span>
      )}
    </span>
  );
}

export function StatusBadge({ status, className }: { status: string; className?: string }) {
  const { t } = useLanguage();
  const cls = isStatus(status) ? STATUS_CLASS[status] : "bg-muted text-muted-foreground border-border";
  return (
    <span className={cn("inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-medium", cls, className)}>
      <span className="size-1.5 rounded-full bg-current" />
      {t(status)}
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
  const { t } = useLanguage();
  return <span className={cn("text-xs font-semibold", PRIORITY_CLASS[priority] ?? "text-muted-foreground")}>{t(priority)}</span>;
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
  const { t } = useLanguage();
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
          <p className="truncate text-xs font-medium uppercase tracking-wide text-muted-foreground">{t(label)}</p>
          <p className="mt-2 font-display text-2xl font-semibold tabular-nums text-foreground sm:text-3xl">{value}</p>
        </div>
        <span className={cn("grid size-10 shrink-0 place-items-center rounded-lg", tones[tone])}>
          <Icon className="size-5" />
        </span>
      </div>
      {hint && <p className="mt-2 truncate text-xs text-muted-foreground">{t(hint)}</p>}
    </div>
  );
}

export function Panel({ title, description, action, children, className }: { title?: string; description?: string | undefined; action?: ReactNode; children: ReactNode; className?: string }) {
  const { t } = useLanguage();
  return (
    <section className={cn("rounded-xl border bg-card shadow-card", className)}>
      {(title || action) && (
        <header className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 border-b px-4 py-3 sm:px-5">
          <div className="min-w-0">
            {title && <h2 className="truncate text-sm font-semibold text-foreground">{t(title)}</h2>}
            {description && <p className="truncate text-xs text-muted-foreground">{t(description)}</p>}
          </div>
          {action}
        </header>
      )}
      <div className="p-4 sm:p-5">{children}</div>
    </section>
  );
}

export function EmptyState({ icon: Icon, title, text, action }: { icon: LucideIcon; title: string; text?: string; action?: ReactNode }) {
  const { t } = useLanguage();
  return (
    <div className="flex flex-col items-center px-4 py-12 text-center">
      <span className="grid size-12 place-items-center rounded-full bg-muted text-muted-foreground">
        <Icon className="size-6" />
      </span>
      <p className="mt-3 text-sm font-semibold text-foreground">{t(title)}</p>
      {text && <p className="mt-1 max-w-sm text-sm text-muted-foreground">{t(text)}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function LoadingBlock({ label = "Loading…" }: { label?: string }) {
  const { t } = useLanguage();
  return (
    <div role="status" className="flex items-center justify-center gap-3 py-16 text-sm text-muted-foreground">
      <span className="size-4 animate-spin rounded-full border-2 border-muted-foreground/30 border-t-royal" />
      {t(label)}
    </div>
  );
}

export function ErrorBlock({ message, onRetry }: { message: string; onRetry?: () => void }) {
  const { t } = useLanguage();
  return (
    <div role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-6 text-center text-sm text-destructive">
      {t(message)}
      {onRetry && (
        <div className="mt-3">
          <Button size="sm" variant="outline" onClick={onRetry}>
            {t("Try again")}</Button>
        </div>
      )}
    </div>
  );
}

export type TimelineEvent = { status: string; title: string; created_at: string; note?: string; actor_name?: string; actor_role?: string };

export function Timeline({ events }: { events: TimelineEvent[] }) {
  const { t } = useLanguage();
  if (!events.length) return <p className="text-sm text-muted-foreground">{t("No activity recorded yet.")}</p>;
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
                <p className="text-sm font-semibold text-foreground">{t(e.title)}</p>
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

/** Siwan district map, one area per block. Shade follows the value given for each block. */
export function SiwanMap({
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
  const { t } = useLanguage();
  const [hover, setHover] = useState<string | null>(null);
  const max = Math.max(1, ...Object.values(values ?? {}));
  const active = hover ?? selected ?? null;
  const activeShape = SIWAN_BLOCK_SHAPES.find((s) => s.id === active);
  return (
    <div className={cn("relative", className)}>
      <svg viewBox={SIWAN_MAP_VIEWBOX} className="h-auto w-full" role="img" aria-label={t("Map of the 19 blocks of Siwan district")}>
        {SIWAN_BLOCK_SHAPES.map((s) => {
          const v = values?.[s.id] ?? 0;
          const strength = values ? 0.12 + 0.78 * (v / max) : 0.22;
          const isActive = s.id === active;
          const fill =
            tone === "onDark"
              ? isActive
                ? "oklch(1 0 0 / 92%)"
                : `color-mix(in oklab, var(--map-${s.c}) ${Math.round((0.5 + strength * 0.5) * 100)}%, transparent)`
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
                    "aria-label": `${t(s.name)}${values ? `: ${v} ${t("Complaints")}` : ""}`,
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
              <title>{`${t(s.name)}${values ? `: ${v}` : ""}`}</title>
            </path>
          );
        })}
        {SIWAN_BLOCK_SHAPES.map((s) => (
          <text
            key={s.id}
            x={s.cx}
            y={s.cy}
            textAnchor="middle"
            dominantBaseline="middle"
            aria-hidden="true"
            className="pointer-events-none select-none text-[13px] font-semibold"
            fill={tone === "onDark" ? (s.id === active ? "var(--navy)" : "white") : "var(--foreground)"}
            stroke={tone === "onDark" ? (s.id === active ? "white" : "var(--navy)") : "var(--card)"}
            strokeWidth={3}
            paintOrder="stroke"
          >
            {t(s.name)}
          </text>
        ))}
      </svg>
      {activeShape && (
        <div
          className={cn(
            "pointer-events-none absolute left-3 top-3 rounded-md px-2.5 py-1.5 text-xs font-medium shadow-card",
            tone === "onDark" ? "bg-white/15 text-white backdrop-blur-sm" : "border bg-card text-foreground",
          )}
        >
          {t(activeShape.name)}
          {values && <span className="ml-1.5 tabular-nums opacity-70">{values[activeShape.id] ?? 0}</span>}
        </div>
      )}
    </div>
  );
}

export function ThemeToggle({ className }: { className?: string }) {
  const { t } = useLanguage();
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
    <Button variant="ghost" size="icon" onClick={toggle} aria-label={t(dark ? "Switch to light mode" : "Switch to dark mode")} className={className}>
      {dark ? <Sun className="size-4.5" /> : <Moon className="size-4.5" />}
    </Button>
  );
}
