/**
 * Cloudflare KV client routed through the zhe-edge Worker binding proxy.
 *
 * Uses the same D1_PROXY_URL + D1_PROXY_SECRET credentials as d1-client.ts,
 * eliminating the need for a Cloudflare Management API token on the origin.
 *
 * Design principles:
 * - Mutations (`kvPutLink`, `kvDeleteLink`) are fire-and-forget safe: failures
 *   are logged, never thrown.
 * - When D1_PROXY_URL / D1_PROXY_SECRET is absent, every function silently
 *   returns without performing any I/O.
 * - Every fetch uses AbortSignal.timeout to prevent hung requests.
 */

const KV_FETCH_TIMEOUT_MS = 3_000;
const KV_BULK_TIMEOUT_MS = 10_000;
const KV_FULL_SYNC_TIMEOUT_MS = 30_000;
const KV_STATUS_TIMEOUT_MS = 5_000;

/** Minimal data stored per slug in KV — only what the redirect Worker needs. */
export interface KVLinkData {
  id: number;
  originalUrl: string;
  expiresAt: number | null; // epoch ms, null = never expires
}

export interface KVFullSyncResult {
  synced: number;
  failed: number;
  deleted: number;
  total: number;
  durationMs: number;
  error?: string;
}

interface ProxyCredentials {
  url: string;
  secret: string;
}

function getProxyCredentials(): ProxyCredentials | null {
  const url = process.env.D1_PROXY_URL;
  const secret = process.env.D1_PROXY_SECRET;
  if (!url || !secret) return null;
  return { url: url.replace(/\/$/, ""), secret };
}

function proxyHeaders(secret: string, withJson = true): Record<string, string> {
  return {
    Authorization: `Bearer ${secret}`,
    ...(withJson ? { "Content-Type": "application/json" } : {}),
  };
}

/** Check whether the Worker KV proxy is configured in the current environment. */
export function isKVConfigured(): boolean {
  return getProxyCredentials() !== null;
}

/**
 * Write (or overwrite) a link entry in KV via Worker /api/kv-sync.
 * Fire-and-forget safe — logs failures and never throws.
 */
export async function kvPutLink(slug: string, data: KVLinkData): Promise<void> {
  const creds = getProxyCredentials();
  if (!creds) return;

  try {
    const response = await fetch(`${creds.url}/api/kv-sync`, {
      method: "POST",
      headers: proxyHeaders(creds.secret),
      body: JSON.stringify({ action: "put", slug, data }),
      signal: AbortSignal.timeout(KV_FETCH_TIMEOUT_MS),
    });

    if (!response.ok) {
      const text = await response.text();
      console.error(`KV put failed for slug "${slug}":`, response.status, text);
    }
  } catch (err) {
    console.error(`KV put error for slug "${slug}":`, err);
  }
}

/**
 * Delete a link entry from KV via Worker /api/kv-sync.
 * Fire-and-forget safe — logs failures and never throws.
 */
export async function kvDeleteLink(slug: string): Promise<void> {
  const creds = getProxyCredentials();
  if (!creds) return;

  try {
    const response = await fetch(`${creds.url}/api/kv-sync`, {
      method: "POST",
      headers: proxyHeaders(creds.secret),
      body: JSON.stringify({ action: "delete", slug }),
      signal: AbortSignal.timeout(KV_FETCH_TIMEOUT_MS),
    });

    if (!response.ok) {
      const text = await response.text();
      console.error(`KV delete failed for slug "${slug}":`, response.status, text);
    }
  } catch (err) {
    console.error(`KV delete error for slug "${slug}":`, err);
  }
}

/**
 * Bulk-write multiple link entries to KV via Worker /api/kv-sync.
 */
export async function kvBulkPutLinks(
  entries: Array<{ slug: string; data: KVLinkData }>,
): Promise<{ success: number; failed: number }> {
  const creds = getProxyCredentials();
  if (!creds || entries.length === 0) return { success: 0, failed: 0 };

  const BATCH_SIZE = 500;
  let success = 0;
  let failed = 0;

  for (let i = 0; i < entries.length; i += BATCH_SIZE) {
    const batch = entries.slice(i, i + BATCH_SIZE);
    try {
      const response = await fetch(`${creds.url}/api/kv-sync`, {
        method: "POST",
        headers: proxyHeaders(creds.secret),
        body: JSON.stringify({ action: "bulk-put", entries: batch }),
        signal: AbortSignal.timeout(KV_BULK_TIMEOUT_MS),
      });

      if (response.ok) {
        const json = (await response.json()) as { synced?: number; failed?: number };
        success += json.synced ?? batch.length;
        failed += json.failed ?? 0;
      } else {
        const text = await response.text();
        console.error(`KV bulk put failed (batch ${i / BATCH_SIZE}):`, response.status, text);
        failed += batch.length;
      }
    } catch (err) {
      console.error(`KV bulk put error (batch ${i / BATCH_SIZE}):`, err);
      failed += batch.length;
    }
  }

  return { success, failed };
}

/**
 * Trigger a manual full D1 → KV sync inside the Worker.
 */
export async function kvFullSync(): Promise<KVFullSyncResult> {
  const creds = getProxyCredentials();
  if (!creds) {
    return {
      synced: 0,
      failed: 0,
      deleted: 0,
      total: 0,
      durationMs: 0,
      error: "KV not configured",
    };
  }

  try {
    const response = await fetch(`${creds.url}/api/kv-sync`, {
      method: "POST",
      headers: proxyHeaders(creds.secret),
      body: JSON.stringify({ action: "full-sync" }),
      signal: AbortSignal.timeout(KV_FULL_SYNC_TIMEOUT_MS),
    });

    if (!response.ok) {
      const text = await response.text();
      return {
        synced: 0,
        failed: 0,
        deleted: 0,
        total: 0,
        durationMs: 0,
        error: `Worker KV full-sync failed (${response.status}): ${text}`,
      };
    }

    const json = (await response.json()) as Partial<KVFullSyncResult>;
    return {
      synced: json.synced ?? 0,
      failed: json.failed ?? 0,
      deleted: json.deleted ?? 0,
      total: json.total ?? 0,
      durationMs: json.durationMs ?? 0,
    };
  } catch (err) {
    return {
      synced: 0,
      failed: 0,
      deleted: 0,
      total: 0,
      durationMs: 0,
      error: err instanceof Error ? err.message : String(err),
    };
  }
}

/**
 * Fetch the live KV key count from Worker /api/kv-status.
 */
export async function kvGetStatus(): Promise<{ kvKeyCount: number | null; error?: boolean }> {
  const creds = getProxyCredentials();
  if (!creds) return { kvKeyCount: null };

  try {
    const response = await fetch(`${creds.url}/api/kv-status`, {
      method: "GET",
      headers: proxyHeaders(creds.secret, false),
      signal: AbortSignal.timeout(KV_STATUS_TIMEOUT_MS),
    });

    if (!response.ok) {
      return { kvKeyCount: null, error: true };
    }

    const json = (await response.json()) as { kvKeyCount?: number };
    return { kvKeyCount: typeof json.kvKeyCount === "number" ? json.kvKeyCount : null };
  } catch {
    return { kvKeyCount: null, error: true };
  }
}
