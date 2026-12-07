import { memo } from "react";
import {
  Sparkles,
  GraduationCap,
  Layers,
  GitBranch,
  FileText,
  Upload,
  Loader2,
  CheckCircle2,
  ArrowUpRight,
} from "lucide-react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { api, type DashboardMetrics } from "@/lib/api-client";
import { useUIStore, type AudioSystemMode } from "@/stores/ui-store";

interface AudioCenterCardProps {
  isArabic: boolean;
  onStartLiveRecorder: () => void;
  onOpenUpload?: () => void;
  className?: string;
}

const PIPELINE_STEPS: AudioSystemMode[] = [
  "Uploading",
  "Processing",
  "Transcribing",
  "Analyzing",
  "Completed",
];

export const AudioCenterCard = memo(function AudioCenterCard({
  isArabic,
  onOpenUpload,
  className = "",
}: AudioCenterCardProps) {
  const audioSystemMode = useUIStore((s) => s.audioSystemMode);
  const audioJobProgress = useUIStore((s) => s.audioJobProgress);

  const { data: metrics } = useQuery<DashboardMetrics>({
    queryKey: ["dashboardMetrics"],
    queryFn: () => api.getDashboardMetrics(),
  });

  const totalSessions = (metrics?.totalMeetings ?? 0) + (metrics?.totalLectures ?? 0);
  const totalActions = (metrics?.completedTasks ?? 0) + (metrics?.pendingTasks ?? 0);

  const getPrimaryStatusDisplay = () => {
    if (audioSystemMode === "Recording") {
      return {
        label: isArabic ? "تسجيل" : "Recording",
        dotColor: "bg-destructive",
        badgeStyle: "border-destructive/30 bg-destructive/10 text-destructive",
      };
    }
    if (audioSystemMode === "Listening") {
      return {
        label: isArabic ? "استماع" : "Listening",
        dotColor: "bg-[#079FBE]",
        badgeStyle: "border-[#A9DDE8] bg-[#E5F6FA] text-[#078AA8]",
      };
    }
    if (
      audioSystemMode === "Uploading" ||
      audioSystemMode === "Processing" ||
      audioSystemMode === "Transcribing" ||
      audioSystemMode === "Analyzing"
    ) {
      const arabicLabels: Record<string, string> = {
        Uploading: "رفع",
        Processing: "معالجة",
        Transcribing: "تفريغ",
        Analyzing: "تحليل",
      };
      return {
        label: isArabic ? arabicLabels[audioSystemMode] || audioSystemMode : audioSystemMode,
        dotColor: "bg-[#079FBE]",
        badgeStyle: "border-[#A9DDE8] bg-[#E5F6FA] text-[#078AA8]",
      };
    }
    if (audioSystemMode === "Completed") {
      return {
        label: isArabic ? "مكتمل" : "Completed",
        dotColor: "bg-[#079FBE]",
        badgeStyle: "border-[#A9DDE8] bg-[#D7F1F7] text-[#078AA8]",
      };
    }
    return {
      label: isArabic ? "الذكاء جاهز" : "AI Ready",
      dotColor: "bg-[#079FBE]",
      badgeStyle: "border-[#DCEBF0] bg-[#F5FAFC] text-[#078AA8]",
    };
  };

  const statusInfo = getPrimaryStatusDisplay();
  const isPipelineRunning =
    audioSystemMode === "Uploading" ||
    audioSystemMode === "Processing" ||
    audioSystemMode === "Transcribing" ||
    audioSystemMode === "Analyzing";

  const quickTools = [
    {
      to: "/ai-workspace",
      icon: Sparkles,
      title: isArabic ? "مساحة الذكاء" : "AI Workspace",
      subtitle: isArabic ? "تلخيص وتحليل" : "Summarize & Ask",
    },
    {
      to: "/quiz",
      icon: GraduationCap,
      title: isArabic ? "مولد الكويزات" : "Quiz Generator",
      subtitle: isArabic ? "اختبارات ذكية" : "Auto-Quizzes",
    },
    {
      to: "/flashcards",
      icon: Layers,
      title: isArabic ? "بطاقات المراجعة" : "Flashcards",
      subtitle: isArabic ? "استذكار سريع" : "Study Decks",
    },
    {
      to: "/mind-maps",
      icon: GitBranch,
      title: isArabic ? "الخرائط الذهنية" : "Mind Maps",
      subtitle: isArabic ? "ربط المفاهيم" : "Concept Nodes",
    },
  ];

  return (
    <div
      className={`relative flex flex-col justify-between rounded-2xl border border-[#DCEBF0] bg-white shadow-xs overflow-hidden select-none ${className}`}
    >
      {/* Top Header Bar */}
      <div className="relative z-10 flex items-center justify-between px-3.5 pt-2.5 pb-1.5 border-b border-[#DCEBF0] bg-[#F5FAFC]">
        <div className="flex items-center gap-2 min-w-0">
          <Sparkles className="h-3.5 w-3.5 text-[#079FBE] shrink-0" />
          <span className="text-xs font-bold text-[#17212B] tracking-wide truncate">
            {isArabic ? "مركز أدوات الذكاء" : "AI Studio Hub"}
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {onOpenUpload && (
            <button
              type="button"
              onClick={onOpenUpload}
              className="inline-flex items-center gap-1 h-6 px-2 text-[10px] font-semibold rounded-md border border-[#A9DDE8] bg-[#E5F6FA] text-[#078AA8] hover:bg-[#D7F1F7] transition-colors cursor-pointer"
              title={isArabic ? "رفع ملف صوتي للتحليل" : "Upload audio file for AI analysis"}
            >
              <Upload className="h-2.5 w-2.5 text-[#079FBE]" />
              <span>{isArabic ? "رفع" : "Upload"}</span>
            </button>
          )}

          <div
            className={`inline-flex items-center gap-1.5 text-[10px] font-mono font-semibold px-2 py-0.5 rounded-md border ${statusInfo.badgeStyle}`}
          >
            {isPipelineRunning ? (
              <Loader2 className="h-2.5 w-2.5 animate-spin text-[#079FBE]" />
            ) : audioSystemMode === "Completed" ? (
              <CheckCircle2 className="h-2.5 w-2.5 text-[#079FBE]" />
            ) : (
              <span className={`h-1.5 w-1.5 rounded-full ${statusInfo.dotColor}`} />
            )}
            <span>{statusInfo.label}</span>
          </div>
        </div>
      </div>

      {/* Central Interactive 2x2 AI Studio Launchpad */}
      <div className="relative flex-1 p-2.5 flex flex-col justify-center bg-white">
        <div className="grid grid-cols-2 gap-2">
          {quickTools.map((tool) => {
            const Icon = tool.icon;
            return (
              <Link
                key={tool.to}
                to={tool.to}
                className="group flex items-center justify-between gap-2 rounded-xl border border-[#DCEBF0] bg-[#F5FAFC] hover:border-[#A9DDE8] hover:bg-[#E5F6FA] px-2.5 py-2 transition-colors duration-150"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[#A9DDE8] bg-[#E5F6FA] text-[#079FBE] group-hover:bg-[#079FBE] group-hover:text-white transition-colors">
                    <Icon className="h-3.5 w-3.5" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[11px] font-bold text-[#17212B] group-hover:text-[#078AA8] truncate">
                      {tool.title}
                    </div>
                    <div className="text-[9.5px] text-[#667783] truncate">{tool.subtitle}</div>
                  </div>
                </div>
                <ArrowUpRight className="h-3 w-3 text-[#8A9AA5] group-hover:text-[#079FBE] shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </Link>
            );
          })}
        </div>
      </div>

      {/* Bottom Telemetry & Quick Transcripts Footer */}
      <div className="relative z-10 px-3.5 py-1.5 bg-[#F5FAFC] border-t border-[#DCEBF0] flex items-center justify-between text-[10px] text-[#667783]">
        {isPipelineRunning ? (
          <div className="flex items-center justify-between w-full gap-1 overflow-hidden">
            <div className="flex items-center gap-1 truncate font-mono text-[9.5px]">
              {PIPELINE_STEPS.slice(0, 4).map((step, idx) => {
                const isCurrent = audioSystemMode === step;
                const stepNameMap: Record<string, string> = {
                  Uploading: "رفع",
                  Processing: "معالجة",
                  Transcribing: "تفريغ",
                  Analyzing: "تحليل",
                  Completed: "مكتمل",
                };
                const displayStepName = isArabic ? stepNameMap[step] || step : step;
                return (
                  <span key={step} className="inline-flex items-center gap-1">
                    <span className={isCurrent ? "text-[#079FBE] font-bold" : "text-[#8A9AA5]"}>
                      {displayStepName}
                    </span>
                    {idx < 3 && <span className="text-[#DCEBF0]">→</span>}
                  </span>
                );
              })}
            </div>
            <span className="font-mono text-[#079FBE] font-bold tabular-nums shrink-0">
              {audioJobProgress}%
            </span>
          </div>
        ) : (
          <>
            <Link
              to="/transcript"
              className="inline-flex items-center gap-1 font-semibold text-[#17212B] hover:text-[#079FBE] transition-colors truncate"
            >
              <FileText className="h-3 w-3 text-[#079FBE] shrink-0" />
              <span>{isArabic ? "سجل التفريغ الصوتي" : "All Transcripts"}</span>
            </Link>
            <span className="font-mono text-[#078AA8] font-semibold tabular-nums shrink-0">
              {isArabic
                ? `${totalSessions} جلسة · ${totalActions} مهمة`
                : `${totalSessions} Sessions · ${totalActions} Tasks`}
            </span>
          </>
        )}
      </div>
    </div>
  );
});
