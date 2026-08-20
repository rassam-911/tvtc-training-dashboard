import { Info } from "lucide-react";
import type { LucideIcon } from "lucide-react";

import { CircularProgress } from "@/components/CircularProgress";

export type Tone = "neutral" | "success" | "warning" | "danger";

const toneClasses: Record<Tone, { icon: string; value: string; badge: string; ring: string }> = {
  neutral: {
    icon: "bg-primary/10 text-primary",
    value: "text-foreground",
    badge: "bg-secondary text-secondary-foreground",
    ring: "before:bg-primary",
  },
  success: {
    icon: "bg-success/15 text-success",
    value: "text-success",
    badge: "bg-success/15 text-success",
    ring: "before:bg-success",
  },
  warning: {
    icon: "bg-warning/20 text-warning-foreground",
    value: "text-warning-foreground",
    badge: "bg-warning/25 text-warning-foreground",
    ring: "before:bg-warning",
  },
  danger: {
    icon: "bg-destructive/12 text-destructive",
    value: "text-destructive",
    badge: "bg-destructive/12 text-destructive",
    ring: "before:bg-destructive",
  },
};

interface Props {
  label: string;
  value: string;
  hint?: string | undefined;
  icon: LucideIcon;
  tone?: Tone | undefined;
  /** When set, renders a circular progress ring instead of the plain value. */
  percent?: number | undefined;
  /** Explains how the indicator is calculated (shown as tooltip). */
  formula?: string | undefined;
}

export function StatCard({ label, value, hint, icon: Icon, tone = "neutral", percent, formula }: Props) {
  const t = toneClasses[tone];
  return (
    <div
      className={`card-elevated relative overflow-hidden p-5 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[var(--shadow-elevated)] before:absolute before:inset-y-0 before:right-0 before:w-1.5 ${t.ring}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <p className="flex items-center gap-1.5 text-sm font-medium text-muted-foreground">
            <span className="truncate">{label}</span>
            {formula && (
              <span className="group/tip relative inline-flex shrink-0">
                <Info className="size-3.5 cursor-help text-muted-foreground/70" />
                <span className="pointer-events-none absolute bottom-full right-0 z-30 mb-2 hidden w-56 rounded-lg bg-foreground px-3 py-2 text-xs leading-relaxed font-medium text-background shadow-lg group-hover/tip:block">
                  {formula}
                </span>
              </span>
            )}
          </p>
          {percent === undefined ? (
            <p className={`text-3xl font-extrabold tracking-tight ${t.value}`}>{value}</p>
          ) : (
            <p className="text-sm font-semibold text-muted-foreground">{value}</p>
          )}
        </div>
        {percent === undefined ? (
          <span className={`flex size-11 shrink-0 items-center justify-center rounded-xl ${t.icon}`}>
            <Icon className="size-5" />
          </span>
        ) : (
          <CircularProgress value={percent} tone={tone} size={82} />
        )}
      </div>
      {hint && <p className={`mt-3 w-fit rounded-md px-2 py-1 text-xs font-semibold ${t.badge}`}>{hint}</p>}
    </div>
  );
}
