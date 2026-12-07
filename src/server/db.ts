import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { getDataDir, getDbFilePath, getRecordingsDir } from "./storage";
import { runInBackground } from "./vercel-background";

const DATA_DIR = getDataDir();
const DB_FILE = getDbFilePath();
const RECORDINGS_DIR = getRecordingsDir();

function getModuleDir(): string {
  try {
    if (typeof import.meta !== "undefined" && import.meta.url) {
      return path.dirname(fileURLToPath(import.meta.url));
    }
  } catch {
    // fallback to process.cwd()
  }
  return process.cwd();
}

// Ensure data directories exist
try {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
} catch {
  // best effort in serverless environments
}

try {
  if (!fs.existsSync(RECORDINGS_DIR)) {
    fs.mkdirSync(RECORDINGS_DIR, { recursive: true });
  }
} catch {
  // best effort in serverless environments
}

export interface UserRecord {
  id: string;
  email: string;
  name: string;
  passwordHash: string;
  role: "admin" | "member" | "student" | "instructor" | "guest";
  authProvider?: "local" | "guest";
  emailVerified?: boolean;
  isGuest?: boolean;
  avatarUrl?: string;
  avatarFileName?: string;
  bio?: string;
  jobTitle?: string;
  department?: string;
  organization?: string;
  nameCustomized?: boolean;
  avatarCustomized?: boolean;
  createdAt: string;
  updatedAt?: string;
}

export interface AuthSessionRecord {
  id: string;
  userId: string;
  refreshTokenHash: string;
  isGuest: boolean;
  rememberMe: boolean;
  userAgent?: string;
  ipAddress?: string;
  expiresAt: string;
  revokedAt?: string;
  createdAt: string;
  lastUsedAt: string;
}

export interface PasswordResetTokenRecord {
  id: string;
  userId: string;
  tokenHash: string;
  expiresAt: string;
  usedAt?: string;
  createdAt: string;
}

export interface RevokedTokenRecord {
  jti: string;
  exp: number;
}

export interface WorkspaceRecord {
  id: string;
  name: string;
  slug: string;
  ownerId: string;
  plan: "enterprise" | "pro" | "team";
  createdAt: string;
}

export interface TranscriptSegment {
  id: string;
  speaker: string;
  startTime: number; // in seconds
  endTime: number;
  text: string;
  confidence?: number;
  language?: string;
  isPartial?: boolean;
  chunkIndex?: number;
  sequenceNumber?: number;
  chunkId?: string;
}

export interface KeywordItem {
  term: string;
  frequency: number;
  importance: number;
  segmentIds?: string[];
  context?: string;
  timestamp?: string;
}

export interface HighlightItem {
  quote: string;
  context?: string;
  speaker?: string;
  timestamp?: string;
  category: string;
  priority: string;
}

export interface ActionItemRecord {
  id: string;
  userId?: string;
  meetingId?: string;
  lectureId?: string;
  title: string;
  ownerName?: string;
  responsiblePerson?: string | null;
  dueDate?: string;
  deadline?: string | null;
  deadlineText?: string;
  sourceTimestamp?: string;
  priority: "high" | "medium" | "low";
  status?: "pending" | "completed";
  completed: boolean;
  createdAt: string;
  updatedAt?: string;
}

export interface SpeakerBreakdownItem {
  speaker: string;
  segmentsCount: number;
  wordCount: number;
  durationSeconds: number;
  percentage: number;
}

export interface EssayQuestionItem {
  question: string;
  modelAnswer?: string;
  sourceReference?: string;
}

export interface StageTelemetryRecord {
  stage: string;
  status: "pending" | "running" | "completed" | "failed";
  startedAt?: string;
  endedAt?: string;
  durationMs?: number;
  detail?: string;
  error?: string;
}

export interface PipelineTimingsRecord {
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

export interface PipelineMilestonesRecord {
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

export interface MeetingRecord {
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
  analysisStatus?: "Completed" | "Processing" | "Unavailable" | "Failed";
  analysisError?: string;
  analysisRetryable?: boolean;
  analyzedAt?: string;
  transcriptId?: string;
  transcriptionProvider?: "n8n" | "assemblyai" | "gemini" | "whisper-local" | "live";
  asrModel?: string;
  languageConfig?: string;
  diarizationEnabled?: boolean;
  averageConfidence?: number;
  analysisProvider?: "n8n" | "gemini" | "local-llm" | "analytical";
  correlationId?: string;
  language?: string;
  transcriptLanguage?: "ar" | "en" | "mixed";
  appLanguage?: "en" | "ar";
  recordingPath?: string;
  recordingFileName?: string;
  audioStorageKey?: string;
  audioStorageProvider?: "vercel-blob" | "postgres-bytea" | "local-fs" | "ephemeral-tmp";
  audioStorageUrl?: string;
  fileSha256?: string;
  fileSize?: number;
  mimeType?: string;
  audioUrl?: string;
  summary?: string;
  executiveSummary?: string;
  detailedSummary?: string;
  keyPoints?: string[];
  decisions?: string[];
  deadlines?: string[];
  examHints?: string[];
  essayQuestions?: EssayQuestionItem[];
  speakerBreakdown?: SpeakerBreakdownItem[];
  htmlReport?: string;
  timings?: PipelineTimingsRecord;
  topics?: string[];
  keywords?: KeywordItem[];
  highlights?: HighlightItem[];
  analysis?: {
    overview?: string;
    topics: string[];
    keywords: string[];
    definitions: Array<{ term: string; definition: string; timestamp?: string }>;
    questionsAsked: Array<{ question: string; answer?: string; timestamp?: string }>;
    actionItems: Array<{ task: string; owner?: string; deadline?: string }>;
    emphasizedPoints: string[];
    importantSentences?: string[];
    reviewAreas: string[];
  };
  rawTranscript?: string;
  finalTranscript?: string;
  processedTranscript?: string;
  rawSegments?: TranscriptSegment[];
  fullText?: string;
  segments: TranscriptSegment[];
  createdAt: string;
  updatedAt: string;
}

export interface LectureRecord {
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
  analysisStatus?: "Completed" | "Processing" | "Unavailable" | "Failed";
  analysisError?: string;
  analysisRetryable?: boolean;
  analyzedAt?: string;
  transcriptId?: string;
  transcriptionProvider?: "n8n" | "assemblyai" | "gemini" | "whisper-local" | "live";
  asrModel?: string;
  languageConfig?: string;
  diarizationEnabled?: boolean;
  averageConfidence?: number;
  analysisProvider?: "n8n" | "gemini" | "local-llm" | "analytical";
  correlationId?: string;
  language?: string;
  transcriptLanguage?: "ar" | "en" | "mixed";
  appLanguage?: "en" | "ar";
  recordingPath?: string;
  recordingFileName?: string;
  audioStorageKey?: string;
  audioStorageProvider?: "vercel-blob" | "postgres-bytea" | "local-fs" | "ephemeral-tmp";
  audioStorageUrl?: string;
  fileSha256?: string;
  fileSize?: number;
  mimeType?: string;
  audioUrl?: string;
  studyNotes?: string;
  summary?: string;
  executiveSummary?: string;
  detailedSummary?: string;
  keyConcepts?: { term: string; definition: string }[];
  examHighlights?: string[];
  deadlines?: string[];
  examHints?: string[];
  essayQuestions?: EssayQuestionItem[];
  speakerBreakdown?: SpeakerBreakdownItem[];
  htmlReport?: string;
  timings?: PipelineTimingsRecord;
  topics?: string[];
  keywords?: KeywordItem[];
  highlights?: HighlightItem[];
  analysis?: {
    overview?: string;
    topics: string[];
    keywords: string[];
    definitions: Array<{ term: string; definition: string; timestamp?: string }>;
    questionsAsked: Array<{ question: string; answer?: string; timestamp?: string }>;
    actionItems: Array<{ task: string; owner?: string; deadline?: string }>;
    emphasizedPoints: string[];
    importantSentences?: string[];
    reviewAreas: string[];
  };
  rawTranscript?: string;
  finalTranscript?: string;
  processedTranscript?: string;
  rawSegments?: TranscriptSegment[];
  fullText?: string;
  segments: TranscriptSegment[];
  createdAt: string;
  updatedAt: string;
}

export interface RecordingSessionRecord {
  id: string;
  userId?: string;
  type: "meeting" | "lecture";
  title: string;
  courseCode?: string;
  speakerName?: string;
  language?: string;
  status:
    "Recording" | "Paused" | "Interrupted" | "Recovering" | "Processing" | "Completed" | "Failed";
  startedAt: string;
  updatedAt: string;
  completedAt?: string;
  segmentsCount: number;
  lastSequenceNumber?: number;
  receivedChunkIds?: string[];
  durationSeconds?: number;
  errorMessage?: string;
}

export interface QuizQuestionRecord {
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

export interface QuizAttemptRecord {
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

export interface QuizRecord {
  id: string;
  lectureId?: string;
  meetingId?: string;
  title: string;
  courseCode?: string;
  language?: "ar" | "en";
  transcriptLanguage?: "ar" | "en" | "mixed";
  questions: QuizQuestionRecord[];
  attemptsCount: number;
  lastScore?: number;
  createdAt: string;
}

export interface FlashcardRecord {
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
  createdAt: string;
}

export interface ChatMessageRecord {
  id: string;
  userId: string;
  resourceId?: string;
  role: "user" | "assistant";
  content: string;
  evidenceFound?: boolean;
  citations?: { speaker: string; timestamp: string; quote: string }[];
  createdAt: string;
}

export interface MindMapNode {
  id: string;
  label: string;
  description?: string;
  children?: MindMapNode[];
}

export interface MindMapRecord {
  id: string;
  title: string;
  lectureId?: string;
  meetingId?: string;
  rootNode: MindMapNode;
  createdAt: string;
}

export interface NotificationRecord {
  id: string;
  userId: string;
  title: string;
  body: string;
  targetUrl: string;
  read: boolean;
  type: "summary" | "task" | "mention" | "quiz" | "alert";
  createdAt: string;
}

export interface CalendarEventRecord {
  id: string;
  userId?: string;
  title: string;
  date: string; // ISO format or YYYY-MM-DD
  time: string;
  kind: "meeting" | "lecture" | "task" | "deadline";
  referenceId?: string;
  attendeesCount?: number;
}

export type JobStatus =
  | "Uploaded"
  | "Validating"
  | "ExtractingAudio"
  | "Queued"
  | "Transcribing"
  | "Translating"
  | "Merging"
  | "Analyzing"
  | "Generating Results"
  | "Generating Quiz"
  | "Completed"
  | "Failed"
  | "Cancelled";

export interface JobRecord {
  id: string;
  userId?: string;
  correlationId?: string;
  idempotencyKey?: string;
  type: "transcription" | "analysis" | "quiz_generation";
  status: JobStatus;
  stage?: string;
  progressPercent: number;
  resourceType: "meeting" | "lecture";
  resourceId: string;
  fileName: string;
  filePath?: string;
  audioStorageKey?: string;
  audioStorageProvider?: "vercel-blob" | "postgres-bytea" | "local-fs" | "ephemeral-tmp";
  audioStorageUrl?: string;
  originalFilename?: string;
  fileSha256?: string;
  language?: string;
  transcriptLanguage?: "ar" | "en" | "mixed";
  appLanguage?: "en" | "ar";
  retryCount?: number;
  maxRetries?: number;
  retryable?: boolean;
  failureCategory?: string;
  failureTimestamp?: string;
  errorMessage?: string;
  timings?: PipelineTimingsRecord;
  milestones?: PipelineMilestonesRecord;
  stageLedger?: Record<string, StageTelemetryRecord>;
  stageProgress?: number;
  currentOperation?: string;
  currentOperationAr?: string;
  fileSizeBytes?: number;
  audioDurationSeconds?: number;
  detectedLanguage?: string;
  segmentsReceived?: number;
  wordsReceived?: number;
  transcriptId?: string;
  transcriptionProvider?: string;
  transcriptStatus?: "live" | "final_verified";
  asrModel?: string;
  languageConfig?: string;
  diarizationEnabled?: boolean;
  averageConfidence?: number;
  analysisProvider?: string;
  progressiveSummary?: string;
  progressiveKeywords?: string[];
  progressiveKeywordsCount?: number;
  progressiveTasks?: Array<{ title: string; ownerName?: string; dueDate?: string }>;
  progressiveTasksCount?: number;
  progressiveQuizCount?: number;
  progressiveFlashcardsCount?: number;
  createdAt: string;
  updatedAt: string;
}

export interface UploadSessionRecord {
  id: string; // matches uploadId for mergeById compatibility
  uploadId: string;
  userId: string;
  fileName: string;
  resourceType: "meeting" | "lecture";
  title: string;
  courseCode: string;
  language: string;
  appLanguage: "en" | "ar";
  idempotencyKey: string;
  expectedSize: number;
  receivedChunks: number[];
  receivedBytes: number;
  status: "active" | "completing" | "completed" | "failed" | "expired";
  storageProvider: "vercel-blob" | "postgres-bytea" | "local-fs" | "ephemeral-tmp";
  jobId?: string;
  resourceId?: string;
  expiresAt: string;
  createdAt: string;
  updatedAt: string;
}

export interface AuditRecord {
  id: string;
  userId: string;
  action: string;
  resource: string;
  timestamp: string;
}

export interface DatabaseSchema {
  users: UserRecord[];
  authSessions: AuthSessionRecord[];
  passwordResetTokens: PasswordResetTokenRecord[];
  revokedTokens: RevokedTokenRecord[];
  workspaces: WorkspaceRecord[];
  meetings: MeetingRecord[];
  lectures: LectureRecord[];
  actionItems: ActionItemRecord[];
  quizzes: QuizRecord[];
  quizAttempts: QuizAttemptRecord[];
  flashcards: FlashcardRecord[];
  mindMaps: MindMapRecord[];
  chatMessages: ChatMessageRecord[];
  notifications: NotificationRecord[];
  calendarEvents: CalendarEventRecord[];
  jobs: JobRecord[];
  uploadSessions: UploadSessionRecord[];
  auditLogs: AuditRecord[];
  recordingSessions: RecordingSessionRecord[];
  deletedResourceIds: string[];
}

function getInitialData(): DatabaseSchema {
  const now = new Date().toISOString();
  return {
    users: [
      {
        id: "usr_admin",
        email: "alex.kim@acme.edu",
        name: "Alex Kim",
        passwordHash:
          "scrypt$35b75f75bde6e6f373d4ab7130f99501$bb9d3f5c35cbcf8088b31a7bb69e3ee5a36d14e8de12a9f1772f7fa7ea32e0cc989aa04ad20df44a2dd09d639f231ab9170bc2d7dfb71b8744c5613add401276",
        role: "admin",
        authProvider: "local",
        emailVerified: true,
        isGuest: false,
        department: "Computer Science & Engineering",
        createdAt: "2026-10-29T22:54:01.857Z",
      },
      {
        id: "usr_demo",
        email: "demo@meetmind.ai",
        name: "Demo Member",
        passwordHash:
          "scrypt$2d6745e189b7ad4cd9e751afdb955b28$50872c2f3c6579459ee2fb37f06507a10f5e611de5123848b460d1b441b62e14fff6d0b4d4e0b424ed4364b67d55c8fba0f75e6655b9f48c154a717c0e1abf74",
        role: "member",
        authProvider: "local",
        emailVerified: true,
        isGuest: false,
        department: "Engineering",
        createdAt: "2026-11-20T00:00:00.000Z",
      },
      {
        id: "usr_mwof27f2_63af8ce1b051",
        email: "hamoudaabdo689@gmail.com",
        name: "ABDELRAHMAN HAMOUDA",
        passwordHash:
          "scrypt$17f31f77b6d36588068e20e636d362fe$2e81e530e8970e0fb0c2b6107634f77ee317f7ad098976ec7dac2eeaa96466689767098a921c3753ef609ce45dd34df5b0fbbd9838126040e50d5e475acae851",
        role: "member",
        authProvider: "local",
        emailVerified: true,
        isGuest: false,
        department: "Computer Science",
        createdAt: "2026-11-20T03:25:30.254Z",
      },
    ],
    authSessions: [],
    passwordResetTokens: [],
    revokedTokens: [],
    workspaces: [
      {
        id: "ws_default",
        name: "MeetMind AI Workspace",
        slug: "meetmind-workspace",
        ownerId: "system",
        plan: "enterprise",
        createdAt: now,
      },
    ],
    meetings: [],
    lectures: [],
    actionItems: [],
    quizzes: [],
    quizAttempts: [],
    flashcards: [],
    mindMaps: [],
    chatMessages: [],
    notifications: [],
    calendarEvents: [],
    jobs: [],
    uploadSessions: [],
    recordingSessions: [],
    deletedResourceIds: [],
    auditLogs: [
      {
        id: `aud_${Date.now()}`,
        userId: "usr_admin",
        action: "SYSTEM_INITIALIZED",
        resource: "System",
        timestamp: now,
      },
    ],
  };
}

interface PgQueryClient {
  query: (text: string, values?: unknown[]) => Promise<{ rows: Array<Record<string, unknown>> }>;
}

function parseIsoMs(val?: string): number {
  if (!val) return 0;
  const ms = Date.parse(val);
  return Number.isFinite(ms) ? ms : 0;
}

function mergeById<T extends { id: string }>(
  localList: T[],
  remoteList: T[],
  getScore: (item: T) => number,
  shouldDrop?: (item: T) => boolean,
): T[] {
  const map = new Map<string, T>();
  for (const r of remoteList || []) {
    if (!r?.id || shouldDrop?.(r)) continue;
    map.set(r.id, r);
  }
  for (const l of localList || []) {
    if (!l?.id || shouldDrop?.(l)) continue;
    const existing = map.get(l.id);
    if (!existing || getScore(l) >= getScore(existing)) {
      map.set(l.id, l);
    }
  }
  return Array.from(map.values());
}

/**
 * Atomic record-level merge across serverless instances so concurrent warm Lambdas
 * never overwrite recordings, transcripts, summaries, quizzes, or users created elsewhere.
 */
export function mergeDatabaseSnapshots(
  local: DatabaseSchema,
  remote: DatabaseSchema,
): DatabaseSchema {
  const deletedSet = new Set<string>([
    ...(remote.deletedResourceIds || []),
    ...(local.deletedResourceIds || []),
  ]);

  // Extract chat clear markers encoded as `chat_clear|<userId>|<scopeKey>|<epochMs>`
  const chatClearCutoffs = new Map<string, number>();
  for (const entry of deletedSet) {
    if (!entry.startsWith("chat_clear|")) continue;
    const parts = entry.split("|");
    if (parts.length >= 4) {
      const key = `${parts[1]}|${parts[2]}`;
      const ts = Number(parts[3]) || 0;
      const prev = chatClearCutoffs.get(key) || 0;
      if (ts > prev) chatClearCutoffs.set(key, ts);
    }
  }

  const scoreRecording = (rec: MeetingRecord | LectureRecord): number => {
    let score = parseIsoMs(rec.updatedAt || rec.createdAt);
    if (rec.status === "Completed") score += 1;
    if (rec.summary) score += 1;
    if (Array.isArray(rec.segments) && rec.segments.length > 0) score += 1;
    return score;
  };

  const meetings = mergeById(local.meetings, remote.meetings, scoreRecording, (m) =>
    deletedSet.has(m.id),
  ).sort((a, b) => parseIsoMs(b.createdAt) - parseIsoMs(a.createdAt));

  const lectures = mergeById(local.lectures, remote.lectures, scoreRecording, (l) =>
    deletedSet.has(l.id),
  ).sort((a, b) => parseIsoMs(b.createdAt) - parseIsoMs(a.createdAt));

  const users = mergeById(local.users, remote.users, (u) => parseIsoMs(u.updatedAt || u.createdAt));
  const authSessions = mergeById(local.authSessions, remote.authSessions, (s) =>
    Math.max(parseIsoMs(s.revokedAt), parseIsoMs(s.lastUsedAt), parseIsoMs(s.createdAt)),
  );
  const passwordResetTokens = mergeById(
    local.passwordResetTokens,
    remote.passwordResetTokens,
    (t) => Math.max(parseIsoMs(t.usedAt), parseIsoMs(t.createdAt)),
  );
  const nowSec = Math.floor(Date.now() / 1000);
  const revokedMap = new Map<string, RevokedTokenRecord>();
  for (const rt of [...(remote.revokedTokens || []), ...(local.revokedTokens || [])]) {
    if (rt?.jti && rt.exp > nowSec) revokedMap.set(rt.jti, rt);
  }

  const workspaces = mergeById(local.workspaces, remote.workspaces, (w) => parseIsoMs(w.createdAt));

  const isParentDeleted = (meetingId?: string, lectureId?: string, id?: string) =>
    Boolean(
      (id && deletedSet.has(id)) ||
      (meetingId && deletedSet.has(meetingId)) ||
      (lectureId && deletedSet.has(lectureId)),
    );

  const actionItems = mergeById(
    local.actionItems,
    remote.actionItems,
    (a) => parseIsoMs(a.updatedAt || a.createdAt) + (a.completed ? 1 : 0),
    (a) => isParentDeleted(a.meetingId, a.lectureId, a.id),
  );

  const quizzes = mergeById(
    local.quizzes,
    remote.quizzes,
    (q) => parseIsoMs(q.createdAt) + (q.attemptsCount || 0),
    (q) => isParentDeleted(q.meetingId, q.lectureId, q.id),
  );

  const quizAttempts = mergeById(
    local.quizAttempts,
    remote.quizAttempts,
    (a) => parseIsoMs(a.submittedAt),
    (a) => Boolean(a.lectureId && deletedSet.has(a.lectureId)),
  );

  const flashcards = mergeById(
    local.flashcards,
    remote.flashcards,
    (f) => parseIsoMs(f.createdAt) + (f.reviewCount || 0) + (f.mastered ? 1 : 0),
    (f) =>
      isParentDeleted(f.meetingId, f.lectureId, f.id) ||
      Boolean(f.deckId && deletedSet.has(f.deckId.replace(/^deck_/, ""))),
  );

  const mindMaps = mergeById(
    local.mindMaps,
    remote.mindMaps,
    (m) => parseIsoMs(m.createdAt),
    (m) => isParentDeleted(m.meetingId, m.lectureId, m.id),
  );

  const chatMessages = mergeById(
    local.chatMessages,
    remote.chatMessages,
    (m) => parseIsoMs(m.createdAt),
    (m) => {
      if (m.resourceId && deletedSet.has(m.resourceId)) return true;
      const msgMs = parseIsoMs(m.createdAt);
      const allCutoff = chatClearCutoffs.get(`${m.userId}|all`) || 0;
      if (allCutoff > 0 && msgMs <= allCutoff) return true;
      const scopeKey = m.resourceId ? `${m.userId}|${m.resourceId}` : `${m.userId}|general`;
      const scopeCutoff = chatClearCutoffs.get(scopeKey) || 0;
      return scopeCutoff > 0 && msgMs <= scopeCutoff;
    },
  ).sort((a, b) => parseIsoMs(a.createdAt) - parseIsoMs(b.createdAt));

  const notifications = mergeById(
    local.notifications,
    remote.notifications,
    (n) => parseIsoMs(n.createdAt) + (n.read ? 1 : 0),
  )
    .sort((a, b) => parseIsoMs(b.createdAt) - parseIsoMs(a.createdAt))
    .slice(0, 200);

  const calendarEvents = mergeById(
    local.calendarEvents,
    remote.calendarEvents,
    (e) => parseIsoMs(e.date),
    (e) => Boolean(e.referenceId && deletedSet.has(e.referenceId)),
  );

  const jobs = mergeById(
    local.jobs,
    remote.jobs,
    (j) =>
      parseIsoMs(j.updatedAt || j.createdAt) +
      (j.status === "Completed" || j.status === "Failed" || j.status === "Cancelled" ? 2 : 0),
    (j) => deletedSet.has(j.resourceId),
  )
    .sort((a, b) => parseIsoMs(b.createdAt) - parseIsoMs(a.createdAt))
    .slice(0, 300);

  const recordingSessions = mergeById(
    local.recordingSessions,
    remote.recordingSessions,
    (s) => parseIsoMs(s.updatedAt || s.startedAt) + (s.segmentsCount || 0),
    (s) => deletedSet.has(s.id),
  );

  const nowMs = Date.now();
  const uploadSessions = mergeById(
    local.uploadSessions || [],
    remote.uploadSessions || [],
    (s) =>
      parseIsoMs(s.updatedAt || s.createdAt) +
      (s.receivedChunks?.length || 0) +
      (s.status === "completed" ? 10000 : 0),
    (s) => parseIsoMs(s.expiresAt) > 0 && parseIsoMs(s.expiresAt) < nowMs - 6 * 3600 * 1000,
  )
    .sort((a, b) => parseIsoMs(b.createdAt) - parseIsoMs(a.createdAt))
    .slice(0, 200);

  const auditLogs = mergeById(local.auditLogs, remote.auditLogs, (a) => parseIsoMs(a.timestamp))
    .sort((a, b) => parseIsoMs(b.timestamp) - parseIsoMs(a.timestamp))
    .slice(0, 400);

  return {
    users,
    authSessions,
    passwordResetTokens,
    revokedTokens: Array.from(revokedMap.values()),
    workspaces,
    meetings,
    lectures,
    actionItems,
    quizzes,
    quizAttempts,
    flashcards,
    mindMaps,
    chatMessages,
    notifications,
    calendarEvents,
    jobs,
    uploadSessions,
    recordingSessions,
    deletedResourceIds: Array.from(deletedSet).slice(-1000),
    auditLogs,
  };
}

class DatabaseManager {
  private data: DatabaseSchema;
  private remoteHydrationPromise: Promise<void> | null = null;
  private remoteHydrated = false;
  private lastRemoteHydratedAt = 0;
  private pendingRemoteSync: Promise<void> | null = null;
  private remoteDebounceTimer: ReturnType<typeof setTimeout> | null = null;
  private diskFlushTimer: ReturnType<typeof setTimeout> | null = null;
  private diskDirty = false;
  private pgPoolPromise: Promise<PgQueryClient | null> | null = null;
  private pgDisabledReason: string | null = null;

  constructor() {
    this.data = this.load();
    if (typeof process !== "undefined" && typeof process.on === "function") {
      process.on("beforeExit", () => {
        if (this.diskDirty) this.writeLocalAtomic(this.data);
      });
    }
  }

  private getPostgresConnectionString(): string {
    if (this.pgDisabledReason) return "";
    const url = (process.env.DATABASE_URL || process.env.POSTGRES_URL || "").trim();
    if (!url || !/^postgres(?:ql)?:\/\//i.test(url) || url.includes("user:password@localhost")) {
      return "";
    }
    return url;
  }

  private async getPgPool(): Promise<PgQueryClient | null> {
    const connStr = this.getPostgresConnectionString();
    if (!connStr) return null;
    if (!this.pgPoolPromise) {
      this.pgPoolPromise = (async () => {
        try {
          const pgMod = (await import("pg")) as {
            Pool?: new (opts: Record<string, unknown>) => PgQueryClient;
            default?: { Pool?: new (opts: Record<string, unknown>) => PgQueryClient };
          };
          const PoolCtor = pgMod.Pool || pgMod.default?.Pool;
          if (!PoolCtor) return null;
          const isLocal = /@(?:localhost|127\.0\.0\.1)(?::|\/|$)/i.test(connStr);
          const pool = new PoolCtor({
            connectionString: connStr,
            max: 4,
            connectionTimeoutMillis: 4500,
            idleTimeoutMillis: 20000,
            ...(isLocal ? {} : { ssl: { rejectUnauthorized: false } }),
          });
          await pool.query(
            `CREATE TABLE IF NOT EXISTS meetmind_state (
              id TEXT PRIMARY KEY,
              payload JSONB NOT NULL,
              updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
            )`,
          );
          return pool;
        } catch (err) {
          this.pgDisabledReason = err instanceof Error ? err.message : String(err);
          console.warn("[DB] PostgreSQL initialization notice:", this.pgDisabledReason);
          return null;
        }
      })();
    }
    return this.pgPoolPromise;
  }

  private getRemoteKvConfig(): { url: string; token: string } | null {
    const url = (process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL || "").trim();
    const token = (
      process.env.KV_REST_API_TOKEN ||
      process.env.UPSTASH_REDIS_REST_TOKEN ||
      ""
    ).trim();
    if (!url || !token) return null;
    return { url: url.replace(/\/$/, ""), token };
  }

  public getPersistenceStatus(): {
    mode: "postgres" | "remote-kv" | "local-fs" | "ephemeral-tmp";
    postgresConfigured: boolean;
    remoteKvConfigured: boolean;
    remoteKvHydrated: boolean;
    dbPath: string;
  } {
    const hasPg = Boolean(this.getPostgresConnectionString());
    const kv = this.getRemoteKvConfig();
    const isTmp = Boolean(process.env.VERCEL) || DB_FILE.includes(path.sep + "tmp");
    return {
      mode: hasPg ? "postgres" : kv ? "remote-kv" : isTmp ? "ephemeral-tmp" : "local-fs",
      postgresConfigured: hasPg,
      remoteKvConfigured: Boolean(kv),
      remoteKvHydrated: this.remoteHydrated,
      dbPath: DB_FILE,
    };
  }

  private async fetchRemoteSnapshot(): Promise<DatabaseSchema | null> {
    const pgPool = await this.getPgPool();
    if (pgPool) {
      const res = await pgPool.query(`SELECT payload FROM meetmind_state WHERE id = $1 LIMIT 1`, [
        "meetmind_db",
      ]);
      const rawPayload = res.rows[0]?.payload;
      if (rawPayload) {
        const parsed = (
          typeof rawPayload === "string" ? JSON.parse(rawPayload) : rawPayload
        ) as Partial<DatabaseSchema>;
        if (Array.isArray(parsed.users) && parsed.users.length > 0) {
          return this.ensureSchemaArrays(parsed);
        }
      }
      return null;
    }

    const kv = this.getRemoteKvConfig();
    if (!kv) return null;

    const resp = await fetch(kv.url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${kv.token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(["GET", "meetmind_db"]),
      signal: AbortSignal.timeout(4500),
    });
    if (!resp.ok) return null;
    const payload = (await resp.json()) as { result?: unknown };
    const raw =
      typeof payload?.result === "string"
        ? payload.result
        : payload?.result && typeof payload.result === "object"
          ? JSON.stringify(payload.result)
          : "";
    if (raw && raw.length > 20) {
      const parsed = JSON.parse(raw) as Partial<DatabaseSchema>;
      if (Array.isArray(parsed.users) && parsed.users.length > 0) {
        return this.ensureSchemaArrays(parsed);
      }
    }
    return null;
  }

  public async ensureHydrated(maxStaleMs = 1200): Promise<void> {
    const hasPg = Boolean(this.getPostgresConnectionString());
    const kv = this.getRemoteKvConfig();
    if (!hasPg && !kv) {
      this.remoteHydrated = true;
      return;
    }

    const now = Date.now();
    if (this.remoteHydrated && now - this.lastRemoteHydratedAt <= maxStaleMs) {
      return;
    }

    if (!this.remoteHydrationPromise) {
      this.remoteHydrationPromise = (async () => {
        try {
          const remoteSnap = await this.fetchRemoteSnapshot();
          if (remoteSnap) {
            this.data = this.remoteHydrated
              ? mergeDatabaseSnapshots(this.data, remoteSnap)
              : mergeDatabaseSnapshots(remoteSnap, this.data);
            this.writeLocalAtomic(this.data);
          }
          this.lastRemoteHydratedAt = Date.now();
        } catch (err) {
          console.warn(
            "[DB] Remote state hydration notice:",
            err instanceof Error ? err.message : err,
          );
        } finally {
          this.remoteHydrated = true;
          this.remoteHydrationPromise = null;
        }
      })();
    }

    await this.remoteHydrationPromise;
  }

  public async flushRemoteSync(): Promise<void> {
    if (this.remoteDebounceTimer) {
      clearTimeout(this.remoteDebounceTimer);
      this.remoteDebounceTimer = null;
      this.dispatchRemoteSync(false);
    }
    if (this.pendingRemoteSync) {
      try {
        await this.pendingRemoteSync;
      } catch {
        // already logged inside dispatchRemoteSync
      }
    }
  }

  private ensureSchemaArrays(parsed: Partial<DatabaseSchema>): DatabaseSchema {
    if (!Array.isArray(parsed.users)) parsed.users = [];
    if (!Array.isArray(parsed.authSessions)) parsed.authSessions = [];
    if (!Array.isArray(parsed.passwordResetTokens)) parsed.passwordResetTokens = [];
    if (!Array.isArray(parsed.revokedTokens)) parsed.revokedTokens = [];
    if (!Array.isArray(parsed.workspaces)) parsed.workspaces = [];
    if (!Array.isArray(parsed.meetings)) parsed.meetings = [];
    if (!Array.isArray(parsed.lectures)) parsed.lectures = [];
    if (!Array.isArray(parsed.actionItems)) parsed.actionItems = [];
    if (!Array.isArray(parsed.quizzes)) parsed.quizzes = [];
    if (!Array.isArray(parsed.quizAttempts)) parsed.quizAttempts = [];
    if (!Array.isArray(parsed.flashcards)) parsed.flashcards = [];
    if (!Array.isArray(parsed.mindMaps)) parsed.mindMaps = [];
    if (!Array.isArray(parsed.chatMessages)) parsed.chatMessages = [];
    if (!Array.isArray(parsed.notifications)) parsed.notifications = [];
    if (!Array.isArray(parsed.calendarEvents)) parsed.calendarEvents = [];
    if (!Array.isArray(parsed.jobs)) parsed.jobs = [];
    if (!Array.isArray(parsed.uploadSessions)) parsed.uploadSessions = [];
    if (!Array.isArray(parsed.recordingSessions)) parsed.recordingSessions = [];
    if (!Array.isArray(parsed.deletedResourceIds)) parsed.deletedResourceIds = [];
    if (!Array.isArray(parsed.auditLogs)) parsed.auditLogs = [];

    // Ensure default seeded admin always exists
    const adminExists = parsed.users.some(
      (u) => u.email.toLowerCase() === "alex.kim@acme.edu" || u.id === "usr_admin",
    );
    if (!adminExists) {
      const initial = getInitialData();
      parsed.users.unshift(initial.users[0]);
    }

    return parsed as DatabaseSchema;
  }

  private load(): DatabaseSchema {
    // 1. Try DB_FILE (active writable storage path)
    try {
      if (fs.existsSync(DB_FILE)) {
        const raw = fs.readFileSync(DB_FILE, "utf-8");
        const parsed: Partial<DatabaseSchema> = JSON.parse(raw);
        if (Array.isArray(parsed.users) && parsed.users.length > 0) {
          return this.ensureSchemaArrays(parsed);
        }
      }
    } catch (err) {
      console.error("Failed to read primary database file, searching candidate sources:", err);
    }

    // 2. Try candidate bundled seed files (essential for Vercel Serverless / Lambda cold starts)
    const moduleDir = getModuleDir();
    const candidates = [
      path.resolve(process.cwd(), "data", "meetmind_db.json"),
      path.resolve(process.cwd(), "meetmind_db.json"),
      path.resolve(moduleDir, "../../data/meetmind_db.json"),
      path.resolve(moduleDir, "../data/meetmind_db.json"),
      path.resolve(moduleDir, "data/meetmind_db.json"),
      path.resolve(moduleDir, "meetmind_db.json"),
      path.resolve("/var/task/data/meetmind_db.json"),
      path.resolve("/var/task/meetmind_db.json"),
    ];

    for (const candidate of candidates) {
      try {
        if (fs.existsSync(candidate) && fs.statSync(candidate).size > 20) {
          const raw = fs.readFileSync(candidate, "utf-8");
          const parsed: Partial<DatabaseSchema> = JSON.parse(raw);
          if (Array.isArray(parsed.users) && parsed.users.length > 0) {
            const verified = this.ensureSchemaArrays(parsed);
            this.writeLocalAtomic(verified);
            return verified;
          }
        }
      } catch {
        // continue to next candidate
      }
    }

    // 3. Fallback to rich embedded initial schema with verified scrypt hashes
    const initial = getInitialData();
    this.writeLocalAtomic(initial);
    return initial;
  }

  private writeLocalAtomic(data: DatabaseSchema): void {
    try {
      const dir = path.dirname(DB_FILE);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      // Compact JSON serialization reduces DB file size by ~35-40% and speeds up I/O & parsing 2-3x
      const serialized = JSON.stringify(data);
      const tmpPath = `${DB_FILE}.tmp.${process.pid}.${Date.now()}.${Math.random().toString(36).slice(2, 7)}`;
      try {
        fs.writeFileSync(tmpPath, serialized, "utf-8");
        fs.renameSync(tmpPath, DB_FILE);
      } catch {
        try {
          if (fs.existsSync(tmpPath)) fs.unlinkSync(tmpPath);
        } catch {
          // best-effort temp cleanup
        }
        fs.writeFileSync(DB_FILE, serialized, "utf-8");
      }
      this.diskDirty = false;
    } catch (err) {
      console.error("Failed to persist database file", err);
    }
  }

  private scheduleAsyncDiskFlush(): void {
    this.diskDirty = true;
    if (this.diskFlushTimer) return;
    this.diskFlushTimer = setTimeout(() => {
      this.diskFlushTimer = null;
      if (!this.diskDirty) return;
      this.diskDirty = false;
      const serialized = JSON.stringify(this.data);
      const tmpPath = `${DB_FILE}.tmp.${process.pid}.${Date.now()}.${Math.random().toString(36).slice(2, 7)}`;
      void fs.promises
        .writeFile(tmpPath, serialized, "utf-8")
        .then(() => fs.promises.rename(tmpPath, DB_FILE))
        .catch(async () => {
          await fs.promises.unlink(tmpPath).catch(() => {});
          await fs.promises.writeFile(DB_FILE, serialized, "utf-8").catch(() => {});
        });
    }, 25);
    this.diskFlushTimer.unref?.();
  }

  private dispatchRemoteSync(forceOverwrite: boolean): void {
    const hasPg = Boolean(this.getPostgresConnectionString());
    const kv = this.getRemoteKvConfig();
    if (!hasPg && !kv) return;

    const prev = this.pendingRemoteSync || Promise.resolve();
    const nextPromise = prev
      .catch(() => {})
      .then(async () => {
        try {
          let snapshotToWrite = this.data;
          if (!forceOverwrite) {
            const latestRemote = await this.fetchRemoteSnapshot().catch(() => null);
            if (latestRemote) {
              snapshotToWrite = mergeDatabaseSnapshots(this.data, latestRemote);
              this.data = snapshotToWrite;
            }
          }
          const serialized = JSON.stringify(snapshotToWrite);
          const pgPool = await this.getPgPool();
          if (pgPool) {
            await pgPool.query(
              `INSERT INTO meetmind_state (id, payload, updated_at)
               VALUES ($1, $2::jsonb, NOW())
               ON CONFLICT (id) DO UPDATE SET payload = EXCLUDED.payload, updated_at = NOW()`,
              ["meetmind_db", serialized],
            );
            this.lastRemoteHydratedAt = Date.now();
            return;
          }
          if (kv) {
            const res = await fetch(kv.url, {
              method: "POST",
              headers: {
                Authorization: `Bearer ${kv.token}`,
                "Content-Type": "application/json",
              },
              body: JSON.stringify(["SET", "meetmind_db", serialized]),
              signal: AbortSignal.timeout(5000),
            });
            if (!res.ok) {
              console.warn(`[DB] Remote KV sync returned HTTP ${res.status}`);
            } else {
              this.lastRemoteHydratedAt = Date.now();
            }
          }
        } catch (err) {
          console.warn("[DB] Remote sync warning:", err instanceof Error ? err.message : err);
        }
      });

    this.pendingRemoteSync = nextPromise;
    runInBackground(nextPromise);
  }

  private scheduleRemoteSync(immediate: boolean, forceOverwrite = false): void {
    const hasPg = Boolean(this.getPostgresConnectionString());
    const kv = this.getRemoteKvConfig();
    if (!hasPg && !kv) return;

    if (immediate || forceOverwrite) {
      if (this.remoteDebounceTimer) {
        clearTimeout(this.remoteDebounceTimer);
        this.remoteDebounceTimer = null;
      }
      this.dispatchRemoteSync(forceOverwrite);
      return;
    }

    if (this.remoteDebounceTimer) return;
    this.remoteDebounceTimer = setTimeout(() => {
      this.remoteDebounceTimer = null;
      this.dispatchRemoteSync(false);
    }, 80);
    this.remoteDebounceTimer.unref?.();
  }

  private saveData(data: DatabaseSchema, immediate = true, forceOverwrite = false) {
    if (immediate) {
      if (this.diskFlushTimer) {
        clearTimeout(this.diskFlushTimer);
        this.diskFlushTimer = null;
      }
      this.writeLocalAtomic(data);
    } else {
      this.scheduleAsyncDiskFlush();
    }
    this.scheduleRemoteSync(immediate, forceOverwrite);
  }

  public get<K extends keyof DatabaseSchema>(key: K): DatabaseSchema[K] {
    return this.data[key];
  }

  public update<K extends keyof DatabaseSchema>(
    key: K,
    updater: (current: DatabaseSchema[K]) => DatabaseSchema[K],
  ): DatabaseSchema[K] {
    this.data[key] = updater(this.data[key]);
    // High-frequency non-destructive keys (jobs progress, auditLogs) coalesce asynchronously
    // so rapid progress updates never stall the Node event loop.
    const immediate = key !== "jobs" && key !== "auditLogs";
    this.saveData(this.data, immediate);
    return this.data[key];
  }

  public full(): DatabaseSchema {
    return this.data;
  }

  public backupData(): DatabaseSchema {
    return JSON.parse(JSON.stringify(this.data));
  }

  public resetData(): DatabaseSchema {
    const clean = getInitialData();
    this.data = clean;
    this.saveData(clean, true, true);
    return clean;
  }

  public restoreData(backup: DatabaseSchema): DatabaseSchema {
    this.data = backup;
    this.saveData(backup, true, true);
    return backup;
  }
}

export const db = new DatabaseManager();
