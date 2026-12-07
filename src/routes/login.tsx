import { useState, useEffect, type FormEvent } from "react";
import { createFileRoute, Link, useNavigate, useRouterState } from "@tanstack/react-router";
import {
  Eye,
  EyeOff,
  Loader2,
  AlertCircle,
  ArrowRight,
  UserPlus,
  Compass,
  Sparkles,
  Lock,
  Mail,
} from "lucide-react";
import { toast } from "sonner";
import { AuthShell } from "@/components/auth/auth-shell";
import { useAuthStore } from "@/stores/auth-store";
import { useTranslation } from "@/lib/i18n";
import { storeBrowserPasswordCredential } from "@/lib/credential-manager";

export const Route = createFileRoute("/login")({
  component: LoginPage,
});

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function getSafeRedirect(searchStr: string): string {
  const params = new URLSearchParams(searchStr || "");
  const target = params.get("redirect");
  if (!target || !target.startsWith("/") || target.startsWith("//")) return "/";
  if (target === "/login" || target === "/register") return "/";
  return target;
}

function LoginPage() {
  const navigate = useNavigate();
  const searchStr = useRouterState({ select: (r) => r.location.searchStr });
  const { language } = useTranslation();

  const login = useAuthStore((s) => s.login);
  const loginAsGuest = useAuthStore((s) => s.loginAsGuest);
  const sessionNotice = useAuthStore((s) => s.sessionNotice);
  const clearSessionNotice = useAuthStore((s) => s.clearSessionNotice);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);

  const [submitting, setSubmitting] = useState<"credentials" | "guest" | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isAccountNotFound, setIsAccountNotFound] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<{ email?: string; password?: string }>({});

  const isAr = language === "AR";
  const isBusy = submitting !== null;

  // Prefill email if passed in query string (e.g. from registration redirect)
  useEffect(() => {
    const params = new URLSearchParams(searchStr || "");
    const queryEmail = params.get("email");
    if (queryEmail) {
      setEmail((prev) => (prev ? prev : queryEmail.trim()));
    }
  }, [searchStr]);

  const validateFields = (): boolean => {
    const errors: { email?: string; password?: string } = {};
    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      errors.email = isAr ? "البريد الإلكتروني مطلوب." : "Email address is required.";
    } else if (!EMAIL_REGEX.test(trimmedEmail)) {
      errors.email = isAr
        ? "يرجى إدخال بريد إلكتروني صحيح."
        : "Please enter a valid email address.";
    }
    if (!password) {
      errors.password = isAr ? "كلمة المرور مطلوبة." : "Password is required.";
    }
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (isBusy) return;
    setErrorMessage(null);
    setIsAccountNotFound(false);
    clearSessionNotice();

    if (!validateFields()) return;

    setSubmitting("credentials");
    try {
      const normalizedEmail = email.trim().toLowerCase();
      const user = await login({ email: normalizedEmail, password, rememberMe });
      void storeBrowserPasswordCredential({
        email: normalizedEmail,
        password,
        name: user.name,
      });
      toast.success(isAr ? `مرحباً بعودتك، ${user.name}` : `Welcome back, ${user.name}`);
      const destination = getSafeRedirect(searchStr);
      void navigate({ to: destination as never, replace: true });
    } catch (err: unknown) {
      const errorObj = err as Error & { code?: string };
      const rawMsg = errorObj?.message || "";
      const isNotFound =
        errorObj?.code === "ACCOUNT_NOT_FOUND" ||
        rawMsg.includes("Account not found") ||
        rawMsg.includes("حساب غير موجود");

      if (isNotFound) {
        setIsAccountNotFound(true);
        setErrorMessage(
          isAr
            ? "الحساب غير موجود. يرجى إنشاء حساب جديد أولاً."
            : "Account not found. Please create an account first.",
        );
      } else {
        const msg =
          rawMsg ||
          (isAr ? "البريد الإلكتروني أو كلمة المرور غير صحيحة." : "Invalid email or password.");
        setErrorMessage(msg);
      }
    } finally {
      setSubmitting(null);
    }
  };

  const handleGuestLogin = async () => {
    if (isBusy) return;
    setErrorMessage(null);
    setIsAccountNotFound(false);
    clearSessionNotice();
    setSubmitting("guest");

    try {
      const guest = await loginAsGuest();
      toast.success(
        isAr ? "مرحباً بك في وضع الاستكشاف كضيف!" : "Welcome to MeetMind AI Guest Mode!",
      );
      const destination = getSafeRedirect(searchStr);
      void navigate({ to: destination as never, replace: true });
    } catch (err: unknown) {
      const rawMsg = (err as Error)?.message || "";
      toast.error(
        rawMsg ||
          (isAr
            ? "تعذر بدء جلسة الضيف. يرجى المحاولة مرة أخرى."
            : "Could not initialize guest session. Please try again."),
      );
    } finally {
      setSubmitting(null);
    }
  };

  return (
    <AuthShell
      title={isAr ? "تسجيل الدخول إلى MeetMind AI" : "Sign in to MeetMind AI"}
      subtitle={
        isAr
          ? "أدخل بيانات حسابك للوصول إلى اجتماعاتك ومحاضراتك وملخصاتك الذكية."
          : "Enter your credentials to access your meetings, lectures, and AI workspace."
      }
      footer={
        <div className="flex items-center justify-center gap-1.5 text-sm">
          <span className="text-zinc-400">
            {isAr ? "ليس لديك حساب بعد؟" : "Don't have an account?"}
          </span>
          <Link
            to={"/register" as never}
            search={{ email: email.trim() || undefined } as never}
            className="font-bold text-primary transition-colors hover:text-primary underline-offset-4 hover:underline"
          >
            {isAr ? "إنشاء حساب" : "Create account"}
          </Link>
        </div>
      }
    >
      {/* Session expired notice */}
      {sessionNotice && !errorMessage && (
        <div
          role="status"
          aria-live="polite"
          className="mb-5 flex items-start gap-2.5 rounded-xl border border-primary/40 bg-accent px-3.5 py-3 text-xs leading-relaxed text-foreground"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
          <span>{sessionNotice}</span>
        </div>
      )}

      {/* Account Not Found Alert (Prominent with direct Create Account action) */}
      {isAccountNotFound && (
        <div
          role="alert"
          aria-live="assertive"
          className="mb-5 rounded-xl border border-primary/40 bg-accent p-4 text-xs leading-relaxed text-foreground"
        >
          <div className="flex items-start gap-3">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-accent text-primary border border-primary/40">
              <AlertCircle className="h-4 w-4" />
            </div>
            <div className="flex-1 space-y-2.5">
              <div>
                <p className="font-bold text-foreground text-sm">
                  {isAr ? "الحساب غير موجود" : "Account not found"}
                </p>
                <p className="text-muted-foreground text-xs mt-0.5 leading-relaxed">
                  {isAr
                    ? "لم يتم العثور على حساب مسجل بهذا البريد الإلكتروني. يرجى إنشاء حساب جديد أولاً."
                    : "No account was found with this email address. Please create an account first."}
                </p>
              </div>
              <Link
                to={"/register" as never}
                search={{ email: email.trim() } as never}
                className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-xs font-bold text-primary-foreground shadow-xs transition-colors hover:bg-primary/90 cursor-pointer"
              >
                <UserPlus className="h-3.5 w-3.5" />
                <span>{isAr ? "إنشاء حساب الآن" : "Create Account"}</span>
                <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" />
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Generic error banner (e.g. incorrect credentials, network) */}
      {errorMessage && !isAccountNotFound && (
        <div
          role="alert"
          aria-live="assertive"
          className="mb-5 rounded-xl border border-destructive/35 bg-destructive/5 p-3.5 text-xs leading-relaxed text-destructive"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-destructive" />
            <p className="font-medium">{errorMessage}</p>
          </div>
        </div>
      )}

      <form method="post" onSubmit={handleSubmit} noValidate className="space-y-4">
        {/* Email */}
        <div className="auth-field-group">
          <label
            htmlFor="login-email"
            className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold tracking-wide text-foreground"
          >
            <Mail className="h-3.5 w-3.5 text-primary" />
            <span>{isAr ? "البريد الإلكتروني" : "Email address"}</span>
          </label>
          <input
            id="login-email"
            name="email"
            type="email"
            inputMode="email"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            autoComplete="username"
            required
            disabled={isBusy}
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (fieldErrors.email) setFieldErrors((p) => ({ ...p, email: undefined }));
              if (errorMessage) {
                setErrorMessage(null);
                setIsAccountNotFound(false);
              }
            }}
            aria-invalid={Boolean(fieldErrors.email)}
            aria-describedby={fieldErrors.email ? "login-email-error" : undefined}
            placeholder="name@company.com"
            className="auth-input h-11 w-full rounded-xl border border-border bg-card px-3.5 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring/20 disabled:opacity-60"
          />
          {fieldErrors.email && (
            <p id="login-email-error" className="mt-1.5 text-xs text-destructive">
              {fieldErrors.email}
            </p>
          )}
        </div>

        {/* Password */}
        <div className="auth-field-group">
          <label
            htmlFor="login-password"
            className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold tracking-wide text-foreground"
          >
            <Lock className="h-3.5 w-3.5 text-primary" />
            <span>{isAr ? "كلمة المرور" : "Password"}</span>
          </label>
          <div className="relative">
            <input
              id="login-password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              required
              disabled={isBusy}
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (fieldErrors.password) setFieldErrors((p) => ({ ...p, password: undefined }));
                if (errorMessage) {
                  setErrorMessage(null);
                  setIsAccountNotFound(false);
                }
              }}
              aria-invalid={Boolean(fieldErrors.password)}
              aria-describedby={fieldErrors.password ? "login-password-error" : undefined}
              placeholder="••••••••"
              className="auth-input h-11 w-full rounded-xl border border-border bg-card px-3.5 pe-11 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring/20 disabled:opacity-60"
            />
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => setShowPassword((prev) => !prev)}
              disabled={isBusy}
              aria-pressed={showPassword}
              aria-label={
                showPassword
                  ? isAr
                    ? "إخفاء كلمة المرور"
                    : "Hide password"
                  : isAr
                    ? "إظهار كلمة المرور"
                    : "Show password"
              }
              className="absolute inset-y-0 end-0 flex items-center px-3.5 text-muted-foreground transition-colors hover:text-primary focus-visible:outline-none focus-visible:text-primary cursor-pointer"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          {fieldErrors.password && (
            <p id="login-password-error" className="mt-1.5 text-xs text-destructive">
              {fieldErrors.password}
            </p>
          )}
        </div>

        {/* Remember me */}
        <div className="flex items-center justify-between pt-0.5">
          <label className="group inline-flex items-center gap-2.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground cursor-pointer select-none">
            <input
              type="checkbox"
              checked={rememberMe}
              disabled={isBusy}
              onChange={(e) => setRememberMe(e.target.checked)}
              className="h-4 w-4 rounded border-border bg-card text-primary accent-[#079FBE] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40 cursor-pointer"
            />
            <span>{isAr ? "تذكرني على هذا الجهاز" : "Remember me on this device"}</span>
          </label>
        </div>

        {/* Submit Sign In */}
        <button
          type="submit"
          disabled={isBusy}
          className="auth-btn-primary mt-2 flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-bold text-primary-foreground shadow-xs transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-65 cursor-pointer"
        >
          {submitting === "credentials" ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>{isAr ? "جارٍ تسجيل الدخول..." : "Signing in..."}</span>
            </>
          ) : (
            <>
              <span>{isAr ? "تسجيل الدخول" : "Sign in"}</span>
              <ArrowRight className="h-4 w-4 rtl:rotate-180" />
            </>
          )}
        </button>

        {/* OR Divider */}
        <div className="relative my-4 flex items-center justify-center">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-border" />
          </div>
          <span className="relative bg-card px-3 text-xs uppercase tracking-wider text-muted-foreground font-medium">
            {isAr ? "أو" : "or"}
          </span>
        </div>

        {/* Continue as Guest Button */}
        <button
          type="button"
          disabled={isBusy}
          onClick={handleGuestLogin}
          className="flex h-11 w-full items-center justify-center gap-2.5 rounded-xl border border-primary/40 bg-accent px-4 text-sm font-semibold text-primary transition-colors hover:border-primary hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40 disabled:opacity-60 cursor-pointer"
        >
          {submitting === "guest" ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin text-primary" />
              <span>{isAr ? "جارٍ الدخول كضيف..." : "Entering guest mode..."}</span>
            </>
          ) : (
            <>
              <Compass className="h-4 w-4 text-primary" />
              <span>{isAr ? "المتابعة كضيف" : "Continue as Guest"}</span>
              <Sparkles className="h-3.5 w-3.5 text-primary" />
            </>
          )}
        </button>
      </form>
    </AuthShell>
  );
}
