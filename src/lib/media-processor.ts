import { api, Job } from "@/lib/api-client";

export const ACTIVE_UPLOAD_JOB_STORAGE_KEY = "meetmind_active_upload_job";

export const BLOCKED_NON_MEDIA_EXTENSIONS = new Set([
  ".txt",
  ".md",
  ".csv",
  ".json",
  ".xml",
  ".html",
  ".htm",
  ".css",
  ".js",
  ".ts",
  ".tsx",
  ".jsx",
  ".py",
  ".cs",
  ".java",
  ".c",
  ".cpp",
  ".sh",
  ".bat",
  ".ps1",
  ".exe",
  ".dll",
  ".so",
  ".dmg",
  ".msi",
  ".zip",
  ".rar",
  ".7z",
  ".tar",
  ".gz",
  ".pdf",
  ".doc",
  ".docx",
  ".xls",
  ".xlsx",
  ".ppt",
  ".pptx",
  ".png",
  ".jpg",
  ".jpeg",
  ".gif",
  ".svg",
  ".bmp",
  ".webp",
  ".ico",
]);

export const MAX_MEDIA_SIZE_BYTES = 500 * 1024 * 1024; // 500MB
const CHUNK_THRESHOLD_BYTES = 3.5 * 1024 * 1024; // Safely under Vercel 4.5MB serverless body limit
const CHUNK_SIZE_BYTES = 3.5 * 1024 * 1024;

export interface SavedActiveUploadJob {
  jobId: string;
  resourceId: string;
  resourceType: "meeting" | "lecture";
  title: string;
  startedAt: number;
}

export interface ProcessMediaParams {
  file: File;
  type: "meeting" | "lecture";
  title: string;
  courseCode?: string;
  language?: string;
  idempotencyKey?: string;
  onJobCreated?: (meta: { jobId: string; resourceId: string; resourceType: string }) => void;
  onUploadProgress?: (percent: number) => void;
  onProgress?: (job: Job) => void;
}

export function validateClientMediaFile(file: File): { valid: boolean; error?: string } {
  if (!file) {
    return { valid: false, error: "No media file selected." };
  }
  if (file.size <= 0) {
    return { valid: false, error: "Selected media file is empty (0 bytes)." };
  }
  if (file.size > MAX_MEDIA_SIZE_BYTES) {
    return { valid: false, error: "File exceeds maximum supported size of 500 MB." };
  }

  const dotIdx = file.name.lastIndexOf(".");
  const ext = dotIdx >= 0 ? file.name.slice(dotIdx).toLowerCase() : "";

  if (ext && BLOCKED_NON_MEDIA_EXTENSIONS.has(ext)) {
    return {
      valid: false,
      error: `Unsupported non-media file format (${ext}). Please upload an audio or video file.`,
    };
  }

  return { valid: true };
}

export function saveActiveUploadJob(job: SavedActiveUploadJob): void {
  const raw = JSON.stringify(job);
  try {
    localStorage.setItem(ACTIVE_UPLOAD_JOB_STORAGE_KEY, raw);
  } catch {
    // ignore storage quota/privacy errors
  }
  try {
    sessionStorage.setItem(ACTIVE_UPLOAD_JOB_STORAGE_KEY, raw);
  } catch {
    // ignore storage quota/privacy errors
  }
}

export function getSavedActiveUploadJob(): SavedActiveUploadJob | null {
  try {
    const raw =
      localStorage.getItem(ACTIVE_UPLOAD_JOB_STORAGE_KEY) ||
      sessionStorage.getItem(ACTIVE_UPLOAD_JOB_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SavedActiveUploadJob;
    if (!parsed?.jobId) return null;
    // Ignore stale entries older than 6 hours
    if (Date.now() - (parsed.startedAt || 0) > 6 * 3600 * 1000) {
      clearSavedActiveUploadJob();
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function clearSavedActiveUploadJob(): void {
  try {
    localStorage.removeItem(ACTIVE_UPLOAD_JOB_STORAGE_KEY);
  } catch {
    // ignore
  }
  try {
    sessionStorage.removeItem(ACTIVE_UPLOAD_JOB_STORAGE_KEY);
  } catch {
    // ignore
  }
}

function hashUtf8Hex(input: string, seed = 0x811c9dc5): string {
  const bytes = new TextEncoder().encode(input);
  let hash = seed >>> 0;
  for (let i = 0; i < bytes.length; i++) {
    hash ^= bytes[i];
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash.toString(16).padStart(8, "0");
}

export function buildIdempotencyKey(file: File, title: string): string {
  const raw = `${file.name}|${file.size}|${file.lastModified}|${title.trim()}`;
  const h1 = hashUtf8Hex(raw, 0x811c9dc5);
  const h2 = hashUtf8Hex(raw.split("").reverse().join(""), 0x9e3779b1);
  return `idem_${h1}${h2}_${file.size}_${file.lastModified}`;
}

async function uploadLargeFileInChunks(params: {
  file: File;
  type: "meeting" | "lecture";
  title: string;
  courseCode: string;
  language: string;
  idempotencyKey: string;
  onUploadProgress?: (percent: number) => void;
}): Promise<{
  jobId: string;
  resourceId: string;
  resourceType: string;
  deduplicated?: boolean;
}> {
  const { file, type, title, courseCode, language, idempotencyKey, onUploadProgress } = params;

  const initRes = await api.initChunkedUpload(
    {
      type,
      title: title.trim(),
      courseCode: courseCode.trim(),
      language,
      fileName: file.name,
      fileSize: file.size,
      idempotencyKey,
      appLanguage:
        typeof window !== "undefined" && localStorage.getItem("meetmind-lang") === "AR"
          ? "ar"
          : "en",
    },
    idempotencyKey,
  );

  if (initRes.deduplicated && initRes.jobId && initRes.resourceId) {
    return {
      jobId: initRes.jobId,
      resourceId: initRes.resourceId,
      resourceType: initRes.resourceType || type,
    };
  }

  if (!initRes.uploadId) {
    throw new Error("Failed to initialize chunked upload session.");
  }

  const sessionToken = initRes.sessionToken;
  const totalChunks = Math.ceil(file.size / CHUNK_SIZE_BYTES);
  const chunkLoadedBytes = new Array<number>(totalChunks).fill(0);
  const reportBytesProgress = () => {
    if (!onUploadProgress || file.size <= 0) return;
    let totalLoaded = 0;
    for (let k = 0; k < chunkLoadedBytes.length; k++) totalLoaded += chunkLoadedBytes[k];
    const pct = Math.min(99, Math.max(1, Math.round((totalLoaded / file.size) * 100)));
    onUploadProgress(pct);
  };

  // Respect server-advertised storage concurrency (3 for durable Blob/Postgres/Local FS, 1 if ephemeral)
  const serverConcurrency =
    typeof initRes.recommendedConcurrency === "number" && initRes.recommendedConcurrency >= 1
      ? initRes.recommendedConcurrency
      : 3;
  const maxConcurrency = Math.min(4, serverConcurrency, totalChunks);
  let nextChunkIndex = 0;
  let fatalErr: unknown = null;

  const uploadWorker = async () => {
    while (!fatalErr) {
      const i = nextChunkIndex++;
      if (i >= totalChunks) break;
      const start = i * CHUNK_SIZE_BYTES;
      const end = Math.min(file.size, start + CHUNK_SIZE_BYTES);
      const chunkBlob = file.slice(start, end);
      const chunkSize = end - start;

      let uploaded = false;
      let lastErr: unknown;
      for (let attempt = 0; attempt < 3; attempt++) {
        try {
          await api.uploadChunk(
            initRes.uploadId!,
            i,
            chunkBlob,
            (loaded) => {
              chunkLoadedBytes[i] = Math.min(chunkSize, loaded);
              reportBytesProgress();
            },
            sessionToken,
          );
          chunkLoadedBytes[i] = chunkSize;
          reportBytesProgress();
          uploaded = true;
          break;
        } catch (err) {
          lastErr = err;
          chunkLoadedBytes[i] = 0;
          await new Promise((r) => setTimeout(r, 400 * (attempt + 1)));
        }
      }
      if (!uploaded) {
        fatalErr = lastErr instanceof Error ? lastErr : new Error("Failed to upload file chunk.");
        break;
      }
    }
  };

  await Promise.all(Array.from({ length: maxConcurrency }, () => uploadWorker()));
  if (fatalErr) {
    throw fatalErr;
  }

  const doneRes = await api.completeChunkedUpload(initRes.uploadId, sessionToken);
  if (onUploadProgress) onUploadProgress(100);
  return {
    jobId: doneRes.jobId,
    resourceId: doneRes.resourceId,
    resourceType: (doneRes.resourceType as "meeting" | "lecture") || type,
    deduplicated: doneRes.deduplicated,
  };
}

export async function processMedia(params: ProcessMediaParams): Promise<{
  jobId: string;
  resourceId: string;
  resourceType: "meeting" | "lecture";
  idempotencyKey: string;
  deduplicated?: boolean;
}> {
  const {
    file,
    type,
    title,
    courseCode = "",
    language = "auto",
    onJobCreated,
    onUploadProgress,
  } = params;

  const check = validateClientMediaFile(file);
  if (!check.valid) {
    throw new Error(check.error || "Invalid media file");
  }

  const idemKey = params.idempotencyKey || buildIdempotencyKey(file, title);

  let res: { jobId: string; resourceId: string; resourceType: string };
  if (file.size > CHUNK_THRESHOLD_BYTES) {
    res = await uploadLargeFileInChunks({
      file,
      type,
      title,
      courseCode,
      language,
      idempotencyKey: idemKey,
      onUploadProgress,
    });
  } else {
    const formData = new FormData();
    formData.append("type", type);
    formData.append("title", title.trim());
    formData.append("courseCode", courseCode.trim());
    formData.append("language", language);
    formData.append(
      "appLanguage",
      typeof window !== "undefined" && localStorage.getItem("meetmind-lang") === "AR" ? "ar" : "en",
    );
    formData.append("idempotencyKey", idemKey);
    formData.append("file", file);

    res = await api.uploadRecording(formData, {
      idempotencyKey: idemKey,
      onProgress: onUploadProgress,
    });
  }

  saveActiveUploadJob({
    jobId: res.jobId,
    resourceId: res.resourceId,
    resourceType: (res.resourceType as "meeting" | "lecture") || type,
    title: title.trim(),
    startedAt: Date.now(),
  });

  if (onJobCreated) {
    onJobCreated({
      jobId: res.jobId,
      resourceId: res.resourceId,
      resourceType: res.resourceType,
    });
  }

  return {
    jobId: res.jobId,
    resourceId: res.resourceId,
    resourceType: (res.resourceType as "meeting" | "lecture") || type,
    idempotencyKey: idemKey,
    deduplicated: Boolean((res as unknown as { deduplicated?: boolean }).deduplicated),
  };
}

export async function cancelMediaProcessing(jobId: string): Promise<Job> {
  const res = await api.cancelJob(jobId);
  clearSavedActiveUploadJob();
  return res.job;
}
