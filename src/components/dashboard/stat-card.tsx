import { memo } from "react";
import type { LucideIcon } from "lucide-react";
import { ArrowUpRight, ArrowDownRight } from "lucide-react";
import { GlassCard } from "@/components/common/glass-card";
import { cn } from "@/lib/utils";

export const StatCard = memo(function StatCard({
  label,
  value,
  delta,
  icon: Icon,
  tone = "primary",
}: {
  label: string;
  value: string;
  delta?: { value: string; direction: "up" | "down" };
  icon: LucideIcon;
  tone?: "primary" | "cyan" | "deep" | "soft";
}) {
  const iconToneMap = {
    primary: "bg-accent border-primary/40 text-primary",
    cyan: "bg-accent border-border text-primary",
    deep: "bg-accent border-primary/40 text-primary",
    soft: "bg-accent border-border text-primary",
  } as const;

  return (
    <GlassCard className="relative min-w-0 overflow-hidden p-4 sm:p-5">
      <div className="relative flex items-start justify-between gap-2.5 sm:gap-3">
        <div className="min-w-0 flex-1">
          <div className="truncate text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            {label}
          </div>
          <div className="mt-1.5 font-display text-xl sm:text-2xl font-bold tracking-tight text-foreground">
            {value}
          </div>
          {delta && (
            <div
              className={cn(
                "mt-1.5 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold",
                delta.direction === "up"
                  ? "bg-accent text-primary"
                  : "bg-destructive/10 text-destructive",
              )}
            >
              {delta.direction === "up" ? (
                <ArrowUpRight className="h-3 w-3 shrink-0" />
              ) : (
                <ArrowDownRight className="h-3 w-3 shrink-0" />
              )}
              <span>{delta.value}</span>
            </div>
          )}
        </div>
        <div
          className={cn(
            "grid h-9 w-9 sm:h-10 sm:w-10 shrink-0 place-items-center rounded-xl border",
            iconToneMap[tone],
          )}
        >
          <Icon className="h-4 w-4 sm:h-4.5 sm:w-4.5" />
        </div>
      </div>
    </GlassCard>
  );
});
