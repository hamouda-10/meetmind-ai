import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { GoogleGenAI } from "@google/genai";
import { getProviderSecretCandidates } from "./provider-secrets";

const clientPool = new Map<string, GoogleGenAI>();
let envLoaded = false;

interface KeyFailureRecord {
  status?: number;
  category: string;
  until: number;
  updatedAt: number;
}

const keyFailures = new Map<string, KeyFailureRecord>();
const modelCooldowns = new Map<string, { until: number; status?: number; category: string }>();
let lastObservedGeminiError: { status?: number; category: string; updatedAt: number } | null = null;

function hashKeyShort(key: string): string {
  return crypto.createHash("sha256").update(key).digest("hex").slice(0, 12);
}

/**
 * Legacy-compatible hook: records a brief cooldown (max 45s) on the active key ONLY when
 * multiple candidate keys exist, so warm Vercel Serverless instances never lock out Cloud Gemini
 * for 10 minutes after a single transient error or key update.
 */
export function suspendCloudGeminiTemporarily(durationMs = 45 * 1000): void {
  const keys = getResolvedGeminiApiKeys();
  if (keys.length <= 1) return;
  const primaryHash = hashKeyShort(keys[0]);
  keyFailures.set(primaryHash, {
    category: "cooldown",
    until: Date.now() + Math.min(durationMs, 60 * 1000),
    updatedAt: Date.now(),
  });
}

export type NormalizedPipelineMode = "auto" | "direct" | "n8n";

/**
 * Safely normalizes PIPELINE_MODE across local and Vercel environments.
 * Any unset, empty, secret, or unexpected value safely resolves to "auto" (direct cloud when
 * n8n is unconfigured), ensuring PIPELINE_MODE never blocks Cloud Gemini Chat or analysis.
 */
export function getNormalizedPipelineMode(): NormalizedPipelineMode {
  const raw = (process.env.PIPELINE_MODE || "auto").trim().toLowerCase();
  if (raw === "direct" || raw === "cloud" || raw === "gemini") return "direct";
  if (raw === "n8n") return "n8n";
  return "auto";
}

function loadEnvFileDirectly(): void {
  if (envLoaded) return;
  envLoaded = true;
  try {
    const envPath = path.resolve(process.cwd(), ".env");
    if (fs.existsSync(envPath)) {
      const content = fs.readFileSync(envPath, "utf-8");
      for (const line of content.split(/\r?\n/)) {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith("#")) continue;
        const eqIdx = trimmed.indexOf("=");
        if (eqIdx > 0) {
          const key = trimmed.slice(0, eqIdx).trim();
          const val = trimmed.slice(eqIdx + 1).trim();
          if (!process.env[key]) {
            process.env[key] = val;
          }
        }
      }
    }
  } catch {
    // best effort (e.g. serverless read-only working dir without .env file)
  }
}

function isPlaceholderKey(key: string): boolean {
  const upper = key.toUpperCase();
  return (
    key.length < 20 ||
    upper.includes("MY_GEMINI_API_KEY") ||
    upper.includes("YOUR_API_KEY") ||
    upper.includes("PLACEHOLDER") ||
    upper.includes("REPLACE_ME")
  );
}

export function getResolvedGeminiApiKeys(): string[] {
  loadEnvFileDirectly();
  const candidates: string[] = [
    ...getProviderSecretCandidates("GEMINI_API_KEY"),
    ...(process.env.GEMINI_FALLBACK_API_KEY || "").split(","),
    ...(process.env.GOOGLE_API_KEY || "").split(","),
    ...(process.env.API_KEY || "").split(","),
  ]
    .map((k) => k.trim())
    .filter((k) => Boolean(k) && !isPlaceholderKey(k));

  return Array.from(new Set(candidates));
}

export function getResolvedGeminiApiKey(): string | null {
  const keys = getResolvedGeminiApiKeys();
  if (keys.length === 0) return null;
  const now = Date.now();
  const healthyKey = keys.find((k) => {
    const rec = keyFailures.get(hashKeyShort(k));
    return !rec || rec.until <= now;
  });
  return healthyKey || keys[0];
}

export function isGeminiConfigured(): boolean {
  return getResolvedGeminiApiKeys().length > 0;
}

export function getGeminiHealthState(): {
  configured: boolean;
  healthy: boolean;
  lastErrorCategory?: string;
  lastErrorStatus?: number;
} {
  const configured = isGeminiConfigured();
  if (!configured) {
    return { configured: false, healthy: false };
  }
  const recentFatal =
    lastObservedGeminiError &&
    Date.now() - lastObservedGeminiError.updatedAt < 5 * 60 * 1000 &&
    (lastObservedGeminiError.category === "billing_exhausted" ||
      lastObservedGeminiError.category === "auth_error");
  if (recentFatal) {
    return {
      configured: true,
      healthy: false,
      lastErrorCategory: lastObservedGeminiError!.category,
      lastErrorStatus: lastObservedGeminiError!.status,
    };
  }
  return { configured: true, healthy: true };
}

function getOrCreateClientForKey(apiKey: string): GoogleGenAI {
  let client = clientPool.get(apiKey);
  if (!client) {
    client = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
    clientPool.set(apiKey, client);
  }
  return client;
}

export function getGeminiClient(): GoogleGenAI | null {
  const apiKey = getResolvedGeminiApiKey();
  if (!apiKey) return null;
  return getOrCreateClientForKey(apiKey);
}

export interface GeminiConfig {
  textModel: string;
  fallbackTextModel: string;
  chatModel: string;
  fallbackChatModel: string;
  asrModel: string;
  fallbackAsrModel: string;
  maxRetries: number;
  baseDelayMs: number;
  maxDelayMs: number;
}

export function getGeminiConfig(): GeminiConfig {
  loadEnvFileDirectly();
  const maxRetries = Math.max(0, parseInt(process.env.GEMINI_MAX_RETRIES || "3", 10));
  const baseDelayMs = Math.max(100, parseInt(process.env.GEMINI_RETRY_BASE_DELAY_MS || "1000", 10));
  const maxDelayMs = Math.max(
    baseDelayMs,
    parseInt(process.env.GEMINI_RETRY_MAX_DELAY_MS || "8000", 10),
  );

  const textModel = (process.env.GEMINI_MODEL || "gemini-3.5-flash").trim();
  const fallbackTextModel = (process.env.GEMINI_FALLBACK_MODEL || "gemini-3.5-flash-lite").trim();
  // Separate model responsibilities: Chat optimizes for lowest TTFT (flash-lite primary -> flash fallback),
  // while deep Analysis/Quiz use textModel (flash primary -> flash-lite fallback).
  const chatModel = (process.env.GEMINI_CHAT_MODEL || fallbackTextModel).trim();
  const fallbackChatModel = (process.env.GEMINI_CHAT_FALLBACK_MODEL || textModel).trim();

  return {
    textModel,
    fallbackTextModel,
    chatModel,
    fallbackChatModel,
    asrModel: (process.env.GEMINI_ASR_MODEL || "gemini-3.5-transcribe").trim(),
    fallbackAsrModel: (process.env.GEMINI_ASR_FALLBACK_MODEL || textModel).trim(),
    maxRetries: Number.isFinite(maxRetries) ? maxRetries : 3,
    baseDelayMs: Number.isFinite(baseDelayMs) ? baseDelayMs : 1000,
    maxDelayMs: Number.isFinite(maxDelayMs) ? maxDelayMs : 8000,
  };
}

export class GeminiPipelineError extends Error {
  status?: number;
  model: string;
  retryable: boolean;
  operation: string;
  category?: string;

  constructor(
    message: string,
    options: {
      status?: number;
      model: string;
      retryable: boolean;
      operation: string;
      category?: string;
    },
  ) {
    super(message);
    this.name = "GeminiPipelineError";
    this.status = options.status;
    this.model = options.model;
    this.retryable = options.retryable;
    this.operation = options.operation;
    this.category = options.category;
  }
}

export function extractHttpStatus(err: unknown): number | undefined {
  if (!err || typeof err !== "object") return undefined;
  const e = err as {
    status?: number;
    code?: number;
    response?: { status?: number };
    message?: string;
  };
  if (typeof e.status === "number") return e.status;
  if (typeof e.code === "number") return e.code;
  if (e.response && typeof e.response.status === "number") return e.response.status;
  if (typeof e.message === "string") {
    const codeMatch = e.message.match(/"code":\s*(\d{3})/);
    if (codeMatch) return parseInt(codeMatch[1], 10);
    const statusMatch = e.message.match(/\b(400|401|402|403|404|429|500|502|503|504)\b/);
    if (statusMatch) return parseInt(statusMatch[1], 10);
  }
  return undefined;
}

export function isRetryableGeminiStatus(status?: number): boolean {
  if (!status) return false;
  return status === 429 || status === 503 || status === 500 || status === 502 || status === 504;
}

export function isRetryableGeminiError(err: unknown): boolean {
  if (isBillingExhaustionError(err)) return false;
  const status = extractHttpStatus(err);
  if (status === 400 || status === 401 || status === 402 || status === 403) return false;
  if (isRetryableGeminiStatus(status)) return true;
  if (err instanceof Error) {
    const msg = err.message.toLowerCase();
    if (
      msg.includes("high demand") ||
      msg.includes("unavailable") ||
      msg.includes("spikes in demand") ||
      msg.includes("overloaded") ||
      msg.includes("rate") ||
      msg.includes("quota") ||
      msg.includes("fetch failed") ||
      msg.includes("econnreset") ||
      msg.includes("etimedout") ||
      msg.includes("timeout") ||
      msg.includes("timed out") ||
      msg.includes("socket hang up") ||
      msg.includes("network")
    ) {
      return true;
    }
  }
  return false;
}

export function isBillingExhaustionError(err: unknown): boolean {
  const status = extractHttpStatus(err);
  // HTTP 429 is a per-model rate/quota limit (retryable via fallback model), NEVER hard billing exhaustion.
  // Google's standard 429 body mentions "plan and billing details", which must NOT block model fallback!
  if (status === 429) return false;
  if (status === 402) return true;
  if (err instanceof Error) {
    return /402|prepayment credits|credits are depleted|billing account is not active|billing_disabled/i.test(
      err.message,
    );
  }
  return false;
}

export function sanitizeLogText(text: string): string {
  return String(text || "")
    .replace(/AIza[0-9A-Za-z_-]{20,}/g, "[REDACTED_API_KEY]")
    .replace(/AQ\.[0-9A-Za-z._-]{16,}/g, "[REDACTED_API_KEY]")
    .replace(/Bearer\s+[A-Za-z0-9._-]+/gi, "Bearer [REDACTED_TOKEN]")
    .replace(/(postgres(?:ql)?:\/\/[^:\s/]+:)[^@\s]+(@)/gi, "$1[REDACTED]$2")
    .replace(/("?x-goog-api-key"?\s*[:=]\s*"?)[^"\s,}]+/gi, "$1[REDACTED_API_KEY]")
    .slice(0, 320);
}

export interface GeminiLogEvent {
  level: "info" | "warn" | "error";
  event: string;
  operation: string;
  model: string;
  status?: number;
  attempt?: number;
  maxRetries?: number;
  retryDelayMs?: number;
  latencyMs?: number;
  ttftMs?: number;
  errorCategory?: string;
  finalFailureReason?: string;
  detail?: string;
}

export type AiChatLifecycleEvent =
  | "AI_CHAT_START"
  | "AI_PROVIDER_SELECTED"
  | "AI_REQUEST_SENT"
  | "AI_FIRST_TOKEN"
  | "AI_RESPONSE_RECEIVED"
  | "AI_FALLBACK"
  | "AI_ERROR"
  | "AI_CHAT_ERROR"
  | "CHAT_START"
  | "CHAT_PROVIDER_SELECTED"
  | "CHAT_FIRST_TOKEN"
  | "CHAT_COMPLETE"
  | "CHAT_ERROR";

export function logAiChatLifecycle(
  event: AiChatLifecycleEvent,
  details: Record<string, unknown>,
): void {
  const safeDetails: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(details)) {
    if (/key|token|secret|password|authorization/i.test(k)) continue;
    safeDetails[k] = typeof v === "string" ? sanitizeLogText(v) : v;
  }
  const payload = JSON.stringify({
    timestamp: new Date().toISOString(),
    service: "meetmind-ai-chat",
    event,
    ...safeDetails,
  });
  if (event === "AI_CHAT_ERROR" || event === "CHAT_ERROR" || event === "AI_ERROR") {
    console.error(`[MeetMindAI] ${payload}`);
  } else if (event === "AI_FALLBACK") {
    console.warn(`[MeetMindAI] ${payload}`);
  } else {
    console.info(`[MeetMindAI] ${payload}`);
  }
}

export function categorizeAiError(err: unknown): string {
  const status = extractHttpStatus(err);
  if (isBillingExhaustionError(err)) return "billing_exhausted";
  if (status === 401 || status === 403) return "auth_error";
  if (status === 400) return "validation_error";
  if (status === 404) return "model_not_found";
  if (status === 429) return "rate_limited";
  if (status && status >= 500) return "upstream_server_error";
  const msg = err instanceof Error ? err.message.toLowerCase() : String(err || "").toLowerCase();
  if (msg.includes("timeout") || msg.includes("timed out")) return "timeout";
  if (/fetch failed|enotfound|econnrefused|econnreset|network/.test(msg)) return "network_error";
  return "unknown_error";
}

export function logGeminiStructured(evt: GeminiLogEvent): void {
  const entry = {
    timestamp: new Date().toISOString(),
    service: "meetmind-gemini-ai",
    level: evt.level,
    event: evt.event,
    operation: evt.operation,
    model: evt.model,
    status: evt.status,
    attempt: evt.attempt,
    maxRetries: evt.maxRetries,
    retryDelayMs: evt.retryDelayMs,
    latencyMs: evt.latencyMs,
    ttftMs: evt.ttftMs,
    errorCategory: evt.errorCategory,
    finalFailureReason: evt.finalFailureReason
      ? sanitizeLogText(evt.finalFailureReason)
      : undefined,
    detail: evt.detail ? sanitizeLogText(evt.detail) : undefined,
  };
  const json = JSON.stringify(entry);
  if (evt.level === "error") {
    console.error(`[GeminiAI] ${json}`);
  } else if (evt.level === "warn") {
    console.warn(`[GeminiAI] ${json}`);
  } else {
    console.log(`[GeminiAI] ${json}`);
  }
}

export async function executeWithRetryAndFallback<T>(
  operation: string,
  fn: (model: string, client: GoogleGenAI) => Promise<T>,
  options?: {
    primaryModel?: string;
    fallbackModel?: string;
    maxRetries?: number;
    baseDelayMs?: number;
    maxDelayMs?: number;
    timeoutMs?: number;
    requestId?: string;
  },
): Promise<{ result: T; modelUsed: string; attemptsMade: number }> {
  const config = getGeminiConfig();
  const primaryModel = options?.primaryModel || config.textModel;
  const fallbackModel = options?.fallbackModel || config.fallbackTextModel;
  const maxRetries = options?.maxRetries ?? config.maxRetries;
  const baseDelayMs = options?.baseDelayMs ?? config.baseDelayMs;
  const maxDelayMs = options?.maxDelayMs ?? config.maxDelayMs;
  const timeoutMs = options?.timeoutMs ?? 35000;
  const isChatOp = operation === "askMeetMindAIStream" || operation === "askMeetMindAI";

  const candidateKeys = getResolvedGeminiApiKeys();
  const orderedKeys =
    candidateKeys.length > 0
      ? [
          ...candidateKeys.filter((k) => {
            const rec = keyFailures.get(hashKeyShort(k));
            return !rec || rec.until <= Date.now();
          }),
          ...candidateKeys.filter((k) => {
            const rec = keyFailures.get(hashKeyShort(k));
            return Boolean(rec && rec.until > Date.now());
          }),
        ]
      : [];

  const invokeWithTimeout = async (model: string, client: GoogleGenAI): Promise<T> => {
    if (!Number.isFinite(timeoutMs) || timeoutMs <= 0) {
      return fn(model, client);
    }
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      return await Promise.race([
        fn(model, client),
        new Promise<T>((_, reject) => {
          timer = setTimeout(() => {
            reject(new Error(`Gemini request timed out after ${timeoutMs}ms (${operation})`));
          }, timeoutMs);
        }),
      ]);
    } finally {
      if (timer) clearTimeout(timer);
    }
  };

  const rawModels: string[] = [primaryModel];
  if (fallbackModel && fallbackModel !== primaryModel) {
    rawModels.push(fallbackModel);
  }
  const nowCheckMs = Date.now();
  const modelsToTry: string[] = [
    ...rawModels.filter((m) => {
      const cd = modelCooldowns.get(m);
      return !cd || cd.until <= nowCheckMs;
    }),
    ...rawModels.filter((m) => {
      const cd = modelCooldowns.get(m);
      return Boolean(cd && cd.until > nowCheckMs);
    }),
  ];

  let lastError: unknown = null;
  let totalAttempts = 0;
  const keyPool = orderedKeys.length > 0 ? orderedKeys : [""];

  for (let kIdx = 0; kIdx < keyPool.length; kIdx++) {
    const activeKey = keyPool[kIdx];
    const activeClient = activeKey ? getOrCreateClientForKey(activeKey) : getGeminiClient();
    if (!activeClient) {
      throw new GeminiPipelineError("GEMINI_API_KEY is not configured.", {
        status: 503,
        model: primaryModel,
        retryable: false,
        operation,
        category: "auth_error",
      });
    }

    let rotateToNextKey = false;

    for (let mIdx = 0; mIdx < modelsToTry.length; mIdx++) {
      const currentModel = modelsToTry[mIdx];
      const isPrimary = mIdx === 0;
      const modelMaxAttempts = isPrimary ? maxRetries + 1 : Math.max(1, maxRetries);

      for (let attempt = 0; attempt < modelMaxAttempts; attempt++) {
        totalAttempts++;
        if (isChatOp) {
          logAiChatLifecycle("AI_REQUEST_SENT", {
            requestId: options?.requestId,
            operation,
            model: currentModel,
            attempt: attempt + 1,
            maxAttempts: modelMaxAttempts,
          });
        }
        try {
          const result = await invokeWithTimeout(currentModel, activeClient);
          lastObservedGeminiError = null;
          modelCooldowns.delete(currentModel);
          if (activeKey) keyFailures.delete(hashKeyShort(activeKey));
          if (totalAttempts > 1) {
            logGeminiStructured({
              level: "info",
              event: "gemini_call_succeeded_after_retry",
              operation,
              model: currentModel,
              attempt: attempt + 1,
              maxRetries: modelMaxAttempts,
              detail: `Operation succeeded on model ${currentModel} after ${totalAttempts} total attempts.`,
            });
          }
          return { result, modelUsed: currentModel, attemptsMade: totalAttempts };
        } catch (err) {
          lastError = err;
          const status = extractHttpStatus(err);
          const retryable = isRetryableGeminiError(err);
          const billing = isBillingExhaustionError(err);
          const category = categorizeAiError(err);
          const errMessage = err instanceof Error ? err.message : String(err);

          // Auth or billing error on this key: mark key cooldown & try next configured key if any
          if (billing || status === 401 || status === 403) {
            lastObservedGeminiError = { status, category, updatedAt: Date.now() };
            if (activeKey) {
              keyFailures.set(hashKeyShort(activeKey), {
                status,
                category,
                until: Date.now() + 90 * 1000,
                updatedAt: Date.now(),
              });
            }
            if (kIdx < keyPool.length - 1) {
              if (isChatOp) {
                logAiChatLifecycle("AI_FALLBACK", {
                  requestId: options?.requestId,
                  reason: "switching_to_secondary_api_key",
                  status,
                  category,
                  model: currentModel,
                });
              }
              rotateToNextKey = true;
              break;
            }

            logGeminiStructured({
              level: "error",
              event: "gemini_call_non_retryable_failure",
              operation,
              model: currentModel,
              status,
              attempt: attempt + 1,
              errorCategory: category,
              finalFailureReason: errMessage,
            });
            throw new GeminiPipelineError(errMessage, {
              status,
              model: currentModel,
              retryable: false,
              operation,
              category,
            });
          }

          if (status === 400) {
            logGeminiStructured({
              level: "error",
              event: "gemini_call_non_retryable_failure",
              operation,
              model: currentModel,
              status,
              attempt: attempt + 1,
              errorCategory: category,
              finalFailureReason: errMessage,
            });
            throw new GeminiPipelineError(errMessage, {
              status,
              model: currentModel,
              retryable: false,
              operation,
              category,
            });
          }

          // Model not found (404) -> record cooldown & jump immediately to fallback model without wasting retries
          if (status === 404) {
            modelCooldowns.set(currentModel, {
              until: Date.now() + 10 * 60 * 1000,
              status: 404,
              category: "model_not_found",
            });
            logGeminiStructured({
              level: "warn",
              event: "gemini_model_not_found",
              operation,
              model: currentModel,
              status: 404,
              errorCategory: "model_not_found",
              detail: `Model ${currentModel} returned 404 Not Found. Transitioning to fallback model if available.`,
            });
            if (isChatOp && mIdx < modelsToTry.length - 1) {
              logAiChatLifecycle("AI_FALLBACK", {
                requestId: options?.requestId,
                fromModel: currentModel,
                toModel: modelsToTry[mIdx + 1],
                status: 404,
                category: "model_not_found",
              });
            }
            break;
          }

          const hasMoreAttemptsThisModel = attempt < modelMaxAttempts - 1;
          const hasFallbackModelNext = mIdx < modelsToTry.length - 1;

          // Quota/rate limit (429): immediately cool down this model (2m) and switch to healthy fallback with 0ms delay!
          if (status === 429 && hasFallbackModelNext) {
            modelCooldowns.set(currentModel, {
              until: Date.now() + 120 * 1000,
              status: 429,
              category: "rate_limited",
            });
            if (isChatOp) {
              logAiChatLifecycle("AI_FALLBACK", {
                requestId: options?.requestId,
                fromModel: currentModel,
                toModel: modelsToTry[mIdx + 1],
                status: 429,
                category: "rate_limited",
                reason: "quota_bypass_to_healthy_model",
              });
            }
            logGeminiStructured({
              level: "warn",
              event: "gemini_quota_fast_fallback",
              operation,
              model: currentModel,
              status: 429,
              errorCategory: "rate_limited",
              detail: `Model ${currentModel} hit 429 quota limit; cooling down 120s and switching immediately to ${modelsToTry[mIdx + 1]}.`,
            });
            break;
          }

          if (retryable && hasMoreAttemptsThisModel) {
            const exponent = Math.min(attempt, 3);
            const backoff = Math.min(maxDelayMs, baseDelayMs * Math.pow(2, exponent));
            const jitter = Math.floor(Math.random() * (backoff * 0.25));
            const delay = backoff + jitter;

            logGeminiStructured({
              level: "warn",
              event: "gemini_call_retry",
              operation,
              model: currentModel,
              status,
              attempt: attempt + 1,
              maxRetries: modelMaxAttempts,
              retryDelayMs: delay,
              errorCategory: category,
              finalFailureReason: errMessage,
            });

            await new Promise((r) => setTimeout(r, delay));
            continue;
          }

          if (hasFallbackModelNext) {
            if (isChatOp) {
              logAiChatLifecycle("AI_FALLBACK", {
                requestId: options?.requestId,
                fromModel: currentModel,
                toModel: modelsToTry[mIdx + 1],
                status,
                category,
                reason: errMessage,
              });
            }
            logGeminiStructured({
              level: "warn",
              event: "gemini_switching_to_fallback_model",
              operation,
              model: currentModel,
              status,
              errorCategory: category,
              detail: `Primary model ${currentModel} unavailable after ${attempt + 1} attempts. Falling back to ${modelsToTry[mIdx + 1]}.`,
              finalFailureReason: errMessage,
            });
            break;
          }
        }
      }

      if (rotateToNextKey) break;
    }
  }

  const finalStatus = extractHttpStatus(lastError);
  const finalCategory = categorizeAiError(lastError);
  const finalMessage =
    lastError instanceof Error ? lastError.message : String(lastError || "Unknown Gemini error");
  const isRetryable = isRetryableGeminiError(lastError);
  lastObservedGeminiError = {
    status: finalStatus,
    category: finalCategory,
    updatedAt: Date.now(),
  };

  logGeminiStructured({
    level: "error",
    event: "gemini_call_all_retries_exhausted",
    operation,
    model: modelsToTry[modelsToTry.length - 1],
    status: finalStatus,
    attempt: totalAttempts,
    errorCategory: finalCategory,
    finalFailureReason: finalMessage,
  });

  throw new GeminiPipelineError(finalMessage, {
    status: finalStatus,
    model: modelsToTry[modelsToTry.length - 1],
    retryable: isRetryable,
    operation,
    category: finalCategory,
  });
}

interface TranscriptionPartLike {
  text?: string;
  audioTranscription?: {
    text?: string;
  };
}

interface TranscriptionResponseLike {
  text?: string;
  candidates?: Array<{
    content?: {
      parts?: TranscriptionPartLike[];
    };
  }>;
}

/**
 * Extracts verbatim transcript text from Gemini responses.
 * Dedicated ASR models like `gemini-3.5-transcribe` return speech output inside
 * non-text `part.audioTranscription.text` blocks while `response.text` is empty.
 */
export function extractGeminiTranscriptText(response: unknown): string {
  const resp = response as TranscriptionResponseLike | null | undefined;
  if (!resp) return "";

  const parts = resp.candidates?.[0]?.content?.parts;
  if (Array.isArray(parts) && parts.length > 0) {
    const audioPieces = parts
      .map((p) => (p?.audioTranscription?.text || "").trim())
      .filter(Boolean);
    if (audioPieces.length > 0) {
      return audioPieces.join(" ").trim();
    }

    const textPieces = parts.map((p) => (p?.text || "").trim()).filter(Boolean);
    if (textPieces.length > 0) {
      return textPieces.join(" ").trim();
    }
  }

  return typeof resp.text === "string" ? resp.text.trim() : "";
}
