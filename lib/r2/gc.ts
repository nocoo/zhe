import { executeD1Batch, executeD1Query } from "@/lib/db/d1-client";
import { deleteR2Object, deleteR2Objects } from "./client";

export async function enqueueR2Deletion(
  key: string,
  userId: string,
  now = Date.now(),
): Promise<void> {
  // The timestamp also identifies this cleanup request. Advance even within
  // the same millisecond so an in-flight DELETE cannot acknowledge newer work.
  await executeD1Query(
    `INSERT INTO r2_deletions(key,user_id,created_at) VALUES(?,?,?)
    ON CONFLICT(key) DO UPDATE SET created_at=MAX(r2_deletions.created_at+1,excluded.created_at)`,
    [key, userId, now],
  );
}

/** Also protects uploads that have been reserved but not published yet. */
export async function connectorStorageKeys(): Promise<string[]> {
  const rows = await executeD1Query<{ r2_key: string }>(
    `SELECT r2_key FROM x_media UNION ALL SELECT r2_key FROM screenshot_jobs
      WHERE r2_key IS NOT NULL AND (state='complete' OR (state='running' AND lease_until>?))`,
    [Date.now()],
  );
  return rows.map((row) => row.r2_key);
}

async function drainIndividually(
  items: ReadonlyArray<{ key: string; created_at: number }>,
): Promise<number> {
  let deleted = 0;
  for (const { key, created_at } of items) {
    try {
      await deleteR2Object(key);
      await executeD1Query("DELETE FROM r2_deletions WHERE key=? AND created_at=?", [
        key,
        created_at,
      ]);
      deleted++;
    } catch {
      // Durable queue retains the exact key for the next poll / cleanup cron.
    }
  }
  return deleted;
}

/** Deletions survive restarts and R2 failures; every caller uses the same queue. */
export async function drainR2Deletions(userId?: string, now = Date.now()): Promise<number> {
  const publicDomain = (process.env.R2_PUBLIC_DOMAIN ?? "").replace(/\/$/, "");
  const [, pendingRows] = await executeD1Batch<{ key: string; created_at: number }>([
    {
      sql: `DELETE FROM x_media WHERE state <> 'published' AND created_at < ?
    AND NOT EXISTS(SELECT 1 FROM x_bookmarks x WHERE x.link_id=x_media.link_id AND x.state='running' AND x.lease_until > ?)
    ${userId ? "AND user_id=?" : ""}`,
      params: [now - 3_600_000, now, ...(userId ? [userId] : [])],
    },
    {
      sql: `SELECT key,created_at FROM r2_deletions d
    WHERE NOT EXISTS(SELECT 1 FROM uploads WHERE key=d.key)
      AND NOT EXISTS(SELECT 1 FROM x_media WHERE r2_key=d.key)
      AND NOT EXISTS(SELECT 1 FROM screenshot_jobs WHERE r2_key=d.key AND (state='complete' OR (state='running' AND lease_until>?)))
      AND NOT EXISTS(SELECT 1 FROM links WHERE screenshot_url=? || '/' || d.key)
      ${userId ? "AND user_id=?" : ""}
    ORDER BY created_at LIMIT 100`,
      params: [now, publicDomain, ...(userId ? [userId] : [])],
    },
  ]);

  const pending = pendingRows ?? [];
  if (pending.length === 0) return 0;

  const recheckNow = Math.max(now, Date.now());
  const rechecks = await executeD1Batch<Record<string, unknown>>(
    pending.map(({ key }) => ({
      sql: `SELECT 1 FROM uploads WHERE key=?
      UNION ALL SELECT 1 FROM x_media WHERE r2_key=?
      UNION ALL SELECT 1 FROM screenshot_jobs WHERE r2_key=? AND (state='complete' OR (state='running' AND lease_until>?))
      UNION ALL SELECT 1 FROM links WHERE screenshot_url=? LIMIT 1`,
      params: [key, key, key, recheckNow, `${publicDomain}/${key}`],
    })),
  );

  const unreferenced = pending.filter((_, idx) => (rechecks[idx]?.length ?? 0) === 0);
  if (unreferenced.length === 0) return 0;

  if (unreferenced.length === 1) {
    return drainIndividually(unreferenced);
  }

  try {
    const removed = await deleteR2Objects(unreferenced.map((p) => p.key));
    if (removed === unreferenced.length) {
      await executeD1Batch(
        unreferenced.map(({ key, created_at }) => ({
          sql: "DELETE FROM r2_deletions WHERE key=? AND created_at=?",
          params: [key, created_at],
        })),
      );
      return unreferenced.length;
    }
  } catch {
    // Fall back to per-key delete + ack so surviving keys make progress.
  }

  return drainIndividually(unreferenced);
}
