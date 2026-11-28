/**
 * zhe-edge — Cloudflare Worker for zhe.to
 *
 * Full proxy for zhe.to — resolves short link redirects (KV + D1) and 404s
 * natively at the edge without touching the origin, while forwarding dashboard,
 * API, and static requests to the origin (origin.zhe.to).
 *
 * Also exposes D1 and KV binding proxies for origin management requests.
 *
 * Cron trigger (every 30 min):
 *   POST /api/cron/cleanup → delete expired tmp files & R2 deletion queue
 */

import { handleD1Batch, handleD1Query } from "./d1-proxy";
import { forwardToOrigin } from "./forward";
import { handleKvStatus, handleKvSync } from "./kv-proxy";
import { tryD1Lookup, tryKvLookup } from "./redirect";
import type { Env } from "./types";

export type { Env };

// ─── Reserved Paths ─────────────────────────────────────────────────────────
// Must stay in sync with lib/constants.ts RESERVED_PATHS.

const RESERVED_PATHS = new Set([
  "login",
  "logout",
  "auth",
  "callback",
  "dashboard",
  "api",
  "admin",
  "live",
  "_next",
  "static",
  "favicon.ico",
  "robots.txt",
  "sitemap.xml",
]);

function isReservedPath(segment: string): boolean {
  return RESERVED_PATHS.has(segment.toLowerCase());
}

// ─── Static Asset Detection ─────────────────────────────────────────────────
// Same extensions excluded by Next.js middleware matcher.

const STATIC_EXTENSIONS = new Set([".png", ".ico", ".svg", ".jpg", ".jpeg", ".webp"]);

function isStaticAsset(pathname: string): boolean {
  const dot = pathname.lastIndexOf(".");
  if (dot === -1) return false;
  return STATIC_EXTENSIONS.has(pathname.slice(dot).toLowerCase());
}

async function handleFetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
  const url = new URL(request.url);
  const { pathname } = url;

  // 0. Internal D1 & KV binding proxy endpoints — checked BEFORE reserved path logic
  if (pathname === "/api/d1-query" && request.method === "POST") {
    return handleD1Query(request, env);
  }
  if (pathname === "/api/d1-batch" && request.method === "POST") {
    return handleD1Batch(request, env);
  }
  if (pathname === "/api/kv-sync" && request.method === "POST") {
    return handleKvSync(request, env);
  }
  if (pathname === "/api/kv-status" && request.method === "GET") {
    return handleKvStatus(request, env);
  }

  // 1. Root path, static assets → forward to origin
  if (pathname === "/" || pathname === "" || isStaticAsset(pathname)) {
    return forwardToOrigin(request, env);
  }

  // 2. Extract first path segment; reserved + multi-segment → forward to origin
  const slug = pathname.slice(1).split("/")[0] ?? "";
  if (isReservedPath(slug) || pathname.slice(1).includes("/")) {
    return forwardToOrigin(request, env);
  }

  // 3. KV lookup for potential slug
  const kvResult = await tryKvLookup(slug, ctx, env, request);
  if (kvResult) return kvResult;

  // 4. Negative cache: a recent confirmed 404 for this slug.
  //    Placed AFTER KV lookup so a freshly-created slug is never masked by a
  //    stale tombstone from the same colo.
  const cache = caches.default;
  const negCacheKey = new Request(`https://neg-cache.internal/${slug}`);
  const cached = await cache.match(negCacheKey);
  if (cached) return cached;

  // 5. Native D1 fallback + KV backfill / edge 404
  return tryD1Lookup(slug, ctx, env, request, cache, negCacheKey);
}

// ─── Scheduled Handler (cron) ───────────────────────────────────────────────

async function handleScheduled(
  _controller: ScheduledController,
  env: Env,
  ctx: ExecutionContext,
): Promise<void> {
  const originBase = env.ORIGIN_URL.replace(/\/$/, "");

  ctx.waitUntil(
    fetch(`${originBase}/api/cron/cleanup`, {
      method: "POST",
      headers: { Authorization: `Bearer ${env.WORKER_SECRET}` },
    })
      .then(async (res) => {
        if (!res.ok) {
          const text = await res.text().catch(() => "");
          console.error(`Cleanup cron failed (${res.status}): ${text}`);
        } else {
          const data = await res.json().catch(() => ({}));
          console.log("Cleanup cron result:", JSON.stringify(data));
        }
      })
      .catch((err) => {
        console.error("Cleanup cron fetch error:", err);
      }),
  );
}

// ─── Worker Export ──────────────────────────────────────────────────────────

export default {
  fetch: handleFetch,
  scheduled: handleScheduled,
} satisfies ExportedHandler<Env>;
