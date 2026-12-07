export interface AnalysisRecord {
  summary?: string;
  definitions?: { term: string; definition: string; timestamp?: string }[];
  questionsAsked?: { question: string; answer?: string; timestamp?: string }[];
  actionItems?: {
    task?: string;
    item?: string;
    owner?: string;
    assignee?: string;
    deadline?: string;
    priority?: string;
  }[];
  emphasizedPoints?: string[];
  importantSentences?: (string | { quote: string; context?: string; timestamp?: string })[];
  reviewAreas?: string[];
  keyPoints?: string[];
  decisions?: string[];
  topics?: string[];
}

export interface KeywordItem {
  term: string;
  frequency: number;
  importance: number;
  context?: string;
  timestamp?: string;
  segmentIds?: string[];
}

export interface HighlightItem {
  quote: string;
  context?: string;
  speaker?: string;
  timestamp: string;
  category: string;
  priority: string;
}

export interface TranscriptSegmentItem {
  id: string;
  speaker: string;
  startTime: number;
  endTime: number;
  text: string;
  confidence?: number;
  language?: string;
  isPartial?: boolean;
  chunkIndex?: number;
  sequenceNumber?: number;
  chunkId?: string;
}

export interface Meeting {
  id: string;
  workspaceId: string;
  title: string;
  hostName: string;
  hostId: string;
  date: string;
  durationSeconds: number;
  participantsCount: number;
  status: "Completed" | "Processing" | "Queued" | "Failed";
  transcriptionStatus?: "Completed" | "Processing" | "Failed";
  transcriptStatus?: "live" | "final_verified";
  transcriptionProvider?: "n8n" | "assemblyai" | "gemini" | "whisper-local" | "live";
  asrModel?: string;
  languageConfig?: string;
  diarizationEnabled?: boolean;
  averageConfidence?: number;
  analysisStatus?: "Completed" | "Processing" | "Unavailable" | "Failed";
  analysisError?: string;
  analysisRetryable?: boolean;
  analyzedAt?: string;
  language?: string;
  transcriptLanguage?: "ar" | "en" | "mixed";
  recordingPath?: string;
  recordingFileName?: string;
  audioUrl?: string;
  downloadUrl?: string;
  summary?: string;
  executiveSummary?: string;
  detailedSummary?: string;
  keyPoints?: string[];
  decisions?: string[];
  topics?: string[];
  keywords?: KeywordItem[];
  highlights?: HighlightItem[];
  analysis?: AnalysisRecord;
  rawTranscript?: string;
  processedTranscript?: string;
  rawSegments?: TranscriptSegmentItem[];
  fullText?: string;
  segments: TranscriptSegmentItem[];
}

export interface Lecture {
  id: string;
  workspaceId: string;
  title: string;
  courseCode: string;
  instructorName: string;
  instructorId: string;
  date: string;
  durationSeconds: number;
  status: "Completed" | "Processing" | "Queued" | "Failed";
  transcriptionStatus?: "Completed" | "Processing" | "Failed";
  transcriptStatus?: "live" | "final_verified";
  transcriptionProvider?: "n8n" | "assemblyai" | "gemini" | "whisper-local" | "live";
  asrModel?: string;
  languageConfig?: string;
  diarizationEnabled?: boolean;
  averageConfidence?: number;
  analysisStatus?: "Completed" | "Processing" | "Unavailable" | "Failed";
  analysisError?: string;
  analysisRetryable?: boolean;
  analyzedAt?: string;
  language?: string;
  transcriptLanguage?: "ar" | "en" | "mixed";
  recordingPath?: string;
  recordingFileName?: string;
  audioUrl?: string;
  downloadUrl?: string;
  summary?: string;
  executiveSummary?: string;
  detailedSummary?: string;
  studyNotes?: string;
  keyConcepts?: { term: string; definition: string }[];
  examHighlights?: string[];
  topics?: string[];
  keywords?: KeywordItem[];
  highlights?: HighlightItem[];
  analysis?: AnalysisRecord;
  rawTranscript?: string;
  processedTranscript?: string;
  rawSegments?: TranscriptSegmentItem[];
  fullText?: string;
  segments: TranscriptSegmentItem[];
}

export interface ActionItem {
  id: string;
  meetingId?: string;
  lectureId?: string;
  title: string;
  ownerName?: string;
  dueDate?: string;
  priority: "high" | "medium" | "low";
  completed: boolean;
  createdAt: string;
}

export interface QuizQuestion {
  id: string;
  questionNumber?: number;
  question: string;
  type?: "multiple_choice" | "true_false" | "short_answer" | "fill_in_the_blank";
  schemaType?: "mcq" | "true_false";
  cognitiveLevel?: "direct" | "conceptual" | "comparison" | "application" | "analysis" | "deep";
  options: string[];
  correctOptionIndex: number;
  correctAnswer?: string | boolean;
  correctAnswerText?: string;
  acceptableAnswers?: string[];
  explanation: string;
  difficulty?: "easy" | "medium" | "hard";
  sectionRef?: string;
  timestampRef?: string;
  sourceReference?: string;
  sourceTranscriptSegment?: string;
  sourceSegmentIds?: string[];
  groundingVerified?: boolean;
}

export interface QuizAttempt {
  id: string;
  quizId: string;
  lectureId?: string;
  userId: string;
  scorePercent: number;
  correctCount: number;
  totalQuestions: number;
  answers: Record<string, string | number>;
  submittedAt: string;
}

export interface Quiz {
  id: string;
  lectureId?: string;
  meetingId?: string;
  title: string;
  courseCode?: string;
  language?: "ar" | "en";
  transcriptLanguage?: "ar" | "en" | "mixed";
  questions: QuizQuestion[];
  attemptsCount: number;
  lastScore?: number;
}

export interface Flashcard {
  id: string;
  deckId: string;
  deckTitle: string;
  lectureId?: string;
  meetingId?: string;
  front: string;
  back: string;
  sourceReference?: string;
  topic?: string;
  difficulty?: "easy" | "medium" | "hard";
  mastered: boolean;
  reviewCount: number;
}

export interface MindMapNode {
  id: string;
  label: string;
  description?: string;
  children?: MindMapNode[];
}

export interface MindMap {
  id: string;
  title: string;
  lectureId?: string;
  rootNode: MindMapNode;
}

export interface NotificationItem {
  id: string;
  userId: string;
  title: string;
  body: string;
  targetUrl: string;
  read: boolean;
  type: "summary" | "task" | "mention" | "quiz" | "alert";
  createdAt: string;
}

export interface CalendarEvent {
  id: string;
  title: string;
  date: string;
  time: string;
  kind: "meeting" | "lecture" | "task" | "deadline";
  referenceId?: string;
  attendeesCount?: number;
}

export interface DashboardMetrics {
  totalMeetings: number;
  totalLectures: number;
  totalAudioDurationSeconds?: number;
  totalAudioHours?: number;
  totalTranscripts?: number;
  totalSummaries?: number;
  totalQuizzes?: number;
  totalQuizAttempts?: number;
  completedTasks: number;
  pendingTasks: number;
  processingJobs: number;
  hoursSaved?: number;
  recentMeetings: Meeting[];
  recentLectures: Lecture[];
  tasks: ActionItem[];
}

export interface StageTelemetryItem {
  stage: string;
  status: "pending" | "running" | "completed" | "failed";
  startedAt?: string;
  endedAt?: string;
  durationMs?: number;
  detail?: string;
  error?: string;
}

export interface JobTimings {
  uploadMs?: number;
  validationMs?: number;
  n8nWebhookMs?: number;
  assemblyAiUploadMs?: number;
  transcriptionMs?: number;
  pollingWaitMs?: number;
  pollCount?: number;
  transcriptFetchMs?: number;
  webhookTriggered?: boolean;
  geminiAnalysisMs?: number;
  summaryMs?: number;
  keywordsMs?: number;
  tasksMs?: number;
  quizMs?: number;
  flashcardsMs?: number;
  databaseSaveMs?: number;
  firstResultMs?: number;
  totalMs?: number;
  transcriptCacheHit?: boolean;
  analysisCacheHit?: boolean;
  pipelineMode?: "direct" | "n8n" | "local" | "cache";
  audioHash?: string;
  transcriptHash?: string;
  analysisHash?: string;
  transcriptionProvider?: string;
  analysisProvider?: string;
}

export interface PipelinePerformanceJobEntry {
  jobId: string;
  correlationId?: string;
  recordingId: string;
  resourceType: "meeting" | "lecture";
  title: string;
  fileName: string;
  status: string;
  durationSeconds: number;
  transcriptId?: string;
  transcriptionProvider?: string;
  transcriptStatus?: "live" | "final_verified";
  asrModel?: string;
  languageConfig?: string;
  diarizationEnabled?: boolean;
  averageConfidence?: number;
  analysisProvider?: string;
  timings: JobTimings;
  createdAt: string;
  updatedAt: string;
}

export interface PipelinePerformanceReport {
  config: {
    pipelineMode: string;
    assemblyAiConfigured: boolean;
    assemblyAiSpeechModel: string;
    assemblyAiWebhookActive: boolean;
    n8nConfigured: boolean;
    geminiConfigured: boolean;
    localWhisperWorkers: number;
    localWhisperLongModel: string;
  };
  averages: {
    sampleCount: number;
    avgUploadMs: number;
    avgTranscriptionMs: number;
    avgAiAnalysisMs: number;
    avgDatabaseSaveMs: number;
    avgTotalMs: number;
    cacheHitRatePercent: number;
  };
  recentJobs: PipelinePerformanceJobEntry[];
}

export interface JobMilestones {
  uploadComplete?: boolean;
  audioValidated?: boolean;
  transcriptionStarted?: boolean;
  languageDetected?: boolean;
  transcriptionCompleted?: boolean;
  transcriptSaved?: boolean;
  analysisStarted?: boolean;
  summaryReady?: boolean;
  keywordsReady?: boolean;
  tasksReady?: boolean;
  quizReady?: boolean;
  flashcardsReady?: boolean;
  databaseSaved?: boolean;
  completed?: boolean;
}

export interface Job {
  id: string;
  correlationId?: string;
  status: string;
  canonicalStatus?:
    | "uploading"
    | "validating"
    | "transcribing"
    | "analyzing"
    | "saving"
    | "completed"
    | "failed"
    | "cancelled";
  progressPercent: number;
  progress?: number;
  stageProgress?: number;
  currentOperation?: string;
  currentOperationAr?: string;
  fileSizeBytes?: number;
  audioDurationSeconds?: number;
  detectedLanguage?: string;
  segmentsReceived?: number;
  wordsReceived?: number;
  transcriptAvailable?: boolean;
  transcriptCompleted?: boolean;
  analysisStarted?: boolean;
  elapsedSeconds?: number;
  lastUpdatedSecondsAgo?: number;
  estimatedRemainingSeconds?: number | null;
  delayed?: boolean;
  delayReason?: string | null;
  resourceType: string;
  resourceId: string;
  recordingId?: string;
  retryable?: boolean;
  failureCategory?: string;
  errorMessage?: string;
  error?: string | null;
  stage?: string;
  transcriptId?: string;
  transcriptionProvider?: string;
  transcriptStatus?: "live" | "final_verified";
  asrModel?: string;
  languageConfig?: string;
  diarizationEnabled?: boolean;
  averageConfidence?: number;
  analysisProvider?: string;
  partialSegmentsCount?: number;
  latestTextPreview?: string;
  latestSegments?: TranscriptSegmentItem[];
  timings?: JobTimings;
  milestones?: JobMilestones;
  stageLedger?: Record<string, StageTelemetryItem>;
  progressiveSummary?: string;
  progressiveKeywords?: string[];
  progressiveKeywordsCount?: number;
  progressiveTasks?: Array<{ title: string; ownerName?: string; dueDate?: string }>;
  progressiveTasksCount?: number;
  progressiveQuizCount?: number;
  progressiveFlashcardsCount?: number;
  fileName?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface ProviderSecretStatus {
  configured: boolean;
  source: "env" | "runtime" | "none";
  hint: string;
}

export interface SystemProvidersResponse {
  providers: {
    assemblyAi: ProviderSecretStatus;
    gemini: ProviderSecretStatus;
    n8nWebhookUrl: ProviderSecretStatus;
    n8nWebhookSecret: ProviderSecretStatus;
  };
  assemblyAiConfigured: boolean;
  geminiConfigured: boolean;
  n8nConfigured: boolean;
}

export interface AiEngineStatus {
  engine: string;
  model: string;
  state: "idle" | "loading" | "ready" | "error";
  cachedOnDisk: boolean;
  error?: string;
}

export interface AiStatusResponse {
  ready: boolean;
  warming?: boolean;
  asr: AiEngineStatus;
  llm: AiEngineStatus;
  cloudGemini: boolean;
}

export interface AiWarmupResponse {
  ok: boolean;
  started: boolean;
  ready: boolean;
  warming: boolean;
  asr: AiEngineStatus;
  llm: AiEngineStatus;
  cloudGemini: boolean;
}

export interface DashboardTrends {
  weekly: { day: string; meetings: number; lectures: number }[];
  meetingTrend: { m: string; value: number }[];
  lectureTrend?: { m: string; value: number }[];
}

export interface GroundedAnswer {
  answer: string;
  evidenceFound?: boolean;
  citations: { speaker: string; timestamp: string; quote: string }[];
  suggestedFollowUps?: string[];
  telemetry?: {
    ttftMs: number;
    totalMs: number;
    engine: string;
    model: string;
  };
}

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: "admin" | "member" | "student" | "instructor" | "guest" | string;
  authProvider?: "local" | "guest";
  emailVerified?: boolean;
  hasPassword?: boolean;
  isGuest?: boolean;
  avatarUrl?: string;
  bio?: string;
  jobTitle?: string;
  department?: string;
  organization?: string;
  initials: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface ProfileRecordingItem {
  id: string;
  title: string;
  type: "meeting" | "lecture";
  courseCode?: string;
  date: string;
  durationSeconds: number;
  status: string;
  audioAvailable: boolean;
  audioStatus: "ready" | "missing";
  transcriptionStatus: "completed" | "processing" | "failed" | "none";
  segmentsCount: number;
  aiStatus: "completed" | "processing" | "failed" | "queued";
  hasSummary: boolean;
  hasQuiz: boolean;
  quizCount: number;
  tasksCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface ProfileOverview {
  user: AuthUser;
  profileCompletion: {
    percent: number;
    completedCount: number;
    totalCount: number;
    missingFields: string[];
  };
  analytics: {
    totalMeetings: number;
    totalLectures: number;
    totalRecordings: number;
    totalAudioDurationSeconds: number;
    totalAudioHours: number;
    totalTranscriptions: number;
    totalTranscriptSegments: number;
    totalSummaries: number;
    totalQuizzes: number;
    totalQuizAttempts: number;
    averageQuizScore: number;
    totalFlashcards: number;
    masteredFlashcards: number;
    totalMindMaps: number;
    totalChatMessages: number;
    totalAiOutputs: number;
    completedJobs: number;
    pendingJobs: number;
    failedJobs: number;
    tasksGenerated: number;
    tasksCompleted: number;
    tasksPending: number;
    taskCompletionRate: number;
    studySessions: number;
    mostActiveDays: Array<{ day: string; count: number }>;
    mostUsedAiFeatures: Array<{ feature: string; key: string; count: number }>;
    milestones: Array<{
      id: string;
      title: string;
      description: string;
      unlocked: boolean;
      current: number;
      target: number;
    }>;
  };
  recordings: ProfileRecordingItem[];
  recentMeetings: Array<{
    id: string;
    title: string;
    date: string;
    durationSeconds: number;
    status: string;
    hasSummary: boolean;
    segmentsCount: number;
  }>;
  recentLectures: Array<{
    id: string;
    title: string;
    courseCode: string;
    date: string;
    durationSeconds: number;
    status: string;
    hasSummary: boolean;
    segmentsCount: number;
  }>;
  recentJobs: Array<{
    id: string;
    resourceId: string;
    resourceType: "meeting" | "lecture";
    fileName: string;
    status: string;
    progressPercent: number;
    errorMessage?: string;
    createdAt: string;
    updatedAt: string;
  }>;
  recentQuizAttempts: Array<{
    id: string;
    quizId: string;
    quizTitle: string;
    scorePercent: number;
    correctCount: number;
    totalQuestions: number;
    submittedAt: string;
  }>;
  sessions: Array<{
    id: string;
    isCurrent: boolean;
    isGuest: boolean;
    rememberMe: boolean;
    deviceLabel: string;
    createdAt: string;
    lastUsedAt: string;
    expiresAt: string;
  }>;
}

export interface AuthSessionResponse {
  token: string;
  expiresAt?: string;
  rememberMe?: boolean;
  user: AuthUser;
}

export interface AuthConfigResponse {
  emailPasswordEnabled: boolean;
  guestEnabled: boolean;
}

function sanitizeAsciiHeaderValue(value: string): string {
  // HTTP fetch headers only permit ISO-8859-1 / ASCII bytes; strip non-ASCII code points defensively
  let out = "";
  for (let i = 0; i < value.length; i++) {
    const code = value.charCodeAt(i);
    if (code >= 0x20 && code <= 0x7e) {
      out += value[i];
    }
  }
  return out.trim();
}

function createAsciiRequestId(): string {
  return `req_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

function resolveApiEndpoint(endpoint: string): string {
  if (/^https?:\/\//i.test(endpoint)) return endpoint;
  const rawBase =
    typeof import.meta !== "undefined" && import.meta.env?.VITE_API_URL
      ? String(import.meta.env.VITE_API_URL)
          .trim()
          .replace(/\/+$/, "")
      : "";
  if (!rawBase) return endpoint;

  // Guard: never let a dev localhost VITE_API_URL leak into a non-localhost production browser
  if (typeof window !== "undefined") {
    const pageHost = window.location.hostname;
    const isPageLocal = pageHost === "localhost" || pageHost === "127.0.0.1";
    const isBaseLocal = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/|$)/i.test(rawBase);
    if (!isPageLocal && isBaseLocal) {
      return endpoint;
    }
  }

  if (rawBase.endsWith("/api/v1") && endpoint.startsWith("/api/v1")) {
    return `${rawBase}${endpoint.slice("/api/v1".length)}`;
  }
  return `${rawBase}${endpoint.startsWith("/") ? endpoint : `/${endpoint}`}`;
}

class ApiClient {
  private refreshPromise: Promise<boolean> | null = null;

  private buildHeaders(
    extra?: HeadersInit,
    options?: { isFormData?: boolean; isBinary?: boolean },
  ): Record<string, string> {
    const headers: Record<string, string> = {
      Accept: "application/json",
      "X-Request-ID": createAsciiRequestId(),
    };

    if (!options?.isFormData && !options?.isBinary) {
      headers["Content-Type"] = "application/json";
    }

    try {
      const appLang =
        typeof window !== "undefined"
          ? (localStorage.getItem("meetmind-lang") || "en").toLowerCase()
          : "en";
      headers["X-App-Language"] = appLang === "ar" ? "ar" : "en";
    } catch {
      headers["X-App-Language"] = "en";
    }

    try {
      const token =
        typeof window !== "undefined"
          ? localStorage.getItem("meetmind_token") || sessionStorage.getItem("meetmind_token")
          : null;
      if (token) {
        const cleanToken = sanitizeAsciiHeaderValue(token);
        if (cleanToken) headers["Authorization"] = `Bearer ${cleanToken}`;
      }
    } catch {
      // ignore storage restrictions
    }

    if (extra) {
      const pairs =
        extra instanceof Headers
          ? Array.from(extra.entries())
          : Array.isArray(extra)
            ? extra
            : Object.entries(extra);
      for (const [key, val] of pairs) {
        if (options?.isFormData && key.toLowerCase() === "content-type") {
          continue;
        }
        const cleanKey = sanitizeAsciiHeaderValue(key);
        const cleanVal = sanitizeAsciiHeaderValue(String(val));
        if (cleanKey && cleanVal) {
          headers[cleanKey] = cleanVal;
        }
      }
    }

    return headers;
  }

  private async tryRefreshSession(): Promise<boolean> {
    if (this.refreshPromise) return this.refreshPromise;

    this.refreshPromise = (async () => {
      try {
        const res = await fetch(resolveApiEndpoint("/api/v1/auth/refresh"), {
          method: "POST",
          credentials: "include",
          headers: { Accept: "application/json", "Content-Type": "application/json" },
          body: JSON.stringify({}),
        });
        if (!res.ok) return false;
        const data = (await res.json()) as AuthSessionResponse;
        if (data?.token && typeof window !== "undefined") {
          try {
            const hadLocalToken = Boolean(localStorage.getItem("meetmind_token"));
            const useLocal =
              typeof data.rememberMe === "boolean"
                ? data.rememberMe && !data.user?.isGuest
                : hadLocalToken && !data.user?.isGuest;
            localStorage.removeItem("meetmind_token");
            sessionStorage.removeItem("meetmind_token");
            if (useLocal) {
              localStorage.setItem("meetmind_token", data.token);
            } else {
              sessionStorage.setItem("meetmind_token", data.token);
            }
          } catch {
            // ignore storage errors
          }
        }
        return Boolean(data?.token);
      } catch {
        return false;
      } finally {
        this.refreshPromise = null;
      }
    })();

    return this.refreshPromise;
  }

  private async request<T>(
    endpoint: string,
    options: RequestInit & {
      timeoutMs?: number;
      retries?: number;
      skipAuthRefresh?: boolean;
    } = {},
  ): Promise<T> {
    const isFormData = typeof FormData !== "undefined" && options.body instanceof FormData;
    const isBinary =
      (typeof Blob !== "undefined" && options.body instanceof Blob) ||
      options.body instanceof ArrayBuffer ||
      ArrayBuffer.isView(options.body);
    const timeoutMs = options.timeoutMs ?? 60000;
    const method = (options.method || "GET").toUpperCase();
    const maxRetries = options.retries ?? (method === "GET" ? 1 : 0);
    const resolvedUrl = resolveApiEndpoint(endpoint);
    const isAuthEndpoint = endpoint.startsWith("/api/v1/auth/");

    let lastError: Error | null = null;
    let refreshedOnce = false;

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      const controller = new AbortController();
      const timeoutHandle = setTimeout(() => controller.abort(), timeoutMs);

      try {
        const res = await fetch(resolvedUrl, {
          ...options,
          cache: options.cache ?? "no-store",
          credentials: "include",
          headers: this.buildHeaders(options.headers, { isFormData, isBinary }),
          signal: options.signal || controller.signal,
        });

        clearTimeout(timeoutHandle);

        if (!res.ok) {
          let msg = `HTTP error ${res.status}`;
          let code: string | undefined;
          try {
            const errorJson = await res.json();
            if (errorJson?.error) msg = errorJson.error;
            else if (errorJson?.detail) msg = errorJson.detail;
            if (errorJson?.code) code = String(errorJson.code);
          } catch {
            // ignore parse errors
          }

          if (res.status === 401 && !isAuthEndpoint && !options.skipAuthRefresh) {
            if (!refreshedOnce && code !== "SESSION_REVOKED") {
              refreshedOnce = true;
              const renewed = await this.tryRefreshSession();
              if (renewed) {
                attempt--;
                continue;
              }
            }
            if (typeof window !== "undefined") {
              window.dispatchEvent(
                new CustomEvent("meetmind:session-expired", {
                  detail: { message: msg, code },
                }),
              );
            }
          }

          const err = new Error(msg) as Error & { status?: number; code?: string };
          err.status = res.status;
          err.code = code;
          // Do not retry 4xx client/auth errors
          if (res.status >= 400 && res.status < 500) {
            throw err;
          }
          throw err;
        }

        return (await res.json()) as Promise<T>;
      } catch (err) {
        clearTimeout(timeoutHandle);
        const typedErr = err as Error & { status?: number };
        lastError = typedErr instanceof Error ? typedErr : new Error("Network request failed");
        if (typedErr?.status && typedErr.status >= 400 && typedErr.status < 500) {
          throw lastError;
        }
        if (attempt < maxRetries) {
          await new Promise((r) => setTimeout(r, 350 * (attempt + 1)));
          continue;
        }
      }
    }

    throw lastError || new Error("Request failed");
  }

  // Authentication
  async getAuthConfig(): Promise<AuthConfigResponse> {
    return this.request<AuthConfigResponse>("/api/v1/auth/config", {
      retries: 0,
      skipAuthRefresh: true,
    });
  }

  async authMe(): Promise<AuthUser> {
    return this.request<AuthUser>("/api/v1/auth/me", {
      retries: 0,
      skipAuthRefresh: true,
    });
  }

  async authLogin(payload: {
    email: string;
    password: string;
    rememberMe?: boolean;
  }): Promise<AuthSessionResponse> {
    return this.request<AuthSessionResponse>("/api/v1/auth/login", {
      method: "POST",
      body: JSON.stringify(payload),
      retries: 0,
      skipAuthRefresh: true,
    });
  }

  async authRegister(payload: {
    name: string;
    email: string;
    password: string;
    confirmPassword?: string;
    department?: string;
  }): Promise<AuthSessionResponse> {
    return this.request<AuthSessionResponse>("/api/v1/auth/register", {
      method: "POST",
      body: JSON.stringify(payload),
      retries: 0,
      skipAuthRefresh: true,
    });
  }

  async authGuest(): Promise<AuthSessionResponse> {
    return this.request<AuthSessionResponse>("/api/v1/auth/guest", {
      method: "POST",
      body: JSON.stringify({}),
      retries: 0,
      skipAuthRefresh: true,
    });
  }

  async authRefresh(): Promise<AuthSessionResponse> {
    return this.request<AuthSessionResponse>("/api/v1/auth/refresh", {
      method: "POST",
      body: JSON.stringify({}),
      retries: 0,
      skipAuthRefresh: true,
    });
  }

  async authLogout(): Promise<{ success: boolean }> {
    return this.request<{ success: boolean }>("/api/v1/auth/logout", {
      method: "POST",
      body: JSON.stringify({}),
      retries: 0,
      skipAuthRefresh: true,
    });
  }

  // Profile, Avatar, Sessions & Personal Data Export
  async getProfile(): Promise<ProfileOverview> {
    return this.request<ProfileOverview>("/api/v1/profile", { retries: 0 });
  }

  async updateProfile(payload: {
    name?: string;
    bio?: string;
    jobTitle?: string;
    department?: string;
    organization?: string;
  }): Promise<{ success: boolean; user: AuthUser; profile: ProfileOverview }> {
    return this.request<{ success: boolean; user: AuthUser; profile: ProfileOverview }>(
      "/api/v1/profile",
      {
        method: "PUT",
        body: JSON.stringify(payload),
        retries: 0,
      },
    );
  }

  async uploadProfileAvatar(
    file: File,
  ): Promise<{ success: boolean; avatarUrl: string; user: AuthUser }> {
    const formData = new FormData();
    formData.append("avatar", file);
    return this.request<{ success: boolean; avatarUrl: string; user: AuthUser }>(
      "/api/v1/profile/avatar",
      {
        method: "POST",
        body: formData,
        retries: 0,
        timeoutMs: 60000,
      },
    );
  }

  async removeProfileAvatar(): Promise<{ success: boolean; user: AuthUser }> {
    return this.request<{ success: boolean; user: AuthUser }>("/api/v1/profile/avatar", {
      method: "DELETE",
      retries: 0,
    });
  }

  async fetchAuthenticatedImageBlob(url: string, signal?: AbortSignal): Promise<Blob> {
    const resolvedUrl = resolveApiEndpoint(url);
    const res = await fetch(resolvedUrl, {
      method: "GET",
      credentials: "include",
      headers: this.buildHeaders({ Accept: "image/*" }, { isFormData: true }),
      signal,
    });
    if (!res.ok) {
      throw new Error(`Image request failed (${res.status})`);
    }
    return res.blob();
  }

  async changePassword(payload: {
    currentPassword?: string;
    newPassword: string;
    confirmPassword: string;
  }): Promise<{ success: boolean; message: string }> {
    return this.request<{ success: boolean; message: string }>("/api/v1/profile/password", {
      method: "POST",
      body: JSON.stringify(payload),
      retries: 0,
    });
  }

  async revokeSession(sessionId: string): Promise<{ success: boolean }> {
    return this.request<{ success: boolean }>(
      `/api/v1/profile/sessions/${encodeURIComponent(sessionId)}`,
      {
        method: "DELETE",
        retries: 0,
      },
    );
  }

  async revokeOtherSessions(): Promise<{ success: boolean; revokedCount: number }> {
    return this.request<{ success: boolean; revokedCount: number }>(
      "/api/v1/profile/sessions/revoke-others",
      {
        method: "POST",
        body: JSON.stringify({}),
        retries: 0,
      },
    );
  }

  async exportMyData(): Promise<Record<string, unknown>> {
    return this.request<Record<string, unknown>>("/api/v1/profile/export", {
      retries: 0,
    });
  }

  // Dashboard
  async getDashboardMetrics(): Promise<DashboardMetrics> {
    return this.request<DashboardMetrics>("/api/v1/dashboard/metrics");
  }

  async getDashboardTrends(): Promise<DashboardTrends> {
    return this.request<DashboardTrends>("/api/v1/dashboard/trends");
  }

  async getDashboardActivity(): Promise<
    { id: string; who: string; what: string; where: string; when: string }[]
  > {
    return this.request("/api/v1/dashboard/activity");
  }

  // Meetings
  async getMeetings(): Promise<Meeting[]> {
    return this.request<Meeting[]>("/api/v1/meetings");
  }

  async getMeeting(id: string): Promise<Meeting> {
    return this.request<Meeting>(`/api/v1/meetings/${id}`);
  }

  async createMeeting(data: {
    title: string;
    hostName?: string;
    date?: string;
    durationMinutes?: number;
    participantsCount?: number;
  }): Promise<Meeting> {
    return this.request<Meeting>("/api/v1/meetings", {
      method: "POST",
      body: JSON.stringify(data),
    });
  }

  async deleteMeeting(id: string): Promise<{ success: boolean; id: string }> {
    return this.request<{ success: boolean; id: string }>(`/api/v1/meetings/${id}`, {
      method: "DELETE",
    });
  }

  async deleteAllMeetings(): Promise<{ success: boolean; count: number }> {
    return this.request<{ success: boolean; count: number }>("/api/v1/meetings/all", {
      method: "DELETE",
    });
  }

  // Lectures
  async getLectures(): Promise<Lecture[]> {
    return this.request<Lecture[]>("/api/v1/lectures");
  }

  async getLecture(id: string): Promise<Lecture> {
    return this.request<Lecture>(`/api/v1/lectures/${id}`);
  }

  async createLecture(data: {
    title: string;
    courseCode: string;
    instructorName?: string;
    date?: string;
    durationMinutes?: number;
  }): Promise<Lecture> {
    return this.request<Lecture>("/api/v1/lectures", {
      method: "POST",
      body: JSON.stringify(data),
    });
  }

  async deleteLecture(id: string): Promise<{ success: boolean; id: string }> {
    return this.request<{ success: boolean; id: string }>(`/api/v1/lectures/${id}`, {
      method: "DELETE",
    });
  }

  async deleteAllLectures(): Promise<{ success: boolean; count: number }> {
    return this.request<{ success: boolean; count: number }>("/api/v1/lectures/all", {
      method: "DELETE",
    });
  }

  // Upload recording with real-time XHR upload progress (bytes/total) and deduplication
  async uploadRecording(
    formData: FormData,
    optionsOrIdemKey?:
      | string
      | {
          idempotencyKey?: string;
          onProgress?: (percent: number, loaded: number, total: number) => void;
        },
  ): Promise<{
    message: string;
    jobId: string;
    resourceId: string;
    resourceType: string;
    deduplicated?: boolean;
  }> {
    const opts =
      typeof optionsOrIdemKey === "string"
        ? { idempotencyKey: optionsOrIdemKey }
        : optionsOrIdemKey || {};

    const idempotencyKey = opts.idempotencyKey;
    const onProgress = opts.onProgress;

    const extraHeaders: Record<string, string> = {};
    if (idempotencyKey) {
      const safeKey = sanitizeAsciiHeaderValue(idempotencyKey);
      if (safeKey) extraHeaders["Idempotency-Key"] = safeKey;
    }

    if (typeof XMLHttpRequest !== "undefined" && onProgress) {
      return new Promise((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        const resolvedUrl = resolveApiEndpoint("/api/v1/recordings/upload");

        xhr.open("POST", resolvedUrl, true);
        xhr.withCredentials = true;

        const builtHeaders = this.buildHeaders(extraHeaders, { isFormData: true });
        for (const [k, v] of Object.entries(builtHeaders)) {
          xhr.setRequestHeader(k, v);
        }

        xhr.upload.onprogress = (e) => {
          if (e.lengthComputable && e.total > 0) {
            const pct = Math.round((e.loaded / e.total) * 100);
            onProgress(pct, e.loaded, e.total);
          }
        };

        xhr.onload = () => {
          try {
            const data = JSON.parse(xhr.responseText);
            if (xhr.status >= 200 && xhr.status < 300) {
              resolve(data);
            } else {
              reject(new Error(data.error || `Upload failed with status ${xhr.status}`));
            }
          } catch {
            reject(new Error(`Upload failed with status ${xhr.status}`));
          }
        };

        xhr.onerror = () => reject(new Error("Network error during audio upload."));
        xhr.ontimeout = () => reject(new Error("Upload timed out. Please retry."));
        xhr.timeout = 300000;

        xhr.send(formData);
      });
    }

    return this.request("/api/v1/recordings/upload", {
      method: "POST",
      headers: extraHeaders,
      body: formData,
      timeoutMs: 300000,
    });
  }

  async initChunkedUpload(
    payload: {
      type: "meeting" | "lecture";
      title: string;
      courseCode?: string;
      language?: string;
      fileName: string;
      fileSize: number;
      idempotencyKey?: string;
      appLanguage?: "en" | "ar";
    },
    idempotencyKey?: string,
  ): Promise<{
    uploadId?: string;
    sessionToken?: string;
    storageProvider?: string;
    durableStorage?: boolean;
    recommendedConcurrency?: number;
    expiresAt?: string;
    deduplicated?: boolean;
    jobId?: string;
    resourceId?: string;
    resourceType?: string;
  }> {
    const extraHeaders: Record<string, string> = {};
    if (idempotencyKey) {
      const safeKey = sanitizeAsciiHeaderValue(idempotencyKey);
      if (safeKey) extraHeaders["Idempotency-Key"] = safeKey;
    }
    return this.request("/api/v1/recordings/upload/init", {
      method: "POST",
      headers: extraHeaders,
      body: JSON.stringify(payload),
      timeoutMs: 30000,
    });
  }

  async uploadChunk(
    uploadId: string,
    index: number,
    chunk: Blob,
    onChunkProgress?: (loadedBytes: number) => void,
    sessionToken?: string,
  ): Promise<{ uploadId: string; receivedBytes: number; expectedSize: number }> {
    const endpoint = `/api/v1/recordings/upload/chunk?uploadId=${encodeURIComponent(uploadId)}&index=${index}`;
    const extraHeaders: Record<string, string> = { "Content-Type": "application/octet-stream" };
    if (sessionToken) {
      extraHeaders["X-Upload-Session-Token"] = sessionToken;
    }
    if (typeof XMLHttpRequest !== "undefined" && onChunkProgress) {
      return new Promise((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open("POST", resolveApiEndpoint(endpoint), true);
        xhr.withCredentials = true;
        const headers = this.buildHeaders(extraHeaders, { isFormData: true });
        for (const [k, v] of Object.entries(headers)) {
          xhr.setRequestHeader(k, v);
        }
        xhr.upload.onprogress = (e) => {
          if (e.lengthComputable) onChunkProgress(e.loaded);
        };
        xhr.onload = () => {
          try {
            const data = JSON.parse(xhr.responseText);
            if (xhr.status >= 200 && xhr.status < 300) {
              onChunkProgress(chunk.size);
              resolve(data);
            } else {
              reject(new Error(data.error || `Chunk upload failed (${xhr.status})`));
            }
          } catch {
            reject(new Error(`Chunk upload failed (${xhr.status})`));
          }
        };
        xhr.onerror = () => reject(new Error("Network error during chunk upload."));
        xhr.ontimeout = () => reject(new Error("Chunk upload timed out."));
        xhr.timeout = 120000;
        xhr.send(chunk);
      });
    }

    return this.request(endpoint, {
      method: "POST",
      headers: extraHeaders,
      body: chunk,
      timeoutMs: 120000,
    });
  }

  async getPipelinePerformance(): Promise<PipelinePerformanceReport> {
    return this.request<PipelinePerformanceReport>("/api/v1/system/performance", { retries: 0 });
  }

  async completeChunkedUpload(
    uploadId: string,
    sessionToken?: string,
  ): Promise<{
    message: string;
    jobId: string;
    resourceId: string;
    resourceType: string;
    durationSeconds?: number;
    repaired?: boolean;
    deduplicated?: boolean;
  }> {
    const extraHeaders: Record<string, string> = {};
    if (sessionToken) {
      extraHeaders["X-Upload-Session-Token"] = sessionToken;
    }
    return this.request("/api/v1/recordings/upload/complete", {
      method: "POST",
      headers: extraHeaders,
      body: JSON.stringify({ uploadId, ...(sessionToken ? { sessionToken } : {}) }),
      timeoutMs: 180000,
    });
  }

  async getRecordingAudioAccess(id: string): Promise<{
    available: boolean;
    resourceId: string;
    audioUrl?: string;
    downloadUrl?: string;
    mimeType?: string;
    sizeBytes?: number;
    fileName?: string;
    storageProvider?: string;
    error?: string;
  }> {
    return this.request(`/api/v1/recordings/${encodeURIComponent(id)}/audio-access`, {
      retries: 1,
      timeoutMs: 15000,
    });
  }

  async deleteAllRecordings(): Promise<{ success: boolean; deletedCount: number }> {
    return this.request<{ success: boolean; deletedCount: number }>("/api/v1/recordings/all", {
      method: "DELETE",
    });
  }

  async reprocessRecording(
    id: string,
    language?: string,
  ): Promise<{ success: boolean; jobId: string; resourceId: string; status: string }> {
    return this.request(`/api/v1/recordings/${id}/reprocess`, {
      method: "POST",
      ...(language ? { body: JSON.stringify({ language }) } : {}),
    });
  }

  // Jobs & Real-Time Recording Processing Status (SSE + Short Polling)
  async getJob(id: string): Promise<Job> {
    return this.request(`/api/v1/jobs/${encodeURIComponent(id)}`, { retries: 0 });
  }

  async getRecordingStatus(recordingOrJobId: string): Promise<Job> {
    return this.request(`/api/v1/recordings/${encodeURIComponent(recordingOrJobId)}/status`, {
      retries: 0,
    });
  }

  streamRecordingStatus(
    recordingOrJobId: string,
    callbacks: {
      onUpdate: (status: Job) => void;
      onError?: (err: Error) => void;
    },
  ): () => void {
    const controller = new AbortController();
    const endpoint = resolveApiEndpoint(
      `/api/v1/recordings/${encodeURIComponent(recordingOrJobId)}/stream`,
    );

    void (async () => {
      try {
        let res = await fetch(endpoint, {
          method: "GET",
          credentials: "include",
          headers: this.buildHeaders({ Accept: "text/event-stream" }, { isFormData: true }),
          signal: controller.signal,
        });
        if (res.status === 401) {
          const renewed = await this.tryRefreshSession();
          if (renewed) {
            res = await fetch(endpoint, {
              method: "GET",
              credentials: "include",
              headers: this.buildHeaders({ Accept: "text/event-stream" }, { isFormData: true }),
              signal: controller.signal,
            });
          }
        }
        if (!res.ok || !res.body) {
          throw new Error(`Status stream unavailable (${res.status})`);
        }

        const reader = res.body.getReader();
        const decoder = new TextDecoder("utf-8");
        let buffer = "";

        while (!controller.signal.aborted) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const blocks = buffer.split("\n\n");
          buffer = blocks.pop() || "";
          for (const block of blocks) {
            const lines = block.split(/\r?\n/);
            for (const line of lines) {
              if (line.startsWith("data:")) {
                const raw = line.slice(5).trim();
                if (!raw) continue;
                try {
                  const parsed = JSON.parse(raw) as Job;
                  if (parsed && (parsed.id || parsed.recordingId || parsed.resourceId)) {
                    callbacks.onUpdate(parsed);
                  }
                } catch {
                  // ignore non-JSON frames
                }
              }
            }
          }
        }
      } catch (err) {
        if (!controller.signal.aborted) {
          callbacks.onError?.(err instanceof Error ? err : new Error(String(err)));
        }
      }
    })();

    return () => {
      controller.abort();
    };
  }

  async getJobs(): Promise<Job[]> {
    return this.request<Job[]>("/api/v1/jobs");
  }

  async cancelJob(id: string): Promise<{ success: boolean; job: Job }> {
    return this.request<{ success: boolean; job: Job }>(`/api/v1/jobs/${id}/cancel`, {
      method: "POST",
    });
  }

  async getSystemProviders(): Promise<SystemProvidersResponse> {
    return this.request<SystemProvidersResponse>("/api/v1/system/providers", { retries: 0 });
  }

  async updateSystemProviders(
    payload: Partial<{
      assemblyAiApiKey: string | null;
      geminiApiKey: string | null;
      n8nWebhookUrl: string | null;
      n8nWebhookSecret: string | null;
    }>,
  ): Promise<SystemProvidersResponse & { success: boolean }> {
    return this.request<SystemProvidersResponse & { success: boolean }>(
      "/api/v1/system/providers",
      {
        method: "POST",
        body: JSON.stringify(payload),
        retries: 0,
      },
    );
  }

  // Transcripts
  async getTranscript(id: string): Promise<{
    id: string;
    title: string;
    type: string;
    transcriptStatus?: "live" | "final_verified";
    transcriptionProvider?: string;
    asrModel?: string;
    languageConfig?: string;
    diarizationEnabled?: boolean;
    averageConfidence?: number;
    rawTranscript?: string;
    processedTranscript?: string;
    rawSegments?: TranscriptSegmentItem[];
    segments: TranscriptSegmentItem[];
    keywords?: KeywordItem[];
    highlights?: HighlightItem[];
  }> {
    return this.request(`/api/v1/transcripts/${id}`);
  }

  async updateTranscript(
    id: string,
    segments: TranscriptSegmentItem[],
  ): Promise<{ success: boolean }> {
    return this.request(`/api/v1/transcripts/${id}`, {
      method: "PUT",
      body: JSON.stringify({ segments }),
    });
  }

  async renameSpeaker(
    id: string,
    speakerMap: Record<string, string>,
  ): Promise<{ success: boolean; updatedSegments: number; segments: TranscriptSegmentItem[] }> {
    return this.request(`/api/v1/transcripts/${id}/speakers`, {
      method: "PUT",
      body: JSON.stringify({ speakerMap }),
    });
  }

  getTranscriptExportUrl(id: string, format: "html" | "txt" = "html"): string {
    return `/api/v1/transcripts/${encodeURIComponent(id)}/export?format=${encodeURIComponent(format)}`;
  }

  async exportTranscriptHtml(id: string): Promise<string> {
    const res = await fetch(this.getTranscriptExportUrl(id, "html"), {
      headers: this.buildHeaders({ Accept: "text/html" }, { isFormData: true }),
    });
    if (!res.ok) throw new Error("Failed to render export");
    return res.text();
  }

  async getSyncStatus(): Promise<{ type: string; id?: string; timestamp: number }> {
    return this.request("/api/v1/sync/status");
  }

  async sendLiveChunk(data: {
    recordingId: string | null;
    sessionId?: string | null;
    chunkId?: string;
    sequenceNumber?: number;
    audioBase64: string;
    mimeType: string;
    chunkIndex: number;
    startTime: number;
    endTime: number;
    duration?: number;
    speaker: string;
    language: string;
    isMeeting?: boolean;
    interimText?: string;
    recentContext?: string;
  }): Promise<{
    success: boolean;
    duplicate?: boolean;
    chunkId?: string;
    sequenceNumber?: number;
    chunkIndex: number;
    segmentId?: string;
    startTime: number;
    endTime: number;
    speaker: string;
    arabicText?: string;
    text?: string;
    isSilence?: boolean;
    detectedLanguage?: string;
    isFinal?: boolean;
    savedToDb?: boolean;
    error?: string;
    retryable?: boolean;
  }> {
    return this.request("/api/v1/transcripts/live-chunk", {
      method: "POST",
      body: JSON.stringify(data),
      timeoutMs: 22000,
      retries: 0,
    });
  }

  // Live Recording Session & Real-Time Autosave
  async startRecordingSession(data: {
    type: "meeting" | "lecture";
    title: string;
    courseCode?: string;
    speakerName?: string;
    language?: string;
  }): Promise<{
    success: boolean;
    recordingId: string;
    resourceId: string;
    type: string;
    title: string;
    language?: string;
    status?: string;
  }> {
    return this.request("/api/v1/recordings/session/start", {
      method: "POST",
      body: JSON.stringify(data),
      retries: 0,
    });
  }

  async getActiveRecordingSession(): Promise<{
    success: boolean;
    session: {
      id: string;
      recordingId: string;
      type: "meeting" | "lecture";
      title: string;
      courseCode?: string;
      speakerName?: string;
      language?: string;
      status: "Recording" | "Paused" | "Interrupted" | "Recovering";
      startedAt: string;
      updatedAt: string;
      segmentsCount: number;
      lastSequenceNumber?: number;
      receivedChunkIds?: string[];
      durationSeconds: number;
      segments: TranscriptSegmentItem[];
    } | null;
  }> {
    return this.request("/api/v1/recordings/session/active", {
      retries: 0,
    });
  }

  async updateRecordingSessionStatus(
    recordingId: string,
    status: "Recording" | "Paused" | "Interrupted" | "Recovering",
    durationSeconds?: number,
  ): Promise<{ success: boolean; recordingId: string; status: string }> {
    return this.request(`/api/v1/recordings/session/${encodeURIComponent(recordingId)}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status, durationSeconds }),
      retries: 0,
    });
  }

  async appendTranscriptSegment(data: {
    recordingId: string;
    segment: {
      id?: string;
      speaker: string;
      startTime: number;
      endTime: number;
      text: string;
      isFinal?: boolean;
      sequenceNumber?: number;
      chunkId?: string;
    };
  }): Promise<{ success: boolean; recordingId: string; totalSegments: number; saved: boolean }> {
    return this.request("/api/v1/transcripts/session/append-segment", {
      method: "POST",
      body: JSON.stringify(data),
      retries: 0,
    });
  }

  async getRecordingSessionTranscript(recordingId: string): Promise<{
    success: boolean;
    recordingId: string;
    type?: "meeting" | "lecture";
    title: string;
    courseCode?: string;
    language?: string;
    status: string;
    resourceStatus?: string;
    transcriptionStatus?: "Completed" | "Processing" | "Failed";
    transcriptStatus?: "live" | "final_verified";
    transcriptionProvider?: string;
    asrModel?: string;
    languageConfig?: string;
    diarizationEnabled?: boolean;
    averageConfidence?: number;
    rawTranscript?: string;
    processedTranscript?: string;
    rawSegments?: Meeting["segments"];
    segments: Meeting["segments"];
    fullText: string;
    durationSeconds: number;
    lastSequenceNumber?: number;
    receivedChunkIds?: string[];
  }> {
    return this.request(`/api/v1/transcripts/session/${encodeURIComponent(recordingId)}`);
  }

  async finalizeLiveSession(data: {
    recordingId?: string;
    type: "meeting" | "lecture";
    title: string;
    courseCode?: string;
    language?: string;
    segments?: TranscriptSegmentItem[];
    durationSeconds: number;
    audioBase64?: string;
    audioBlob?: Blob | null;
    audioFileName?: string;
    hadLiveGaps?: boolean;
  }): Promise<{
    success: boolean;
    resourceId: string;
    jobId?: string;
    segmentsCount: number;
    segments?: TranscriptSegmentItem[];
    hasAudio: boolean;
    status: string;
    transcriptionStatus?: string;
    analysisStatus?: string;
    analysisError?: string;
    analysisRetryable?: boolean;
    error?: string;
    pipeline?: {
      keywordsCount: number;
      highlightsCount: number;
      decisionsCount: number;
      tasksCount: number;
      quizQuestionsCount: number;
      flashcardsCount: number;
      hasMindMap: boolean;
    };
  }> {
    if (data.audioBlob && data.audioBlob.size > 44) {
      const formData = new FormData();
      if (data.recordingId) formData.append("recordingId", data.recordingId);
      formData.append("type", data.type);
      formData.append("title", data.title);
      if (data.courseCode) formData.append("courseCode", data.courseCode);
      if (data.language) formData.append("language", data.language);
      formData.append("durationSeconds", String(Math.max(1, Math.round(data.durationSeconds))));
      formData.append("hadLiveGaps", data.hadLiveGaps ? "true" : "false");
      formData.append("segments", JSON.stringify(data.segments || []));
      formData.append("audioMimeType", data.audioBlob.type || "audio/wav");
      const ext = (data.audioBlob.type || "").includes("wav") ? "wav" : "webm";
      formData.append(
        "audioFile",
        data.audioBlob,
        data.audioFileName || `live_${data.recordingId || Date.now()}.${ext}`,
      );
      return this.request("/api/v1/transcripts/live-session/finalize", {
        method: "POST",
        body: formData,
        timeoutMs: 180000,
        retries: 0,
      });
    }

    return this.request("/api/v1/transcripts/live-session/finalize", {
      method: "POST",
      body: JSON.stringify(data),
      timeoutMs: 180000,
      retries: 0,
    });
  }

  // AI Engine Status & Proactive Warmup
  async getAiStatus(): Promise<AiStatusResponse> {
    return this.request<AiStatusResponse>("/api/v1/ai/status", {
      retries: 0,
      skipAuthRefresh: true,
      timeoutMs: 10000,
    });
  }

  async warmupAi(target: "all" | "asr" | "llm" = "all"): Promise<AiWarmupResponse> {
    return this.request<AiWarmupResponse>("/api/v1/ai/warmup", {
      method: "POST",
      body: JSON.stringify({ target }),
      retries: 0,
      skipAuthRefresh: true,
      timeoutMs: 10000,
    });
  }

  // AI & Q&A
  async chat(
    question: string,
    resourceId?: string,
    history?: Array<{ role: "user" | "model"; text: string }>,
    scope?: "general" | "all-recordings" | "recording",
  ): Promise<GroundedAnswer> {
    return this.request<GroundedAnswer>("/api/v1/ai/chat", {
      method: "POST",
      body: JSON.stringify({ question, resourceId, scope, history }),
      timeoutMs: 90000,
    });
  }

  async askQuestion(
    question: string,
    resourceId?: string,
    history?: Array<{ role: "user" | "model"; text: string }>,
    scope?: "general" | "all-recordings" | "recording",
  ): Promise<GroundedAnswer> {
    return this.chat(question, resourceId, history, scope);
  }

  async askQuestionStream(
    params: {
      question: string;
      resourceId?: string;
      scope?: "general" | "all-recordings" | "recording";
      history?: Array<{ role: "user" | "model"; text: string }>;
    },
    callbacks: {
      onMeta?: (meta: {
        engine: string;
        model: string;
        citations: { speaker: string; timestamp: string; quote: string }[];
        evidenceFound: boolean;
      }) => void;
      onToken: (token: string) => void;
      onDone?: (done: GroundedAnswer & { aborted?: boolean }) => void;
    },
    signal?: AbortSignal,
  ): Promise<GroundedAnswer & { aborted?: boolean }> {
    const resolvedUrl = resolveApiEndpoint("/api/v1/ai/chat/stream");
    const fetchStream = () =>
      fetch(resolvedUrl, {
        method: "POST",
        credentials: "include",
        headers: this.buildHeaders({ Accept: "text/event-stream" }),
        body: JSON.stringify(params),
        signal,
      });

    let res = await fetchStream();
    if (res.status === 401) {
      const renewed = await this.tryRefreshSession();
      if (renewed) {
        res = await fetchStream();
      }
    }

    if (!res.ok) {
      let msg = `HTTP error ${res.status}`;
      try {
        const errJson = await res.json();
        if (errJson?.error) msg = String(errJson.error);
      } catch {
        // fallback to status message
      }
      throw new Error(msg);
    }

    if (!res.body) {
      throw new Error("Streaming response body is unavailable.");
    }

    const reader = res.body.getReader();
    const decoder = new TextDecoder("utf-8");
    let buffer = "";
    let accumulated = "";
    let finalDone: (GroundedAnswer & { aborted?: boolean }) | null = null;
    let latestCitations: { speaker: string; timestamp: string; quote: string }[] = [];
    let latestEvidence = true;

    let pendingPacketTokens = "";
    const flushPacketTokens = () => {
      if (pendingPacketTokens) {
        const chunk = pendingPacketTokens;
        pendingPacketTokens = "";
        callbacks.onToken(chunk);
      }
    };

    const processEventBlock = (block: string) => {
      const lines = block.split(/\r?\n/);
      let eventType = "message";
      const dataLines: string[] = [];
      for (const line of lines) {
        if (line.startsWith("event:")) {
          eventType = line.slice(6).trim();
        } else if (line.startsWith("data:")) {
          dataLines.push(line.slice(5).trim());
        }
      }
      if (dataLines.length === 0) return;
      const rawData = dataLines.join("\n");
      let parsed: Record<string, unknown>;
      try {
        parsed = JSON.parse(rawData) as Record<string, unknown>;
      } catch {
        return;
      }

      if (eventType === "meta") {
        const cits = Array.isArray(parsed.citations)
          ? (parsed.citations as { speaker: string; timestamp: string; quote: string }[])
          : [];
        latestCitations = cits;
        latestEvidence = Boolean(parsed.evidenceFound);
        callbacks.onMeta?.({
          engine: String(parsed.engine || "ai"),
          model: String(parsed.model || ""),
          citations: cits,
          evidenceFound: latestEvidence,
        });
      } else if (eventType === "token") {
        const tok = typeof parsed.token === "string" ? parsed.token : "";
        if (tok) {
          accumulated += tok;
          pendingPacketTokens += tok;
        }
      } else if (eventType === "done") {
        flushPacketTokens();
        finalDone = {
          answer: typeof parsed.answer === "string" ? parsed.answer : accumulated,
          evidenceFound:
            typeof parsed.evidenceFound === "boolean" ? parsed.evidenceFound : latestEvidence,
          citations: Array.isArray(parsed.citations)
            ? (parsed.citations as { speaker: string; timestamp: string; quote: string }[])
            : latestCitations,
          suggestedFollowUps: Array.isArray(parsed.suggestedFollowUps)
            ? (parsed.suggestedFollowUps as string[])
            : undefined,
          telemetry:
            parsed.telemetry && typeof parsed.telemetry === "object"
              ? (parsed.telemetry as GroundedAnswer["telemetry"])
              : undefined,
          aborted: Boolean(parsed.aborted),
        };
        callbacks.onDone?.(finalDone);
      } else if (eventType === "error") {
        flushPacketTokens();
        throw new Error(String(parsed.error || "AI streaming error."));
      }
    };

    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const parts = buffer.split("\n\n");
        buffer = parts.pop() || "";
        for (const part of parts) {
          if (part.trim()) processEventBlock(part);
        }
        flushPacketTokens();
      }
      if (buffer.trim()) {
        processEventBlock(buffer);
        flushPacketTokens();
      }
    } finally {
      reader.releaseLock();
    }

    if (finalDone) return finalDone;
    const fallbackResult: GroundedAnswer & { aborted?: boolean } = {
      answer: accumulated,
      evidenceFound: latestEvidence,
      citations: latestCitations,
      aborted: Boolean(signal?.aborted),
    };
    callbacks.onDone?.(fallbackResult);
    return fallbackResult;
  }

  async getChatHistory(options?: { resourceId?: string; scope?: "general" }): Promise<
    Array<{
      id: string;
      userId: string;
      resourceId?: string;
      role: "user" | "assistant";
      content: string;
      evidenceFound?: boolean;
      citations?: { speaker: string; timestamp: string; quote: string }[];
      createdAt: string;
    }>
  > {
    const params = new URLSearchParams();
    if (options?.resourceId) params.set("resourceId", options.resourceId);
    if (options?.scope) params.set("scope", options.scope);
    const qs = params.toString();
    return this.request(`/api/v1/ai/chat-history${qs ? `?${qs}` : ""}`, { retries: 0 });
  }

  async clearChatHistory(options?: {
    resourceId?: string;
    scope?: "general";
  }): Promise<{ success: boolean; deletedCount: number }> {
    const params = new URLSearchParams();
    if (options?.resourceId) params.set("resourceId", options.resourceId);
    if (options?.scope) params.set("scope", options.scope);
    const qs = params.toString();
    return this.request(`/api/v1/ai/chat-history${qs ? `?${qs}` : ""}`, {
      method: "DELETE",
      retries: 0,
    });
  }

  async retryJob(jobId: string): Promise<{ success: boolean; job: Job }> {
    return this.request<{ success: boolean; job: Job }>(`/api/v1/jobs/${jobId}/retry`, {
      method: "POST",
    });
  }

  // Tasks
  async getTasks(): Promise<ActionItem[]> {
    return this.request<ActionItem[]>("/api/v1/tasks");
  }

  async createTask(data: {
    title: string;
    ownerName?: string;
    dueDate?: string;
    priority?: "high" | "medium" | "low";
    meetingId?: string;
  }): Promise<ActionItem> {
    return this.request<ActionItem>("/api/v1/tasks", {
      method: "POST",
      body: JSON.stringify(data),
    });
  }

  async updateTask(id: string, updates: Partial<ActionItem>): Promise<ActionItem> {
    return this.request<ActionItem>(`/api/v1/tasks/${id}`, {
      method: "PUT",
      body: JSON.stringify(updates),
    });
  }

  async deleteTask(id: string): Promise<{ success: boolean }> {
    return this.request<{ success: boolean }>(`/api/v1/tasks/${id}`, {
      method: "DELETE",
    });
  }

  // Quizzes
  async getQuizzes(): Promise<Quiz[]> {
    return this.request<Quiz[]>("/api/v1/quizzes");
  }

  async generateNewQuiz(
    lectureId: string,
    options?: {
      avoidQuestionTitles?: string[];
      variant?: number;
      difficulty?: "all" | "easy" | "medium" | "hard";
      numQuestions?: number;
    },
  ): Promise<Quiz> {
    return this.request<Quiz>("/api/v1/quizzes/generate", {
      method: "POST",
      body: JSON.stringify({ lectureId, ...options }),
      timeoutMs: 120000,
    });
  }

  async getQuizAttempts(quizId?: string): Promise<QuizAttempt[]> {
    const url = quizId
      ? `/api/v1/quizzes/attempts?quizId=${encodeURIComponent(quizId)}`
      : "/api/v1/quizzes/attempts";
    return this.request<QuizAttempt[]>(url);
  }

  async submitQuizAttempt(
    quizId: string,
    answers: Record<string, string | number>,
  ): Promise<{
    quizId: string;
    attemptId?: string;
    totalQuestions: number;
    correctCount: number;
    scorePercent: number;
    results: {
      questionId: string;
      type: string;
      userAnswer: string | number;
      chosenOptionIndex?: number;
      correctOptionIndex: number;
      correctAnswerText?: string;
      isCorrect: boolean;
      explanation: string;
    }[];
  }> {
    return this.request(`/api/v1/quizzes/${quizId}/attempt`, {
      method: "POST",
      body: JSON.stringify({ answers }),
    });
  }

  // Flashcards
  async getFlashcards(): Promise<Flashcard[]> {
    return this.request<Flashcard[]>("/api/v1/flashcards");
  }

  async generateFlashcards(params?: {
    lectureId?: string;
    meetingId?: string;
  }): Promise<Flashcard[]> {
    return this.request<Flashcard[]>("/api/v1/flashcards/generate", {
      method: "POST",
      body: JSON.stringify(params || {}),
    });
  }

  async updateFlashcard(id: string, updates: Partial<Flashcard>): Promise<Flashcard> {
    return this.request<Flashcard>(`/api/v1/flashcards/${id}`, {
      method: "PUT",
      body: JSON.stringify(updates),
    });
  }

  // Mind maps
  async getMindMaps(): Promise<MindMap[]> {
    return this.request<MindMap[]>("/api/v1/mindmaps");
  }

  async generateMindMap(params?: { lectureId?: string; meetingId?: string }): Promise<MindMap> {
    return this.request<MindMap>("/api/v1/mindmaps/generate", {
      method: "POST",
      body: JSON.stringify(params || {}),
    });
  }

  // Calendar
  async getCalendarEvents(): Promise<CalendarEvent[]> {
    return this.request<CalendarEvent[]>("/api/v1/calendar");
  }

  async createCalendarEvent(event: Omit<CalendarEvent, "id">): Promise<CalendarEvent> {
    return this.request<CalendarEvent>("/api/v1/calendar", {
      method: "POST",
      body: JSON.stringify(event),
    });
  }

  // Notifications
  async getNotifications(): Promise<NotificationItem[]> {
    return this.request<NotificationItem[]>("/api/v1/notifications");
  }

  async markNotificationRead(id: string): Promise<{ success: boolean }> {
    return this.request<{ success: boolean }>(`/api/v1/notifications/${id}/read`, {
      method: "PUT",
    });
  }

  async markAllNotificationsRead(): Promise<{ success: boolean }> {
    return this.request<{ success: boolean }>("/api/v1/notifications/read-all", {
      method: "PUT",
    });
  }

  // Reports
  async getReports(): Promise<{
    totalRecordings: number;
    totalAudioHours: number;
    totalDecisions: number;
    taskCompletionRate: number;
    meetingsBreakdown: { title: string; date: string; duration: string; status: string }[];
    lecturesBreakdown: {
      title: string;
      course: string;
      date: string;
      duration: string;
      status: string;
    }[];
  }> {
    return this.request("/api/v1/reports");
  }

  // Search
  async search(query: string): Promise<{
    query: string;
    meetings: Meeting[];
    lectures: Lecture[];
    tasks: ActionItem[];
    transcripts: {
      id: string;
      title: string;
      quote: string;
      time: number;
      type?: "meeting" | "lecture";
      courseCode?: string;
    }[];
  }> {
    return this.request(`/api/v1/search?q=${encodeURIComponent(query)}`);
  }

  // Users
  async getUsers(): Promise<
    {
      id: string;
      name: string;
      email: string;
      role: string;
      department?: string;
      initials: string;
    }[]
  > {
    return this.request("/api/v1/users");
  }

  async inviteUser(data: {
    email: string;
    name: string;
    role: string;
    department?: string;
  }): Promise<{ id: string }> {
    return this.request("/api/v1/users", {
      method: "POST",
      body: JSON.stringify(data),
    });
  }

  // AI Structured Generation
  async generateSummary(
    resourceId: string,
    type: "meeting" | "lecture",
  ): Promise<{ success: boolean; summary: string }> {
    return this.request<{ success: boolean; summary: string }>("/api/v1/ai/generate-summary", {
      method: "POST",
      body: JSON.stringify({ resourceId, type }),
      timeoutMs: 120000,
    });
  }

  async generateQuiz(
    resourceId: string,
    type: "meeting" | "lecture" = "lecture",
    numQuestions: number = 5,
    difficulty?: "all" | "easy" | "medium" | "hard",
  ): Promise<{ success: boolean; quiz: Quiz }> {
    return this.request<{ success: boolean; quiz: Quiz }>("/api/v1/ai/generate-quiz", {
      method: "POST",
      body: JSON.stringify({ resourceId, type, numQuestions, difficulty }),
      timeoutMs: 120000,
    });
  }

  async generateAnalysis(
    resourceId: string,
    type: "meeting" | "lecture" = "lecture",
  ): Promise<{ success: boolean; analysis: AnalysisRecord }> {
    return this.request<{ success: boolean; analysis: AnalysisRecord }>(
      "/api/v1/ai/generate-analysis",
      {
        method: "POST",
        body: JSON.stringify({ resourceId, type }),
        timeoutMs: 120000,
      },
    );
  }

  async retryAnalysis(
    resourceId: string,
    resourceType: "meeting" | "lecture" = "lecture",
  ): Promise<{
    success: boolean;
    resourceId: string;
    analysisStatus: "Completed" | "Processing" | "Unavailable" | "Failed";
    analysisRetryable?: boolean;
    analysisError?: string;
    pipeline?: {
      summary?: string;
      keyPoints?: string[];
      decisions?: string[];
      keywordsCount: number;
      highlightsCount: number;
      tasksCount: number;
      quizQuestionsCount: number;
      flashcardsCount: number;
      hasMindMap: boolean;
    };
  }> {
    return this.request("/api/v1/ai/retry-analysis", {
      method: "POST",
      body: JSON.stringify({ resourceId, resourceType }),
      timeoutMs: 120000,
    });
  }

  // System Administration: Reset & Backup
  async resetSystem(confirm: boolean = true): Promise<{ success: boolean; message: string }> {
    return this.request<{ success: boolean; message: string }>("/api/v1/system/reset", {
      method: "POST",
      body: JSON.stringify({ confirm }),
    });
  }

  async getSystemBackup(): Promise<Record<string, unknown>> {
    return this.request<Record<string, unknown>>("/api/v1/system/backup");
  }

  async restoreSystem(
    data: Record<string, unknown>,
  ): Promise<{ success: boolean; message: string }> {
    return this.request<{ success: boolean; message: string }>("/api/v1/system/restore", {
      method: "POST",
      body: JSON.stringify(data),
    });
  }
}

export const api = new ApiClient();
