import { cn } from "@/lib/utils";

/**
 * Pure White & Cyan vector emblem for MeetMind AI (Stylized M + Microphone + Neural Signal).
 * Crisp at every DPI, zero gold, zero dark raster artifacts.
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
      <defs>
        <linearGradient id="mm-cyan-bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#E5F6FA" />
        </linearGradient>
        <linearGradient id="mm-cyan-stroke" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#079FBE" />
          <stop offset="100%" stopColor="#078AA8" />
        </linearGradient>
      </defs>
      <rect x="2" y="2" width="60" height="60" rx="15" fill="url(#mm-cyan-bg)" />
      {/* Subtle soundwave halo */}
      <circle cx="32" cy="30" r="21" fill="none" stroke="#D7F1F7" strokeWidth="1.5" />
      {/* Stylized M wings */}
      <path
        d="M14 45 L14 21 L23.5 33"
        stroke="url(#mm-cyan-stroke)"
        strokeWidth="3.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
      <path
        d="M50 45 L50 21 L40.5 33"
        stroke="url(#mm-cyan-stroke)"
        strokeWidth="3.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
      {/* Center Microphone Capsule */}
      <rect x="27" y="14.5" width="10" height="17" rx="5" fill="url(#mm-cyan-stroke)" />
      <line
        x1="30"
        y1="20"
        x2="34"
        y2="20"
        stroke="#FFFFFF"
        strokeWidth="1.6"
        strokeLinecap="round"
        opacity="0.9"
      />
      <line
        x1="30"
        y1="24"
        x2="34"
        y2="24"
        stroke="#FFFFFF"
        strokeWidth="1.6"
        strokeLinecap="round"
        opacity="0.7"
      />
      {/* Microphone Cradle & Stand */}
      <path
        d="M23.5 25 C23.5 34.5 40.5 34.5 40.5 25"
        stroke="#078AA8"
        strokeWidth="2.6"
        strokeLinecap="round"
        fill="none"
      />
      <path d="M32 34 L32 40" stroke="#078AA8" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M26.5 40 L37.5 40" stroke="#078AA8" strokeWidth="2.6" strokeLinecap="round" />
      {/* Neural Signal Node */}
      <circle cx="32" cy="48" r="2.6" fill="#079FBE" />
    </svg>
  );
}

/**
 * MeetMind AI Logo
 * Pure White & Cyan brand emblem — crisp, lightweight, zero gold/glow clutter.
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
      <div className="relative z-10 rounded-2xl border border-[#A9DDE8] bg-white p-1 shadow-xs transition-transform duration-200 hover:scale-[1.03]">
        <div
          className={cn(
            "relative grid place-items-center shrink-0 overflow-hidden rounded-xl bg-[#F0FAFC]",
            compact ? "h-8 w-8" : "h-11 w-11 sm:h-12 sm:w-12",
          )}
        >
          <MeetMindMark />
        </div>
      </div>

      {!compact && (
        <div className="flex flex-col items-center justify-center text-center leading-none">
          <div className="font-display text-lg sm:text-xl font-black tracking-tight flex items-center justify-center gap-1.5">
            <span className="font-extrabold text-[#17212B]">MeetMind</span>
            <span className="font-black text-[#079FBE]">AI</span>
          </div>
        </div>
      )}
    </div>
  );
}
