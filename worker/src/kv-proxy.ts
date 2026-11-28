import { parseJson, verifyAuth } from "./d1-proxy";
import { buildKvPutOptions } from "./redirect";
import type { Env, KVLinkData } from "./types";

interface KvPutRequest {
  action: "put";
  slug: string;
  data: KVLinkData;
}

interface KvDeleteRequest {
  action: "delete";
  slug: string;
}

interface KvBulkPutRequest {
  action: "bulk-put";
  entries: Array<{ slug: string; data: KVLinkData }>;
}

interface KvFullSyncRequest {
  action: "full-sync";
}

type KvSyncRequest = KvPutRequest | KvDeleteRequest | KvBulkPutRequest | KvFullSyncRequest;

function isValidLinkData(data: unknown): data is KVLinkData {
  if (!data || typeof data !== "object") return false;
  const candidate = data as Record<string, unknown>;
  return (
    typeof candidate.id === "number" &&
    typeof candidate.originalUrl === "string" &&
    candidate.originalUrl.length > 0 &&
    (candidate.expiresAt === null ||
      candidate.expiresAt === undefined ||
      typeof candidate.expiresAt === "number")
  );
}

async function putEntriesInChunks(
  env: Env,
  entries: Array<{ slug: string; data: KVLinkData }>,
): Promise<{ synced: number; failed: number }> {
  const CHUNK_SIZE = 50;
  let synced = 0;
  let failed = 0;

  for (let i = 0; i < entries.length; i += CHUNK_SIZE) {
    const chunk = entries.slice(i, i + CHUNK_SIZE);
    const settled = await Promise.allSettled(
      chunk.map((entry) =>
        env.LINKS_KV.put(
          entry.slug,
          JSON.stringify({
            id: entry.data.id,
            originalUrl: entry.data.originalUrl,
            expiresAt: entry.data.expiresAt ?? null,
          } satisfies KVLinkData),
          buildKvPutOptions(entry.data.expiresAt ?? null),
        ),
      ),
    );
    for (const outcome of settled) {
      if (outcome.status === "fulfilled") synced++;
      else failed++;
    }
  }

  return { synced, failed };
}

async function listAllKvKeys(env: Env): Promise<string[]> {
  const keys: string[] = [];
  let cursor: string | undefined;
  do {
    const page = await env.LINKS_KV.list(cursor ? { cursor } : undefined);
    for (const key of page.keys) {
      keys.push(key.name);
    }
    cursor = page.list_complete ? undefined : page.cursor;
  } while (cursor);
  return keys;
}

async function handleFullSync(env: Env): Promise<Response> {
  const start = Date.now();
  const result = await env.DB.prepare("SELECT id, slug, original_url, expires_at FROM links").all<{
    id: number;
    slug: string;
    original_url: string;
    expires_at: number | null;
  }>();

  const now = Date.now();
  const activeEntries = result.results
    .filter((row) => !row.expires_at || row.expires_at > now)
    .map((row) => ({
      slug: row.slug,
      data: {
        id: row.id,
        originalUrl: row.original_url,
        expiresAt: row.expires_at ?? null,
      } satisfies KVLinkData,
    }));

  const { synced, failed } = await putEntriesInChunks(env, activeEntries);

  let deleted = 0;
  if (failed === 0) {
    const activeSlugs = new Set(activeEntries.map((entry) => entry.slug));
    const existingKeys = await listAllKvKeys(env);
    const orphans = existingKeys.filter((key) => !activeSlugs.has(key));
    const CHUNK_SIZE = 50;
    for (let i = 0; i < orphans.length; i += CHUNK_SIZE) {
      const chunk = orphans.slice(i, i + CHUNK_SIZE);
      const settled = await Promise.allSettled(chunk.map((key) => env.LINKS_KV.delete(key)));
      for (const outcome of settled) {
        if (outcome.status === "fulfilled") deleted++;
      }
    }
  }

  return Response.json({
    success: failed === 0,
    synced,
    failed,
    deleted,
    total: activeEntries.length,
    durationMs: Date.now() - start,
  });
}

export async function handleKvSync(request: Request, env: Env): Promise<Response> {
  const authError = verifyAuth(request, env);
  if (authError) return authError;

  const parsed = await parseJson<KvSyncRequest>(request);
  if (parsed instanceof Response) return parsed;

  switch (parsed.action) {
    case "put": {
      if (typeof parsed.slug !== "string" || !parsed.slug || !isValidLinkData(parsed.data)) {
        return Response.json({ success: false, error: "Invalid put payload" }, { status: 400 });
      }
      const payload: KVLinkData = {
        id: parsed.data.id,
        originalUrl: parsed.data.originalUrl,
        expiresAt: parsed.data.expiresAt ?? null,
      };
      await env.LINKS_KV.put(
        parsed.slug,
        JSON.stringify(payload),
        buildKvPutOptions(payload.expiresAt),
      );
      return Response.json({ success: true });
    }
    case "delete": {
      if (typeof parsed.slug !== "string" || !parsed.slug) {
        return Response.json({ success: false, error: "Invalid delete payload" }, { status: 400 });
      }
      await env.LINKS_KV.delete(parsed.slug);
      return Response.json({ success: true });
    }
    case "bulk-put": {
      if (!Array.isArray(parsed.entries)) {
        return Response.json(
          { success: false, error: "Invalid bulk-put payload" },
          { status: 400 },
        );
      }
      const valid = parsed.entries.filter(
        (entry) =>
          entry && typeof entry.slug === "string" && entry.slug && isValidLinkData(entry.data),
      );
      if (valid.length !== parsed.entries.length) {
        return Response.json({ success: false, error: "Invalid bulk-put entry" }, { status: 400 });
      }
      const { synced, failed } = await putEntriesInChunks(env, valid);
      return Response.json({ success: failed === 0, synced, failed });
    }
    case "full-sync": {
      return handleFullSync(env);
    }
    default:
      return Response.json({ success: false, error: "Unknown action" }, { status: 400 });
  }
}

export async function handleKvStatus(request: Request, env: Env): Promise<Response> {
  const authError = verifyAuth(request, env);
  if (authError) return authError;

  const keys = await listAllKvKeys(env);
  return Response.json({ success: true, kvKeyCount: keys.length });
}
