#!/usr/bin/env bun
/**
 * Manual full D1 → KV sync script.
 *
 * Triggers a full D1 → KV reconciliation inside the zhe-edge Worker.
 * Useful for initial population, disaster recovery, or verifying consistency.
 *
 * Required env vars (reads from .env.local automatically via Bun):
 *   D1_PROXY_URL
 *   D1_PROXY_SECRET
 *
 * Usage:
 *   bun run sync-kv            # run full sync
 *   bun run sync-kv --dry-run  # fetch links from D1 but skip KV writes
 */

import { getAllLinksForKV } from "../lib/db";
import { isKVConfigured, kvFullSync } from "../lib/kv/client";

const isDryRun = process.argv.includes("--dry-run");

async function main() {
  console.log("=== D1 → KV Full Sync ===");
  console.log(`Mode: ${isDryRun ? "DRY RUN (no writes)" : "LIVE"}`);
  console.log();

  if (!isKVConfigured()) {
    console.error(
      "Error: KV proxy not configured. Ensure D1_PROXY_URL and D1_PROXY_SECRET are set.",
    );
    process.exit(1);
  }
  console.log("Worker proxy credentials: OK");

  if (isDryRun) {
    console.log("Fetching links from D1...");
    const startFetch = Date.now();
    const links = await getAllLinksForKV();
    const fetchDurationMs = Date.now() - startFetch;
    console.log(`Fetched ${links.length} links from D1 (${fetchDurationMs}ms)`);
    console.log(`Dry run complete. Would sync ${links.length} links to KV.`);
    for (const link of links.slice(0, 5)) {
      console.log(`  ${link.slug} → ${link.originalUrl}`);
    }
    if (links.length > 5) {
      console.log(`  ... and ${links.length - 5} more`);
    }
    process.exit(0);
  }

  console.log("Triggering Worker /api/kv-sync full-sync...");
  const result = await kvFullSync();
  if (result.error) {
    console.error("Sync failed:", result.error);
    process.exit(1);
  }

  console.log();
  console.log("=== Sync Complete ===");
  console.log(`Total active links: ${result.total}`);
  console.log(`Synced:             ${result.synced}`);
  console.log(`Failed:             ${result.failed}`);
  console.log(`Deleted orphans:    ${result.deleted}`);
  console.log(`Duration:           ${result.durationMs}ms`);

  if (result.failed > 0) {
    console.error(`\nWarning: ${result.failed} links failed to sync.`);
    process.exit(1);
  }
}

main().catch((err) => {
  console.error("Unexpected error:", err);
  process.exit(1);
});
