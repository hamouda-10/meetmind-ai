/**
 * Registers background promises with Vercel's serverless request context (`waitUntil`) when running
 * on Vercel Functions, while executing normally on local/VPS Node.js servers.
 * Prevents Vercel from freezing the Lambda CPU immediately after returning `202 Accepted` or
 * before asynchronous remote database flushes complete.
 */
interface VercelRequestContextValue {
  waitUntil?: (promise: Promise<unknown>) => void;
}

interface VercelRequestContextReader {
  get?: () => VercelRequestContextValue | undefined;
}

const VERCEL_CONTEXT_SYMBOL = Symbol.for("@vercel/request-context");

export function runInBackground(promise: Promise<unknown>): void {
  const safePromise = promise.catch((err) => {
    console.error(
      "[BackgroundTask] Unhandled async error:",
      err instanceof Error ? err.message : err,
    );
  });

  try {
    const g = globalThis as Record<symbol, unknown>;
    const reader = g[VERCEL_CONTEXT_SYMBOL] as VercelRequestContextReader | undefined;
    const ctx = reader?.get?.();
    if (ctx && typeof ctx.waitUntil === "function") {
      ctx.waitUntil(safePromise);
    }
  } catch {
    // Ignore outside Vercel request scope
  }
}
