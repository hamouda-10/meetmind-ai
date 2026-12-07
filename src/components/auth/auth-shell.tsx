import type { ReactNode } from "react";
import { Mic, BookOpen, ShieldCheck, Globe } from "lucide-react";
import { useTranslation } from "@/lib/i18n";
import { useUIStore } from "@/stores/ui-store";
import { ThemeToggle } from "@/components/topbar/theme-toggle";
import { MeetMindMark } from "@/components/common/logo";

interface AuthShellProps {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer?: ReactNode;
}

/**
 * MeetMind AI Identity Emblem for Login & Register
 * Crisp Pure White & Cyan brand presentation — zero gold, zero heavy animations.
 */
function AuthHeroLogo({ variant }: { variant: "desktop" | "compact-hero" }) {
  const isDesktop = variant === "desktop";

  return (
    <div
      className={
        isDesktop
          ? "flex flex-col items-start select-none"
          : "flex flex-col items-center text-center select-none"
      }
    >
      <div className="relative flex items-center justify-center p-2">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-3 rounded-full"
          style={{
            background:
              "radial-gradient(circle, rgba(229, 246, 250, 0.95) 0%, rgba(240, 250, 252, 0.5) 55%, transparent 75%)",
          }}
        />
        <div className="relative z-10 rounded-[30px] border-2 border-primary/40 bg-card p-2 shadow-sm">
          <div
            className={
              isDesktop
                ? "relative h-[132px] w-[132px] xl:h-[152px] xl:w-[152px] overflow-hidden rounded-[22px] bg-accent"
                : "relative h-[96px] w-[96px] sm:h-[116px] sm:w-[116px] overflow-hidden rounded-[20px] bg-accent"
            }
          >
            <MeetMindMark />
          </div>
        </div>
      </div>

      <div
        className={
          isDesktop ? "mt-3 flex items-baseline gap-2" : "mt-2.5 flex items-baseline gap-1.5"
        }
      >
        <span
          className={
            isDesktop
              ? "font-display text-3xl font-black tracking-tight text-foreground xl:text-[2.1rem]"
              : "font-display text-2xl font-black tracking-tight text-foreground sm:text-[1.75rem]"
          }
        >
          MeetMind
        </span>
        <span
          className={
            isDesktop
              ? "font-display text-3xl font-black tracking-tight text-primary xl:text-[2.1rem]"
              : "font-display text-2xl font-black tracking-tight text-primary sm:text-[1.75rem]"
          }
        >
          AI
        </span>
      </div>
    </div>
  );
}

export function AuthShell({ title, subtitle, children, footer }: AuthShellProps) {
  const { language, setLanguage, isRtl } = useTranslation();
  const setUiLanguage = useUIStore((s) => s.setLanguage);
  const resolvedTheme = useUIStore((s) => s.resolvedTheme);
  const isPureWhite = resolvedTheme === "black-white";

  const toggleLanguage = () => {
    const next = language === "AR" ? "EN" : "AR";
    setLanguage(next);
    setUiLanguage(next);
  };

  const highlights =
    language === "AR"
      ? [
          {
            icon: Mic,
            title: "تفريغ صوتي فوري ودقيق",
            desc: "تحويل الاجتماعات والمحاضرات إلى نصوص منظمة مع تمييز المتحدثين.",
          },
          {
            icon: BookOpen,
            title: "ملخصات واختبارات ذكية",
            desc: "استخراج القرارات والمهام والبطاقات التعليمية وخرائط المفاهيم تلقائياً.",
          },
          {
            icon: ShieldCheck,
            title: "مساحات عمل خاصة ومعزولة",
            desc: "تشفير الجلسات وحماية تسجيلاتك وملاحظاتك الخاصة بالكامل.",
          },
        ]
      : [
          {
            icon: Mic,
            title: "Accurate speech intelligence",
            desc: "Transcribe live and uploaded meetings or lectures with speaker timelines.",
          },
          {
            icon: BookOpen,
            title: "Summaries, quizzes & study decks",
            desc: "Extract decisions, action items, flashcards, and mind maps from real audio.",
          },
          {
            icon: ShieldCheck,
            title: "Private isolated workspaces",
            desc: "Signed session security keeping your recordings and notes strictly yours.",
          },
        ];

  return (
    <div
      dir={isRtl ? "rtl" : "ltr"}
      className="relative min-h-screen w-full overflow-x-clip bg-[#FFFFFF] text-foreground selection:bg-accent selection:text-primary"
    >
      {/* Clean Pure White & Cyan Background */}
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
        {isPureWhite ? (
          <div className="absolute inset-0 bg-[#FFFFFF]" />
        ) : (
          <>
            <div className="absolute inset-0 bg-[#FFFFFF]" />
            <div
              className="absolute inset-0"
              style={{
                background:
                  "radial-gradient(circle at 18% 22%, rgba(229, 246, 250, 0.85), transparent 48%), radial-gradient(circle at 82% 76%, rgba(240, 250, 252, 0.9), transparent 46%)",
              }}
            />
          </>
        )}
      </div>

      {/* Top utility bar with theme & language switch */}
      <header className="relative z-20 mx-auto flex w-full max-w-7xl items-center justify-end gap-2 px-4 pt-4 sm:px-8 sm:pt-6">
        <ThemeToggle showLabel />
        <button
          type="button"
          onClick={toggleLanguage}
          aria-label={language === "AR" ? "Switch to English" : "التبديل إلى العربية"}
          className="inline-flex h-10 sm:h-9 items-center gap-2 rounded-lg border border-border bg-card px-3 text-xs font-semibold text-foreground transition-colors hover:border-primary/40 hover:bg-accent hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer whitespace-nowrap shrink-0"
        >
          <Globe className="h-3.5 w-3.5 text-primary" />
          <span>{language === "AR" ? "English" : "العربية"}</span>
        </button>
      </header>

      {/* Main responsive split grid */}
      <main className="relative z-10 mx-auto grid min-h-[calc(100vh-64px)] w-full max-w-7xl grid-cols-1 items-center gap-6 px-4 pb-10 pt-2 sm:px-8 sm:gap-8 lg:grid-cols-12 lg:gap-12 lg:py-8">
        {/* Desktop showcase */}
        <section className="hidden lg:col-span-6 lg:flex lg:flex-col lg:items-start lg:pe-6">
          <div className="mb-6">
            <AuthHeroLogo variant="desktop" />
          </div>

          <h1 className="font-display text-4xl font-extrabold tracking-tight text-foreground text-balance xl:text-[2.65rem] xl:leading-[1.12]">
            {language === "AR" ? (
              <>
                ذكاء الاجتماعات والمحاضرات، <span className="text-primary">بدقة استثنائية.</span>
              </>
            ) : (
              <>
                Meeting &amp; lecture intelligence,{" "}
                <span className="text-primary">crafted for clarity.</span>
              </>
            )}
          </h1>

          <p className="mt-3.5 max-w-lg text-[15px] leading-relaxed text-muted-foreground">
            {language === "AR"
              ? "سجّل أو ارفع أي اجتماع أو محاضرة لتحصل على تفريغ نصي حقيقي وملخصات منظمة ومهام واختبارات تفاعلية في مساحة عمل آمنة."
              : "Record or upload any meeting or lecture to unlock verified transcripts, structured summaries, action items, and study tools in your private workspace."}
          </p>

          <div className="mt-7 w-full max-w-lg divide-y divide-[#DCEBF0] border-t border-border pt-2">
            {highlights.map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="flex items-start gap-3.5 py-3.5">
                  <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-primary/40 bg-accent text-primary">
                    <Icon className="h-4 w-4" />
                  </div>
                  <div>
                    <h2 className="text-sm font-semibold text-foreground">{item.title}</h2>
                    <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                      {item.desc}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Authentication Card (+ Mobile/Tablet Centered Hero Logo) */}
        <section className="mx-auto flex w-full max-w-[460px] flex-col items-center lg:col-span-6">
          <div className="mb-5 lg:hidden">
            <AuthHeroLogo variant="compact-hero" />
          </div>

          <div className="relative w-full overflow-hidden rounded-2xl border border-border bg-card p-5 shadow-md sm:p-8">
            <div
              className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-primary"
              aria-hidden="true"
            />

            <div className="mb-6">
              <h2 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-foreground text-balance">
                {title}
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{subtitle}</p>
            </div>

            {children}

            {footer && (
              <div className="mt-6 border-t border-border pt-5 text-center text-sm text-muted-foreground">
                {footer}
              </div>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
