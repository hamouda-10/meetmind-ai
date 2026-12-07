import { cn } from "@/lib/utils";
import { forwardRef, type HTMLAttributes } from "react";

export const GlassCard = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div
      ref={ref}
      className={cn(
        "relative min-w-0 rounded-2xl border border-border bg-card shadow-elegant",
        className,
      )}
      {...props}
    />
  ),
);
GlassCard.displayName = "GlassCard";
