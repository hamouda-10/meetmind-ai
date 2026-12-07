import { useState } from "react";
import { GraduationCap, FileText, ChevronDown, ChevronUp, Copy, Check } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { GlassCard } from "@/components/common/glass-card";
import { SectionHeader } from "@/components/common/section-header";
import { Button } from "@/components/ui/button";
import { api, Lecture } from "@/lib/api-client";
import { useTranslation } from "@/lib/i18n";
import { toast } from "sonner";

export function RecentLectures() {
  const { language } = useTranslation();
  const isArabic = language.toUpperCase() === "AR";
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const { data: lectures = [], isLoading } = useQuery<Lecture[]>({
    queryKey: ["lectures"],
    queryFn: () => api.getLectures(),
  });

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    toast.success(isArabic ? "تم نسخ نص المحاضرة المستخرج" : "Copied lecture transcript");
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <GlassCard className="p-5">
      <SectionHeader
        title={isArabic ? "أحدث المحاضرات الصوتية المفرغة" : "Recent lectures"}
        description={
          isArabic
            ? "النصوص المستخرجة والملخصات والاختبارات جاهزة"
            : "Transcripts, notes, quizzes and flashcards ready"
        }
        action={
          <Link to="/lectures">
            <Button variant="ghost" size="sm" className="text-xs">
              {isArabic ? "عرض الكل" : "View all"}
            </Button>
          </Link>
        }
      />
      {isLoading ? (
        <div className="space-y-2.5 py-1">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="flex items-center gap-3 rounded-xl border border-border/60 bg-background/40 p-3"
            >
              <div className="h-9 w-9 shrink-0 animate-pulse rounded-lg bg-accent-cyan/15" />
              <div className="flex-1 space-y-1.5">
                <div className="h-4 w-40 animate-pulse rounded bg-foreground/10" />
                <div className="h-3 w-24 animate-pulse rounded bg-muted-foreground/10" />
              </div>
            </div>
          ))}
        </div>
      ) : lectures.length === 0 ? (
        <div className="py-8 text-center text-xs text-muted-foreground">
          {isArabic
            ? "لا توجد محاضرات مسجلة بعد. ارفع ملفاً صوتياً لاستخراج النص الكامل منه."
            : "No lectures recorded yet. Start a recording or upload one."}
        </div>
      ) : (
        <ul className="space-y-2.5">
          {lectures.slice(0, 3).map((l, idx) => {
            const fullTranscript = (l.segments || []).map((s) => s.text).join(" ");
            const isExpanded = expandedId === l.id || (idx === 0 && expandedId === null);

            return (
              <li
                key={l.id}
                className="relative overflow-hidden rounded-xl border border-border bg-white p-3 space-y-2.5"
              >
                <div className="pointer-events-none absolute inset-y-0 start-0 w-1 bg-[#079FBE]" />
                <div className="flex flex-wrap sm:flex-nowrap items-start gap-2.5 sm:gap-3 ps-2">
                  <div className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-[#A9DDE8] bg-[#E5F6FA] text-[#079FBE]">
                    <GraduationCap className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <Link
                      to="/transcript"
                      search={{ id: l.id }}
                      className="block truncate text-sm font-semibold text-foreground hover:text-primary transition-colors"
                    >
                      {l.title}
                    </Link>
                    <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-muted-foreground">
                      <span className="rounded-md bg-[#E5F6FA] px-1.5 py-0.5 font-semibold text-[#078AA8]">
                        {l.courseCode}
                      </span>
                      <span>{l.instructorName}</span>
                      <span>·</span>
                      <span>{l.date}</span>
                    </div>
                  </div>
                  <div className="hidden text-xs text-muted-foreground sm:block">
                    {Math.max(1, Math.round(l.durationSeconds / 60))}m
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <Link
                      to="/transcript"
                      search={{ id: l.id }}
                      className="inline-flex h-8 sm:h-7 items-center rounded-md border border-[#A9DDE8] bg-[#E5F6FA] px-2.5 text-[11px] font-semibold text-[#078AA8] hover:bg-[#D7F1F7] transition-colors"
                    >
                      {isArabic ? "فتح" : "Open"}
                    </Link>
                    {fullTranscript && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setExpandedId(isExpanded ? "__NONE__" : l.id)}
                        className="h-8 sm:h-7 px-2 text-[11px] gap-1 border-border bg-white text-[#17212B] hover:border-[#A9DDE8] hover:bg-[#F0FAFC] hover:text-[#078AA8] cursor-pointer"
                      >
                        <FileText className="h-3 w-3 text-[#079FBE]" />
                        <span>{isArabic ? "النص المستخرج" : "Transcript"}</span>
                        {isExpanded ? (
                          <ChevronUp className="h-3 w-3" />
                        ) : (
                          <ChevronDown className="h-3 w-3" />
                        )}
                      </Button>
                    )}
                  </div>
                </div>

                {fullTranscript && isExpanded && (
                  <div className="ms-2 rounded-xl border border-border bg-[#F5FAFC] p-3 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[11px] font-bold text-[#078AA8] flex items-center gap-1.5">
                        <FileText className="h-3.5 w-3.5 text-[#079FBE]" />
                        {isArabic
                          ? "النص الكامل المستخرج من المحاضرة:"
                          : "Extracted Lecture Transcript:"}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleCopy(l.id, fullTranscript)}
                          className="inline-flex items-center gap-1 rounded-md border border-border bg-white px-2 py-0.5 text-[10.5px] font-medium text-[#667783] hover:border-[#A9DDE8] hover:text-[#079FBE] cursor-pointer"
                        >
                          {copiedId === l.id ? (
                            <Check className="h-3 w-3 text-[#079FBE]" />
                          ) : (
                            <Copy className="h-3 w-3 text-[#079FBE]" />
                          )}
                          <span>{isArabic ? "نسخ النص" : "Copy"}</span>
                        </button>
                        <Link
                          to="/transcript"
                          search={{ id: l.id }}
                          className="inline-flex items-center gap-1 rounded-md border border-[#A9DDE8] bg-[#E5F6FA] px-2 py-0.5 text-[10.5px] font-semibold text-[#078AA8] hover:bg-[#D7F1F7]"
                        >
                          <span>{isArabic ? "صفحة التفريغ الكامل" : "Full Page"}</span>
                        </Link>
                      </div>
                    </div>
                    <p className="max-h-36 overflow-y-auto text-xs leading-relaxed text-[#17212B] whitespace-pre-line select-text">
                      {fullTranscript}
                    </p>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </GlassCard>
  );
}
