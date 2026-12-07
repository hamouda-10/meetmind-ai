import { memo, useState } from "react";
import {
  CheckSquare,
  BarChart3,
  GraduationCap,
  ArrowUpRight,
  Cpu,
  Clock,
  Sparkles,
} from "lucide-react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { api, type DashboardMetrics } from "@/lib/api-client";
import { useUIStore } from "@/stores/ui-store";

interface AIRadar3DCardProps {
  isArabic: boolean;
  className?: string;
}

type RadarTab = "tasks" | "analytics" | "study";

export const AIRadar3DCard = memo(function AIRadar3DCard({
  isArabic,
  className = "",
}: AIRadar3DCardProps) {
  const [activeTab, setActiveTab] = useState<RadarTab>("tasks");

  const audioSystemMode = useUIStore((s) => s.audioSystemMode);
  const audioJobProgress = useUIStore((s) => s.audioJobProgress);

  const { data: metrics } = useQuery<DashboardMetrics>({
    queryKey: ["dashboardMetrics"],
    queryFn: () => api.getDashboardMetrics(),
  });

  const totalMeetings = metrics?.totalMeetings ?? 0;
  const totalLectures = metrics?.totalLectures ?? 0;
  const totalSessions = totalMeetings + totalLectures;
  const totalTranscripts = metrics?.totalTranscripts ?? 0;
  const totalQuizzes = metrics?.totalQuizzes ?? 0;
  const completedTasks = metrics?.completedTasks ?? 0;
  const pendingTasks = metrics?.pendingTasks ?? 0;
  const totalTasks = completedTasks + pendingTasks;
  const totalHours = metrics?.totalAudioHours ?? 0;

  const taskRate = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;
  const transcriptionRate =
    totalSessions > 0 ? Math.min(100, Math.round((totalTranscripts / totalSessions) * 100)) : 0;
  const studyReadinessRate =
    totalQuizzes > 0 && totalSessions > 0
      ? Math.min(
          100,
          Math.round((totalQuizzes / Math.max(1, totalLectures || totalSessions)) * 100),
        )
      : 0;
  const isProcessing =
    audioSystemMode === "Uploading" ||
    audioSystemMode === "Processing" ||
    audioSystemMode === "Transcribing" ||
    audioSystemMode === "Analyzing";

  const tabData = {
    tasks: {
      percent: isProcessing ? Math.max(12, audioJobProgress) : taskRate,
      label: isArabic ? "إنجاز المهام" : "Tasks Mastery",
      subtext: isArabic
        ? `${completedTasks} مكتملة · ${pendingTasks} قيد التنفيذ`
        : `${completedTasks} Done · ${pendingTasks} Pending`,
      route: "/reports" as const,
      cta: isArabic ? "تقارير المهام" : "Tasks & Reports",
      metricLeft: isArabic ? `المهام: ${totalTasks}` : `Tasks: ${totalTasks}`,
      metricRight: isArabic ? `الجلسات: ${totalSessions}` : `Sessions: ${totalSessions}`,
    },
    analytics: {
      percent: isProcessing ? Math.max(12, audioJobProgress) : transcriptionRate,
      label: isArabic ? "اكتمال التفريغ" : "Processed Rate",
      subtext: isArabic
        ? `${totalTranscripts}/${totalSessions} جلسة · ${totalHours} ساعة`
        : `${totalTranscripts}/${totalSessions} Transcribed · ${totalHours}h`,
      route: "/analytics" as const,
      cta: isArabic ? "التحليلات" : "Full Analytics",
      metricLeft: isArabic ? `التفريغات: ${totalTranscripts}` : `Transcripts: ${totalTranscripts}`,
      metricRight: `${totalHours}h`,
    },
    study: {
      percent: studyReadinessRate,
      label: isArabic ? "جاهزية الاختبار" : "Quiz Coverage",
      subtext: isArabic
        ? `${totalQuizzes} اختبار · ${totalLectures} محاضرة`
        : `${totalQuizzes} Quizzes · ${totalLectures} Lectures`,
      route: "/quiz" as const,
      cta: isArabic ? "الاختبارات" : "AI Quizzes",
      metricLeft: isArabic ? `الاختبارات: ${totalQuizzes}` : `Quizzes: ${totalQuizzes}`,
      metricRight: isArabic ? `المحاضرات: ${totalLectures}` : `Lectures: ${totalLectures}`,
    },
  }[activeTab];

  const radius = 36;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (tabData.percent / 100) * circumference;

  return (
    <div
      className={`relative flex flex-col justify-between rounded-2xl border border-[#DCEBF0] bg-white shadow-xs overflow-hidden select-none ${className}`}
    >
      {/* Top Header Bar */}
      <div className="relative z-10 flex items-center justify-between gap-1 px-3 pt-2.5 pb-1.5 border-b border-[#DCEBF0] bg-[#F5FAFC]">
        <div className="flex items-center gap-1.5 min-w-0">
          <Cpu className="h-3.5 w-3.5 text-[#079FBE] shrink-0" />
          <span className="text-xs font-bold text-[#17212B] tracking-wide truncate">
            {isArabic ? "مؤشر الأداء" : "AI Radar"}
          </span>
        </div>

        {/* 3 Functional Mode Pills */}
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab("tasks")}
            className={`inline-flex items-center gap-1 h-6 px-1.5 text-[9.5px] font-semibold rounded-md border transition-colors cursor-pointer ${
              activeTab === "tasks"
                ? "border-[#A9DDE8] bg-[#E5F6FA] text-[#078AA8]"
                : "border-[#DCEBF0] bg-white text-[#667783] hover:text-[#079FBE]"
            }`}
            title={isArabic ? "مؤشر إنجاز المهام" : "Tasks Completion Radar"}
          >
            <CheckSquare className="h-2.5 w-2.5 text-[#079FBE]" />
            <span>{isArabic ? "المهام" : "Tasks"}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("analytics")}
            className={`inline-flex items-center gap-1 h-6 px-1.5 text-[9.5px] font-semibold rounded-md border transition-colors cursor-pointer ${
              activeTab === "analytics"
                ? "border-[#A9DDE8] bg-[#E5F6FA] text-[#078AA8]"
                : "border-[#DCEBF0] bg-white text-[#667783] hover:text-[#079FBE]"
            }`}
            title={isArabic ? "تحليلات الأداء والوقت" : "ASR & Time Analytics"}
          >
            <BarChart3 className="h-2.5 w-2.5 text-[#079FBE]" />
            <span>{isArabic ? "تحليل" : "Stats"}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("study")}
            className={`inline-flex items-center gap-1 h-6 px-1.5 text-[9.5px] font-semibold rounded-md border transition-colors cursor-pointer ${
              activeTab === "study"
                ? "border-[#A9DDE8] bg-[#E5F6FA] text-[#078AA8]"
                : "border-[#DCEBF0] bg-white text-[#667783] hover:text-[#079FBE]"
            }`}
            title={isArabic ? "جاهزية الاختبارات الذكية" : "AI Quiz Readiness"}
          >
            <GraduationCap className="h-2.5 w-2.5 text-[#079FBE]" />
            <span>{isArabic ? "كويز" : "Quiz"}</span>
          </button>
        </div>
      </div>

      {/* Central Progress Ring & Telemetry */}
      <div className="relative flex-1 flex items-center justify-between gap-2 px-3 py-1 bg-white overflow-hidden">
        <div className="hidden min-[380px]:flex flex-col gap-1.5 text-[9.5px] font-mono min-w-0">
          <div className="rounded-lg border border-[#DCEBF0] bg-[#F5FAFC] px-2 py-1">
            <div className="text-[8.5px] text-[#8A9AA5] uppercase">
              {isArabic ? "المؤشر الأول" : "Primary"}
            </div>
            <div className="font-bold text-[#17212B] truncate">{tabData.metricLeft}</div>
          </div>
          <div className="rounded-lg border border-[#DCEBF0] bg-[#F5FAFC] px-2 py-1">
            <div className="text-[8.5px] text-[#8A9AA5] uppercase">
              {isArabic ? "المؤشر الثاني" : "Secondary"}
            </div>
            <div className="font-bold text-[#078AA8] truncate">{tabData.metricRight}</div>
          </div>
        </div>

        <Link
          to={tabData.route}
          className="relative mx-auto flex h-24 w-24 shrink-0 items-center justify-center group cursor-pointer"
          title={tabData.cta}
        >
          <div className="pointer-events-none absolute inset-0 rounded-full border border-dashed border-[#A9DDE8]" />
          <svg className="pointer-events-none absolute h-22 w-22 -rotate-90" viewBox="0 0 84 84">
            <circle cx="42" cy="42" r={radius} fill="none" stroke="#E5F6FA" strokeWidth="4" />
            <circle
              cx="42"
              cy="42"
              r={radius}
              fill="none"
              stroke="#079FBE"
              strokeWidth="4"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
              className="transition-all duration-300 ease-out"
            />
          </svg>

          <div className="relative z-10 flex h-16 w-16 flex-col items-center justify-center rounded-full border border-[#DCEBF0] bg-[#F0FAFC] group-hover:border-[#079FBE] transition-colors">
            <span className="font-mono text-sm font-extrabold text-[#079FBE] leading-none">
              {tabData.percent}%
            </span>
            <span className="mt-0.5 text-[8.5px] font-semibold text-[#667783] truncate max-w-[56px]">
              {tabData.label}
            </span>
          </div>
        </Link>
      </div>

      {/* Bottom Interactive Action Bar */}
      <div className="relative z-10 px-3 py-1.5 bg-[#F5FAFC] border-t border-[#DCEBF0] flex items-center justify-between gap-2 text-[10px]">
        <span className="text-[#667783] truncate flex items-center gap-1 min-w-0">
          {activeTab === "analytics" ? (
            <Clock className="h-3 w-3 text-[#079FBE] shrink-0" />
          ) : (
            <Sparkles className="h-3 w-3 text-[#079FBE] shrink-0" />
          )}
          <span className="truncate">{tabData.subtext}</span>
        </span>

        <Link
          to={tabData.route}
          className="inline-flex items-center gap-1 font-mono font-bold text-[#078AA8] hover:text-[#067F9B] transition-colors shrink-0"
        >
          <span>{tabData.cta}</span>
          <ArrowUpRight className="h-3 w-3 text-[#079FBE]" />
        </Link>
      </div>
    </div>
  );
});
