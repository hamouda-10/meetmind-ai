import { memo } from "react";
import { useUIStore } from "@/stores/ui-store";

interface CentralMicCoreProps {
  isArabic: boolean;
  onActivateMic: () => void;
  className?: string;
}

export const CentralMicCore = memo(function CentralMicCore({
  isArabic,
  onActivateMic,
  className = "",
}: CentralMicCoreProps) {
  const audioSystemMode = useUIStore((s) => s.audioSystemMode);
  const isLive = audioSystemMode === "Listening" || audioSystemMode === "Recording";

  return (
    <div
      role="button"
      tabIndex={0}
      data-recording={isLive ? "true" : "false"}
      onClick={onActivateMic}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onActivateMic();
        }
      }}
      title={
        isArabic
          ? "نواة معالجة الكلام الذكية — اضغط في أي مكان لبدء التفريغ الصوتي الحي"
          : "AI Speech Intelligence Core — Click anywhere to open live microphone recording"
      }
      style={{
        backgroundColor: "var(--speech-core-bg)",
        borderColor: "var(--speech-core-border)",
      }}
      className={`mm-speech-core group/card relative flex flex-col items-center justify-between py-3 px-3 select-none overflow-hidden rounded-2xl border transition-all duration-200 hover:-translate-y-0.5 cursor-pointer shadow-xs ${className}`}
    >
      {/* Soft Theme-Aware Ambient Lighting */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-90 transition-opacity duration-300 group-hover/card:opacity-100"
        style={{ background: "var(--speech-core-ambient)" }}
      />

      {/* Top Status Tag */}
      <div className="relative z-10 flex items-center gap-1.5 text-[10px] font-mono font-semibold uppercase tracking-wider text-primary">
        <span
          className={`h-2 w-2 rounded-full ${
            isLive ? "bg-destructive animate-pulse" : "bg-primary"
          }`}
        />
        <span>
          {isLive
            ? isArabic
              ? "جارٍ التسجيل الحي"
              : "Live Recording"
            : isArabic
              ? "النواة الصوتية الذكية"
              : "AI Speech Core"}
        </span>
      </div>

      {/* Atomic Orbital System + Prominent Central Microphone */}
      <div className="relative z-10 flex h-36 w-36 sm:h-40 sm:w-40 items-center justify-center my-auto">
        {/* Soft Breathing Halo behind Microphone */}
        <div
          aria-hidden="true"
          className="mm-mic-halo pointer-events-none absolute h-20 w-20 rounded-full"
          style={{
            background: "var(--speech-core-glow)",
            filter: "blur(10px)",
          }}
        />

        {/* Active Recording Sound-Wave Pulses */}
        {isLive && (
          <>
            <span
              aria-hidden="true"
              className="mm-mic-wave-ring pointer-events-none absolute h-16 w-16 rounded-full border-2 border-primary/70"
            />
            <span
              aria-hidden="true"
              className="mm-mic-wave-ring pointer-events-none absolute h-16 w-16 rounded-full border-2 border-primary/50"
              style={{ animationDelay: "0.75s" }}
            />
          </>
        )}

        {/* Elliptical Orbital Path 1 (-24 deg) */}
        <div
          aria-hidden="true"
          className="mm-orbit-ring"
          style={{ transform: "rotate(-24deg) scaleY(0.46)" }}
        >
          <div
            className="mm-orbit-rotor"
            style={
              {
                "--orbit-duration": "9.5s",
                "--orbit-hover-duration": "4.6s",
                "--orbit-live-duration": "2.4s",
              } as React.CSSProperties
            }
          >
            <svg viewBox="0 0 160 160" className="h-full w-full overflow-visible">
              <circle
                cx="80"
                cy="80"
                r="70"
                fill="none"
                style={{ stroke: "var(--speech-core-ring)" }}
                strokeWidth="1.4"
              />
              {/* Subtle light trail arc */}
              <path
                d="M 150 80 A 70 70 0 0 0 115 19.4"
                fill="none"
                style={{ stroke: "var(--speech-core-particle)" }}
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeOpacity="0.45"
              />
              {/* Glowing Electron Particle */}
              <circle cx="150" cy="80" r="4.2" style={{ fill: "var(--speech-core-particle)" }} />
              <circle
                cx="150"
                cy="80"
                r="8.5"
                style={{ fill: "var(--speech-core-particle)" }}
                fillOpacity="0.24"
              />
            </svg>
          </div>
        </div>

        {/* Elliptical Orbital Path 2 (+36 deg, reverse) */}
        <div
          aria-hidden="true"
          className="mm-orbit-ring"
          style={{ transform: "rotate(36deg) scaleY(0.48)" }}
        >
          <div
            className="mm-orbit-rotor-rev"
            style={
              {
                "--orbit-duration": "12s",
                "--orbit-hover-duration": "5.8s",
                "--orbit-live-duration": "3s",
              } as React.CSSProperties
            }
          >
            <svg viewBox="0 0 160 160" className="h-full w-full overflow-visible">
              <circle
                cx="80"
                cy="80"
                r="68"
                fill="none"
                style={{ stroke: "var(--speech-core-ring)" }}
                strokeWidth="1.3"
                strokeDasharray="4 4"
              />
              <path
                d="M 12 80 A 68 68 0 0 1 46 21.1"
                fill="none"
                style={{ stroke: "var(--speech-core-particle-alt)" }}
                strokeWidth="2"
                strokeLinecap="round"
                strokeOpacity="0.4"
              />
              <circle cx="12" cy="80" r="3.8" style={{ fill: "var(--speech-core-particle-alt)" }} />
              <circle
                cx="12"
                cy="80"
                r="7.5"
                style={{ fill: "var(--speech-core-particle-alt)" }}
                fillOpacity="0.22"
              />
            </svg>
          </div>
        </div>

        {/* Elliptical Orbital Path 3 (+88 deg) */}
        <div
          aria-hidden="true"
          className="mm-orbit-ring"
          style={{ transform: "rotate(88deg) scaleY(0.42)" }}
        >
          <div
            className="mm-orbit-rotor"
            style={
              {
                "--orbit-duration": "14.5s",
                "--orbit-hover-duration": "6.8s",
                "--orbit-live-duration": "3.4s",
              } as React.CSSProperties
            }
          >
            <svg viewBox="0 0 160 160" className="h-full w-full overflow-visible">
              <circle
                cx="80"
                cy="80"
                r="64"
                fill="none"
                style={{ stroke: "var(--speech-core-ring)" }}
                strokeWidth="1.2"
              />
              <circle cx="80" cy="16" r="3.4" style={{ fill: "var(--speech-core-particle)" }} />
              <circle
                cx="80"
                cy="144"
                r="2.6"
                style={{ fill: "var(--speech-core-particle-alt)" }}
                fillOpacity="0.75"
              />
            </svg>
          </div>
        </div>

        {/* Central Focal Microphone Button */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onActivateMic();
          }}
          aria-label={isArabic ? "بدء التسجيل الصوتي الحي" : "Start live microphone recording"}
          style={{
            boxShadow: isLive
              ? "0 0 0 5px var(--speech-core-glow), 0 10px 24px -6px var(--speech-core-glow)"
              : "0 8px 22px -6px var(--speech-core-glow)",
          }}
          className="group relative z-20 flex h-16 w-16 items-center justify-center rounded-full border-2 border-primary bg-primary text-primary-foreground transition-all duration-200 group-hover/card:scale-108 active:scale-95 hover:bg-primary/90 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <svg viewBox="0 0 36 36" fill="none" className="h-8 w-8">
            <rect x="13" y="6" width="10" height="15" rx="5" fill="currentColor" />
            <line
              x1="15.5"
              y1="10.5"
              x2="20.5"
              y2="10.5"
              style={{ stroke: "var(--primary)" }}
              strokeWidth="1.3"
              strokeLinecap="round"
            />
            <line
              x1="15"
              y1="13.5"
              x2="21"
              y2="13.5"
              style={{ stroke: "var(--primary)" }}
              strokeWidth="1.3"
              strokeLinecap="round"
            />
            <line
              x1="15.5"
              y1="16.5"
              x2="20.5"
              y2="16.5"
              style={{ stroke: "var(--primary)" }}
              strokeWidth="1.3"
              strokeLinecap="round"
            />
            <path
              d="M9.5 16.5C9.5 21.1944 13.3056 25 18 25C22.6944 25 26.5 21.1944 26.5 16.5"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
            <line
              x1="18"
              y1="25"
              x2="18"
              y2="29.5"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
            <line
              x1="13.5"
              y1="29.5"
              x2="22.5"
              y2="29.5"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
          </svg>
        </button>
      </div>

      {/* Bottom Action Pill */}
      <div className="relative z-10 max-w-full flex items-center gap-1.5 rounded-full border border-primary/35 bg-card px-3 py-1 text-[10.5px] font-mono font-semibold text-primary truncate shadow-xs transition-colors group-hover/card:border-primary/60">
        <span>
          {isLive
            ? isArabic
              ? "اضغط لفتح نافذة التسجيل"
              : "Recording Active · Open"
            : isArabic
              ? "اضغط للتسجيل الحي"
              : "Click for Live Mic"}
        </span>
      </div>
    </div>
  );
});
