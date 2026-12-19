/**
 * API E2E Tests — real HTTP through the local Cloudflare Worker entrypoint
 *
 * Scenarios:
 * 1. GET /api/health — forwarded by Worker to Next.js origin
 * 2. Edge 307 redirect + KV backfill + D1 click analytics (source='worker')
 * 3. Edge 404 HTML for nonexistent and expired slugs
 */
import { afterAll, beforeAll, describe, expect, it } from "bun:test";
import { unwrap } from "../test-utils";
import { apiGet, jsonResponse, url } from "./helpers/http";
import { cleanupTestData, queryD1, resetAndSeedUser, seedLink, testSlug } from "./helpers/seed";

const TEST_USER_ID = "api-root-test-user";

async function waitForClickCount(slug: string, expected: number): Promise<void> {
  const deadline = Date.now() + 5_000;
  while (Date.now() < deadline) {
    const rows = await queryD1<{ clicks: number }>("SELECT clicks FROM links WHERE slug = ?", [
      slug,
    ]);
    if (rows[0]?.clicks === expected) return;
    await new Promise((r) => setTimeout(r, 100));
  }
  const rows = await queryD1<{ clicks: number }>("SELECT clicks FROM links WHERE slug = ?", [slug]);
  expect(unwrap(rows[0]).clicks).toBe(expected);
}

beforeAll(async () => {
  await resetAndSeedUser(TEST_USER_ID);
});

afterAll(async () => {
  await cleanupTestData(TEST_USER_ID);
});

describe("GET /api/health", () => {
  it("returns status ok with version and timestamp via Worker proxy", async () => {
    const res = await apiGet("/api/health");
    const { status, body } = await jsonResponse<{
      status: string;
      version: string;
      timestamp: string;
    }>(res);

    expect(status).toBe(200);
    expect(body.status).toBe("ok");
    expect(body.version).toBeDefined();
    expect(new Date(body.timestamp).toISOString()).toBe(body.timestamp);
  });
});

describe("Edge short link redirects & analytics", () => {
  it("resolves D1 miss → 307, backfills KV, records worker analytics, and serves 2nd hit from KV", async () => {
    const slug = testSlug("edge-flow");
    const { id: linkId } = await seedLink({
      slug,
      originalUrl: "https://example.com/edge-target",
      userId: TEST_USER_ID,
    });

    // 1st hit: KV miss → Worker D1 query → 307 + KV backfill + D1 analytics
    const res1 = await fetch(url(`/${slug}`), {
      redirect: "manual",
      headers: { "user-agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Chrome/120.0" },
    });
    expect(res1.status).toBe(307);
    expect(res1.headers.get("location")).toBe("https://example.com/edge-target");
    await waitForClickCount(slug, 1);

    const analyticsRows = await queryD1<{
      source: string | null;
      device: string | null;
      browser: string | null;
    }>("SELECT source, device, browser FROM analytics WHERE link_id = ?", [linkId]);
    expect(analyticsRows).toHaveLength(1);
    expect(analyticsRows[0]).toMatchObject({
      source: "worker",
      device: "desktop",
      browser: "Chrome",
    });

    // 2nd hit: served from KV (even if origin were offline) + records 2nd click directly to D1
    const res2 = await fetch(url(`/${slug}`), {
      redirect: "manual",
      headers: {
        "user-agent": "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) Safari/605",
      },
    });
    expect(res2.status).toBe(307);
    expect(res2.headers.get("location")).toBe("https://example.com/edge-target");
    await waitForClickCount(slug, 2);
  });

  it("returns edge 404 HTML for a non-existent slug", async () => {
    const res = await fetch(url("/nonexistent-never-exists"), { redirect: "manual" });
    expect(res.status).toBe(404);
    expect(res.headers.get("content-type")).toContain("text/html");
    const html = await res.text();
    expect(html).toContain("404");
    expect(html).toContain("返回首页");
  });

  it("returns edge 404 HTML for an expired slug", async () => {
    const slug = testSlug("edge-expired");
    await seedLink({
      slug,
      originalUrl: "https://expired.example.com",
      expiresAt: new Date(Date.now() - 86_400_000).toISOString(),
      userId: TEST_USER_ID,
    });

    const res = await fetch(url(`/${slug}`), { redirect: "manual" });
    expect(res.status).toBe(404);
    const html = await res.text();
    expect(html).toContain("404");
    expect(html).toContain("返回首页");
  });
});
