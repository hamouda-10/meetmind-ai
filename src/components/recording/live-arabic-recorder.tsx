import { useState, useRef, useEffect, useMemo, useCallback, memo } from "react";
import {
  Mic,
  Square,
  Pause,
  Play,
  Volume2,
  Sparkles,
  Search,
  Copy,
  Download,
  Check,
  Edit2,
  X,
  Radio,
  ArrowDown,
  Globe,
  Loader2,
  AlertCircle,
  RefreshCw,
  ExternalLink,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useQueryClient } from "@tanstack/react-query";
import { useLiveTranscription, type LiveTranscriptSegment } from "@/hooks/use-live-transcription";
import { api } from "@/lib/api-client";
import { useTranslation } from "@/lib/i18n";
import { toast } from "sonner";

interface LiveArabicRecorderProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultType?: "meeting" | "lecture";
  onCompleted?: (resourceId: string, type: "meeting" | "lecture") => void;
}

type SessionCategory = "meeting" | "lecture" | "interview" | "general";

function formatTimer(seconds: number): string {
  if (!Number.isFinite(seconds) || isNaN(seconds) || seconds < 0) return "00:00";
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
}

function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 KB";
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

interface LiveTranscriptBodyProps {
  visibleSegments: LiveTranscriptSegment[];
  totalFilteredCount: number;
  interimText: string;
  isRecording: boolean;
  isArabic: boolean;
  isRtl: boolean;
  viewMode: "continuous" | "cards";
  speakerName: string;
  editingSegId: string | null;
  editingText: string;
  onShowAll: () => void;
  onStartEdit: (segId: string, text: string) => void;
  onEditTextChange: (text: string) => void;
  onCancelEdit: () => void;
  onSaveEdit: (segId: string) => void;
}

// Memoized transcript body so 8Hz audio-meter and 1Hz timer ticks NEVER re-render long live transcripts
const LiveTranscriptBody = memo(function LiveTranscriptBody({
  visibleSegments,
  totalFilteredCount,
  interimText,
  isRecording,
  isArabic,
  isRtl,
  viewMode,
  speakerName,
  editingSegId,
  editingText,
  onShowAll,
  onStartEdit,
  onEditTextChange,
  onCancelEdit,
  onSaveEdit,
}: LiveTranscriptBodyProps) {
  return (
    <>
      {totalFilteredCount === 0 && !interimText && (
        <div className="flex flex-col items-center justify-center h-44 text-muted-foreground text-center space-y-2">
          <Mic className="h-8 w-8 text-primary/40 animate-pulse" />
          <p className="text-sm font-medium">
            {isRecording
              ? isArabic
                ? "جاري الاستماع وتفريغ الكلام فور تحدثك..."
                : "Listening and transcribing speech in real time..."
              : isArabic
                ? "انقر على زر 'بدء التسجيل المباشر' للبدء في التحدث"
                : "Click 'Start Live Recording' to begin speaking"}
          </p>
          <p className="text-xs text-muted-foreground max-w-md">
            {isArabic
              ? "تحدث بلغتك المختارة وسيظهر التفريغ مباشرة هنا مع التمييز بين النص المؤقت والنص المعتمد."
              : "Speak in your preferred language and the live transcript will stream here with real-time word detection."}
          </p>
        </div>
      )}

      {totalFilteredCount > visibleSegments.length && (
        <div className="flex justify-center">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onShowAll}
            className="h-7 text-[11px] cursor-pointer"
          >
            {isArabic
              ? `عرض المقاطع السابقة (${totalFilteredCount - visibleSegments.length})`
              : `Show ${totalFilteredCount - visibleSegments.length} earlier segments`}
          </Button>
        </div>
      )}

      {/* Mode 1: Unified Continuous Text (Default) */}
      {viewMode === "continuous" && (visibleSegments.length > 0 || interimText) && (
        <div
          className={`p-3 bg-secondary/15 rounded-xl border border-border/40 ${isRtl ? "text-right" : "text-left"} leading-loose select-text text-sm md:text-base font-sans font-medium text-foreground/90`}
        >
          {visibleSegments.map((seg, idx) => (
            <span key={seg.id} className="inline">
              <span className="inline-flex items-center gap-1 mx-1 px-1.5 py-0.5 rounded text-[11px] font-mono font-medium border border-border/50 bg-secondary/70 text-primary align-baseline select-none">
                [{formatTimer(seg.startTime)}]
              </span>
              <span>{seg.text}</span>
              {idx < visibleSegments.length - 1 ? " " : ""}
            </span>
          ))}

          {/* Interim realtime words trailing */}
          {interimText && (
            <span className="inline mx-1 text-primary font-bold italic animate-pulse">
              {" "}
              {interimText}...
            </span>
          )}
        </div>
      )}

      {/* Mode 2: Detailed Speaker Segments */}
      {viewMode === "cards" && (
        <div className="space-y-3">
          {visibleSegments.map((seg) => {
            const isEditing = editingSegId === seg.id;
            return (
              <div
                key={seg.id}
                className="group relative rounded-xl border border-border/60 bg-secondary/20 p-3 hover:border-primary/40 transition-colors"
              >
                <div className="flex items-center justify-between mb-1.5 text-xs text-muted-foreground">
                  <div className="flex items-center gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                    {!isEditing && (
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-6 w-6 cursor-pointer"
                        onClick={() => onStartEdit(seg.id, seg.text)}
                      >
                        <Edit2 className="h-3 w-3" />
                      </Button>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    {typeof seg.confidence === "number" && (
                      <span className="font-mono text-[10px] text-muted-foreground">
                        {Math.round(seg.confidence * 100)}%
                      </span>
                    )}
                    <Badge
                      variant="outline"
                      className={`text-[10px] ${
                        seg.isFinal
                          ? "border-emerald-500/40 text-emerald-400 bg-emerald-500/10"
                          : "border-amber-500/40 text-amber-400 bg-amber-500/10"
                      }`}
                    >
                      {seg.isFinal ? (isArabic ? "معتمد" : "Final") : isArabic ? "مؤقت" : "Partial"}
                    </Badge>
                    <span className="font-mono text-[11px] bg-background/60 px-1.5 py-0.5 rounded text-foreground/80">
                      [{formatTimer(seg.startTime)} - {formatTimer(seg.endTime)}]
                    </span>
                    <Badge variant="outline" className="text-[11px] font-semibold text-primary">
                      {seg.speaker}
                    </Badge>
                  </div>
                </div>

                {isEditing ? (
                  <div className="space-y-2">
                    <Input
                      value={editingText}
                      onChange={(e) => onEditTextChange(e.target.value)}
                      className={`text-sm bg-background/80 ${isRtl ? "text-right" : "text-left"}`}
                      autoFocus
                    />
                    <div className="flex justify-end gap-1.5">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={onCancelEdit}
                        className="h-7 text-xs"
                      >
                        <X className="h-3.5 w-3.5 mr-1" /> {isArabic ? "إلغاء" : "Cancel"}
                      </Button>
                      <Button
                        size="sm"
                        className="gradient-primary text-primary-foreground h-7 text-xs"
                        onClick={() => onSaveEdit(seg.id)}
                      >
                        <Check className="h-3.5 w-3.5 mr-1" /> {isArabic ? "حفظ" : "Save"}
                      </Button>
                    </div>
                  </div>
                ) : (
                  <p
                    className={`text-sm text-foreground/95 leading-relaxed font-sans font-medium ${isRtl ? "text-right" : "text-left"} select-text`}
                  >
                    {seg.text}
                  </p>
                )}
              </div>
            );
          })}

          {/* Interim In-Progress Segment */}
          {interimText && (
            <div
              className={`rounded-xl border border-primary/40 bg-primary/5 p-3 animate-pulse ${isRtl ? "text-right" : "text-left"}`}
            >
              <div
                className={`flex items-center ${isRtl ? "justify-end" : "justify-start"} gap-2 mb-1`}
              >
                <span className="text-[10px] text-primary/80 font-medium">
                  {isArabic ? "جاري المواءمة الفورية..." : "Live streaming words..."}
                </span>
                <Badge variant="secondary" className="text-[10px] bg-primary/20 text-primary">
                  {speakerName} ({isArabic ? "مباشر" : "live"})
                </Badge>
              </div>
              <p className="text-sm italic text-foreground/80 font-sans leading-relaxed">
                {interimText}...
              </p>
            </div>
          )}
        </div>
      )}
    </>
  );
});

export function LiveArabicRecorder({
  open,
  onOpenChange,
  defaultType = "meeting",
  onCompleted,
}: LiveArabicRecorderProps) {
  const { t, language, isRtl } = useTranslation();
  const isArabic = language === "AR";
  const [sessionCategory, setSessionCategory] = useState<SessionCategory>(defaultType);
  const type: "meeting" | "lecture" = sessionCategory === "lecture" ? "lecture" : "meeting";

  const [title, setTitle] = useState(
    defaultType === "meeting"
      ? isArabic
        ? "جلسة عمل ومزامنة الأولويات"
        : "Work Meeting & Priorities Sync"
      : isArabic
        ? "محاضرة الأنظمة الموزعة والتوافق"
        : "Distributed Systems & Consensus Lecture",
  );
  const [courseCode, setCourseCode] = useState("CS 6410");
  const [speakerName, setSpeakerName] = useState(isArabic ? "المتحدث 1" : "Speaker 1");
  const [selectedLanguage, setSelectedLanguage] = useState<string>("auto");
  const [selectedDeviceId, setSelectedDeviceId] = useState<string>("default");
  const [autoScroll, setAutoScroll] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [viewMode, setViewMode] = useState<"continuous" | "cards">("continuous");
  const [editingSegId, setEditingSegId] = useState<string | null>(null);
  const [editingText, setEditingText] = useState("");
  const [isFinishing, setIsFinishing] = useState(false);
  const [showClosePrompt, setShowClosePrompt] = useState(false);
  const [completedResourceId, setCompletedResourceId] = useState<string | null>(null);

  const transcriptContainerRef = useRef<HTMLDivElement | null>(null);
  const transcriptEndRef = useRef<HTMLDivElement | null>(null);

  const {
    stateMachine,
    isRecording,
    isPaused,
    elapsedSeconds,
    segments,
    interimText,
    detectedLanguage,
    recordingId,
    audioLevels,
    error,
    connectionStatus,
    pendingChunksCount,
    wordCount,
    recoverableSession,
    isRecovering,
    canRetryFinalize,
    audioDevices,
    recordedAudioReview,
    startRecording,
    togglePause,
    stopRecording,
    cancelRecording,
    setSegments,
    retryFailedChunks,
    retryFinalize,
    resumeRecoverableSession,
    finalizeRecoverableSession,
    dismissRecoverableSession,
    clearRecordedAudioReview,
  } = useLiveTranscription({
    type,
    title,
    courseCode,
    speakerName,
    language: selectedLanguage,
    selectedDeviceId,
    chunkDurationMs: 7500,
    checkRecovery: open,
    onError: (err) => toast.error(err),
  });

  // Smart Auto-Scroll: follow new segments unless user intentionally scrolled up
  useEffect(() => {
    if (autoScroll && transcriptEndRef.current) {
      transcriptEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [segments, interimText, autoScroll]);

  const handleTranscriptScroll = () => {
    const el = transcriptContainerRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    if (distanceFromBottom > 60 && autoScroll) {
      setAutoScroll(false);
    } else if (distanceFromBottom <= 24 && !autoScroll) {
      setAutoScroll(true);
    }
  };

  const queryClient = useQueryClient();

  const invalidateAllWorkspaceQueries = () => {
    queryClient.invalidateQueries({ queryKey: ["meetings"] });
    queryClient.invalidateQueries({ queryKey: ["lectures"] });
    queryClient.invalidateQueries({ queryKey: ["quizzes"] });
    queryClient.invalidateQueries({ queryKey: ["flashcards"] });
    queryClient.invalidateQueries({ queryKey: ["mindmaps"] });
    queryClient.invalidateQueries({ queryKey: ["tasks"] });
    queryClient.invalidateQueries({ queryKey: ["notifications"] });
    queryClient.invalidateQueries({ queryKey: ["dashboard-metrics"] });
    queryClient.invalidateQueries({ queryKey: ["dashboardMetrics"] });
    queryClient.invalidateQueries({ queryKey: ["reports"] });
  };

  // Handle Stop & Save Session (displays real Audio Player in modal so user can listen & download immediately)
  const handleStopAndSave = async (closeAfterSave = false) => {
    setShowClosePrompt(false);
    setIsFinishing(true);
    toast.loading(
      isArabic
        ? "جاري تجميع الصوت وتفريغ المقاطع المتبقية وتشغيل التحليل الذكي الشامل..."
        : "Assembling audio, finalizing remaining chunks, and running unified AI analysis...",
      { id: "save-session" },
    );

    const result = await stopRecording();
    setIsFinishing(false);

    if (result.success && result.resourceId) {
      setCompletedResourceId(result.resourceId);
      invalidateAllWorkspaceQueries();
      if (result.analysisStatus === "Unavailable") {
        toast.warning(
          isArabic
            ? "تم إيقاف التسجيل وحفظ الصوت والتفريغ النصي بنجاح! ⚠️ التحليل الذكي غير متاح مؤقتاً (HTTP 503) بسبب الضغط على خوادم الذكاء الاصطناعي. يمكنك مراجعة النص الآن وإعادة محاولة التحليل دون فقدان التسجيل."
            : "Recording stopped and audio + transcript preserved! ⚠️ AI analysis is temporarily unavailable (HTTP 503) due to high server demand. You can review your transcript now and retry analysis without losing data.",
          { id: "save-session", duration: 6000 },
        );
      } else {
        toast.success(
          isArabic
            ? "تم حفظ الجلسة وتشغيل جميع مخرجات الذكاء الاصطناعي بنجاح! يمكنك الاستماع للتسجيل الآن."
            : "Session saved and AI analysis completed successfully! You can listen to the recording now.",
          { id: "save-session" },
        );
      }
      if (closeAfterSave) {
        onOpenChange(false);
        if (onCompleted) {
          onCompleted(result.resourceId, type);
        }
      }
    } else {
      toast.error(
        result.error ||
          (isArabic
            ? "تم إيقاف التسجيل ولكن تعذر إتمام التحليل. يمكنك الاستماع للتسجيل وإعادة المحاولة دون فقدانه."
            : "Recording stopped but analysis could not complete. You can listen to the audio and retry."),
        { id: "save-session" },
      );
    }
  };

  const handleRetryFinalize = async () => {
    setIsFinishing(true);
    toast.loading(
      isArabic ? "جاري إعادة محاولة الحفظ والتحليل الذكي..." : "Retrying save and AI analysis...",
      { id: "save-session" },
    );
    const result = await retryFinalize();
    setIsFinishing(false);
    if (result.success && result.resourceId) {
      setCompletedResourceId(result.resourceId);
      invalidateAllWorkspaceQueries();
      if (result.analysisStatus === "Unavailable") {
        toast.warning(
          isArabic
            ? "الخدمة لا تزال تشهد ضغطاً عالياً (503 UNAVAILABLE). النص والتسجيل محفوظان، يمكنك إعادة المحاولة لاحقاً."
            : "Service is still under high load (503 UNAVAILABLE). Audio and transcript are saved, you can retry later.",
          { id: "save-session" },
        );
      } else {
        toast.success(
          isArabic ? "تم حفظ وتحليل الجلسة بنجاح!" : "Session saved and analyzed successfully!",
          { id: "save-session" },
        );
      }
    } else {
      toast.error(
        result.error ||
          (isArabic
            ? "تعذرت إعادة المحاولة. تحقق من الاتصال ثم حاول مجدداً."
            : "Retry failed. Check your connection and try again."),
        { id: "save-session" },
      );
    }
  };

  const handleResumeRecoverable = async () => {
    if (!recoverableSession) return;
    setSessionCategory(recoverableSession.type);
    setTitle(recoverableSession.title);
    if (recoverableSession.courseCode) setCourseCode(recoverableSession.courseCode);
    if (recoverableSession.speakerName) setSpeakerName(recoverableSession.speakerName);
    if (recoverableSession.language) setSelectedLanguage(recoverableSession.language);
    setCompletedResourceId(null);
    const ok = await resumeRecoverableSession();
    if (ok) {
      toast.success(
        isArabic
          ? "تم استعادة الجلسة السابقة واستئناف التسجيل المباشر بنجاح"
          : "Previous session recovered and live recording resumed successfully",
      );
    }
  };

  const handleFinalizeRecoverable = async () => {
    if (!recoverableSession) return;
    setIsFinishing(true);
    toast.loading(
      isArabic
        ? "جاري إنهاء الجلسة المستردة وتشغيل التحليل الذكي..."
        : "Finalizing recovered session and running AI analysis...",
      { id: "save-session" },
    );
    const result = await finalizeRecoverableSession();
    setIsFinishing(false);
    if (result.success && result.resourceId) {
      setCompletedResourceId(result.resourceId);
      invalidateAllWorkspaceQueries();
      toast.success(
        isArabic
          ? "تم حفظ وتحليل الجلسة المستردة بنجاح!"
          : "Recovered session saved and analyzed successfully!",
        { id: "save-session" },
      );
      onOpenChange(false);
      if (onCompleted) {
        onCompleted(result.resourceId, result.type || recoverableSession.type);
      }
    } else {
      toast.error(
        result.error ||
          (isArabic ? "تعذر إنهاء الجلسة المستردة" : "Failed to finalize recovered session"),
        { id: "save-session" },
      );
    }
  };

  const handleDownloadRecordedAudio = () => {
    const audioUrl =
      recordedAudioReview?.audioUrl ||
      (completedResourceId ? `/api/v1/recordings/audio/${completedResourceId}` : "");
    if (!audioUrl) return;
    const a = document.createElement("a");
    a.href = audioUrl;
    a.download =
      recordedAudioReview?.fileName ||
      `${title.replace(/[^a-zA-Z0-9ء-ي_]/g, "_")}_${completedResourceId || "live"}.wav`;
    a.click();
    toast.success(
      isArabic ? "تم بدء تحميل الملف الصوتي المسجل" : "Recorded audio download started",
    );
  };

  // Copy full transcript
  const handleCopyTranscript = () => {
    if (segments.length === 0) {
      toast.info(isArabic ? "لا يوجد نص مفرغ للنسخ بعد" : "No transcript to copy yet");
      return;
    }
    const textContent = segments
      .map(
        (s) =>
          `[${formatTimer(s.startTime)} - ${formatTimer(s.endTime)}] ${s.speaker}:\n${s.text}\n`,
      )
      .join("\n");
    navigator.clipboard.writeText(textContent);
    toast.success(isArabic ? "تم نسخ النص بالكامل إلى الحافظة" : "Transcript copied to clipboard");
  };

  // Export transcript as TXT
  const handleExportTxt = () => {
    if (segments.length === 0) {
      toast.info(isArabic ? "لا يوجد نص مفرغ للتصدير" : "No transcript to export");
      return;
    }
    const textContent =
      `# MeetMind AI Transcript: ${title}\n` +
      `${isArabic ? "التاريخ" : "Date"}: ${new Date().toLocaleDateString(isArabic ? "ar-EG" : "en-US")}\n` +
      `${isArabic ? "النوع" : "Type"}: ${type === "meeting" ? (isArabic ? "اجتماع عمل" : "Meeting") : `${isArabic ? "محاضرة" : "Lecture"} (${courseCode})`}\n` +
      `${isArabic ? "المدة" : "Duration"}: ${formatTimer(elapsedSeconds)}\n\n` +
      `=========================================\n\n` +
      segments
        .map(
          (s) =>
            `[${formatTimer(s.startTime)} - ${formatTimer(s.endTime)}] ${s.speaker}:\n${s.text}\n`,
        )
        .join("\n");

    const blob = new Blob([textContent], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${title.replace(/[^a-zA-Z0-9ء-ي_]/g, "_")}_transcript.txt`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(isArabic ? "تم تصدير ملف النص بنجاح" : "Transcript exported successfully");
  };

  // Save manual inline edit (and persist to active backend session)
  const handleSaveEdit = useCallback(
    (segId: string) => {
      if (!editingText.trim()) return;
      const updated = segments.map((s) =>
        s.id === segId ? { ...s, text: editingText.trim() } : s,
      );
      setSegments(updated);
      setEditingSegId(null);
      if (recordingId) {
        void api
          .updateTranscript(
            recordingId,
            updated.map((s) => ({
              id: s.id,
              speaker: s.speaker,
              startTime: s.startTime,
              endTime: s.endTime,
              text: s.text,
              isPartial: false,
              sequenceNumber: s.sequenceNumber,
              chunkId: s.chunkId,
            })),
          )
          .catch(() => {});
      }
      toast.success(isArabic ? "تم تحديث النص" : "Transcript updated");
    },
    [editingText, isArabic, recordingId, segments, setSegments],
  );

  const handleStartEdit = useCallback((segId: string, text: string) => {
    setEditingSegId(segId);
    setEditingText(text);
  }, []);

  const handleCancelEdit = useCallback(() => {
    setEditingSegId(null);
  }, []);

  const handleShowAllSegments = useCallback(() => {
    setShowAllLiveSegments(true);
  }, []);

  const [showAllLiveSegments, setShowAllLiveSegments] = useState(false);

  const filteredSegments = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return segments;
    return segments.filter(
      (seg) => seg.text.toLowerCase().includes(q) || seg.speaker.toLowerCase().includes(q),
    );
  }, [segments, searchQuery]);

  const visibleSegments = useMemo(() => {
    if (searchQuery.trim() || showAllLiveSegments || filteredSegments.length <= 120) {
      return filteredSegments;
    }
    return filteredSegments.slice(-120);
  }, [filteredSegments, searchQuery, showAllLiveSegments]);

  const handleDialogOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      if (isRecording) {
        setShowClosePrompt(true);
        return;
      }
      if (completedResourceId && onCompleted) {
        onCompleted(completedResourceId, type);
      }
      setShowClosePrompt(false);
      onOpenChange(false);
    } else {
      onOpenChange(true);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleDialogOpenChange}>
      <DialogContent className="max-w-3xl max-h-[92vh] flex flex-col p-6 overflow-hidden bg-background/95 backdrop-blur-2xl border-primary/20">
        <DialogHeader
          className={`space-y-1.5 pb-2 border-b border-border/50 ${isRtl ? "text-right" : "text-left"}`}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              {isRecording ? (
                <Badge
                  variant="outline"
                  className="bg-destructive/15 text-destructive border-destructive/30 animate-pulse flex items-center gap-1.5 px-2.5 py-1 text-xs"
                >
                  <Radio className="h-3.5 w-3.5" />
                  {isPaused
                    ? isArabic
                      ? "التسجيل متوقف مؤقتاً"
                      : "Recording Paused"
                    : isArabic
                      ? "تسجيل مباشر نشط"
                      : "Live Recording Active"}
                </Badge>
              ) : (
                <Badge
                  variant="outline"
                  className="bg-primary/10 text-primary border-primary/30 flex items-center gap-1.5 px-2.5 py-1 text-xs"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  {isArabic ? "محرك التفريغ الصوتي المباشر" : "Live Speech Engine"}
                </Badge>
              )}
              <span className="text-xs text-muted-foreground font-mono">
                {formatTimer(elapsedSeconds)}
              </span>
              <Badge variant="outline" className="text-[10px] font-mono border-border/50">
                {stateMachine}
              </Badge>
            </div>

            <DialogTitle className="text-lg font-display font-semibold flex items-center gap-2">
              {isArabic
                ? "التفريغ والترجمة الصوتية الفورية"
                : "Live Speech Transcription & Translation"}
            </DialogTitle>
          </div>

          <DialogDescription
            className={`text-xs text-muted-foreground leading-relaxed ${isRtl ? "text-right" : "text-left"}`}
          >
            {isArabic
              ? "يدعم التسجيل المباشر اللغة العربية والإنجليزية، مع تفريغ متزامن وحفظ تلقائي فوري للمقاطع المعتمدة."
              : "Live recording supports Arabic and English with synchronized transcription and automatic segment persistence."}
          </DialogDescription>
        </DialogHeader>

        {/* Close While Recording Safety Prompt */}
        {showClosePrompt && isRecording && (
          <div
            className={`rounded-xl border border-amber-500/50 bg-amber-500/15 p-3 flex flex-wrap items-center justify-between gap-2 ${isRtl ? "text-right" : "text-left"}`}
          >
            <div className="text-xs space-y-0.5">
              <p className="font-semibold text-foreground">
                {isArabic ? "أنت تقوم بالتسجيل حالياً" : "You are currently recording"}
              </p>
              <p className="text-muted-foreground">
                {isArabic
                  ? "هل تريد إيقاف التسجيل وحفظ الجلسة وتشغيل التحليل الذكي؟"
                  : "Do you want to stop, save the recording, and run AI analysis?"}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Button
                size="sm"
                variant="outline"
                onClick={() => setShowClosePrompt(false)}
                className="h-8 text-xs cursor-pointer"
              >
                {isArabic ? "متابعة التسجيل" : "Continue"}
              </Button>
              <Button
                size="sm"
                onClick={() => void handleStopAndSave(true)}
                disabled={isFinishing}
                className="gradient-primary text-primary-foreground h-8 text-xs cursor-pointer"
              >
                {isArabic ? "إيقاف وحفظ" : "Stop & Save"}
              </Button>
            </div>
          </div>
        )}

        {/* Configuration Bar (When not recording) */}
        {!isRecording && (
          <div
            className={`grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 py-2 ${isRtl ? "text-right" : "text-left"}`}
          >
            <div className="space-y-1">
              <label className="text-[11px] font-medium text-muted-foreground">
                {isArabic ? "نوع الجلسة" : "Session Type"}
              </label>
              <Select
                value={sessionCategory}
                onValueChange={(v: SessionCategory) => {
                  setSessionCategory(v);
                  if (v === "lecture" && title.includes("جلسة")) {
                    setTitle(
                      isArabic ? "محاضرة الأنظمة الموزعة والتوافق" : "Distributed Systems Lecture",
                    );
                  } else if (v === "interview" && title.includes("جلسة")) {
                    setTitle(isArabic ? "مقابلة تقنية وتقييم مهارات" : "Technical Interview");
                  }
                }}
              >
                <SelectTrigger className="h-8 text-xs bg-background/60">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="meeting">{isArabic ? "اجتماع عمل" : "Meeting"}</SelectItem>
                  <SelectItem value="lecture">{isArabic ? "محاضرة تعليمية" : "Lecture"}</SelectItem>
                  <SelectItem value="interview">{isArabic ? "مقابلة" : "Interview"}</SelectItem>
                  <SelectItem value="general">{isArabic ? "جلسة عامة" : "General"}</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-medium text-muted-foreground">
                {isArabic ? "لغة التفريغ" : "Audio Language"}
              </label>
              <Select value={selectedLanguage} onValueChange={setSelectedLanguage}>
                <SelectTrigger className="h-8 text-xs bg-background/60">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="auto">{isArabic ? "اكتشاف تلقائي" : "Auto-Detect"}</SelectItem>
                  <SelectItem value="ar-EG">
                    {isArabic ? "العربية (مصر)" : "Arabic (Egypt)"}
                  </SelectItem>
                  <SelectItem value="ar-SA">
                    {isArabic ? "العربية الفصحى" : "Modern Standard Arabic"}
                  </SelectItem>
                  <SelectItem value="en">English (US)</SelectItem>
                  <SelectItem value="mixed">
                    {isArabic ? "مختلط (عربي / إنجليزي)" : "Mixed (AR / EN)"}
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-medium text-muted-foreground">
                {isArabic ? "عنوان الجلسة" : "Session Title"}
              </label>
              <Input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className={`h-8 text-xs bg-background/60 ${isRtl ? "text-right" : "text-left"}`}
                placeholder={isArabic ? "عنوان الجلسة..." : "Session title..."}
              />
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-medium text-muted-foreground">
                {isArabic
                  ? type === "lecture"
                    ? "رمز المادة"
                    : "اسم المتحدث"
                  : type === "lecture"
                    ? "Course Code"
                    : "Speaker Name"}
              </label>
              <Input
                value={type === "lecture" ? courseCode : speakerName}
                onChange={(e) =>
                  type === "lecture"
                    ? setCourseCode(e.target.value)
                    : setSpeakerName(e.target.value)
                }
                className={`h-8 text-xs bg-background/60 ${isRtl ? "text-right" : "text-left"}`}
                placeholder={
                  type === "lecture"
                    ? isArabic
                      ? "رمز المادة (مثال: CS 6410)"
                      : "Course Code (e.g. CS 6410)"
                    : isArabic
                      ? "اسم المتحدث..."
                      : "Speaker name..."
                }
              />
            </div>

            {audioDevices.length > 1 && (
              <div className="space-y-1 sm:col-span-2 lg:col-span-4">
                <label className="text-[11px] font-medium text-muted-foreground">
                  {isArabic ? "جهاز الميكروفون" : "Microphone Device"}
                </label>
                <Select value={selectedDeviceId} onValueChange={setSelectedDeviceId}>
                  <SelectTrigger className="h-8 text-xs bg-background/60">
                    <SelectValue
                      placeholder={isArabic ? "اختر الميكروفون..." : "Select microphone..."}
                    />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="default">
                      {isArabic ? "الميكروفون الافتراضي للنظام" : "Default Microphone"}
                    </SelectItem>
                    {audioDevices.map((dev) => (
                      <SelectItem key={dev.deviceId} value={dev.deviceId}>
                        {dev.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>
        )}

        {/* Recoverable Interrupted Session Banner (Crash / Reload Recovery) */}
        {!isRecording && recoverableSession && (
          <div
            className={`rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 flex flex-wrap items-center justify-between gap-2 ${isRtl ? "text-right" : "text-left"}`}
          >
            <div className="flex items-center gap-2 text-xs text-amber-200">
              <RefreshCw
                className={`h-4 w-4 text-amber-400 ${isRecovering ? "animate-spin" : ""}`}
              />
              <div>
                <p className="font-semibold text-foreground">
                  {isArabic
                    ? `تم العثور على جلسة غير مكتملة: ${recoverableSession.title}`
                    : `Unfinished session recovered: ${recoverableSession.title}`}
                </p>
                <p className="text-[11px] text-muted-foreground">
                  {isArabic
                    ? `${recoverableSession.segments.length} مقطع محفوظ`
                    : `${recoverableSession.segments.length} saved segments`}
                  {recoverableSession.pendingOfflineChunks > 0
                    ? ` · ${recoverableSession.pendingOfflineChunks} ${isArabic ? "مقطع محلي بانتظار المزامنة" : "local chunks pending sync"}`
                    : ""}
                  {` · ${isArabic ? "المدة" : "Duration"} ${formatTimer(recoverableSession.durationSeconds)}`}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <Button
                size="sm"
                onClick={handleResumeRecoverable}
                disabled={isRecovering || isFinishing}
                className="gradient-primary text-primary-foreground h-7 text-[11px] px-2.5 cursor-pointer"
              >
                {isArabic ? "استئناف التسجيل" : "Resume"}
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={handleFinalizeRecoverable}
                disabled={isRecovering || isFinishing}
                className="h-7 text-[11px] px-2.5 cursor-pointer border-amber-500/40"
              >
                {isArabic ? "إنهاء وتحليل الآن" : "Finalize & Analyze"}
              </Button>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => void dismissRecoverableSession()}
                disabled={isRecovering || isFinishing}
                className="h-7 text-[11px] px-2 text-muted-foreground hover:text-destructive cursor-pointer"
              >
                {isArabic ? "تجاهل" : "Dismiss"}
              </Button>
            </div>
          </div>
        )}

        {/* Real Error Banner with Retry (never loses recorded audio) */}
        {error && (
          <div
            className={`rounded-xl border border-destructive/40 bg-destructive/10 px-3 py-2 flex flex-wrap items-center justify-between gap-2 ${isRtl ? "text-right" : "text-left"}`}
          >
            <div className="flex items-center gap-2 text-xs text-destructive">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
            <div className="flex items-center gap-1.5">
              {pendingChunksCount > 0 && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => void retryFailedChunks()}
                  className="h-7 text-[11px] border-destructive/40 cursor-pointer gap-1"
                >
                  <RefreshCw className="h-3 w-3" />
                  {isArabic
                    ? `إعادة مزامنة (${pendingChunksCount})`
                    : `Retry Sync (${pendingChunksCount})`}
                </Button>
              )}
              {canRetryFinalize && !isRecording && (
                <Button
                  size="sm"
                  onClick={handleRetryFinalize}
                  disabled={isFinishing}
                  className="gradient-primary text-primary-foreground h-7 text-[11px] cursor-pointer gap-1"
                >
                  <RefreshCw className="h-3 w-3" />
                  {isArabic ? "إعادة الحفظ والتحليل" : "Retry Save & Analyze"}
                </Button>
              )}
            </div>
          </div>
        )}

        {/* Post-Stop Real Audio Playback & Download Bar */}
        {!isRecording && (recordedAudioReview || completedResourceId) && (
          <div
            className={`rounded-xl border border-primary/35 bg-primary/10 p-3 space-y-2 ${isRtl ? "text-right" : "text-left"}`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs">
                <Volume2 className="h-4 w-4 text-primary" />
                <span className="font-semibold text-foreground">
                  {isArabic ? "التسجيل الصوتي الجاهز للاستماع" : "Recorded Audio Playback"}
                </span>
                <Badge variant="outline" className="text-[10px] font-mono">
                  {formatTimer(recordedAudioReview?.durationSeconds ?? elapsedSeconds)}
                </Badge>
                {recordedAudioReview?.fileSizeBytes ? (
                  <Badge variant="outline" className="text-[10px] font-mono">
                    {formatBytes(recordedAudioReview.fileSizeBytes)}
                  </Badge>
                ) : null}
              </div>

              <div className="flex items-center gap-1.5">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={handleDownloadRecordedAudio}
                  className="h-7 text-[11px] gap-1 cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" />
                  {isArabic ? "تحميل الصوت" : "Download Audio"}
                </Button>
                {completedResourceId && (
                  <Button
                    size="sm"
                    onClick={() => {
                      const rid = completedResourceId;
                      setCompletedResourceId(null);
                      clearRecordedAudioReview();
                      onOpenChange(false);
                      if (onCompleted) onCompleted(rid, type);
                    }}
                    className="gradient-primary text-primary-foreground h-7 text-[11px] gap-1 cursor-pointer"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    {isArabic ? "عرض التحليل الكامل والاختبار" : "View Full Analysis & Quiz"}
                  </Button>
                )}
              </div>
            </div>

            <audio
              controls
              preload="metadata"
              src={
                recordedAudioReview?.audioUrl ||
                (completedResourceId ? `/api/v1/recordings/audio/${completedResourceId}` : "")
              }
              className="w-full h-9 rounded-lg"
            />
          </div>
        )}

        {/* Live Status and Audio Waveform Bar */}
        <div className="rounded-xl border border-border/60 bg-secondary/30 p-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            {!isRecording ? (
              <Button
                onClick={() => {
                  setCompletedResourceId(null);
                  void startRecording();
                }}
                disabled={isFinishing}
                className="gradient-primary text-primary-foreground shadow-glow h-9 px-4 gap-2 text-xs font-semibold cursor-pointer"
              >
                <Mic className="h-4 w-4" />
                {isArabic ? "بدء التسجيل المباشر" : "Start Live Recording"}
              </Button>
            ) : (
              <div className="flex items-center gap-2">
                <Button
                  variant="destructive"
                  onClick={() => void handleStopAndSave(false)}
                  disabled={isFinishing}
                  className="h-9 px-4 gap-2 text-xs font-semibold cursor-pointer shadow-glow"
                >
                  {isFinishing ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Square className="h-4 w-4 fill-current" />
                  )}
                  {isArabic ? "إنهاء وحفظ الجلسة" : "Stop & Save Session"}
                </Button>

                <Button
                  variant="outline"
                  size="icon"
                  onClick={togglePause}
                  className="h-9 w-9 cursor-pointer"
                  title={
                    isPaused ? (isArabic ? "استئناف" : "Resume") : isArabic ? "إيقاف مؤقت" : "Pause"
                  }
                >
                  {isPaused ? <Play className="h-4 w-4 ml-0.5" /> : <Pause className="h-4 w-4" />}
                </Button>

                <Button
                  variant="ghost"
                  size="sm"
                  onClick={async () => {
                    await cancelRecording();
                    toast.info(
                      isArabic
                        ? "تم إلغاء الجلسة المباشرة وتجاهل المقطع المؤقت"
                        : "Live session cancelled",
                    );
                    onOpenChange(false);
                  }}
                  disabled={isFinishing}
                  className="h-9 px-3 text-xs text-muted-foreground hover:text-destructive cursor-pointer gap-1"
                  title={isArabic ? "إلغاء وتجاهل التسجيل" : "Cancel and discard"}
                >
                  <X className="h-4 w-4" />
                  {isArabic ? "إلغاء" : "Cancel"}
                </Button>
              </div>
            )}

            {/* Live Audio Levels Waveform */}
            <div className="flex items-center gap-1 h-6 px-2 bg-background/50 rounded-lg border border-border/40">
              {audioLevels.map((lvl, idx) => (
                <span
                  key={idx}
                  className={`w-1 rounded-full transition-all duration-75 ${
                    isRecording && !isPaused ? "bg-primary" : "bg-muted-foreground/30"
                  }`}
                  style={{
                    height: isRecording && !isPaused ? `${Math.max(4, lvl * 22)}px` : "4px",
                  }}
                />
              ))}
            </div>

            {/* Continuous Recording & Post-Stop Phase Status (never shows blocking chunk stalls) */}
            {isRecording && !isPaused && (
              <span className="text-[11px] text-muted-foreground flex items-center gap-1.5">
                <span
                  className={`h-2 w-2 rounded-full ${
                    stateMachine === "RECONNECTING_TRANSCRIPTION"
                      ? "bg-amber-400 animate-pulse"
                      : "bg-emerald-500 animate-pulse"
                  }`}
                />
                {stateMachine === "RECONNECTING_TRANSCRIPTION"
                  ? isArabic
                    ? "جاري استعادة التفريغ — التسجيل الصوتي مستمر..."
                    : "Reconnecting transcription — recording continues..."
                  : isArabic
                    ? "جاري الاستماع وتفريغ الكلام..."
                    : "Listening and transcribing..."}
              </span>
            )}
            {!isRecording &&
              (stateMachine === "FINALIZING" ||
                stateMachine === "TRANSCRIBING_FINAL" ||
                stateMachine === "ANALYZING" ||
                isFinishing) && (
                <span className="text-[11px] text-primary flex items-center gap-1.5 font-medium">
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />
                  {stateMachine === "FINALIZING"
                    ? isArabic
                      ? "جاري إنهاء وحفظ الصوت..."
                      : "Finalizing audio..."
                    : stateMachine === "TRANSCRIBING_FINAL"
                      ? isArabic
                        ? "جاري إتمام التفريغ النصي..."
                        : "Finalizing transcript..."
                      : isArabic
                        ? "جاري تشغيل التحليل الذكي الكامل..."
                        : "Running full AI analysis..."}
                </span>
              )}
          </div>

          <div className="flex items-center gap-2 text-xs">
            <span className="text-muted-foreground flex items-center gap-1 font-mono">
              <Globe className="h-3.5 w-3.5 text-primary" />
              {detectedLanguage}
            </span>
          </div>
        </div>

        {/* Toolbar: Search, AutoScroll, Copy, Export */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 pb-1">
          <div className="relative flex-1 max-w-xs">
            <Search
              className={`absolute ${isRtl ? "right-2.5" : "left-2.5"} top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground`}
            />
            <Input
              placeholder={isArabic ? "بحث في النص المفرغ..." : "Search transcript..."}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className={`h-8 ${isRtl ? "pl-3 pr-8 text-right" : "pr-3 pl-8 text-left"} text-xs bg-background/50`}
            />
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            <div className="flex bg-secondary/60 p-0.5 rounded-lg border border-border/50 text-xs">
              <button
                type="button"
                onClick={() => setViewMode("continuous")}
                className={`px-2.5 py-1 text-[11px] font-semibold rounded transition cursor-pointer ${
                  viewMode === "continuous"
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {isArabic ? "النص المتصل" : "Continuous"}
              </button>
              <button
                type="button"
                onClick={() => setViewMode("cards")}
                className={`px-2.5 py-1 text-[11px] font-semibold rounded transition cursor-pointer ${
                  viewMode === "cards"
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {isArabic ? "المقاطع" : "Segments"}
              </button>
            </div>

            <Button
              variant={autoScroll ? "secondary" : "ghost"}
              size="sm"
              onClick={() => setAutoScroll(!autoScroll)}
              className="h-8 text-[11px] gap-1 cursor-pointer"
            >
              <ArrowDown className={`h-3.5 w-3.5 ${autoScroll ? "text-primary" : ""}`} />
              {isArabic ? "التمرير التلقائي" : "Auto-scroll"}
            </Button>

            <Button
              variant="outline"
              size="sm"
              onClick={handleCopyTranscript}
              className="h-8 text-[11px] gap-1 cursor-pointer"
            >
              <Copy className="h-3.5 w-3.5" />
              {isArabic ? "نسخ النص" : "Copy"}
            </Button>

            <Button
              variant="outline"
              size="sm"
              onClick={handleExportTxt}
              className="h-8 text-[11px] gap-1 cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              {isArabic ? "تصدير TXT" : "Export TXT"}
            </Button>
          </div>
        </div>

        {/* Scrollable Live Transcript View */}
        <div
          ref={transcriptContainerRef}
          onScroll={handleTranscriptScroll}
          className={`flex-1 overflow-y-auto space-y-3 p-4 rounded-xl border border-border/50 bg-background/40 min-h-[240px] ${isRtl ? "text-right" : "text-left"}`}
        >
          <LiveTranscriptBody
            visibleSegments={visibleSegments}
            totalFilteredCount={filteredSegments.length}
            interimText={interimText}
            isRecording={isRecording}
            isArabic={isArabic}
            isRtl={isRtl}
            viewMode={viewMode}
            speakerName={speakerName}
            editingSegId={editingSegId}
            editingText={editingText}
            onShowAll={handleShowAllSegments}
            onStartEdit={handleStartEdit}
            onEditTextChange={setEditingText}
            onCancelEdit={handleCancelEdit}
            onSaveEdit={handleSaveEdit}
          />

          <div ref={transcriptEndRef} />
        </div>

        {/* Footer info banner */}
        <div className="pt-2 border-t border-border/40 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
          <div className="flex items-center gap-1.5">
            <span
              className={`h-2 w-2 rounded-full inline-block ${
                connectionStatus === "offline"
                  ? "bg-amber-400 animate-pulse"
                  : connectionStatus === "reconnecting" ||
                      connectionStatus === "recovering" ||
                      stateMachine === "RECONNECTING_TRANSCRIPTION"
                    ? "bg-amber-400 animate-pulse"
                    : "bg-emerald-500"
              }`}
            />
            <span>
              {connectionStatus === "offline"
                ? isArabic
                  ? "وضع عدم الاتصال — التسجيل مستمر محلياً بأمان وسيُستكمل التفريغ عند عودة الشبكة"
                  : "Offline mode — audio recording continues locally and will catch up when online"
                : connectionStatus === "reconnecting" ||
                    stateMachine === "RECONNECTING_TRANSCRIPTION"
                  ? isArabic
                    ? "جاري استعادة خدمة التفريغ في الخلفية — التسجيل مستمر بدون انقطاع"
                    : "Reconnecting live transcription in background — recording continues uninterrupted"
                  : connectionStatus === "recovering"
                    ? isArabic
                      ? "جاري استعادة الجلسة..."
                      : "Recovering session..."
                    : isRecording
                      ? isArabic
                        ? "التسجيل المباشر مستمر · يتم تشغيل التحليل الذكي الكامل بعد إنهاء وحفظ الجلسة"
                        : "Continuous recording active · Full AI analysis starts after Stop & Save"
                      : isArabic
                        ? "نظام الحفظ المستمر ومقاومة انقطاع الشبكة مفعّل"
                        : "Continuous auto-save and offline resilience active"}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <span>{isArabic ? `الكلمات: ${wordCount}` : `Words: ${wordCount}`}</span>
            <span>
              {isArabic
                ? `إجمالي المقاطع المعتمدة: ${segments.length}`
                : `Final segments: ${segments.length}`}
            </span>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => handleDialogOpenChange(false)}
              className="h-7 text-xs cursor-pointer"
            >
              {isArabic ? "إغلاق" : "Close"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
