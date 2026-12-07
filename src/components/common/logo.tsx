import { cn } from "@/lib/utils";

/**
 * Dual-theme vector emblem for MeetMind AI (Stylized M + Microphone + Neural Signal).
 * Adapts automatically between White & Sky Blue (#57AED1) and Black & White (#FFFFFF / #171D23).
 */
export function MeetMindMark({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 64 64"
      role="img"
      aria-label="MeetMind AI Logo"
      className={cn("h-full w-full select-none", className)}
    >
      <rect
        x="2"
        y="2"
        width="60"
        height="60"
        rx="15"
        style={{ fill: "var(--accent)", stroke: "var(--border-active)" }}
        strokeWidth="1.5"
      />
      {/* Subtle soundwave halo */}
      <circle
        cx="32"
        cy="30"
        r="21"
        fill="none"
        style={{ stroke: "var(--primary)" }}
        strokeOpacity="0.22"
        strokeWidth="1.5"
      />
      {/* Stylized M wings */}
      <path
        d="M14 45 L14 21 L23.5 33"
        style={{ stroke: "var(--primary)" }}
        strokeWidth="3.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
      <path
        d="M50 45 L50 21 L40.5 33"
        style={{ stroke: "var(--primary)" }}
        strokeWidth="3.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
      {/* Center Microphone Capsule */}
      <rect x="27" y="14.5" width="10" height="17" rx="5" style={{ fill: "var(--primary)" }} />
      <line
        x1="30"
        y1="20"
        x2="34"
        y2="20"
        style={{ stroke: "var(--primary-foreground)" }}
        strokeWidth="1.6"
        strokeLinecap="round"
        opacity="0.95"
      />
      <line
        x1="30"
        y1="24"
        x2="34"
        y2="24"
        style={{ stroke: "var(--primary-foreground)" }}
        strokeWidth="1.6"
        strokeLinecap="round"
        opacity="0.75"
      />
      {/* Microphone Cradle & Stand */}
      <path
        d="M23.5 25 C23.5 34.5 40.5 34.5 40.5 25"
        style={{ stroke: "var(--primary)" }}
        strokeWidth="2.6"
        strokeLinecap="round"
        fill="none"
      />
      <path
        d="M32 34 L32 40"
        style={{ stroke: "var(--primary)" }}
        strokeWidth="2.6"
        strokeLinecap="round"
      />
      <path
        d="M26.5 40 L37.5 40"
        style={{ stroke: "var(--primary)" }}
        strokeWidth="2.6"
        strokeLinecap="round"
      />
      {/* Neural Signal Node */}
      <circle cx="32" cy="48" r="2.6" style={{ fill: "var(--primary)" }} />
    </svg>
  );
}

/**
 * MeetMind AI Logo
 * Crisp, recognizable brand emblem with full visibility in White & Sky Blue and Black & White.
 */
export function Logo({ className, compact = false }: { className?: string; compact?: boolean }) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center select-none transition-all duration-200",
        compact ? "gap-0" : "gap-2",
        className,
      )}
    >
      <div className="relative z-10 rounded-2xl border border-primary/35 bg-card p-1 shadow-xs transition-transform duration-200 hover:scale-[1.04]">
        <div
          className={cn(
            "relative grid place-items-center shrink-0 overflow-hidden rounded-xl bg-accent",
            compact ? "h-8 w-8" : "h-11 w-11 sm:h-12 sm:w-12",
          )}
        >
          <MeetMindMark />
        </div>
      </div>

      {!compact && (
        <div className="flex flex-col items-center justify-center text-center leading-none">
          <div className="font-display text-lg sm:text-xl font-black tracking-tight flex items-center justify-center gap-1.5">
            <span className="font-extrabold text-foreground">MeetMind</span>
            <span className="font-black text-primary">AI</span>
          </div>
        </div>
      )}
    </div>
  );
}
