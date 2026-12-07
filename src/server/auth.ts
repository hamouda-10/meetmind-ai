import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { db, type AuthSessionRecord, type UserRecord } from "./db";
import { getDataDir } from "./storage";

const SCRYPT_N = 16384;
const SCRYPT_R = 8;
const SCRYPT_P = 1;
const SCRYPT_KEYLEN = 64;

const ACCESS_TOKEN_TTL_SECONDS = 2 * 60 * 60; // 2 hours
const ACCESS_TOKEN_REMEMBER_TTL_SECONDS = 12 * 60 * 60; // 12 hours
const GUEST_TOKEN_TTL_SECONDS = 12 * 60 * 60; // 12 hours
const REFRESH_TOKEN_TTL_SECONDS = 24 * 60 * 60; // 1 day
const REFRESH_TOKEN_REMEMBER_TTL_SECONDS = 30 * 24 * 60 * 60; // 30 days

let cachedJwtSecret: string | null = null;

export function getJwtSecret(): string {
  if (cachedJwtSecret) return cachedJwtSecret;

  const envSecret = process.env.JWT_SECRET?.trim() || process.env.SESSION_SECRET?.trim();
  if (envSecret && envSecret.length >= 24) {
    cachedJwtSecret = envSecret;
    return cachedJwtSecret;
  }

  // In multi-instance serverless environments (e.g. Vercel), instances do not share ephemeral /tmp.
  // We derive a cryptographically stable secret based on persistent deployment identifiers,
  // guaranteeing that JWT signatures created by Container A verify seamlessly on Container B.
  const deploymentEntropy = [
    process.env.VERCEL_DEPLOYMENT_ID,
    process.env.VERCEL_GIT_COMMIT_SHA,
    process.env.PROJECT_ID,
    process.env.VERCEL_PROJECT_ID,
    process.env.PUBLIC_APP_URL,
    "meetmind-ai-production-auth-stable-seed-2026",
  ]
    .filter(Boolean)
    .join("::");

  const derived = crypto
    .createHmac("sha256", "meetmind-auth-deterministic-signing-salt-v1")
    .update(deploymentEntropy)
    .digest("hex");

  cachedJwtSecret = derived;
  return cachedJwtSecret;
}

export function normalizeEmail(email: string): string {
  return String(email || "")
    .trim()
    .toLowerCase();
}

export function validateEmailAddress(email: string): boolean {
  const clean = normalizeEmail(email);
  if (!clean || clean.length > 254) return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(clean);
}

export interface PasswordStrengthResult {
  valid: boolean;
  checks: {
    minLength: boolean;
    uppercase: boolean;
    lowercase: boolean;
    number: boolean;
    special: boolean;
  };
  error?: string;
}

export function validatePasswordStrength(password: string): PasswordStrengthResult {
  const pwd = typeof password === "string" ? password : "";
  const checks = {
    minLength: pwd.length >= 8,
    uppercase: /[A-Z]/.test(pwd),
    lowercase: /[a-z]/.test(pwd),
    number: /[0-9]/.test(pwd),
    special: /[^A-Za-z0-9]/.test(pwd),
  };
  const valid =
    checks.minLength && checks.uppercase && checks.lowercase && checks.number && checks.special;

  return {
    valid,
    checks,
    error: valid
      ? undefined
      : "Password is too weak. Use at least 8 characters with uppercase, lowercase, number, and special character.",
  };
}

export function hashPasswordSecure(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto
    .scryptSync(password, salt, SCRYPT_KEYLEN, {
      N: SCRYPT_N,
      r: SCRYPT_R,
      p: SCRYPT_P,
    })
    .toString("hex");
  return `scrypt$${salt}$${derived}`;
}

export function verifyPasswordSecure(password: string, storedHash: string): boolean {
  if (!password || !storedHash || typeof storedHash !== "string") return false;
  if (!storedHash.startsWith("scrypt$")) {
    // Reject legacy insecure/placeholder hashes — never accept arbitrary passwords
    return false;
  }

  const parts = storedHash.split("$");
  if (parts.length !== 3) return false;
  const [, salt, expectedHex] = parts;
  if (!salt || !expectedHex) return false;

  try {
    const derived = crypto.scryptSync(password, salt, SCRYPT_KEYLEN, {
      N: SCRYPT_N,
      r: SCRYPT_R,
      p: SCRYPT_P,
    });
    const expectedBuf = Buffer.from(expectedHex, "hex");
    if (derived.length !== expectedBuf.length) return false;
    return crypto.timingSafeEqual(derived, expectedBuf);
  } catch {
    return false;
  }
}

export function hashToken(rawToken: string): string {
  return crypto.createHash("sha256").update(rawToken).digest("hex");
}

function base64UrlEncode(input: Buffer | string): string {
  const buf = typeof input === "string" ? Buffer.from(input, "utf-8") : input;
  return buf.toString("base64").replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
}

function base64UrlDecode(input: string): Buffer {
  const normalized = input.replace(/-/g, "+").replace(/_/g, "/");
  const padLen = (4 - (normalized.length % 4)) % 4;
  return Buffer.from(normalized + "=".repeat(padLen), "base64");
}

export interface JwtClaims {
  sub: string;
  email: string;
  name: string;
  role: UserRecord["role"];
  isGuest: boolean;
  sid: string;
  jti: string;
  iss: string;
  iat: number;
  exp: number;
}

export function signAccessJwt(
  claims: Omit<JwtClaims, "iss" | "iat" | "exp" | "jti">,
  ttlSeconds: number,
): { token: string; jti: string; exp: number } {
  const nowSec = Math.floor(Date.now() / 1000);
  const jti = `jti_${crypto.randomBytes(12).toString("hex")}`;
  const exp = nowSec + ttlSeconds;
  const fullClaims: JwtClaims = {
    ...claims,
    jti,
    iss: "meetmind-ai",
    iat: nowSec,
    exp,
  };

  const headerSegment = base64UrlEncode(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const payloadSegment = base64UrlEncode(JSON.stringify(fullClaims));
  const signingInput = `${headerSegment}.${payloadSegment}`;
  const sig = crypto.createHmac("sha256", getJwtSecret()).update(signingInput).digest();
  const sigSegment = base64UrlEncode(sig);

  return { token: `${signingInput}.${sigSegment}`, jti, exp };
}

export interface RefreshJwtClaims {
  sub: string;
  email: string;
  name: string;
  role: UserRecord["role"];
  isGuest: boolean;
  sid: string;
  jti: string;
  iss: string;
  type: "refresh";
  rememberMe: boolean;
  iat: number;
  exp: number;
}

export function signRefreshJwt(
  claims: Omit<RefreshJwtClaims, "iss" | "iat" | "exp" | "jti" | "type">,
  ttlSeconds: number,
): { token: string; jti: string; exp: number } {
  const nowSec = Math.floor(Date.now() / 1000);
  const jti = `rjti_${crypto.randomBytes(12).toString("hex")}`;
  const exp = nowSec + ttlSeconds;
  const fullClaims: RefreshJwtClaims = {
    ...claims,
    type: "refresh",
    jti,
    iss: "meetmind-ai",
    iat: nowSec,
    exp,
  };

  const headerSegment = base64UrlEncode(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const payloadSegment = base64UrlEncode(JSON.stringify(fullClaims));
  const signingInput = `${headerSegment}.${payloadSegment}`;
  const sig = crypto.createHmac("sha256", getJwtSecret()).update(signingInput).digest();
  const sigSegment = base64UrlEncode(sig);

  return { token: `${signingInput}.${sigSegment}`, jti, exp };
}

export type RefreshJwtVerifyResult =
  | { valid: true; claims: RefreshJwtClaims }
  | { valid: false; reason: "MALFORMED" | "INVALID_SIGNATURE" | "EXPIRED" | "REVOKED" };

export function verifyRefreshJwt(token: string): RefreshJwtVerifyResult {
  if (!token || typeof token !== "string") return { valid: false, reason: "MALFORMED" };
  const parts = token.split(".");
  if (parts.length !== 3) return { valid: false, reason: "MALFORMED" };

  const [headerSeg, payloadSeg, sigSeg] = parts;
  if (!headerSeg || !payloadSeg || !sigSeg) return { valid: false, reason: "MALFORMED" };

  try {
    const signingInput = `${headerSeg}.${payloadSeg}`;
    const expectedSig = crypto.createHmac("sha256", getJwtSecret()).update(signingInput).digest();
    const actualSig = base64UrlDecode(sigSeg);

    if (
      expectedSig.length !== actualSig.length ||
      !crypto.timingSafeEqual(expectedSig, actualSig)
    ) {
      return { valid: false, reason: "INVALID_SIGNATURE" };
    }

    const header = JSON.parse(base64UrlDecode(headerSeg).toString("utf-8"));
    if (header?.alg !== "HS256") return { valid: false, reason: "INVALID_SIGNATURE" };

    const claims = JSON.parse(base64UrlDecode(payloadSeg).toString("utf-8")) as RefreshJwtClaims;
    if (
      !claims?.sub ||
      !claims?.jti ||
      !claims?.exp ||
      claims.iss !== "meetmind-ai" ||
      claims.type !== "refresh"
    ) {
      return { valid: false, reason: "MALFORMED" };
    }

    const nowSec = Math.floor(Date.now() / 1000);
    if (claims.exp <= nowSec) {
      return { valid: false, reason: "EXPIRED" };
    }

    const revokedList = db.get("revokedTokens") || [];
    if (revokedList.some((r) => r.jti === claims.jti)) {
      return { valid: false, reason: "REVOKED" };
    }

    if (claims.sid) {
      const sessions = db.get("authSessions") || [];
      const session = sessions.find((s) => s.id === claims.sid);
      if (session && session.revokedAt) {
        return { valid: false, reason: "REVOKED" };
      }
    }

    return { valid: true, claims };
  } catch {
    return { valid: false, reason: "MALFORMED" };
  }
}

export type JwtVerifyResult =
  | { valid: true; claims: JwtClaims }
  | { valid: false; reason: "MALFORMED" | "INVALID_SIGNATURE" | "EXPIRED" | "REVOKED" };

export function verifyAccessJwt(token: string): JwtVerifyResult {
  if (!token || typeof token !== "string") return { valid: false, reason: "MALFORMED" };
  const parts = token.split(".");
  if (parts.length !== 3) return { valid: false, reason: "MALFORMED" };

  const [headerSeg, payloadSeg, sigSeg] = parts;
  if (!headerSeg || !payloadSeg || !sigSeg) return { valid: false, reason: "MALFORMED" };

  try {
    const signingInput = `${headerSeg}.${payloadSeg}`;
    const expectedSig = crypto.createHmac("sha256", getJwtSecret()).update(signingInput).digest();
    const actualSig = base64UrlDecode(sigSeg);

    if (
      expectedSig.length !== actualSig.length ||
      !crypto.timingSafeEqual(expectedSig, actualSig)
    ) {
      return { valid: false, reason: "INVALID_SIGNATURE" };
    }

    const header = JSON.parse(base64UrlDecode(headerSeg).toString("utf-8"));
    if (header?.alg !== "HS256") return { valid: false, reason: "INVALID_SIGNATURE" };

    const claims = JSON.parse(base64UrlDecode(payloadSeg).toString("utf-8")) as JwtClaims;
    if (!claims?.sub || !claims?.jti || !claims?.exp || claims.iss !== "meetmind-ai") {
      return { valid: false, reason: "MALFORMED" };
    }

    const nowSec = Math.floor(Date.now() / 1000);
    if (claims.exp <= nowSec) {
      return { valid: false, reason: "EXPIRED" };
    }

    const revokedList = db.get("revokedTokens") || [];
    if (revokedList.some((r) => r.jti === claims.jti)) {
      return { valid: false, reason: "REVOKED" };
    }

    // Also verify parent session has not been revoked
    if (claims.sid) {
      const sessions = db.get("authSessions") || [];
      const session = sessions.find((s) => s.id === claims.sid);
      if (session && session.revokedAt) {
        return { valid: false, reason: "REVOKED" };
      }
    }

    return { valid: true, claims };
  } catch {
    return { valid: false, reason: "MALFORMED" };
  }
}

export function computeUserInitials(name: string): string {
  const parts = String(name || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return "MM";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function sanitizePublicUser(user: UserRecord) {
  const isGuest = Boolean(user.isGuest || user.role === "guest");
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    isGuest,
    authProvider: user.authProvider || "local",
    emailVerified: Boolean(user.emailVerified),
    hasPassword: Boolean(user.passwordHash && user.passwordHash.startsWith("scrypt$")),
    avatarUrl: user.avatarUrl || undefined,
    bio: user.bio || "",
    jobTitle: user.jobTitle || "",
    department: user.department || (isGuest ? "Guest Session" : ""),
    organization: user.organization || "",
    initials: computeUserInitials(user.name),
    createdAt: user.createdAt,
    updatedAt: user.updatedAt || user.createdAt,
  };
}

export function createSessionTokens(
  user: UserRecord,
  options: { rememberMe?: boolean; isGuest?: boolean; req?: Request } = {},
) {
  const isGuest = Boolean(options.isGuest || user.isGuest || user.role === "guest");
  const rememberMe = Boolean(options.rememberMe && !isGuest);
  const sessionId = `ses_${Date.now().toString(36)}_${crypto.randomBytes(10).toString("hex")}`;

  const accessTtl = isGuest
    ? GUEST_TOKEN_TTL_SECONDS
    : rememberMe
      ? ACCESS_TOKEN_REMEMBER_TTL_SECONDS
      : ACCESS_TOKEN_TTL_SECONDS;

  const refreshTtl = isGuest
    ? GUEST_TOKEN_TTL_SECONDS
    : rememberMe
      ? REFRESH_TOKEN_REMEMBER_TTL_SECONDS
      : REFRESH_TOKEN_TTL_SECONDS;

  const signedRefresh = signRefreshJwt(
    {
      sub: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      isGuest,
      sid: sessionId,
      rememberMe,
    },
    refreshTtl,
  );
  const rawRefreshToken = signedRefresh.token;

  const userAgent = (options.req?.headers.get("user-agent") || "").slice(0, 200) || undefined;
  const forwardedFor = (
    options.req?.headers.get("x-forwarded-for") ||
    options.req?.headers.get("x-real-ip") ||
    ""
  )
    .split(",")[0]
    ?.trim();
  const ipAddress = forwardedFor ? forwardedFor.slice(0, 64) : undefined;

  const now = Date.now();
  const sessionRecord: AuthSessionRecord = {
    id: sessionId,
    userId: user.id,
    refreshTokenHash: hashToken(rawRefreshToken),
    isGuest,
    rememberMe,
    userAgent,
    ipAddress,
    expiresAt: new Date(now + refreshTtl * 1000).toISOString(),
    createdAt: new Date(now).toISOString(),
    lastUsedAt: new Date(now).toISOString(),
  };

  // Prune expired sessions while adding the new one
  db.update("authSessions", (existing = []) => {
    const active = existing.filter((s) => new Date(s.expiresAt).getTime() > now && !s.revokedAt);
    return [...active.slice(-200), sessionRecord];
  });

  const signedAccess = signAccessJwt(
    {
      sub: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      isGuest,
      sid: sessionId,
    },
    accessTtl,
  );

  return {
    accessToken: signedAccess.token,
    refreshToken: rawRefreshToken,
    expiresAt: new Date(signedAccess.exp * 1000).toISOString(),
    expiresInSeconds: accessTtl,
    refreshMaxAgeSeconds: refreshTtl,
    sessionId,
    rememberMe,
    isGuest,
  };
}

export function revokeSessionAndToken(options: {
  jti?: string;
  exp?: number;
  sessionId?: string;
  refreshToken?: string;
}) {
  const nowSec = Math.floor(Date.now() / 1000);
  const nowIso = new Date().toISOString();

  if (options.jti) {
    db.update("revokedTokens", (existing = []) => {
      const pruned = existing.filter((r) => r.exp > nowSec);
      if (pruned.some((r) => r.jti === options.jti)) return pruned;
      return [
        ...pruned.slice(-500),
        { jti: options.jti!, exp: options.exp || nowSec + ACCESS_TOKEN_REMEMBER_TTL_SECONDS },
      ];
    });
  }

  const refreshHash = options.refreshToken ? hashToken(options.refreshToken) : null;
  if (options.sessionId || refreshHash) {
    db.update("authSessions", (existing = []) =>
      existing.map((s) =>
        (options.sessionId && s.id === options.sessionId) ||
        (refreshHash && s.refreshTokenHash === refreshHash)
          ? { ...s, revokedAt: nowIso }
          : s,
      ),
    );
  }
}

export function revokeAllUserSessions(userId: string) {
  const nowIso = new Date().toISOString();
  db.update("authSessions", (existing = []) =>
    existing.map((s) => (s.userId === userId ? { ...s, revokedAt: nowIso } : s)),
  );
}

export function parseCookies(req: Request): Record<string, string> {
  const header = req.headers.get("cookie") || req.headers.get("Cookie") || "";
  const out: Record<string, string> = {};
  for (const part of header.split(";")) {
    const idx = part.indexOf("=");
    if (idx <= 0) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key) {
      try {
        out[key] = decodeURIComponent(val);
      } catch {
        out[key] = val;
      }
    }
  }
  return out;
}

export function isHttpsRequest(req: Request): boolean {
  const proto = req.headers.get("x-forwarded-proto") || "";
  if (proto.toLowerCase().includes("https")) return true;
  try {
    return new URL(req.url).protocol === "https:";
  } catch {
    return false;
  }
}

export function appendAuthCookies(
  headers: Headers,
  req: Request,
  tokens: {
    accessToken: string;
    refreshToken: string;
    expiresInSeconds: number;
    refreshMaxAgeSeconds: number;
    rememberMe: boolean;
  },
) {
  const https = isHttpsRequest(req);
  const sameSiteAndSecure = https ? "; SameSite=Lax; Secure" : "; SameSite=Lax";
  const accessMaxAge = tokens.rememberMe ? `; Max-Age=${tokens.expiresInSeconds}` : "";
  const refreshMaxAge = tokens.rememberMe ? `; Max-Age=${tokens.refreshMaxAgeSeconds}` : "";

  headers.append(
    "Set-Cookie",
    `meetmind_token=${encodeURIComponent(tokens.accessToken)}; Path=/; HttpOnly${sameSiteAndSecure}${accessMaxAge}`,
  );
  headers.append(
    "Set-Cookie",
    `meetmind_refresh_token=${encodeURIComponent(tokens.refreshToken)}; Path=/; HttpOnly${sameSiteAndSecure}${refreshMaxAge}`,
  );
}

export function appendClearAuthCookies(headers: Headers, req: Request) {
  const https = isHttpsRequest(req);
  const sameSiteAndSecure = https ? "; SameSite=Lax; Secure" : "; SameSite=Lax";
  headers.append(
    "Set-Cookie",
    `meetmind_token=; Path=/; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT; HttpOnly${sameSiteAndSecure}`,
  );
  headers.append(
    "Set-Cookie",
    `meetmind_refresh_token=; Path=/; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT; HttpOnly${sameSiteAndSecure}`,
  );
  headers.append(
    "Set-Cookie",
    `meetmind_refresh_token=; Path=/api; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT; HttpOnly${sameSiteAndSecure}`,
  );
}

export type AuthRequestResult =
  | { ok: true; user: UserRecord; claims: JwtClaims; isGuest: boolean }
  | {
      ok: false;
      status: 401;
      code: "UNAUTHORIZED" | "TOKEN_EXPIRED" | "SESSION_REVOKED";
      error: string;
    };

export function authenticateRequest(req: Request): AuthRequestResult {
  const authHeader = req.headers.get("authorization") || req.headers.get("Authorization") || "";
  const cookies = parseCookies(req);
  let token = "";

  if (authHeader.startsWith("Bearer ")) {
    token = authHeader.slice(7).trim();
  } else if (cookies.meetmind_token) {
    token = cookies.meetmind_token.trim();
  }

  if (!token) {
    return {
      ok: false,
      status: 401,
      code: "UNAUTHORIZED",
      error: "Authentication required. Please sign in to continue.",
    };
  }

  const verified = verifyAccessJwt(token);
  if (!verified.valid) {
    if (verified.reason === "EXPIRED") {
      return {
        ok: false,
        status: 401,
        code: "TOKEN_EXPIRED",
        error: "Session expired. Please sign in again.",
      };
    }
    if (verified.reason === "REVOKED") {
      return {
        ok: false,
        status: 401,
        code: "SESSION_REVOKED",
        error: "Session has been signed out. Please sign in again.",
      };
    }
    return {
      ok: false,
      status: 401,
      code: "UNAUTHORIZED",
      error: "Invalid authentication token.",
    };
  }

  const users = db.get("users") || [];
  let user = users.find(
    (u) =>
      u.id === verified.claims.sub ||
      (verified.claims.email && u.email.toLowerCase() === verified.claims.email.toLowerCase()),
  );

  if (!user) {
    // Reconstruct user principal from cryptographically verified claims for serverless continuity
    const isGuest = Boolean(verified.claims.isGuest || verified.claims.role === "guest");
    user = {
      id: verified.claims.sub,
      email:
        verified.claims.email ||
        (isGuest ? `${verified.claims.sub}@session.meetmind.ai` : "user@meetmind.ai"),
      name: verified.claims.name || (isGuest ? "Guest Explorer" : "MeetMind User"),
      passwordHash: "",
      role: verified.claims.role || (isGuest ? "guest" : "member"),
      authProvider: isGuest ? "guest" : "local",
      emailVerified: true,
      isGuest,
      department: isGuest ? "Guest Session" : "",
      createdAt: new Date(verified.claims.iat * 1000).toISOString(),
    };
    db.update("users", (existing = []) => {
      if (
        existing.some(
          (u) => u.id === user!.id || u.email.toLowerCase() === user!.email.toLowerCase(),
        )
      ) {
        return existing;
      }
      return [...existing, user!];
    });
  }

  return {
    ok: true,
    user,
    claims: verified.claims,
    isGuest: Boolean(verified.claims.isGuest || user.isGuest || user.role === "guest"),
  };
}

/**
 * Signs a short-lived, resource-scoped HMAC media playback/download token so HTML5 `<audio src>`
 * and `<a download>` work reliably even when cookies are blocked/expired or Bearer-only auth is active.
 */
export function signMediaAccessToken(
  userId: string,
  resourceId: string,
  isAdmin = false,
  ttlSeconds = 3600,
): string {
  const payload = base64UrlEncode(
    JSON.stringify({
      sub: userId,
      rid: resourceId,
      adm: isAdmin ? 1 : 0,
      exp: Math.floor(Date.now() / 1000) + ttlSeconds,
      typ: "media",
    }),
  );
  const sig = base64UrlEncode(
    crypto.createHmac("sha256", getJwtSecret()).update(`media.${payload}`).digest(),
  );
  return `${payload}.${sig}`;
}

export function verifyMediaAccessToken(
  token: string,
  expectedResourceId: string,
): { valid: true; userId: string; isAdmin: boolean } | { valid: false } {
  if (!token || typeof token !== "string") return { valid: false };
  const parts = token.split(".");
  if (parts.length !== 2) return { valid: false };
  const [payloadSeg, sigSeg] = parts;
  if (!payloadSeg || !sigSeg) return { valid: false };

  try {
    const expectedSig = crypto
      .createHmac("sha256", getJwtSecret())
      .update(`media.${payloadSeg}`)
      .digest();
    const actualSig = base64UrlDecode(sigSeg);
    if (
      expectedSig.length !== actualSig.length ||
      !crypto.timingSafeEqual(expectedSig, actualSig)
    ) {
      return { valid: false };
    }
    const data = JSON.parse(base64UrlDecode(payloadSeg).toString("utf-8")) as {
      sub?: string;
      rid?: string;
      adm?: number;
      exp?: number;
      typ?: string;
    };
    if (
      data.typ !== "media" ||
      !data.sub ||
      data.rid !== expectedResourceId ||
      !data.exp ||
      data.exp <= Math.floor(Date.now() / 1000)
    ) {
      return { valid: false };
    }
    return { valid: true, userId: data.sub, isAdmin: data.adm === 1 };
  } catch {
    return { valid: false };
  }
}

export interface SignedUploadSessionPayload {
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
  storageProvider: "vercel-blob" | "postgres-bytea" | "local-fs" | "ephemeral-tmp";
  createdAt: number;
  exp: number;
}

export function signUploadSessionToken(
  payload: Omit<SignedUploadSessionPayload, "exp">,
  ttlSeconds = 7200,
): string {
  const encoded = base64UrlEncode(
    JSON.stringify({
      ...payload,
      exp: Math.floor(Date.now() / 1000) + ttlSeconds,
    }),
  );
  const sig = base64UrlEncode(
    crypto.createHmac("sha256", getJwtSecret()).update(`upl.${encoded}`).digest(),
  );
  return `${encoded}.${sig}`;
}

export function verifyUploadSessionToken(token: string): SignedUploadSessionPayload | null {
  if (!token || typeof token !== "string") return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [payloadSeg, sigSeg] = parts;
  if (!payloadSeg || !sigSeg) return null;

  try {
    const expectedSig = crypto
      .createHmac("sha256", getJwtSecret())
      .update(`upl.${payloadSeg}`)
      .digest();
    const actualSig = base64UrlDecode(sigSeg);
    if (
      expectedSig.length !== actualSig.length ||
      !crypto.timingSafeEqual(expectedSig, actualSig)
    ) {
      return null;
    }
    const parsed = JSON.parse(
      base64UrlDecode(payloadSeg).toString("utf-8"),
    ) as SignedUploadSessionPayload;
    if (!parsed?.uploadId || !parsed.userId || !parsed.exp) return null;
    if (parsed.exp <= Math.floor(Date.now() / 1000)) return null;
    return parsed;
  } catch {
    return null;
  }
}
