import { useState, useEffect, type FormEvent } from "react";
import { createFileRoute, Link, useNavigate, useRouterState } from "@tanstack/react-router";
import {
  Eye,
  EyeOff,
  Loader2,
  AlertCircle,
  Check,
  X,
  ArrowRight,
  Compass,
  Sparkles,
  User,
  Mail,
  Lock,
  ShieldCheck,
} from "lucide-react";
import { toast } from "sonner";
import { AuthShell } from "@/components/auth/auth-shell";
import { useAuthStore } from "@/stores/auth-store";
import { useTranslation } from "@/lib/i18n";
import { storeBrowserPasswordCredential } from "@/lib/credential-manager";

export const Route = createFileRoute("/register")({
  component: RegisterPage,
});

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

interface PasswordRule {
  key: string;
  labelEn: string;
  labelAr: string;
  passed: boolean;
}

function getPasswordRules(password: string): PasswordRule[] {
  return [
    {
      key: "length",
      labelEn: "At least 8 characters",
      labelAr: "8 أحرف على الأقل",
      passed: password.length >= 8,
    },
    {
      key: "upper",
      labelEn: "One uppercase letter (A-Z)",
      labelAr: "حرف كبير واحد (A-Z)",
      passed: /[A-Z]/.test(password),
    },
    {
      key: "lower",
      labelEn: "One lowercase letter (a-z)",
      labelAr: "حرف صغير واحد (a-z)",
      passed: /[a-z]/.test(password),
    },
    {
      key: "number",
      labelEn: "One number (0-9)",
      labelAr: "رقم واحد (0-9)",
      passed: /[0-9]/.test(password),
    },
    {
      key: "special",
      labelEn: "One special character (!@#$...)",
      labelAr: "رمز خاص واحد (!@#$...)",
      passed: /[^A-Za-z0-9]/.test(password),
    },
  ];
}

function RegisterPage() {
  const navigate = useNavigate();
  const searchStr = useRouterState({ select: (r) => r.location.searchStr });
  const { language } = useTranslation();

  const register = useAuthStore((s) => s.register);
  const loginAsGuest = useAuthStore((s) => s.loginAsGuest);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [submitting, setSubmitting] = useState<"register" | "guest" | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{
    name?: string;
    email?: string;
    password?: string;
    confirmPassword?: string;
  }>({});

  const isAr = language === "AR";
  const isBusy = submitting !== null;
  const rules = getPasswordRules(password);
  const passedCount = rules.filter((r) => r.passed).length;
  const passwordsMatch = confirmPassword.length > 0 && password === confirmPassword;

  // Prefill email if passed in query string (e.g. from Account Not Found on login page)
  useEffect(() => {
    const params = new URLSearchParams(searchStr || "");
    const queryEmail = params.get("email");
    if (queryEmail) {
      setEmail((prev) => (prev ? prev : queryEmail.trim()));
    }
  }, [searchStr]);

  const validateFields = (): boolean => {
    const errors: {
      name?: string;
      email?: string;
      password?: string;
      confirmPassword?: string;
    } = {};

    const trimmedName = name.trim();
    const trimmedEmail = email.trim();

    if (!trimmedName || trimmedName.length < 2) {
      errors.name = isAr
        ? "يجب أن يتكون الاسم الكامل من حرفين على الأقل."
        : "Full name must be at least 2 characters long.";
    }
    if (!trimmedEmail) {
      errors.email = isAr ? "البريد الإلكتروني مطلوب." : "Email address is required.";
    } else if (!EMAIL_REGEX.test(trimmedEmail)) {
      errors.email = isAr
        ? "يرجى إدخال بريد إلكتروني صحيح."
        : "Please enter a valid email address.";
    }
    if (passedCount < rules.length) {
      errors.password = isAr
        ? "يرجى استيفاء جميع شروط قوة كلمة المرور أدناه."
        : "Please satisfy all password strength requirements below.";
    }
    if (!confirmPassword) {
      errors.confirmPassword = isAr ? "يرجى تأكيد كلمة المرور." : "Please confirm your password.";
    } else if (password !== confirmPassword) {
      errors.confirmPassword = isAr ? "كلمتا المرور غير متطابقتين." : "Passwords do not match.";
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (isBusy) return;
    setErrorMessage(null);

    if (!validateFields()) return;

    setSubmitting("register");
    try {
      const normalizedEmail = email.trim().toLowerCase();
      const user = await register({
        name: name.trim(),
        email: normalizedEmail,
        password,
        confirmPassword,
      });
      void storeBrowserPasswordCredential({
        email: normalizedEmail,
        password,
        name: user.name,
      });
      toast.success(
        isAr
          ? `تم إنشاء الحساب بنجاح! مرحباً بك، ${user.name}`
          : `Account created successfully! Welcome, ${user.name}`,
      );
      void navigate({ to: "/" as never, replace: true });
    } catch (err: unknown) {
      const rawMsg = (err as Error)?.message || "";
      const isDuplicate =
        rawMsg.includes("already registered") ||
        rawMsg.includes("already exists") ||
        rawMsg.includes("مسجل مسبقاً");

      if (isDuplicate) {
        setErrorMessage(
          isAr
            ? "هذا البريد الإلكتروني مسجل مسبقاً. يرجى تسجيل الدخول أو استخدام بريد آخر."
            : "This email is already registered. Please sign in or use another email.",
        );
      } else {
        setErrorMessage(
          rawMsg ||
            (isAr
              ? "تعذر إنشاء الحساب. يرجى مراجعة البيانات والمحاولة مرة أخرى."
              : "Unable to create account. Please check your information and try again."),
        );
      }
    } finally {
      setSubmitting(null);
    }
  };

  const handleGuestLogin = async () => {
    if (isBusy) return;
    setErrorMessage(null);
    setSubmitting("guest");

    try {
      await loginAsGuest();
      toast.success(
        isAr ? "مرحباً بك في وضع الاستكشاف كضيف!" : "Welcome to MeetMind AI Guest Mode!",
      );
      void navigate({ to: "/" as never, replace: true });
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

  // Progress percentage
  const strengthPercent = Math.round((passedCount / rules.length) * 100);
  const strengthColor =
    passedCount <= 2 ? "bg-destructive" : passedCount <= 4 ? "bg-[#078AA8]" : "bg-[#079FBE]";
  const strengthLabel =
    passedCount <= 2
      ? isAr
        ? "ضعيفة"
        : "Weak"
      : passedCount <= 4
        ? isAr
          ? "متوسطة"
          : "Medium"
        : isAr
          ? "قوية"
          : "Strong";

  return (
    <AuthShell
      title={isAr ? "إنشاء حساب MeetMind AI" : "Create MeetMind AI account"}
      subtitle={
        isAr
          ? "ابدأ بتوثيق وتلخيص اجتماعاتك ومحاضراتك مع أحدث تقنيات الذكاء الاصطناعي."
          : "Start transcribing, summarizing, and studying your meetings and lectures with AI."
      }
      footer={
        <div className="flex items-center justify-center gap-1.5 text-sm">
          <span className="text-[#667783]">
            {isAr ? "لديك حساب بالفعل؟" : "Already have an account?"}
          </span>
          <Link
            to={"/login" as never}
            search={{ email: email.trim() || undefined } as never}
            className="font-bold text-[#079FBE] transition-colors hover:text-[#067F9B] underline-offset-4 hover:underline"
          >
            {isAr ? "تسجيل الدخول" : "Sign in"}
          </Link>
        </div>
      }
    >
      {/* Error alert banner */}
      {errorMessage && (
        <div
          role="alert"
          aria-live="assertive"
          className="mb-5 rounded-xl border border-destructive/35 bg-destructive/5 p-3.5 text-xs leading-relaxed text-destructive"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-destructive" />
            <div className="flex-1">
              <p className="font-medium">{errorMessage}</p>
              {errorMessage.includes("already registered") && (
                <div className="mt-2">
                  <Link
                    to={"/login" as never}
                    search={{ email: email.trim() } as never}
                    className="inline-flex items-center gap-1 font-bold text-[#079FBE] hover:text-[#067F9B] underline"
                  >
                    <span>{isAr ? "الانتقال إلى صفحة الدخول" : "Go to Sign in page"}</span>
                    <ArrowRight className="h-3 w-3 rtl:rotate-180" />
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      <form method="post" onSubmit={handleSubmit} noValidate className="space-y-4">
        {/* Full Name */}
        <div className="auth-field-group">
          <label
            htmlFor="register-name"
            className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold tracking-wide text-[#17212B]"
          >
            <User className="h-3.5 w-3.5 text-[#079FBE]" />
            <span>{isAr ? "الاسم الكامل" : "Full name"}</span>
          </label>
          <input
            id="register-name"
            name="name"
            type="text"
            autoComplete="name"
            required
            disabled={isBusy}
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (fieldErrors.name) setFieldErrors((p) => ({ ...p, name: undefined }));
              if (errorMessage) setErrorMessage(null);
            }}
            aria-invalid={Boolean(fieldErrors.name)}
            aria-describedby={fieldErrors.name ? "register-name-error" : undefined}
            placeholder={isAr ? "أدخل اسمك الكامل" : "Enter your full name"}
            className="auth-input h-11 w-full rounded-xl border border-[#DCEBF0] bg-white px-3.5 text-sm text-[#17212B] placeholder:text-[#8A9AA5] focus:border-[#079FBE] focus:outline-none focus:ring-2 focus:ring-[#079FBE]/20 disabled:opacity-60"
          />
          {fieldErrors.name && (
            <p id="register-name-error" className="mt-1 text-xs text-destructive">
              {fieldErrors.name}
            </p>
          )}
        </div>

        {/* Email */}
        <div className="auth-field-group">
          <label
            htmlFor="register-email"
            className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold tracking-wide text-[#17212B]"
          >
            <Mail className="h-3.5 w-3.5 text-[#079FBE]" />
            <span>{isAr ? "البريد الإلكتروني" : "Email address"}</span>
          </label>
          <input
            id="register-email"
            name="email"
            type="email"
            inputMode="email"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            autoComplete="email"
            required
            disabled={isBusy}
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (fieldErrors.email) setFieldErrors((p) => ({ ...p, email: undefined }));
              if (errorMessage) setErrorMessage(null);
            }}
            aria-invalid={Boolean(fieldErrors.email)}
            aria-describedby={fieldErrors.email ? "register-email-error" : undefined}
            placeholder="name@company.com"
            className="auth-input h-11 w-full rounded-xl border border-[#DCEBF0] bg-white px-3.5 text-sm text-[#17212B] placeholder:text-[#8A9AA5] focus:border-[#079FBE] focus:outline-none focus:ring-2 focus:ring-[#079FBE]/20 disabled:opacity-60"
          />
          {fieldErrors.email && (
            <p id="register-email-error" className="mt-1 text-xs text-destructive">
              {fieldErrors.email}
            </p>
          )}
        </div>

        {/* Password */}
        <div className="auth-field-group">
          <label
            htmlFor="register-password"
            className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold tracking-wide text-[#17212B]"
          >
            <Lock className="h-3.5 w-3.5 text-[#079FBE]" />
            <span>{isAr ? "كلمة المرور" : "Password"}</span>
          </label>
          <div className="relative">
            <input
              id="register-password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              required
              disabled={isBusy}
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (fieldErrors.password) setFieldErrors((p) => ({ ...p, password: undefined }));
                if (errorMessage) setErrorMessage(null);
              }}
              aria-invalid={Boolean(fieldErrors.password)}
              aria-describedby="register-password-rules"
              placeholder="••••••••"
              className="auth-input h-11 w-full rounded-xl border border-[#DCEBF0] bg-white px-3.5 pe-11 text-sm text-[#17212B] placeholder:text-[#8A9AA5] focus:border-[#079FBE] focus:outline-none focus:ring-2 focus:ring-[#079FBE]/20 disabled:opacity-60"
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
              className="absolute inset-y-0 end-0 flex items-center px-3.5 text-[#667783] transition-colors hover:text-[#079FBE] focus-visible:outline-none focus-visible:text-[#079FBE] cursor-pointer"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>

          {/* Password strength progress meter */}
          {password.length > 0 && (
            <div className="mt-2 space-y-1.5">
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-[#667783]">
                  {isAr ? "قوة كلمة المرور:" : "Password strength:"}
                </span>
                <span className="font-semibold text-[#17212B]">{strengthLabel}</span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#E5F6FA]">
                <div
                  className={`h-full transition-all duration-300 ${strengthColor}`}
                  style={{ width: `${strengthPercent}%` }}
                />
              </div>
            </div>
          )}

          {/* Password rules checklist */}
          <div
            id="register-password-rules"
            className="mt-2.5 rounded-xl border border-[#DCEBF0] bg-[#F5FAFC] p-3"
          >
            <div className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold text-[#17212B]">
              <ShieldCheck className="h-3.5 w-3.5 text-[#079FBE]" />
              <span>{isAr ? "متطلبات كلمة المرور:" : "Password requirements:"}</span>
            </div>
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[11px]">
              {rules.map((rule) => (
                <li
                  key={rule.key}
                  className={`flex items-center gap-1.5 transition-colors ${
                    rule.passed ? "text-[#078AA8] font-medium" : "text-[#667783]"
                  }`}
                >
                  {rule.passed ? (
                    <Check className="h-3.5 w-3.5 shrink-0 text-[#079FBE]" />
                  ) : (
                    <X className="h-3.5 w-3.5 shrink-0 text-[#8A9AA5]" />
                  )}
                  <span>{isAr ? rule.labelAr : rule.labelEn}</span>
                </li>
              ))}
            </ul>
          </div>

          {fieldErrors.password && (
            <p id="register-password-error" className="mt-1 text-xs text-destructive">
              {fieldErrors.password}
            </p>
          )}
        </div>

        {/* Confirm Password */}
        <div className="auth-field-group">
          <label
            htmlFor="register-confirm-password"
            className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold tracking-wide text-[#17212B]"
          >
            <Lock className="h-3.5 w-3.5 text-[#079FBE]" />
            <span>{isAr ? "تأكيد كلمة المرور" : "Confirm password"}</span>
          </label>
          <div className="relative">
            <input
              id="register-confirm-password"
              name="confirmPassword"
              type={showConfirmPassword ? "text" : "password"}
              autoComplete="new-password"
              required
              disabled={isBusy}
              value={confirmPassword}
              onChange={(e) => {
                setConfirmPassword(e.target.value);
                if (fieldErrors.confirmPassword)
                  setFieldErrors((p) => ({ ...p, confirmPassword: undefined }));
                if (errorMessage) setErrorMessage(null);
              }}
              aria-invalid={Boolean(fieldErrors.confirmPassword)}
              aria-describedby={fieldErrors.confirmPassword ? "register-confirm-error" : undefined}
              placeholder="••••••••"
              className="auth-input h-11 w-full rounded-xl border border-[#DCEBF0] bg-white px-3.5 pe-11 text-sm text-[#17212B] placeholder:text-[#8A9AA5] focus:border-[#079FBE] focus:outline-none focus:ring-2 focus:ring-[#079FBE]/20 disabled:opacity-60"
            />
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => setShowConfirmPassword((prev) => !prev)}
              disabled={isBusy}
              aria-pressed={showConfirmPassword}
              aria-label={
                showConfirmPassword
                  ? isAr
                    ? "إخفاء تأكيد كلمة المرور"
                    : "Hide confirm password"
                  : isAr
                    ? "إظهار تأكيد كلمة المرور"
                    : "Show confirm password"
              }
              className="absolute inset-y-0 end-0 flex items-center px-3.5 text-[#667783] transition-colors hover:text-[#079FBE] focus-visible:outline-none focus-visible:text-[#079FBE] cursor-pointer"
            >
              {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          {fieldErrors.confirmPassword ? (
            <p id="register-confirm-error" className="mt-1 text-xs text-destructive">
              {fieldErrors.confirmPassword}
            </p>
          ) : confirmPassword.length > 0 && password.length > 0 ? (
            <p
              className={`mt-1 text-[11px] transition-colors ${
                passwordsMatch ? "text-[#078AA8]" : "text-destructive"
              }`}
            >
              {passwordsMatch
                ? isAr
                  ? "كلمتا المرور متطابقتان"
                  : "Passwords match"
                : isAr
                  ? "كلمتا المرور غير متطابقتين بعد"
                  : "Passwords do not match yet"}
            </p>
          ) : null}
        </div>

        {/* Create Account Submit */}
        <button
          type="submit"
          disabled={isBusy}
          className="auth-btn-primary mt-2 flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#079FBE] px-4 text-sm font-bold text-white shadow-xs transition-colors hover:bg-[#067F9B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#079FBE]/50 disabled:cursor-not-allowed disabled:opacity-65 cursor-pointer"
        >
          {submitting === "register" ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>{isAr ? "جارٍ إنشاء حسابك..." : "Creating account..."}</span>
            </>
          ) : (
            <>
              <span>{isAr ? "إنشاء الحساب" : "Create account"}</span>
              <ArrowRight className="h-4 w-4 rtl:rotate-180" />
            </>
          )}
        </button>

        {/* OR Divider */}
        <div className="relative my-4 flex items-center justify-center">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-[#DCEBF0]" />
          </div>
          <span className="relative bg-white px-3 text-xs uppercase tracking-wider text-[#8A9AA5] font-medium">
            {isAr ? "أو" : "or"}
          </span>
        </div>

        {/* Continue as Guest Button */}
        <button
          type="button"
          disabled={isBusy}
          onClick={handleGuestLogin}
          className="flex h-11 w-full items-center justify-center gap-2.5 rounded-xl border border-[#A9DDE8] bg-[#F0FAFC] px-4 text-sm font-semibold text-[#078AA8] transition-colors hover:border-[#079FBE] hover:bg-[#E5F6FA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#079FBE]/40 disabled:opacity-60 cursor-pointer"
        >
          {submitting === "guest" ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin text-[#079FBE]" />
              <span>{isAr ? "جارٍ الدخول كضيف..." : "Entering guest mode..."}</span>
            </>
          ) : (
            <>
              <Compass className="h-4 w-4 text-[#079FBE]" />
              <span>{isAr ? "المتابعة كضيف" : "Continue as Guest"}</span>
              <Sparkles className="h-3.5 w-3.5 text-[#079FBE]" />
            </>
          )}
        </button>
      </form>
    </AuthShell>
  );
}
