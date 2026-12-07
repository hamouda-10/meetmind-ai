import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { put, del, head, list } from "@vercel/blob";
import type { Pool as PgPoolType } from "pg";
import {
  getChunkUploadsDir,
  getRecordingsDir,
  inspectMediaContainerSignature,
  sanitizeSafeFilename,
} from "./storage";

export type AudioStorageProvider = "vercel-blob" | "postgres-bytea" | "local-fs" | "ephemeral-tmp";

export interface AudioStorageStatus {
  provider: AudioStorageProvider;
  durable: boolean;
  isServerless: boolean;
  blobConfigured: boolean;
  postgresConfigured: boolean;
  recordingsDir: string;
  warning?: string;
}

export interface StoredAudioResult {
  storageKey: string;
  storageProvider: AudioStorageProvider;
  storageUrl?: string;
  localPath: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  sha256: string;
}

export interface ResolvedAudioMeta {
  exists: boolean;
  sizeBytes: number;
  mimeType: string;
  fileName: string;
  storageProvider: AudioStorageProvider;
  storageKey?: string;
  storageUrl?: string;
  localPath?: string;
}

let sharedPgPool: PgPoolType | null = null;
let sharedPgTablesReady = false;

function getBlobToken(): string {
  return (process.env.BLOB_READ_WRITE_TOKEN || "").trim();
}

function getPostgresUrl(): string {
  return (
    process.env.DATABASE_URL ||
    process.env.POSTGRES_URL ||
    process.env.POSTGRES_PRISMA_URL ||
    process.env.NEON_DATABASE_URL ||
    ""
  ).trim();
}

export function isVercelRuntime(): boolean {
  return Boolean(process.env.VERCEL || process.env.VERCEL_ENV);
}

export function isBlobStorageConfigured(): boolean {
  return getBlobToken().length >= 16;
}

export function isPostgresStorageConfigured(): boolean {
  return getPostgresUrl().length >= 12;
}

export function getAudioStorageStatus(): AudioStorageStatus {
  const isServerless = isVercelRuntime();
  const blobConfigured = isBlobStorageConfigured();
  const postgresConfigured = isPostgresStorageConfigured();
  const recordingsDir = getRecordingsDir();
  const isTmp =
    recordingsDir.includes(`${path.sep}tmp`) ||
    recordingsDir.startsWith("/tmp") ||
    recordingsDir.toLowerCase().includes("\\temp\\");

  if (blobConfigured) {
    return {
      provider: "vercel-blob",
      durable: true,
      isServerless,
      blobConfigured,
      postgresConfigured,
      recordingsDir,
    };
  }
  if (postgresConfigured && isServerless) {
    return {
      provider: "postgres-bytea",
      durable: true,
      isServerless,
      blobConfigured,
      postgresConfigured,
      recordingsDir,
    };
  }
  if (!isServerless && !isTmp) {
    return {
      provider: "local-fs",
      durable: true,
      isServerless,
      blobConfigured,
      postgresConfigured,
      recordingsDir,
    };
  }
  if (postgresConfigured) {
    return {
      provider: "postgres-bytea",
      durable: true,
      isServerless,
      blobConfigured,
      postgresConfigured,
      recordingsDir,
    };
  }

  return {
    provider: "ephemeral-tmp",
    durable: false,
    isServerless,
    blobConfigured,
    postgresConfigured,
    recordingsDir,
    warning:
      "Production serverless runtime has no BLOB_READ_WRITE_TOKEN or DATABASE_URL configured; audio files stored in /tmp will not persist across cold starts or redeployments.",
  };
}

async function getPgPool(): Promise<PgPoolType | null> {
  const connStr = getPostgresUrl();
  if (!connStr) return null;
  if (sharedPgPool && sharedPgTablesReady) return sharedPgPool;

  try {
    if (!sharedPgPool) {
      const { Pool } = await import("pg");
      const needsSsl =
        !/localhost|127\.0\.0\.1/i.test(connStr) && !/sslmode=disable/i.test(connStr);
      sharedPgPool = new Pool({
        connectionString: connStr,
        max: 4,
        idleTimeoutMillis: 15000,
        connectionTimeoutMillis: 6000,
        ...(needsSsl ? { ssl: { rejectUnauthorized: false } } : {}),
      });
    }
    if (!sharedPgTablesReady) {
      await sharedPgPool.query(`
        CREATE TABLE IF NOT EXISTS meetmind_audio_objects (
          storage_key TEXT PRIMARY KEY,
          mime_type TEXT NOT NULL,
          file_name TEXT NOT NULL,
          size_bytes BIGINT NOT NULL,
          data BYTEA NOT NULL,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `);
      await sharedPgPool.query(`
        CREATE TABLE IF NOT EXISTS meetmind_upload_chunks (
          upload_id TEXT NOT NULL,
          chunk_index INTEGER NOT NULL,
          data BYTEA NOT NULL,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          PRIMARY KEY (upload_id, chunk_index)
        )
      `);
      sharedPgTablesReady = true;
    }
    return sharedPgPool;
  } catch (err) {
    console.warn(
      "[AudioStorage] PostgreSQL storage initialization warning:",
      err instanceof Error ? err.message : err,
    );
    return null;
  }
}

export function getMimeTypeFromExtension(fileNameOrPath: string): string {
  const ext = path.extname(fileNameOrPath || "").toLowerCase();
  switch (ext) {
    case ".mp3":
      return "audio/mpeg";
    case ".wav":
      return "audio/wav";
    case ".m4a":
    case ".aac":
      return "audio/mp4";
    case ".ogg":
    case ".opus":
      return "audio/ogg";
    case ".flac":
      return "audio/flac";
    case ".mp4":
      return "video/mp4";
    case ".mov":
      return "video/quicktime";
    case ".webm":
      return "audio/webm";
    default:
      return "application/octet-stream";
  }
}

/**
 * Resolves the TRUE browser-playable MIME type by inspecting actual binary magic bytes first,
 * preventing MEDIA_ERR_SRC_NOT_SUPPORTED when a WebM/Ogg stream carries a `.m4a` filename.
 */
export function resolveVerifiedAudioMimeType(
  filePath?: string,
  fileName?: string,
  fallbackMime?: string,
): string {
  if (filePath && fs.existsSync(filePath)) {
    const sig = inspectMediaContainerSignature(filePath);
    if (sig.recognized && sig.mimeType && sig.mimeType !== "application/octet-stream") {
      // Standardize audio/mp3 -> audio/mpeg for universal HTML5 <audio> support
      return sig.mimeType === "audio/mp3" ? "audio/mpeg" : sig.mimeType;
    }
  }
  if (fallbackMime && fallbackMime !== "application/octet-stream") {
    return fallbackMime === "audio/mp3" ? "audio/mpeg" : fallbackMime;
  }
  return getMimeTypeFromExtension(fileName || filePath || "");
}

/**
 * Resolves a local audio file path resiliently across directory relocations and OS differences
 * (e.g. legacy `/app/applet/data/recordings/foo.m4a` -> `<RECORDINGS_DIR>/foo.m4a`).
 */
export function resolveExistingLocalRecordingPath(params: {
  recordingPath?: string;
  recordingFileName?: string;
  storageKey?: string;
  resourceId?: string;
}): string | null {
  const recordingsDir = getRecordingsDir();
  const candidates: string[] = [];

  if (params.recordingPath) {
    candidates.push(params.recordingPath);
    const base = path.basename(params.recordingPath.replace(/\\/g, "/"));
    if (base) {
      candidates.push(path.join(recordingsDir, base));
    }
  }

  if (params.storageKey) {
    const base = path.basename(params.storageKey.replace(/\\/g, "/"));
    if (base) {
      candidates.push(path.join(recordingsDir, base));
    }
  }

  if (params.recordingFileName) {
    const base = path.basename(params.recordingFileName.replace(/\\/g, "/"));
    if (base) {
      candidates.push(path.join(recordingsDir, base));
    }
  }

  for (const candidate of candidates) {
    try {
      if (candidate && fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
        return candidate;
      }
    } catch {
      // continue searching
    }
  }

  if (params.resourceId && fs.existsSync(recordingsDir)) {
    try {
      const files = fs.readdirSync(recordingsDir);
      const matched = files.find((f) => f.includes(params.resourceId!) && !f.startsWith("."));
      if (matched) {
        const full = path.join(recordingsDir, matched);
        if (fs.statSync(full).isFile()) return full;
      }
    } catch {
      // ignore
    }
  }

  return null;
}

/**
 * Persists a verified recording audio file to the active storage backend (Vercel Blob ->
 * PostgreSQL BYTEA -> persistent Local FS) and returns canonical storage metadata.
 */
export async function saveRecordingAudio(params: {
  resourceId: string;
  localFilePath: string;
  originalFileName: string;
  declaredMimeType?: string;
}): Promise<StoredAudioResult> {
  const { resourceId, localFilePath, originalFileName, declaredMimeType } = params;
  if (!fs.existsSync(localFilePath)) {
    throw new Error("Audio file is missing before persistence.");
  }

  const stat = fs.statSync(localFilePath);
  if (stat.size <= 0) {
    throw new Error("Audio file is empty (0 bytes).");
  }

  const verifiedMime = resolveVerifiedAudioMimeType(
    localFilePath,
    originalFileName,
    declaredMimeType,
  );
  const safeName = sanitizeSafeFilename(originalFileName || path.basename(localFilePath));
  const sha256 = crypto.createHash("sha256").update(fs.readFileSync(localFilePath)).digest("hex");

  const status = getAudioStorageStatus();
  const canonicalKey = `recordings/${resourceId}/${Date.now()}_${safeName}`;

  // 1. Production Object Storage: Vercel Blob (when BLOB_READ_WRITE_TOKEN is configured)
  if (status.provider === "vercel-blob") {
    const buf = fs.readFileSync(localFilePath);
    const blob = await put(canonicalKey, buf, {
      access: "public",
      contentType: verifiedMime,
      addRandomSuffix: false,
      allowOverwrite: true,
      token: getBlobToken(),
    });
    return {
      storageKey: blob.pathname || canonicalKey,
      storageProvider: "vercel-blob",
      storageUrl: blob.url,
      localPath: localFilePath,
      fileName: originalFileName || safeName,
      mimeType: verifiedMime,
      sizeBytes: stat.size,
      sha256,
    };
  }

  // 2. Durable PostgreSQL BYTEA Storage (when DATABASE_URL is configured on serverless)
  if (status.provider === "postgres-bytea") {
    const pool = await getPgPool();
    if (pool) {
      const buf = fs.readFileSync(localFilePath);
      await pool.query(
        `INSERT INTO meetmind_audio_objects (storage_key, mime_type, file_name, size_bytes, data, created_at)
         VALUES ($1, $2, $3, $4, $5, NOW())
         ON CONFLICT (storage_key) DO UPDATE
           SET mime_type = EXCLUDED.mime_type,
               file_name = EXCLUDED.file_name,
               size_bytes = EXCLUDED.size_bytes,
               data = EXCLUDED.data`,
        [canonicalKey, verifiedMime, originalFileName || safeName, buf.length, buf],
      );
      return {
        storageKey: canonicalKey,
        storageProvider: "postgres-bytea",
        localPath: localFilePath,
        fileName: originalFileName || safeName,
        mimeType: verifiedMime,
        sizeBytes: stat.size,
        sha256,
      };
    }
  }

  // 3. Persistent Local Filesystem (Localhost) or ephemeral-tmp fallback
  const recordingsDir = getRecordingsDir();
  let finalLocalPath = localFilePath;
  const resolvedRecDir = path.resolve(recordingsDir);
  if (!path.resolve(localFilePath).startsWith(resolvedRecDir + path.sep)) {
    fs.mkdirSync(recordingsDir, { recursive: true });
    const destName = `${resourceId}_${Date.now()}_${safeName}`;
    finalLocalPath = path.join(recordingsDir, destName);
    const tmpDest = `${finalLocalPath}.tmp`;
    fs.copyFileSync(localFilePath, tmpDest);
    fs.renameSync(tmpDest, finalLocalPath);
  }

  return {
    storageKey: path.basename(finalLocalPath),
    storageProvider: status.provider,
    localPath: finalLocalPath,
    fileName: originalFileName || path.basename(finalLocalPath),
    mimeType: verifiedMime,
    sizeBytes: stat.size,
    sha256,
  };
}

/**
 * Resolves metadata and existence of a stored recording across local FS, Vercel Blob, and PostgreSQL.
 */
export async function resolveRecordingAudioMeta(params: {
  resourceId: string;
  recordingPath?: string;
  recordingFileName?: string;
  audioStorageKey?: string;
  audioStorageProvider?: AudioStorageProvider;
  audioStorageUrl?: string;
  mimeType?: string;
}): Promise<ResolvedAudioMeta | null> {
  // 1. Check local filesystem first (fast 0ms path on localhost & warm serverless cache)
  const localPath = resolveExistingLocalRecordingPath({
    recordingPath: params.recordingPath,
    recordingFileName: params.recordingFileName,
    storageKey: params.audioStorageKey,
    resourceId: params.resourceId,
  });

  if (localPath) {
    try {
      const stat = fs.statSync(localPath);
      if (stat.size > 0) {
        const verifiedMime = resolveVerifiedAudioMimeType(
          localPath,
          params.recordingFileName || path.basename(localPath),
          params.mimeType,
        );
        return {
          exists: true,
          sizeBytes: stat.size,
          mimeType: verifiedMime,
          fileName: params.recordingFileName || path.basename(localPath),
          storageProvider: params.audioStorageProvider || getAudioStorageStatus().provider,
          storageKey: params.audioStorageKey || path.basename(localPath),
          storageUrl: params.audioStorageUrl,
          localPath,
        };
      }
    } catch {
      // fall through to remote storage
    }
  }

  // 2. Check Vercel Blob when storageUrl or vercel-blob key exists
  if (
    (params.audioStorageUrl || params.audioStorageProvider === "vercel-blob") &&
    isBlobStorageConfigured()
  ) {
    try {
      const lookupTarget = params.audioStorageUrl || params.audioStorageKey || "";
      if (lookupTarget) {
        const meta = await head(lookupTarget, { token: getBlobToken() });
        if (meta && meta.size > 0) {
          return {
            exists: true,
            sizeBytes: meta.size,
            mimeType:
              meta.contentType && meta.contentType !== "application/octet-stream"
                ? meta.contentType
                : getMimeTypeFromExtension(params.recordingFileName || meta.pathname),
            fileName: params.recordingFileName || path.basename(meta.pathname),
            storageProvider: "vercel-blob",
            storageKey: meta.pathname,
            storageUrl: meta.url,
          };
        }
      }
    } catch {
      // fall through
    }
  }

  // 3. Check PostgreSQL BYTEA object store
  if (params.audioStorageKey && isPostgresStorageConfigured()) {
    try {
      const pool = await getPgPool();
      if (pool) {
        const res = await pool.query(
          `SELECT mime_type, file_name, size_bytes FROM meetmind_audio_objects WHERE storage_key = $1 LIMIT 1`,
          [params.audioStorageKey],
        );
        const row = res.rows[0];
        if (row && Number(row.size_bytes) > 0) {
          return {
            exists: true,
            sizeBytes: Number(row.size_bytes),
            mimeType: String(row.mime_type || getMimeTypeFromExtension(row.file_name || "")),
            fileName: String(
              row.file_name || params.recordingFileName || `recording_${params.resourceId}`,
            ),
            storageProvider: "postgres-bytea",
            storageKey: params.audioStorageKey,
          };
        }
      }
    } catch {
      // fall through
    }
  }

  return null;
}

/**
 * Creates a Web ReadableStream for either the full recording or an exact inclusive byte range [start, end].
 */
export async function openRecordingAudioStream(
  meta: ResolvedAudioMeta,
  range?: { start: number; end: number },
): Promise<ReadableStream<Uint8Array>> {
  // 1. Local file fast path (supports O(1) OS-level seeking)
  if (meta.localPath && fs.existsSync(meta.localPath)) {
    const nodeStream = range
      ? fs.createReadStream(meta.localPath, { start: range.start, end: range.end })
      : fs.createReadStream(meta.localPath);
    return new ReadableStream<Uint8Array>({
      start(controller) {
        nodeStream.on("data", (chunk) =>
          controller.enqueue(
            typeof chunk === "string" ? Buffer.from(chunk) : new Uint8Array(chunk),
          ),
        );
        nodeStream.on("end", () => controller.close());
        nodeStream.on("error", (err) => controller.error(err));
      },
      cancel() {
        nodeStream.destroy();
      },
    });
  }

  // 2. Vercel Blob proxy stream (forwards HTTP Range header cleanly!)
  if (meta.storageProvider === "vercel-blob" && meta.storageUrl) {
    const headers: Record<string, string> = {};
    if (range) {
      headers["Range"] = `bytes=${range.start}-${range.end}`;
    }
    const resp = await fetch(meta.storageUrl, { headers });
    if (!resp.ok && resp.status !== 206) {
      throw new Error(`Failed to fetch audio from Blob storage (HTTP ${resp.status})`);
    }
    if (resp.body) {
      return resp.body as ReadableStream<Uint8Array>;
    }
    const arr = new Uint8Array(await resp.arrayBuffer());
    return new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(arr);
        controller.close();
      },
    });
  }

  // 3. PostgreSQL BYTEA range read (1-indexed SQL SUBSTRING for O(1) seek memory!)
  if (meta.storageProvider === "postgres-bytea" && meta.storageKey) {
    const pool = await getPgPool();
    if (!pool) throw new Error("PostgreSQL storage pool unavailable.");
    const startOffset = range ? range.start + 1 : 1;
    const length = range ? range.end - range.start + 1 : meta.sizeBytes;
    const res = await pool.query(
      `SELECT SUBSTRING(data FROM $2 FOR $3) AS slice FROM meetmind_audio_objects WHERE storage_key = $1 LIMIT 1`,
      [meta.storageKey, startOffset, length],
    );
    const slice = res.rows[0]?.slice as Buffer | undefined;
    if (!slice) {
      throw new Error("Audio slice not found in PostgreSQL storage.");
    }
    return new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(new Uint8Array(slice));
        controller.close();
      },
    });
  }

  throw new Error("Recording audio source is unavailable.");
}

/**
 * Ensures a recording audio file is materialized on the local filesystem so background
 * transcription, AssemblyAI upload, FFmpeg, or Retry Job can read it on ANY serverless instance.
 */
export async function materializeRecordingToLocalFile(params: {
  resourceId: string;
  recordingPath?: string;
  recordingFileName?: string;
  audioStorageKey?: string;
  audioStorageProvider?: AudioStorageProvider;
  audioStorageUrl?: string;
}): Promise<string | null> {
  const existing = resolveExistingLocalRecordingPath({
    recordingPath: params.recordingPath,
    recordingFileName: params.recordingFileName,
    storageKey: params.audioStorageKey,
    resourceId: params.resourceId,
  });
  if (existing) return existing;

  const meta = await resolveRecordingAudioMeta(params);
  if (!meta) return null;

  const cacheDir = path.join(os.tmpdir(), "meetmind-audio-cache");
  fs.mkdirSync(cacheDir, { recursive: true });
  const safeName = sanitizeSafeFilename(meta.fileName || `${params.resourceId}.audio`);
  const targetPath = path.join(cacheDir, `${params.resourceId}_${safeName}`);

  const stream = await openRecordingAudioStream(meta);
  const reader = stream.getReader();
  const chunks: Uint8Array[] = [];
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (value) chunks.push(value);
  }
  const tmpPath = `${targetPath}.tmp_${Date.now()}`;
  fs.writeFileSync(tmpPath, Buffer.concat(chunks.map((c) => Buffer.from(c))));
  fs.renameSync(tmpPath, targetPath);
  return targetPath;
}

/**
 * Safely deletes a recording's audio from both remote object storage and local disk.
 */
export async function deleteRecordingAudio(params: {
  recordingPath?: string;
  audioStorageKey?: string;
  audioStorageProvider?: AudioStorageProvider;
  audioStorageUrl?: string;
}): Promise<void> {
  if (params.recordingPath) {
    try {
      if (fs.existsSync(params.recordingPath)) {
        fs.unlinkSync(params.recordingPath);
      }
    } catch {
      // ignore local cleanup failure
    }
  }

  if (params.audioStorageUrl && isBlobStorageConfigured()) {
    try {
      await del(params.audioStorageUrl, { token: getBlobToken() });
    } catch {
      // ignore remote cleanup failure
    }
  }

  if (params.audioStorageKey && isPostgresStorageConfigured()) {
    try {
      const pool = await getPgPool();
      if (pool) {
        await pool.query(`DELETE FROM meetmind_audio_objects WHERE storage_key = $1`, [
          params.audioStorageKey,
        ]);
      }
    } catch {
      // ignore remote cleanup failure
    }
  }
}

// ============================================================================
// DURABLE UPLOAD CHUNK STORAGE (Eliminates cross-instance /tmp loss on Vercel)
// ============================================================================

function getLocalUploadSessionDir(uploadId: string): string {
  const safeId = uploadId.replace(/[^a-zA-Z0-9_-]/g, "");
  return path.join(getChunkUploadsDir(), safeId);
}

export async function saveUploadChunkData(
  uploadId: string,
  chunkIndex: number,
  chunkBuf: Buffer,
): Promise<{ storageProvider: AudioStorageProvider; receivedBytes?: number }> {
  const status = getAudioStorageStatus();
  const safeId = uploadId.replace(/[^a-zA-Z0-9_-]/g, "");
  const paddedIdx = String(chunkIndex).padStart(6, "0");

  if (status.provider === "vercel-blob") {
    const key = `uploads/${safeId}/chunk_${paddedIdx}`;
    await put(key, chunkBuf, {
      access: "public",
      contentType: "application/octet-stream",
      addRandomSuffix: false,
      allowOverwrite: true,
      token: getBlobToken(),
    });
    return { storageProvider: "vercel-blob" };
  }

  if (status.provider === "postgres-bytea") {
    const pool = await getPgPool();
    if (pool) {
      await pool.query(
        `INSERT INTO meetmind_upload_chunks (upload_id, chunk_index, data, created_at)
         VALUES ($1, $2, $3, NOW())
         ON CONFLICT (upload_id, chunk_index) DO UPDATE SET data = EXCLUDED.data`,
        [safeId, chunkIndex, chunkBuf],
      );
      const sumRes = await pool.query(
        `SELECT COALESCE(SUM(OCTET_LENGTH(data)), 0) AS total FROM meetmind_upload_chunks WHERE upload_id = $1`,
        [safeId],
      );
      return {
        storageProvider: "postgres-bytea",
        receivedBytes: Number(sumRes.rows[0]?.total || chunkBuf.length),
      };
    }
  }

  // Local persistent filesystem (or ephemeral-tmp fallback)
  const dir = getLocalUploadSessionDir(safeId);
  fs.mkdirSync(dir, { recursive: true });
  const chunkFile = path.join(dir, `chunk_${paddedIdx}`);
  const tmpFile = `${chunkFile}.tmp_${process.pid}_${Date.now()}`;
  fs.writeFileSync(tmpFile, chunkBuf);
  fs.renameSync(tmpFile, chunkFile);

  let receivedBytes = 0;
  for (const f of fs.readdirSync(dir)) {
    if (f.startsWith("chunk_") && !f.includes(".tmp")) {
      receivedBytes += fs.statSync(path.join(dir, f)).size;
    }
  }
  return { storageProvider: status.provider, receivedBytes };
}

export async function assembleUploadChunksToFile(params: {
  uploadId: string;
  targetPath: string;
  storageProvider?: AudioStorageProvider;
}): Promise<{ ok: boolean; totalBytes: number; chunkCount: number; error?: string }> {
  const safeId = params.uploadId.replace(/[^a-zA-Z0-9_-]/g, "");
  const provider = params.storageProvider || getAudioStorageStatus().provider;

  fs.mkdirSync(path.dirname(params.targetPath), { recursive: true });

  // 1. Vercel Blob chunks
  if (provider === "vercel-blob" && isBlobStorageConfigured()) {
    const prefix = `uploads/${safeId}/chunk_`;
    const listed = await list({ prefix, token: getBlobToken() });
    const sorted = (listed.blobs || [])
      .filter((b) => b.pathname.startsWith(prefix))
      .sort((a, b) => a.pathname.localeCompare(b.pathname));

    if (sorted.length === 0) {
      return {
        ok: false,
        totalBytes: 0,
        chunkCount: 0,
        error: "No uploaded chunks found in Blob storage.",
      };
    }

    const fd = fs.openSync(params.targetPath, "w");
    let totalBytes = 0;
    try {
      for (const blob of sorted) {
        const resp = await fetch(blob.url);
        if (!resp.ok) {
          throw new Error(`Failed to read chunk ${blob.pathname} (HTTP ${resp.status})`);
        }
        const buf = Buffer.from(await resp.arrayBuffer());
        fs.writeSync(fd, buf);
        totalBytes += buf.length;
      }
    } finally {
      fs.closeSync(fd);
    }
    return { ok: true, totalBytes, chunkCount: sorted.length };
  }

  // 2. PostgreSQL BYTEA chunks
  if (provider === "postgres-bytea" && isPostgresStorageConfigured()) {
    const pool = await getPgPool();
    if (!pool) {
      return {
        ok: false,
        totalBytes: 0,
        chunkCount: 0,
        error: "PostgreSQL chunk storage unavailable.",
      };
    }
    const idxRes = await pool.query(
      `SELECT chunk_index FROM meetmind_upload_chunks WHERE upload_id = $1 ORDER BY chunk_index ASC`,
      [safeId],
    );
    if (idxRes.rows.length === 0) {
      return {
        ok: false,
        totalBytes: 0,
        chunkCount: 0,
        error: "No uploaded chunks found in PostgreSQL.",
      };
    }

    const fd = fs.openSync(params.targetPath, "w");
    let totalBytes = 0;
    try {
      for (const row of idxRes.rows) {
        const chunkRes = await pool.query(
          `SELECT data FROM meetmind_upload_chunks WHERE upload_id = $1 AND chunk_index = $2 LIMIT 1`,
          [safeId, row.chunk_index],
        );
        const buf = chunkRes.rows[0]?.data as Buffer | undefined;
        if (buf && buf.length > 0) {
          fs.writeSync(fd, buf);
          totalBytes += buf.length;
        }
      }
    } finally {
      fs.closeSync(fd);
    }
    return { ok: true, totalBytes, chunkCount: idxRes.rows.length };
  }

  // 3. Local filesystem chunks
  const dir = getLocalUploadSessionDir(safeId);
  if (!fs.existsSync(dir)) {
    return {
      ok: false,
      totalBytes: 0,
      chunkCount: 0,
      error: "Uploaded temporary chunks are missing.",
    };
  }
  const chunkFiles = fs
    .readdirSync(dir)
    .filter((f) => f.startsWith("chunk_") && !f.includes(".tmp"))
    .sort();
  if (chunkFiles.length === 0) {
    return { ok: false, totalBytes: 0, chunkCount: 0, error: "No upload chunks were received." };
  }

  const fd = fs.openSync(params.targetPath, "w");
  let totalBytes = 0;
  try {
    for (const chunkName of chunkFiles) {
      const buf = fs.readFileSync(path.join(dir, chunkName));
      fs.writeSync(fd, buf);
      totalBytes += buf.length;
    }
  } finally {
    fs.closeSync(fd);
  }
  return { ok: true, totalBytes, chunkCount: chunkFiles.length };
}

export async function cleanupUploadChunksData(
  uploadId: string,
  storageProvider?: AudioStorageProvider,
): Promise<void> {
  const safeId = uploadId.replace(/[^a-zA-Z0-9_-]/g, "");
  const provider = storageProvider || getAudioStorageStatus().provider;

  // Always clean local directory if present
  try {
    const dir = getLocalUploadSessionDir(safeId);
    if (fs.existsSync(dir)) {
      fs.rmSync(dir, { recursive: true, force: true });
    }
    const legacyMeta = path.join(getChunkUploadsDir(), `${safeId}.meta.json`);
    if (fs.existsSync(legacyMeta)) {
      fs.unlinkSync(legacyMeta);
    }
  } catch {
    // ignore
  }

  if (provider === "vercel-blob" && isBlobStorageConfigured()) {
    try {
      const prefix = `uploads/${safeId}/chunk_`;
      const listed = await list({ prefix, token: getBlobToken() });
      const urls = (listed.blobs || []).map((b) => b.url);
      if (urls.length > 0) {
        await del(urls, { token: getBlobToken() });
      }
    } catch {
      // ignore
    }
  }

  if (provider === "postgres-bytea" && isPostgresStorageConfigured()) {
    try {
      const pool = await getPgPool();
      if (pool) {
        await pool.query(`DELETE FROM meetmind_upload_chunks WHERE upload_id = $1`, [safeId]);
      }
    } catch {
      // ignore
    }
  }
}
