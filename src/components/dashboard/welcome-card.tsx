import { lazy, Suspense, useState } from "react";
import {
  ArrowRight,
  Mic,
  Upload,
  BrainCircuit,
  FileText,
  GraduationCap,
  Waves,
  Sparkles,
  Layers,
  Users,
  BookOpen,
  CheckSquare,
} from "lucide-react";
import { Link } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { GlassCard } from "@/components/common/glass-card";
import { AudioCenterCard } from "@/components/dashboard/audio-center-card";
import { AIRadar3DCard } from "@/components/dashboard/ai-radar-3d-card";
import { CentralMicCore } from "@/components/dashboard/central-mic-core";
import { useTranslation } from "@/lib/i18n";
import { useUIStore } from "@/stores/ui-store";

const UploadRecordingDialog = lazy(() =>
  import("@/components/common/upload-recording-dialog").then((m) => ({
    default: m.UploadRecordingDialog,
  })),
);
const LiveArabicRecorder = lazy(() =>
  import("@/components/recording/live-arabic-recorder").then((m) => ({
    default: m.LiveArabicRecorder,
  })),
);

export function WelcomeCard() {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [liveRecorderOpen, setLiveRecorderOpen] = useState(false);
  const setAudioSystemState = useUIStore((s) => s.setAudioSystemState);

  const queryClient = useQueryClient();
  const { language } = useTranslation();
  const isArabic = language.toUpperCase() === "AR";

  const refreshDashboard = () => {
    setAudioSystemState("Completed", 100);
    queryClient.invalidateQueries({ queryKey: ["meetings"] });
    queryClient.invalidateQueries({ queryKey: ["lectures"] });
    queryClient.invalidateQueries({ queryKey: ["dashboardMetrics"] });
    setTimeout(() => setAudioSystemState("Ready", 0), 5000);
  };

  const capabilities = isArabic
    ? [
        { icon: Mic, title: "تفريغ Whisper ASR الفائق" },
        { icon: Waves, title: "ترجمة فورية وتفريغ حي" },
        { icon: BrainCircuit, title: "استخراج مفاهيم المحاضرات" },
        { icon: FileText, title: "تحديد المهام والمسؤولين" },
        { icon: GraduationCap, title: "كويزات واختبارات تفاعلية" },
        { icon: Layers, title: "بطاقات استذكار ذكية" },
        { icon: Sparkles, title: "خرائط ذهنية مفاهيمية" },
        { icon: Users, title: "تمييز وتحديد المتحدثين" },
        { icon: BookOpen, title: "نقاط التركيز للامتحانات" },
        { icon: CheckSquare, title: "فهم العامية والمصطلحات" },
      ]
    : [
        { icon: Mic, title: "Whisper ASR Speech" },
        { icon: Waves, title: "Live Arabic Subtitles" },
        { icon: BrainCircuit, title: "Lecture Key Concepts" },
        { icon: FileText, title: "Action Items & Owners" },
        { icon: GraduationCap, title: "Interactive AI Quizzes" },
        { icon: Layers, title: "Smart Revision Flashcards" },
        { icon: Sparkles, title: "Automated Mind Maps" },
        { icon: Users, title: "Speaker Diarization" },
        { icon: BookOpen, title: "Exam Focus Highlights" },
        { icon: CheckSquare, title: "Mixed Terminology & Dialects" },
      ];

  return (
    <>
      <GlassCard className="relative overflow-hidden p-4 sm:p-6 border border-border bg-card shadow-xs">
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse at top left, rgba(229, 246, 250, 0.7), transparent 58%)",
          }}
        />

        {/* MAIN HERO GRID: Brand/Actions + Central AI Microphone Core + Simultaneous Panels */}
        <div className="relative grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-5 lg:gap-6">
          {/* START COLUMN: Title + Subtitle + Action Buttons */}
          <div className="min-w-0 space-y-3.5 pe-1">
            <div className="inline-flex max-w-full flex-wrap items-center gap-1.5 rounded-full border border-primary/40 bg-accent px-3 py-1 text-[10.5px] font-bold text-primary">
              <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
              <span className="font-mono uppercase tracking-wider">
                {isArabic
                  ? "منظومة معالجة الصوت بالذكاء الاصطناعي"
                  : "AI Speech Intelligence Platform"}
              </span>
              <span className="text-primary/50">•</span>
              <span className="text-[10px] text-muted-foreground font-semibold">Whisper ASR</span>
            </div>

            <h1 className="font-ruqaa text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-foreground leading-snug">
              {isArabic ? (
                <>
                  مرحباً بك في <span className="text-primary">MeetMind AI</span>
                </>
              ) : (
                <>
                  Welcome to <span className="text-primary">MeetMind AI</span>
                </>
              )}
            </h1>

            <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed max-w-xl">
              {isArabic
                ? "تحويل التسجيلات والمحاضرات الصوتية إلى تفريغ عربي حقيقي دقيق، ملخصات تنفيذية، استخراج القرارات، وتوليد الاختبارات التقييمية تلقائياً."
                : "Real speech-to-text intelligence for meetings and lectures with automated summaries, action items, and quizzes."}
            </p>

            {/* Action Buttons */}
            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <Button
                onClick={() => {
                  setAudioSystemState("Listening", 0);
                  setLiveRecorderOpen(true);
                }}
                className="h-10 sm:h-9 px-4 text-xs sm:text-sm font-bold bg-primary text-primary-foreground hover:bg-primary/90 cursor-pointer gap-1.5 shadow-xs"
              >
                <Mic className="h-4 w-4 text-primary-foreground" />
                <span>{isArabic ? "تفريغ حي" : "Live Stream"}</span>
              </Button>

              <Button
                variant="outline"
                onClick={() => setDialogOpen(true)}
                className="h-10 sm:h-9 px-4 text-xs sm:text-sm font-bold border-primary/40 bg-accent text-primary hover:bg-accent hover:text-primary cursor-pointer gap-1.5"
              >
                <Upload className="h-4 w-4 text-primary" />
                <span>{isArabic ? "رفع ملف" : "Upload File"}</span>
              </Button>

              <Link to="/ai-workspace">
                <Button
                  variant="ghost"
                  className="text-muted-foreground hover:text-primary hover:bg-accent text-xs sm:text-sm font-semibold gap-1 cursor-pointer h-10 sm:h-9 px-3"
                >
                  <span>{isArabic ? "المساحة" : "Workspace"}</span>
                  <ArrowRight className="h-4 w-4 text-primary rtl:rotate-180" />
                </Button>
              </Link>
            </div>
          </div>

          {/* CENTRAL HERO VISUAL: AI Speech-Processing Microphone Core */}
          <div className="flex items-center justify-center shrink-0">
            <CentralMicCore
              isArabic={isArabic}
              onActivateMic={() => {
                setAudioSystemState("Listening", 0);
                setLiveRecorderOpen(true);
              }}
              className="w-full max-w-[260px] sm:w-52 lg:w-56 h-52"
            />
          </div>

          {/* END TWO SIMULTANEOUS PANELS: AI STUDIO HUB + 3D AI RADAR */}
          <div className="grid grid-cols-1 sm:grid-cols-2 items-stretch justify-center gap-3.5 sm:gap-4 shrink-0 w-full xl:w-auto">
            <AudioCenterCard
              isArabic={isArabic}
              onStartLiveRecorder={() => {
                setAudioSystemState("Listening", 0);
                setLiveRecorderOpen(true);
              }}
              onOpenUpload={() => setDialogOpen(true)}
              className="w-full xl:w-60 2xl:w-64 h-52 shrink-0"
            />

            <AIRadar3DCard isArabic={isArabic} className="w-full xl:w-60 2xl:w-64 h-52 shrink-0" />
          </div>
        </div>

        {/* BOTTOM SECTION: CAPABILITY BADGES ROW */}
        <div className="pt-3.5 mt-4 border-t border-border flex flex-wrap items-center gap-2">
          {capabilities.map((item, idx) => {
            const Icon = item.icon;
            return (
              <div
                key={idx}
                className="flex items-center gap-1.5 py-1 px-2.5 rounded-full bg-secondary border border-border text-foreground text-xs font-medium hover:border-primary/40 hover:bg-accent transition-colors cursor-default"
              >
                <Icon className="h-3.5 w-3.5 text-primary shrink-0" />
                <span>{item.title}</span>
              </div>
            );
          })}
        </div>
      </GlassCard>

      {dialogOpen && (
        <Suspense fallback={null}>
          <UploadRecordingDialog
            open={dialogOpen}
            onOpenChange={setDialogOpen}
            onSuccess={refreshDashboard}
          />
        </Suspense>
      )}

      {liveRecorderOpen && (
        <Suspense fallback={null}>
          <LiveArabicRecorder
            open={liveRecorderOpen}
            onOpenChange={(open) => {
              setLiveRecorderOpen(open);
              if (!open) {
                const current = useUIStore.getState().audioSystemMode;
                if (current === "Listening" || current === "Recording") {
                  setAudioSystemState("Ready", 0);
                }
              }
            }}
            defaultType="meeting"
            onCompleted={refreshDashboard}
          />
        </Suspense>
      )}
    </>
  );
}
