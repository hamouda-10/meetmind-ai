import { cn } from "@/lib/utils";
import type { ReactNode } from "react";

export function PageHeader({
  title,
  description,
  actions,
  className,
  eyebrow,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
  className?: string;
  eyebrow?: string;
}) {
  return (
    <header
      className={cn(
        "flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end sm:justify-between",
        className,
      )}
    >
      <div className="min-w-0 flex-1">
        {eyebrow && (
          <div className="mb-2 inline-flex max-w-full items-center gap-2 rounded-full border border-[#A9DDE8] bg-[#E5F6FA] px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#078AA8]">
            <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#079FBE]" />
            <span className="truncate">{eyebrow}</span>
          </div>
        )}
        <h1 className="font-display text-xl font-bold tracking-tight text-foreground sm:text-2xl lg:text-3xl break-words">
          {title}
        </h1>
        {description && (
          <p className="mt-1 max-w-2xl text-xs sm:text-sm text-muted-foreground leading-relaxed">
            {description}
          </p>
        )}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div>}
    </header>
  );
}
