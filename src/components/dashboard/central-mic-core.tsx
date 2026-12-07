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
      className={`group/card relative flex flex-col items-center justify-between py-2.5 px-3 select-none overflow-hidden rounded-2xl border border-[#DCEBF0] hover:border-[#A9DDE8] bg-[#F5FAFC] hover:bg-[#F0FAFC] transition-colors cursor-pointer shadow-xs ${className}`}
    >
      {/* Top Tag */}
      <div className="relative z-10 flex items-center gap-1.5 text-[10px] font-mono font-semibold uppercase tracking-wider text-[#078AA8]">
        <span
          className={`h-1.5 w-1.5 rounded-full ${isLive ? "bg-destructive animate-pulse" : "bg-[#079FBE]"}`}
        />
        <span>{isArabic ? "النواة الصوتية الذكية" : "AI Speech Core"}</span>
      </div>

      {/* Concentric Cyan Rings + Studio Microphone Capsule */}
      <div className="relative z-10 flex h-32 w-32 items-center justify-center my-auto">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute h-30 w-30 rounded-full border border-dashed border-[#A9DDE8]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute h-24 w-24 rounded-full border border-[#D7F1F7] bg-[#E5F6FA]/70"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute h-18 w-18 rounded-full border border-[#A9DDE8] bg-white"
        />

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onActivateMic();
          }}
          aria-label={isArabic ? "بدء التسجيل الصوتي الحي" : "Start live microphone recording"}
          className="group relative z-20 flex h-14 w-14 items-center justify-center rounded-full border-2 border-[#079FBE] bg-[#079FBE] text-white shadow-sm transition-transform duration-150 group-hover/card:scale-105 hover:bg-[#067F9B] cursor-pointer"
        >
          <svg viewBox="0 0 36 36" fill="none" className="h-7 w-7">
            <rect
              x="13"
              y="6"
              width="10"
              height="15"
              rx="5"
              fill="#FFFFFF"
              stroke="#E5F6FA"
              strokeWidth="0.9"
            />
            <line
              x1="15.5"
              y1="10.5"
              x2="20.5"
              y2="10.5"
              stroke="#079FBE"
              strokeWidth="1.2"
              strokeLinecap="round"
            />
            <line
              x1="15"
              y1="13.5"
              x2="21"
              y2="13.5"
              stroke="#079FBE"
              strokeWidth="1.2"
              strokeLinecap="round"
            />
            <line
              x1="15.5"
              y1="16.5"
              x2="20.5"
              y2="16.5"
              stroke="#079FBE"
              strokeWidth="1.2"
              strokeLinecap="round"
            />
            <path
              d="M9.5 16.5C9.5 21.1944 13.3056 25 18 25C22.6944 25 26.5 21.1944 26.5 16.5"
              stroke="#FFFFFF"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
            <line
              x1="18"
              y1="25"
              x2="18"
              y2="29.5"
              stroke="#FFFFFF"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
            <line
              x1="13.5"
              y1="29.5"
              x2="22.5"
              y2="29.5"
              stroke="#FFFFFF"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
          </svg>
        </button>
      </div>

      {/* Bottom Label */}
      <div className="relative z-10 max-w-full flex items-center gap-1.5 rounded-full border border-[#A9DDE8] bg-white px-2.5 py-0.5 text-[10px] font-mono font-semibold text-[#078AA8] truncate">
        <span>{isArabic ? "اضغط للتسجيل الحي" : "Click for Live Mic"}</span>
      </div>
    </div>
  );
});
