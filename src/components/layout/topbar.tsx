import { useState, useRef, useEffect, memo } from "react";
import {
  Menu,
  Search,
  Sparkles,
  Settings,
  Command as CmdIcon,
  Mic,
  Calendar,
  LogOut,
  User as UserIcon,
  LogIn,
  ShieldCheck,
  Loader2,
} from "lucide-react";
import { LanguageSwitch } from "@/components/topbar/language-switch";
import { Logo } from "@/components/common/logo";
import { ThemeToggle } from "@/components/topbar/theme-toggle";
import { NotificationsButton } from "@/components/topbar/notifications-button";
import { UserAvatar } from "@/components/auth/user-avatar";
import { useUIStore } from "@/stores/ui-store";
import { useAuthStore } from "@/stores/auth-store";
import { useTranslation } from "@/lib/i18n";
import { api, type AiStatusResponse } from "@/lib/api-client";
import { Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

export const Topbar = memo(function Topbar() {
  const openCommand = useUIStore((s) => s.setCommandOpen);
  const openMobile = useUIStore((s) => s.setMobileSidebarOpen);
  const openAI = useUIStore((s) => s.setAiDockOpen);
  const setRecordingOpen = useUIStore((s) => s.setRecordingDialogOpen);
  const user = useAuthStore((s) => s.user);
  const authStatus = useAuthStore((s) => s.status);
  const logout = useAuthStore((s) => s.logout);
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { t, language, isRtl } = useTranslation();

  const [accountOpen, setAccountOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const accountMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!accountOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (accountMenuRef.current && !accountMenuRef.current.contains(e.target as Node)) {
        setAccountOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setAccountOpen(false);
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleKey);
    };
  }, [accountOpen]);

  const handleSignOut = async () => {
    if (signingOut) return;
    setSigningOut(true);
    setAccountOpen(false);
    try {
      await logout();
      queryClient.clear();
      toast.success(language === "AR" ? "تم تسجيل الخروج بنجاح" : "Signed out successfully");
      void navigate({ to: "/login" as never, replace: true });
    } finally {
      setSigningOut(false);
    }
  };

  const isGuest = authStatus === "guest" || Boolean(user?.isGuest);

  const { data: aiStatus } = useQuery<AiStatusResponse>({
    queryKey: ["ai-status"],
    queryFn: () => api.getAiStatus(),
    refetchInterval: (query) => {
      const data = query.state.data;
      if (!data) return false;
      if (data.warming || data.asr?.state === "loading" || data.llm?.state === "loading") {
        return 4000;
      }
      return false;
    },
    staleTime: 60 * 1000,
    retry: false,
  });

  const isAiWarming = Boolean(
    aiStatus &&
    (aiStatus.warming || aiStatus.asr?.state === "loading" || aiStatus.llm?.state === "loading"),
  );
  const hasAiError = Boolean(
    aiStatus && (aiStatus.asr?.state === "error" || aiStatus.llm?.state === "error"),
  );
  const isAiReady = Boolean(aiStatus && aiStatus.ready && !hasAiError);
  const aiPillLabel = isAiWarming
    ? language === "AR"
      ? "جاري تجهيز الذكاء المدمج..."
      : "Warming Built-in AI..."
    : isAiReady
      ? language === "AR"
        ? "الذكاء المدمج نشط"
        : "Built-in AI Ready"
      : language === "AR"
        ? "الذكاء المدمج جاهز"
        : "Built-in AI Active";

  const aiPillTooltip = aiStatus
    ? `ASR: ${aiStatus.asr.model} (${aiStatus.asr.state}) • LLM: ${aiStatus.llm.model} (${aiStatus.llm.state})${aiStatus.cloudGemini ? " • Cloud Gemini" : ""}`
    : language === "AR"
      ? "محرك الذكاء الاصطناعي المدمج في MeetMind"
      : "MeetMind Built-in AI Engine";

  const recordTitle =
    language === "AR" ? "بدء تسجيل صوتي جديد أو رفع ملف" : "Start New Recording or Upload";

  return (
    <header className="sticky top-0 z-30 flex h-16 w-full items-center justify-between gap-1.5 sm:gap-2 border-b border-border bg-background/95 px-2.5 sm:px-4 md:px-6">
      {/* START SECTION: Mobile Menu + Record Audio + AI Status Pill */}
      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0 min-w-0">
        <button
          type="button"
          onClick={() => openMobile(true)}
          className="flex h-10 w-10 items-center justify-center rounded-lg border border-border bg-card text-foreground transition-colors hover:border-primary/50 hover:bg-accent hover:text-primary lg:hidden cursor-pointer"
          aria-label="Open sidebar"
        >
          <Menu className="h-5 w-5" />
        </button>

        <Link to="/" aria-label="MeetMind AI Home" className="flex items-center lg:hidden shrink-0">
          <Logo compact />
        </Link>

        <button
          type="button"
          onClick={() => setRecordingOpen(true)}
          className="hidden sm:flex h-9 items-center gap-1.5 rounded-lg border border-primary/40 bg-accent px-3 text-xs font-semibold text-primary transition-colors hover:bg-accent hover:text-primary cursor-pointer"
          title={recordTitle}
        >
          <Mic className="h-4 w-4 text-primary shrink-0" />
          <span className="whitespace-nowrap">
            {language === "AR" ? "تسجيل جديد" : "+ Record Audio"}
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            void api.warmupAi().catch(() => {});
            openAI(true);
          }}
          title={aiPillTooltip}
          className="hidden xl:flex items-center gap-2 rounded-full border border-border bg-secondary px-3 py-1 text-[11px] font-semibold text-muted-foreground transition-colors hover:border-primary/40 hover:bg-accent hover:text-primary cursor-pointer"
        >
          {isAiWarming ? (
            <Loader2 className="h-3 w-3 animate-spin text-primary shrink-0" />
          ) : (
            <span className="h-2 w-2 shrink-0 rounded-full bg-primary" />
          )}
          <span className="tracking-wide font-mono whitespace-nowrap text-primary">
            {aiPillLabel}
          </span>
        </button>
      </div>

      {/* CENTER SECTION: Responsive Search */}
      <div className="hidden min-[380px]:flex min-w-0 flex-1 items-center justify-center sm:px-2 max-w-md lg:max-w-lg mx-auto">
        <button
          type="button"
          onClick={() => openCommand(true)}
          aria-label={t("searchPlaceholder")}
          className="flex h-10 sm:h-9 w-full min-w-0 items-center justify-center sm:justify-start gap-2.5 rounded-full border border-border bg-secondary px-2.5 sm:px-3.5 text-xs sm:text-sm text-muted-foreground transition-colors hover:border-primary/40 hover:bg-accent hover:text-foreground cursor-pointer select-none"
        >
          <Search className="h-4 w-4 shrink-0 text-primary" />
          <span className="hidden min-[420px]:inline truncate font-medium">
            {t("searchPlaceholder")}
          </span>
          <kbd className="ms-auto hidden items-center gap-1 rounded-md border border-border bg-card px-2 py-0.5 text-[10.5px] font-mono font-medium text-muted-foreground md:inline-flex shrink-0">
            <CmdIcon className="h-3 w-3" />K
          </kbd>
        </button>
      </div>

      {/* END SECTION: Quick Actions */}
      <div className="flex items-center gap-1 sm:gap-1.5 shrink-0 justify-end">
        <button
          id="topbar-ask-ai-btn"
          type="button"
          onClick={() => openAI(true)}
          className="flex h-10 sm:h-9 items-center justify-center gap-1.5 rounded-lg bg-primary px-2.5 sm:px-3.5 text-xs sm:text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 cursor-pointer shadow-xs"
          title={t("askAi")}
          aria-label={t("askAi")}
        >
          <Sparkles className="h-4 w-4 shrink-0 text-primary-foreground" />
          <span className="hidden md:inline whitespace-nowrap">{t("askAi")}</span>
        </button>

        <Link
          to="/calendar"
          className="hidden md:flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-card text-muted-foreground transition-colors hover:border-primary/40 hover:bg-accent hover:text-primary"
          aria-label="Calendar"
          title={language === "AR" ? "الجدول والتقويم" : "Calendar & Schedule"}
        >
          <Calendar className="h-4 w-4" />
        </Link>

        <NotificationsButton />

        <ThemeToggle />

        <LanguageSwitch />

        <Link
          to="/settings"
          className="hidden md:flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-card text-muted-foreground transition-colors hover:border-primary/40 hover:bg-accent hover:text-primary"
          aria-label="Settings"
          title="Settings"
        >
          <Settings className="h-4 w-4" />
        </Link>

        {user && (
          <div className="relative" ref={accountMenuRef}>
            <button
              type="button"
              onClick={() => setAccountOpen((prev) => !prev)}
              aria-expanded={accountOpen}
              aria-haspopup="menu"
              aria-label={language === "AR" ? "حساب المستخدم" : "Account menu"}
              className="flex h-10 sm:h-9 items-center gap-2 rounded-lg border border-border bg-card px-1.5 sm:px-2 text-xs font-semibold text-foreground transition-colors hover:border-primary/40 hover:bg-accent cursor-pointer"
            >
              <UserAvatar
                avatarUrl={user.avatarUrl}
                name={user.name}
                initials={user.initials}
                className="h-6.5 w-6.5 rounded-md border border-primary/40 text-[11px]"
              />
              {isGuest && (
                <span className="hidden xl:inline text-[11px] font-medium text-primary">
                  {language === "AR" ? "ضيف" : "Guest"}
                </span>
              )}
            </button>

            {accountOpen && (
              <div
                role="menu"
                className={cn(
                  "absolute mt-2 w-64 max-w-[calc(100vw-1.5rem)] rounded-xl border border-border bg-popover p-2 shadow-lg z-50",
                  isRtl ? "left-0" : "right-0",
                )}
              >
                <div className="border-b border-border px-2.5 py-2">
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate text-sm font-semibold text-foreground">{user.name}</p>
                    <span className="shrink-0 rounded-md border border-primary/40 bg-accent px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-primary">
                      {isGuest ? (language === "AR" ? "ضيف" : "Guest") : user.role}
                    </span>
                  </div>
                  <p className="mt-0.5 truncate text-xs text-muted-foreground">
                    {isGuest
                      ? language === "AR"
                        ? "جلسة ضيف مؤقتة ومعزولة"
                        : "Temporary isolated guest session"
                      : user.email}
                  </p>
                </div>

                <div className="mt-1.5 space-y-1">
                  {isGuest ? (
                    <Link
                      to={"/login" as never}
                      onClick={() => setAccountOpen(false)}
                      role="menuitem"
                      className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-semibold text-primary transition-colors hover:bg-accent"
                    >
                      <LogIn className="h-3.5 w-3.5" />
                      <span>
                        {language === "AR"
                          ? "تسجيل الدخول أو إنشاء حساب"
                          : "Sign in or Create Account"}
                      </span>
                    </Link>
                  ) : (
                    <Link
                      to="/profile"
                      onClick={() => setAccountOpen(false)}
                      role="menuitem"
                      className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium text-foreground transition-colors hover:bg-accent"
                    >
                      <UserIcon className="h-3.5 w-3.5 text-primary" />
                      <span>{language === "AR" ? "الملف الشخصي" : "Profile"}</span>
                      {user.emailVerified && (
                        <ShieldCheck className="ms-auto h-3.5 w-3.5 text-primary" />
                      )}
                    </Link>
                  )}

                  <button
                    type="button"
                    role="menuitem"
                    disabled={signingOut}
                    onClick={() => void handleSignOut()}
                    className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium text-destructive transition-colors hover:bg-destructive/10 disabled:opacity-60 cursor-pointer"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    <span>
                      {signingOut
                        ? language === "AR"
                          ? "جارٍ تسجيل الخروج..."
                          : "Signing out..."
                        : isGuest
                          ? language === "AR"
                            ? "إنهاء جلسة الضيف"
                            : "Exit Guest Session"
                          : language === "AR"
                            ? "تسجيل الخروج"
                            : "Sign out"}
                    </span>
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </header>
  );
});
