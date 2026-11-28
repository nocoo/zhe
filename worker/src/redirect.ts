/**
 * Slug-redirect pipeline: KV lookup → native D1 fallback + KV backfill.
 * Runs 100% on Cloudflare edge without touching the origin server.
 */

import { recordClickAsync } from "./analytics";
import { createNotFoundResponse } from "./not-found";
import type { Env, KVLinkData } from "./types";

export const KV_DEFAULT_TTL_SEC = 7 * 24 * 60 * 60;

/**
 * Compute KV put options honoring optional link expiration and a 7-day rolling TTL.
 */
export function buildKvPutOptions(
  expiresAtMs: number | null,
  nowSec = Math.floor(Date.now() / 1000),
): KVNamespacePutOptions {
  if (expiresAtMs != null) {
    const expirationSec = Math.floor(expiresAtMs / 1000);
    if (expirationSec > nowSec + 60) {
      return { expiration: Math.min(expirationSec, nowSec + KV_DEFAULT_TTL_SEC) };
    }
  }
  return { expirationTtl: KV_DEFAULT_TTL_SEC };
}

/**
 * Try resolving the slug via the edge KV namespace.
 *   - Hit & not expired → 307 redirect + fire-and-forget D1 analytics
 *   - Hit but expired   → delete stale KV key + edge 404 response
 *   - Miss / KV error   → return null (caller falls through to D1)
 */
export async function tryKvLookup(
  slug: string,
  ctx: ExecutionContext,
  env: Env,
  request: Request,
): Promise<Response | null> {
  try {
    const kvData = await env.LINKS_KV.get<KVLinkData>(slug, "json");
    if (!kvData) return null;

    if (kvData.expiresAt && Date.now() > kvData.expiresAt) {
      ctx.waitUntil(
        env.LINKS_KV.delete(slug).catch((err) => {
          console.error(`KV delete error for expired slug "${slug}":`, err);
        }),
      );
      return createNotFoundResponse();
    }

    recordClickAsync(ctx, env, kvData.id, request);
    return Response.redirect(kvData.originalUrl, 307);
  } catch (err) {
    console.error(`KV lookup error for slug "${slug}":`, err);
    return null;
  }
}

interface D1LinkRow {
  id: number;
  original_url: string;
  expires_at: number | null;
}

/**
 * KV miss → query native D1 directly:
 *   - found & active → 307 redirect + click analytics + KV backfill
 *   - not found / expired → edge 404 HTML + 60s negative cache tombstone
 *   - D1 error → 503 without caching in negative cache
 */
export async function tryD1Lookup(
  slug: string,
  ctx: ExecutionContext,
  env: Env,
  request: Request,
  cache: Cache,
  negCacheKey: Request,
): Promise<Response> {
  try {
    const row = await env.DB.prepare(
      "SELECT id, original_url, expires_at FROM links WHERE slug = ? LIMIT 1",
    )
      .bind(slug)
      .first<D1LinkRow>();

    if (row && (!row.expires_at || Date.now() <= row.expires_at)) {
      recordClickAsync(ctx, env, row.id, request);
      const kvValue = JSON.stringify({
        id: row.id,
        originalUrl: row.original_url,
        expiresAt: row.expires_at ?? null,
      } satisfies KVLinkData);
      ctx.waitUntil(
        env.LINKS_KV.put(slug, kvValue, buildKvPutOptions(row.expires_at ?? null)).catch((err) => {
          console.error(`KV backfill error for slug "${slug}":`, err);
        }),
      );
      return Response.redirect(row.original_url, 307);
    }

    const notFound = createNotFoundResponse();
    ctx.waitUntil(
      cache.put(negCacheKey, notFound.clone()).catch((err) => {
        console.error(`Neg-cache put error for slug "${slug}":`, err);
      }),
    );
    return notFound;
  } catch (err) {
    console.error(`D1 lookup error for slug "${slug}":`, err);
    return new Response("Service temporarily unavailable", {
      status: 503,
      headers: { "Cache-Control": "no-store" },
    });
  }
}
