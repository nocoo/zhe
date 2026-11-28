/**
 * Unit tests for zhe-edge Cloudflare Worker.
 *
 * Tests the Worker's fetch handler by mocking KV, ExecutionContext,
 * Cache API, and the origin fetch. Covers:
 * - Reserved path forwarding
 * - Static asset forwarding
 * - Root path forwarding
 * - KV hit → 307 redirect + analytics
 * - KV hit with expired link → forward to origin (shows real 404 page)
 * - KV miss → negative cache check → lookup API → 307 redirect + KV backfill
 * - KV miss → lookup API miss → forward to origin (404 page) + negative cache tombstone
 * - KV error → lookup API fallback → forwardToOrigin
 * - Negative cache hit → cached 404
 * - Multi-segment paths → forward to origin
 * - Scheduled handler (cron) → POST /api/cron/cleanup + POST /api/cron/sync-kv on origin
 */

import { beforeEach, describe, expect, it, vi } from "vitest";

// ─── Mock Types ─────────────────────────────────────────────────────────────

interface MockKV {
  get: ReturnType<typeof vi.fn>;
  put: ReturnType<typeof vi.fn>;
  delete: ReturnType<typeof vi.fn>;
  list: ReturnType<typeof vi.fn>;
}

interface MockD1PreparedStatement {
  bind: ReturnType<typeof vi.fn>;
  all: ReturnType<typeof vi.fn>;
  first: ReturnType<typeof vi.fn>;
}

interface MockD1Database {
  prepare: ReturnType<typeof vi.fn>;
  batch: ReturnType<typeof vi.fn>;
}

interface MockEnv {
  LINKS_KV: MockKV;
  DB: MockD1Database;
  ORIGIN_URL: string;
  WORKER_SECRET: string;
  D1_PROXY_SECRET: string;
}

interface MockCtx {
  waitUntil: ReturnType<typeof vi.fn>;
}

interface MockScheduledController {
  scheduledTime: number;
  cron: string;
  noRetry: ReturnType<typeof vi.fn>;
}

// ─── Cache API Mock ─────────────────────────────────────────────────────────

const mockCache = {
  match: vi.fn().mockResolvedValue(undefined),
  put: vi.fn().mockResolvedValue(undefined),
};

Object.defineProperty(globalThis, "caches", {
  value: { default: mockCache },
  writable: true,
  configurable: true,
});

// ─── Crypto API Mock (timingSafeEqual) ──────────────────────────────────────
// Cloudflare Workers runtime has crypto.subtle.timingSafeEqual, but Node/Bun doesn't.
// Mock it for test environment.

if (!globalThis.crypto?.subtle?.timingSafeEqual) {
  const originalCrypto = globalThis.crypto || {};
  const originalSubtle = originalCrypto.subtle || {};
  Object.defineProperty(globalThis, "crypto", {
    value: {
      ...originalCrypto,
      subtle: {
        ...originalSubtle,
        timingSafeEqual: (a: ArrayBuffer, b: ArrayBuffer) => {
          const aView = new Uint8Array(a);
          const bView = new Uint8Array(b);
          if (aView.length !== bView.length) return false;
          let result = 0;
          for (let i = 0; i < aView.length; i++) {
            result |= aView[i] ^ bView[i];
          }
          return result === 0;
        },
      },
    },
    writable: true,
    configurable: true,
  });
}

// ─── Import Worker (dynamic to allow global fetch mock) ─────────────────────

let worker: {
  fetch: (request: Request, env: MockEnv, ctx: MockCtx) => Promise<Response>;
  scheduled: (controller: MockScheduledController, env: MockEnv, ctx: MockCtx) => Promise<void>;
};

beforeEach(async () => {
  vi.restoreAllMocks();
  mockCache.match.mockReset().mockResolvedValue(undefined);
  mockCache.put.mockReset().mockResolvedValue(undefined);
  // Dynamic import to pick up fresh module state
  const mod = await import("../src/index.js");
  worker = mod.default as unknown as typeof worker;
});

// ─── Helpers ────────────────────────────────────────────────────────────────

function makeEnv(overrides?: Partial<MockEnv>): MockEnv {
  return {
    LINKS_KV: {
      get: vi.fn().mockResolvedValue(null),
      put: vi.fn().mockResolvedValue(undefined),
      delete: vi.fn().mockResolvedValue(undefined),
      list: vi.fn().mockResolvedValue({ keys: [], list_complete: true }),
    },
    DB: {
      prepare: vi.fn().mockImplementation(
        () =>
          ({
            bind: vi.fn().mockReturnThis(),
            all: vi.fn().mockResolvedValue({ results: [], meta: { changes: 0, last_row_id: 0 } }),
            first: vi.fn().mockResolvedValue(null),
          }) as MockD1PreparedStatement,
      ),
      batch: vi.fn().mockResolvedValue([]),
    },
    ORIGIN_URL: "https://origin.zhe.to",
    WORKER_SECRET: "test-worker-secret",
    D1_PROXY_SECRET: "test-d1-proxy-secret",
    ...overrides,
  };
}

function makeCtx(): MockCtx {
  return { waitUntil: vi.fn() };
}

function makeRequest(path: string, options?: RequestInit): Request {
  return new Request(`https://zhe.to${path}`, options);
}

/** Stub global fetch to return a mock origin response. */
function stubOriginFetch(status = 200, body = "origin response") {
  const mockFn = vi.fn().mockResolvedValue(new Response(body, { status }));
  globalThis.fetch = mockFn;
  return mockFn;
}

// ─── Tests ──────────────────────────────────────────────────────────────────

describe("zhe-edge Worker — fetch handler", () => {
  describe("forwarding to origin", () => {
    it("forwards root path / to origin", async () => {
      const fetchMock = stubOriginFetch();
      const env = makeEnv();
      const res = await worker.fetch(makeRequest("/"), env, makeCtx());

      expect(fetchMock).toHaveBeenCalledTimes(1);
      const [url] = fetchMock.mock.calls[0];
      expect(url).toBe("https://origin.zhe.to/");
      expect(res.status).toBe(200);
    });

    it.each([
      "/dashboard",
      "/dashboard/links",
      "/api/health",
      "/api/cron/sync-kv",
      "/auth/callback",
      "/login",
      "/logout",
      "/admin",
      "/live",
      "/_next/static/chunk.js",
      "/static/logo.png",
      "/favicon.ico",
      "/robots.txt",
      "/sitemap.xml",
    ])("forwards reserved path %s to origin", async (path) => {
      const fetchMock = stubOriginFetch();
      const env = makeEnv();
      const res = await worker.fetch(makeRequest(path), env, makeCtx());

      expect(fetchMock).toHaveBeenCalledTimes(1);
      expect(res.status).toBe(200);
    });

    it.each([".png", ".ico", ".svg", ".jpg", ".jpeg", ".webp"])(
      "forwards static asset with extension %s to origin",
      async (ext) => {
        const fetchMock = stubOriginFetch();
        const env = makeEnv();
        const res = await worker.fetch(makeRequest(`/image${ext}`), env, makeCtx());

        expect(fetchMock).toHaveBeenCalledTimes(1);
        expect(res.status).toBe(200);
      },
    );

    it("forwards multi-segment paths to origin (e.g. /slug/extra)", async () => {
      const fetchMock = stubOriginFetch();
      const env = makeEnv();
      const res = await worker.fetch(makeRequest("/abc/extra"), env, makeCtx());

      expect(fetchMock).toHaveBeenCalledTimes(1);
      expect(res.status).toBe(200);
    });

    it("preserves query string when forwarding to origin", async () => {
      const fetchMock = stubOriginFetch();
      const env = makeEnv();
      await worker.fetch(makeRequest("/dashboard?tab=links"), env, makeCtx());

      const [url] = fetchMock.mock.calls[0];
      expect(url).toBe("https://origin.zhe.to/dashboard?tab=links");
    });

    it("does NOT rewrite Host header (transparent proxy)", async () => {
      const fetchMock = stubOriginFetch();
      const env = makeEnv();
      await worker.fetch(makeRequest("/dashboard"), env, makeCtx());

      const [, opts] = fetchMock.mock.calls[0];
      const headers = opts.headers as Headers;
      // Workers derive Host from the fetch URL, so the origin sees
      // Host: origin.zhe.to; the public hostname travels in X-Real-Host.
      // Node/Bun strips forbidden Host headers in tests, so assert only that
      // the Worker never sets the origin host explicitly.
      expect(headers.get("Host")).not.toBe("origin.zhe.to");
    });

    it("sets X-Forwarded-Host to original public hostname", async () => {
      const fetchMock = stubOriginFetch();
      const env = makeEnv();
      await worker.fetch(makeRequest("/dashboard"), env, makeCtx());

      const [, opts] = fetchMock.mock.calls[0];
      const headers = opts.headers as Headers;
      // Worker sets X-Forwarded-Host to the original hostname (zhe.to) on the
      // request to the origin; the origin reverse proxy may still replace it.
      expect(headers.get("X-Forwarded-Host")).toBe("zhe.to");
    });

    it("sets X-Real-Host to original public hostname (proxy-safe)", async () => {
      const fetchMock = stubOriginFetch();
      const env = makeEnv();
      await worker.fetch(makeRequest("/dashboard"), env, makeCtx());

      const [, opts] = fetchMock.mock.calls[0];
      const headers = opts.headers as Headers;
      // X-Real-Host is a custom header that the origin reverse proxy does not
      // overwrite, ensuring the origin can always recover the real public host.
      expect(headers.get("X-Real-Host")).toBe("zhe.to");
    });

    it("uses redirect: manual to pass through origin redirects", async () => {
      const fetchMock = stubOriginFetch();
      const env = makeEnv();
      await worker.fetch(makeRequest("/"), env, makeCtx());

      const [, opts] = fetchMock.mock.calls[0];
      expect(opts.redirect).toBe("manual");
    });
  });

  describe("KV redirect", () => {
    it("returns 307 redirect when KV has matching slug", async () => {
      const fetchMock = stubOriginFetch();
      const env = makeEnv();
      env.LINKS_KV.get.mockResolvedValue({
        id: 42,
        originalUrl: "https://example.com/target",
        expiresAt: null,
      });

      const res = await worker.fetch(makeRequest("/abc"), env, makeCtx());

      expect(env.LINKS_KV.get).toHaveBeenCalledWith("abc", "json");
      expect(res.status).toBe(307);
      expect(res.headers.get("Location")).toMatch(/^https:\/\/example\.com\/target\/?$/);
      expect(fetchMock).not.toHaveBeenCalled();
    });

    it("fires D1 analytics via waitUntil on KV hit", async () => {
      const env = makeEnv();
      env.LINKS_KV.get.mockResolvedValue({
        id: 42,
        originalUrl: "https://example.com/target",
        expiresAt: null,
      });
      const ctx = makeCtx();

      await worker.fetch(
        makeRequest("/abc", {
          headers: { "User-Agent": "Mozilla/5.0 Chrome/120" },
        }),
        env,
        ctx,
      );

      expect(ctx.waitUntil).toHaveBeenCalledTimes(1);
      await ctx.waitUntil.mock.calls[0][0];
      expect(env.DB.batch).toHaveBeenCalledTimes(1);
    });

    it("writes correct analytics payload directly to D1", async () => {
      const env = makeEnv();
      const bindCalls: unknown[][] = [];
      env.DB.prepare.mockImplementation(() => ({
        bind: vi.fn((...args: unknown[]) => {
          bindCalls.push(args);
          return {};
        }),
        all: vi.fn(),
        first: vi.fn(),
      }));
      env.LINKS_KV.get.mockResolvedValue({
        id: 99,
        originalUrl: "https://example.com",
        expiresAt: null,
      });
      const ctx = makeCtx();

      await worker.fetch(
        makeRequest("/slug", {
          headers: {
            "User-Agent": "Mozilla/5.0 (iPhone; CPU iPhone OS 16_0 like Mac OS X) Safari/604",
            "CF-IPCountry": "SG",
            referer: "https://twitter.com",
          },
        }),
        env,
        ctx,
      );

      await Promise.all(ctx.waitUntil.mock.calls.map((call: unknown[]) => call[0]));

      expect(env.DB.batch).toHaveBeenCalledTimes(1);
      expect(bindCalls[0]).toEqual([
        99,
        "SG",
        null,
        "mobile",
        "Safari",
        "iOS",
        "https://twitter.com",
        "worker",
        expect.any(Number),
      ]);
      expect(bindCalls[1]).toEqual([99]);
    });

    it("evicts expired KV hit and returns edge 404 without forwarding to origin", async () => {
      const fetchMock = stubOriginFetch(200, "origin");
      const env = makeEnv();
      env.LINKS_KV.get.mockResolvedValue({
        id: 1,
        originalUrl: "https://expired.example.com",
        expiresAt: Date.now() - 60_000,
      });
      const ctx = makeCtx();

      const res = await worker.fetch(makeRequest("/expired"), env, ctx);
      await Promise.all(ctx.waitUntil.mock.calls.map((call: unknown[]) => call[0]));

      expect(fetchMock).not.toHaveBeenCalled();
      expect(env.LINKS_KV.delete).toHaveBeenCalledWith("expired");
      expect(res.status).toBe(404);
      const html = await res.text();
      expect(html).toContain("<h1>404</h1>");
      expect(html).toContain("返回首页");
    });

    it("does NOT expire link when expiresAt is in the future", async () => {
      const env = makeEnv();
      env.LINKS_KV.get.mockResolvedValue({
        id: 1,
        originalUrl: "https://valid.example.com",
        expiresAt: Date.now() + 3_600_000,
      });

      const res = await worker.fetch(makeRequest("/valid"), env, makeCtx());

      expect(res.status).toBe(307);
      expect(res.headers.get("Location")).toMatch(/^https:\/\/valid\.example\.com\/?$/);
    });

    it("queries native D1 on KV miss and redirects on hit without calling origin", async () => {
      const fetchMock = stubOriginFetch();
      const env = makeEnv();
      env.LINKS_KV.get.mockResolvedValue(null);
      env.DB.prepare.mockImplementation(() => ({
        bind: vi.fn().mockReturnThis(),
        all: vi.fn(),
        first: vi.fn().mockResolvedValue({
          id: 7,
          original_url: "https://from-d1.com",
          expires_at: null,
        }),
      }));

      const res = await worker.fetch(makeRequest("/unknown"), env, makeCtx());

      expect(env.LINKS_KV.get).toHaveBeenCalledWith("unknown", "json");
      expect(fetchMock).not.toHaveBeenCalled();
      expect(res.status).toBe(307);
      expect(res.headers.get("Location")).toMatch(/^https:\/\/from-d1\.com\/?$/);
    });

    it("backfills KV on D1 hit with bounded native expiration", async () => {
      const futureMs = Date.now() + 7_200_000;
      const env = makeEnv();
      env.LINKS_KV.get.mockResolvedValue(null);
      env.DB.prepare.mockImplementation(() => ({
        bind: vi.fn().mockReturnThis(),
        all: vi.fn(),
        first: vi.fn().mockResolvedValue({
          id: 7,
          original_url: "https://from-d1.com",
          expires_at: futureMs,
        }),
      }));
      const ctx = makeCtx();

      await worker.fetch(makeRequest("/backfill"), env, ctx);

      await Promise.all(ctx.waitUntil.mock.calls.map((call: unknown[]) => call[0]));
      expect(env.LINKS_KV.put).toHaveBeenCalledWith(
        "backfill",
        JSON.stringify({ id: 7, originalUrl: "https://from-d1.com", expiresAt: futureMs }),
        { expiration: Math.floor(futureMs / 1000) },
      );
    });

    it("backfills KV with 7-day default TTL when expiresAt is null", async () => {
      const env = makeEnv();
      env.LINKS_KV.get.mockResolvedValue(null);
      env.DB.prepare.mockImplementation(() => ({
        bind: vi.fn().mockReturnThis(),
        all: vi.fn(),
        first: vi.fn().mockResolvedValue({
          id: 8,
          original_url: "https://no-expiry.com",
          expires_at: null,
        }),
      }));
      const ctx = makeCtx();

      await worker.fetch(makeRequest("/no-exp"), env, ctx);

      await Promise.all(ctx.waitUntil.mock.calls.map((call: unknown[]) => call[0]));
      expect(env.LINKS_KV.put).toHaveBeenCalledWith(
        "no-exp",
        JSON.stringify({ id: 8, originalUrl: "https://no-expiry.com", expiresAt: null }),
        { expirationTtl: 7 * 24 * 60 * 60 },
      );
    });

    it("returns edge 404 HTML and writes tombstone on D1 miss", async () => {
      const fetchMock = stubOriginFetch();
      const env = makeEnv();
      env.LINKS_KV.get.mockResolvedValue(null);
      const ctx = makeCtx();

      const res = await worker.fetch(makeRequest("/nonexist"), env, ctx);

      expect(fetchMock).not.toHaveBeenCalled();
      expect(res.status).toBe(404);
      const html = await res.text();
      expect(html).toContain("<h1>404</h1>");
      expect(html).toContain("返回首页");

      await Promise.all(ctx.waitUntil.mock.calls.map((call: unknown[]) => call[0]));
      expect(mockCache.put).toHaveBeenCalledTimes(1);
      const [cacheKey, tombstone] = mockCache.put.mock.calls[0];
      expect(cacheKey.url).toBe("https://neg-cache.internal/nonexist");
      expect(tombstone.status).toBe(404);
      expect(tombstone.headers.get("Cache-Control")).toBe("max-age=60");
    });

    it("returns edge 404 and writes tombstone when D1 row is expired", async () => {
      const env = makeEnv();
      env.LINKS_KV.get.mockResolvedValue(null);
      env.DB.prepare.mockImplementation(() => ({
        bind: vi.fn().mockReturnThis(),
        all: vi.fn(),
        first: vi.fn().mockResolvedValue({
          id: 9,
          original_url: "https://expired-d1.com",
          expires_at: Date.now() - 10_000,
        }),
      }));
      const ctx = makeCtx();

      const res = await worker.fetch(makeRequest("/expired-d1"), env, ctx);
      expect(res.status).toBe(404);
      await Promise.all(ctx.waitUntil.mock.calls.map((call: unknown[]) => call[0]));
      expect(mockCache.put).toHaveBeenCalledTimes(1);
    });

    it("returns 503 and does not write tombstone on D1 error", async () => {
      const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});
      const fetchMock = stubOriginFetch();
      const env = makeEnv();
      env.LINKS_KV.get.mockResolvedValue(null);
      env.DB.prepare.mockImplementation(() => ({
        bind: vi.fn().mockReturnThis(),
        all: vi.fn(),
        first: vi.fn().mockRejectedValue(new Error("D1 unavailable")),
      }));

      const res = await worker.fetch(makeRequest("/dberr"), env, makeCtx());

      expect(res.status).toBe(503);
      expect(fetchMock).not.toHaveBeenCalled();
      expect(mockCache.put).not.toHaveBeenCalled();
      consoleSpy.mockRestore();
    });

    it("falls back to D1 when KV lookup errors", async () => {
      const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});
      const env = makeEnv();
      env.LINKS_KV.get.mockRejectedValue(new Error("KV unavailable"));
      env.DB.prepare.mockImplementation(() => ({
        bind: vi.fn().mockReturnThis(),
        all: vi.fn(),
        first: vi.fn().mockResolvedValue({
          id: 11,
          original_url: "https://recovered.com",
          expires_at: null,
        }),
      }));

      const res = await worker.fetch(makeRequest("/broken"), env, makeCtx());

      expect(res.status).toBe(307);
      expect(res.headers.get("Location")).toMatch(/^https:\/\/recovered\.com\/?$/);
      consoleSpy.mockRestore();
    });
  });

  describe("reserved path detection (case-insensitive)", () => {
    it("treats Dashboard (mixed case) as reserved", async () => {
      const fetchMock = stubOriginFetch();
      const env = makeEnv();
      await worker.fetch(makeRequest("/Dashboard"), env, makeCtx());

      expect(env.LINKS_KV.get).not.toHaveBeenCalled();
      expect(fetchMock).toHaveBeenCalledTimes(1);
    });

    it("treats API (uppercase) as reserved", async () => {
      const fetchMock = stubOriginFetch();
      const env = makeEnv();
      await worker.fetch(makeRequest("/API/health"), env, makeCtx());

      expect(env.LINKS_KV.get).not.toHaveBeenCalled();
      expect(fetchMock).toHaveBeenCalledTimes(1);
    });
  });

  describe("negative cache", () => {
    it("returns cached 404 when negative cache has tombstone (after KV miss)", async () => {
      const fetchMock = stubOriginFetch();
      const env = makeEnv();
      // KV miss (default), then neg cache hit
      mockCache.match.mockResolvedValueOnce(
        new Response("<html>404 page</html>", {
          status: 404,
          headers: { "Cache-Control": "max-age=60" },
        }),
      );

      const res = await worker.fetch(makeRequest("/cached-miss"), env, makeCtx());

      // KV should be checked first (returns null), then neg cache hits
      expect(env.LINKS_KV.get).toHaveBeenCalledWith("cached-miss", "json");
      // Should return cached 404 without calling origin
      expect(res.status).toBe(404);
      expect(fetchMock).not.toHaveBeenCalled();
    });

    it("KV hit takes priority over stale tombstone", async () => {
      stubOriginFetch();
      const env = makeEnv();
      // KV has the slug (newly created)
      env.LINKS_KV.get.mockResolvedValue({
        id: 10,
        originalUrl: "https://fresh.example.com",
        expiresAt: null,
      });
      // Stale tombstone still in neg cache
      mockCache.match.mockResolvedValueOnce(
        new Response("<html>404 page</html>", {
          status: 404,
          headers: { "Cache-Control": "max-age=60" },
        }),
      );

      const res = await worker.fetch(makeRequest("/fresh"), env, makeCtx());

      // KV hit should win — redirect, not 404
      expect(res.status).toBe(307);
      expect(res.headers.get("Location")).toMatch(/^https:\/\/fresh\.example\.com\/?$/);
      // Neg cache should NOT have been checked (KV already returned a hit)
      expect(mockCache.match).not.toHaveBeenCalled();
    });

    it("tombstone wraps edge 404 page with Cache-Control max-age=60", async () => {
      const env = makeEnv();
      env.LINKS_KV.get.mockResolvedValue(null);
      const ctx = makeCtx();

      await worker.fetch(makeRequest("/tomb-test"), env, ctx);

      await Promise.all(ctx.waitUntil.mock.calls.map((call: unknown[]) => call[0]));
      expect(mockCache.put).toHaveBeenCalledTimes(1);
      const [, tombstone] = mockCache.put.mock.calls[0];
      expect(tombstone.headers.get("Cache-Control")).toBe("max-age=60");
    });
  });

  describe("geo header passthrough", () => {
    it("maps CF-IPCountry to x-vercel-ip-country for origin", async () => {
      const fetchMock = stubOriginFetch();
      const env = makeEnv();
      await worker.fetch(
        makeRequest("/dashboard", {
          headers: { "CF-IPCountry": "JP" },
        }),
        env,
        makeCtx(),
      );

      const [, opts] = fetchMock.mock.calls[0];
      const headers = opts.headers as Headers;
      expect(headers.get("x-vercel-ip-country")).toBe("JP");
    });
  });
});

// ─── Scheduled Handler Tests ────────────────────────────────────────────────

function makeScheduledController(): MockScheduledController {
  return {
    scheduledTime: Date.now(),
    cron: "*/30 * * * *",
    noRetry: vi.fn(),
  };
}

describe("zhe-edge Worker — scheduled handler", () => {
  it("handles malformed cron responses and unreadable error bodies", async () => {
    const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    const logSpy = vi.spyOn(console, "log").mockImplementation(() => {});
    const fetchMock = vi.fn().mockResolvedValue({
      ok: false,
      status: 500,
      text: () => Promise.reject(new Error("unreadable body")),
    });
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const env = makeEnv();
    const ctx = makeCtx();
    await worker.scheduled(makeScheduledController(), env, ctx);
    await Promise.all(ctx.waitUntil.mock.calls.map((call: unknown[]) => call[0]));

    expect(consoleSpy).toHaveBeenCalledWith("Cleanup cron failed (500): ");
    logSpy.mockRestore();
    consoleSpy.mockRestore();
  });

  it("tolerates non-JSON success bodies from cron endpoint", async () => {
    const logSpy = vi.spyOn(console, "log").mockImplementation(() => {});
    const fetchMock = vi.fn().mockResolvedValue(new Response("plain-text", { status: 200 }));
    globalThis.fetch = fetchMock;

    const env = makeEnv();
    const ctx = makeCtx();
    await worker.scheduled(makeScheduledController(), env, ctx);
    await Promise.all(ctx.waitUntil.mock.calls.map((call: unknown[]) => call[0]));

    expect(logSpy).toHaveBeenCalledWith("Cleanup cron result:", "{}");
    logSpy.mockRestore();
  });

  it("logs successful cron results", async () => {
    const logSpy = vi.spyOn(console, "log").mockImplementation(() => {});
    const fetchMock = vi
      .fn()
      .mockResolvedValue(new Response(JSON.stringify({ cleaned: 2 }), { status: 200 }));
    globalThis.fetch = fetchMock;

    const env = makeEnv();
    const ctx = makeCtx();
    await worker.scheduled(makeScheduledController(), env, ctx);
    await Promise.all(ctx.waitUntil.mock.calls.map((call: unknown[]) => call[0]));

    expect(logSpy).toHaveBeenCalledWith("Cleanup cron result:", JSON.stringify({ cleaned: 2 }));
    logSpy.mockRestore();
  });

  it("calls cleanup endpoint with Bearer auth", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(new Response(JSON.stringify({ ok: true }), { status: 200 }));
    globalThis.fetch = fetchMock;

    const env = makeEnv();
    const ctx = makeCtx();
    await worker.scheduled(makeScheduledController(), env, ctx);

    expect(ctx.waitUntil).toHaveBeenCalledTimes(1);
    await Promise.all(ctx.waitUntil.mock.calls.map((call: unknown[]) => call[0]));

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, opts] = fetchMock.mock.calls[0] as [
      string,
      { method: string; headers: Record<string, string> },
    ];
    expect(url).toBe("https://origin.zhe.to/api/cron/cleanup");
    expect(opts.method).toBe("POST");
    expect(opts.headers.Authorization).toBe("Bearer test-worker-secret");
  });

  it("logs error when cleanup endpoint returns non-200", async () => {
    const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    const fetchMock = vi
      .fn()
      .mockResolvedValue(new Response("Internal Server Error", { status: 500 }));
    globalThis.fetch = fetchMock;

    const env = makeEnv();
    const ctx = makeCtx();
    await worker.scheduled(makeScheduledController(), env, ctx);

    await Promise.all(ctx.waitUntil.mock.calls.map((call: unknown[]) => call[0]));

    expect(consoleSpy).toHaveBeenCalledWith(expect.stringContaining("Cleanup cron failed (500)"));
  });

  it("does not throw when cleanup fetch fails (network error)", async () => {
    const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    const fetchMock = vi.fn().mockRejectedValue(new Error("Network unreachable"));
    globalThis.fetch = fetchMock;

    const env = makeEnv();
    const ctx = makeCtx();
    await worker.scheduled(makeScheduledController(), env, ctx);

    await Promise.all(ctx.waitUntil.mock.calls.map((call: unknown[]) => call[0]));

    expect(consoleSpy).toHaveBeenCalledWith("Cleanup cron fetch error:", expect.any(Error));
  });
});

// ─── D1 Proxy Handler Tests ─────────────────────────────────────────────────

describe("zhe-edge Worker — D1 proxy handler", () => {
  describe("authentication", () => {
    it("returns 401 when Authorization header is missing", async () => {
      stubOriginFetch();
      const env = makeEnv();
      const res = await worker.fetch(
        makeRequest("/api/d1-query", {
          method: "POST",
          body: JSON.stringify({ sql: "SELECT 1" }),
        }),
        env,
        makeCtx(),
      );

      expect(res.status).toBe(401);
      const data = await res.json();
      expect(data).toEqual({ success: false, error: "Unauthorized" });
    });

    it("returns 401 when Authorization header has wrong scheme", async () => {
      stubOriginFetch();
      const env = makeEnv();
      const res = await worker.fetch(
        makeRequest("/api/d1-query", {
          method: "POST",
          headers: { Authorization: "Basic dXNlcjpwYXNz" },
          body: JSON.stringify({ sql: "SELECT 1" }),
        }),
        env,
        makeCtx(),
      );

      expect(res.status).toBe(401);
      const data = await res.json();
      expect(data).toEqual({ success: false, error: "Unauthorized" });
    });

    it("returns 401 when Bearer token is wrong", async () => {
      stubOriginFetch();
      const env = makeEnv();
      const res = await worker.fetch(
        makeRequest("/api/d1-query", {
          method: "POST",
          headers: { Authorization: "Bearer wrong-secret" },
          body: JSON.stringify({ sql: "SELECT 1" }),
        }),
        env,
        makeCtx(),
      );

      expect(res.status).toBe(401);
      const data = await res.json();
      expect(data).toEqual({ success: false, error: "Unauthorized" });
    });

    it("returns 401 when using WORKER_SECRET instead of D1_PROXY_SECRET", async () => {
      stubOriginFetch();
      const env = makeEnv();
      const res = await worker.fetch(
        makeRequest("/api/d1-query", {
          method: "POST",
          headers: { Authorization: "Bearer test-worker-secret" }, // WORKER_SECRET, not D1_PROXY_SECRET
          body: JSON.stringify({ sql: "SELECT 1" }),
        }),
        env,
        makeCtx(),
      );

      expect(res.status).toBe(401);
      const data = await res.json();
      expect(data).toEqual({ success: false, error: "Unauthorized" });
    });
  });

  describe("request validation", () => {
    it("returns 400 when body is not valid JSON", async () => {
      stubOriginFetch();
      const env = makeEnv();
      const res = await worker.fetch(
        makeRequest("/api/d1-query", {
          method: "POST",
          headers: {
            Authorization: "Bearer test-d1-proxy-secret",
            "Content-Type": "application/json",
          },
          body: "not json",
        }),
        env,
        makeCtx(),
      );

      expect(res.status).toBe(400);
      const data = await res.json();
      expect(data).toEqual({ success: false, error: "Invalid JSON body" });
    });

    it("returns 400 when sql field is missing", async () => {
      stubOriginFetch();
      const env = makeEnv();
      const res = await worker.fetch(
        makeRequest("/api/d1-query", {
          method: "POST",
          headers: {
            Authorization: "Bearer test-d1-proxy-secret",
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ params: [] }),
        }),
        env,
        makeCtx(),
      );

      expect(res.status).toBe(400);
      const data = await res.json();
      expect(data).toEqual({ success: false, error: "Missing or empty sql field" });
    });

    it("returns 400 when sql field is empty string", async () => {
      stubOriginFetch();
      const env = makeEnv();
      const res = await worker.fetch(
        makeRequest("/api/d1-query", {
          method: "POST",
          headers: {
            Authorization: "Bearer test-d1-proxy-secret",
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ sql: "   " }),
        }),
        env,
        makeCtx(),
      );

      expect(res.status).toBe(400);
      const data = await res.json();
      expect(data).toEqual({ success: false, error: "Missing or empty sql field" });
    });
  });

  describe("SQL execution", () => {
    it("executes SELECT and returns results", async () => {
      stubOriginFetch();
      const env = makeEnv();
      const mockStmt: MockD1PreparedStatement = {
        bind: vi.fn().mockReturnThis(),
        all: vi.fn().mockResolvedValue({
          results: [{ id: 1, name: "test" }],
          meta: { changes: 0, last_row_id: 0 },
        }),
      };
      env.DB.prepare.mockReturnValue(mockStmt);

      const res = await worker.fetch(
        makeRequest("/api/d1-query", {
          method: "POST",
          headers: {
            Authorization: "Bearer test-d1-proxy-secret",
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ sql: "SELECT * FROM users WHERE id = ?", params: [1] }),
        }),
        env,
        makeCtx(),
      );

      expect(res.status).toBe(200);
      const data = await res.json();
      expect(data).toEqual({
        success: true,
        results: [{ id: 1, name: "test" }],
        meta: { changes: 0, last_row_id: 0 },
      });
      expect(env.DB.prepare).toHaveBeenCalledWith("SELECT * FROM users WHERE id = ?");
      expect(mockStmt.bind).toHaveBeenCalledWith(1);
    });

    it("executes INSERT and returns meta with last_row_id", async () => {
      stubOriginFetch();
      const env = makeEnv();
      const mockStmt: MockD1PreparedStatement = {
        bind: vi.fn().mockReturnThis(),
        all: vi.fn().mockResolvedValue({
          results: [],
          meta: { changes: 1, last_row_id: 42 },
        }),
      };
      env.DB.prepare.mockReturnValue(mockStmt);

      const res = await worker.fetch(
        makeRequest("/api/d1-query", {
          method: "POST",
          headers: {
            Authorization: "Bearer test-d1-proxy-secret",
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            sql: "INSERT INTO users (name) VALUES (?)",
            params: ["alice"],
          }),
        }),
        env,
        makeCtx(),
      );

      expect(res.status).toBe(200);
      const data = await res.json();
      expect(data).toEqual({
        success: true,
        results: [],
        meta: { changes: 1, last_row_id: 42 },
      });
    });

    it("executes UPDATE and returns changes count", async () => {
      stubOriginFetch();
      const env = makeEnv();
      const mockStmt: MockD1PreparedStatement = {
        bind: vi.fn().mockReturnThis(),
        all: vi.fn().mockResolvedValue({
          results: [],
          meta: { changes: 3, last_row_id: 0 },
        }),
      };
      env.DB.prepare.mockReturnValue(mockStmt);

      const res = await worker.fetch(
        makeRequest("/api/d1-query", {
          method: "POST",
          headers: {
            Authorization: "Bearer test-d1-proxy-secret",
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            sql: "UPDATE users SET active = ? WHERE role = ?",
            params: [true, "admin"],
          }),
        }),
        env,
        makeCtx(),
      );

      expect(res.status).toBe(200);
      const data = await res.json();
      expect(data.success).toBe(true);
      expect(data.meta.changes).toBe(3);
    });

    it("executes DELETE and returns changes count", async () => {
      stubOriginFetch();
      const env = makeEnv();
      const mockStmt: MockD1PreparedStatement = {
        bind: vi.fn().mockReturnThis(),
        all: vi.fn().mockResolvedValue({
          results: [],
          meta: { changes: 5, last_row_id: 0 },
        }),
      };
      env.DB.prepare.mockReturnValue(mockStmt);

      const res = await worker.fetch(
        makeRequest("/api/d1-query", {
          method: "POST",
          headers: {
            Authorization: "Bearer test-d1-proxy-secret",
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            sql: "DELETE FROM sessions WHERE expires_at < ?",
            params: [Date.now()],
          }),
        }),
        env,
        makeCtx(),
      );

      expect(res.status).toBe(200);
      const data = await res.json();
      expect(data.success).toBe(true);
      expect(data.meta.changes).toBe(5);
    });

    it("defaults params to empty array when not provided", async () => {
      stubOriginFetch();
      const env = makeEnv();
      const mockStmt: MockD1PreparedStatement = {
        bind: vi.fn().mockReturnThis(),
        all: vi.fn().mockResolvedValue({
          results: [{ count: 10 }],
          meta: { changes: 0, last_row_id: 0 },
        }),
      };
      env.DB.prepare.mockReturnValue(mockStmt);

      const res = await worker.fetch(
        makeRequest("/api/d1-query", {
          method: "POST",
          headers: {
            Authorization: "Bearer test-d1-proxy-secret",
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ sql: "SELECT COUNT(*) as count FROM users" }),
        }),
        env,
        makeCtx(),
      );

      expect(res.status).toBe(200);
      const data = await res.json();
      expect(data.success).toBe(true);
      expect(mockStmt.bind).toHaveBeenCalledWith();
    });
  });

  describe("error handling", () => {
    it("normalizes UNIQUE constraint error (HTTP 200, stripped message)", async () => {
      const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});
      stubOriginFetch();
      const env = makeEnv();
      const mockStmt: MockD1PreparedStatement = {
        bind: vi.fn().mockReturnThis(),
        all: vi.fn().mockRejectedValue(new Error("UNIQUE constraint failed: users.email")),
      };
      env.DB.prepare.mockReturnValue(mockStmt);

      const res = await worker.fetch(
        makeRequest("/api/d1-query", {
          method: "POST",
          headers: {
            Authorization: "Bearer test-d1-proxy-secret",
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            sql: "INSERT INTO users (email) VALUES (?)",
            params: ["dup@example.com"],
          }),
        }),
        env,
        makeCtx(),
      );

      // CRITICAL: HTTP 200 with success: false (matches D1 HTTP API behavior)
      expect(res.status).toBe(200);
      const data = await res.json();
      expect(data).toEqual({
        success: false,
        error: "UNIQUE constraint failed", // No table/column detail
      });
      consoleSpy.mockRestore();
    });

    it('normalizes case-insensitive "unique" in error message', async () => {
      const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});
      stubOriginFetch();
      const env = makeEnv();
      const mockStmt: MockD1PreparedStatement = {
        bind: vi.fn().mockReturnThis(),
        all: vi.fn().mockRejectedValue(new Error("constraint violation: Unique index on users")),
      };
      env.DB.prepare.mockReturnValue(mockStmt);

      const res = await worker.fetch(
        makeRequest("/api/d1-query", {
          method: "POST",
          headers: {
            Authorization: "Bearer test-d1-proxy-secret",
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ sql: "INSERT INTO users (id) VALUES (?)", params: [1] }),
        }),
        env,
        makeCtx(),
      );

      expect(res.status).toBe(200);
      const data = await res.json();
      expect(data.error).toBe("UNIQUE constraint failed");
      consoleSpy.mockRestore();
    });

    it("sanitizes syntax error to generic message (HTTP 200)", async () => {
      const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});
      stubOriginFetch();
      const env = makeEnv();
      const mockStmt: MockD1PreparedStatement = {
        bind: vi.fn().mockReturnThis(),
        all: vi.fn().mockRejectedValue(new Error('near "SELEC": syntax error')),
      };
      env.DB.prepare.mockReturnValue(mockStmt);

      const res = await worker.fetch(
        makeRequest("/api/d1-query", {
          method: "POST",
          headers: {
            Authorization: "Bearer test-d1-proxy-secret",
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ sql: "SELEC * FROM users" }),
        }),
        env,
        makeCtx(),
      );

      // CRITICAL: HTTP 200 with success: false
      expect(res.status).toBe(200);
      const data = await res.json();
      expect(data).toEqual({
        success: false,
        error: "D1 query failed", // Sanitized, no internal detail
      });
      expect(consoleSpy).toHaveBeenCalledWith(
        "D1 proxy error:",
        expect.stringContaining("syntax error"),
      );
      consoleSpy.mockRestore();
    });

    it("sanitizes FOREIGN KEY error to generic message (HTTP 200)", async () => {
      const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});
      stubOriginFetch();
      const env = makeEnv();
      const mockStmt: MockD1PreparedStatement = {
        bind: vi.fn().mockReturnThis(),
        all: vi.fn().mockRejectedValue(new Error("FOREIGN KEY constraint failed")),
      };
      env.DB.prepare.mockReturnValue(mockStmt);

      const res = await worker.fetch(
        makeRequest("/api/d1-query", {
          method: "POST",
          headers: {
            Authorization: "Bearer test-d1-proxy-secret",
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            sql: "INSERT INTO posts (user_id) VALUES (?)",
            params: [9999],
          }),
        }),
        env,
        makeCtx(),
      );

      expect(res.status).toBe(200);
      const data = await res.json();
      expect(data.error).toBe("D1 query failed");
      consoleSpy.mockRestore();
    });

    it("sanitizes generic database error (HTTP 200)", async () => {
      const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});
      stubOriginFetch();
      const env = makeEnv();
      const mockStmt: MockD1PreparedStatement = {
        bind: vi.fn().mockReturnThis(),
        all: vi.fn().mockRejectedValue(new Error("database is locked")),
      };
      env.DB.prepare.mockReturnValue(mockStmt);

      const res = await worker.fetch(
        makeRequest("/api/d1-query", {
          method: "POST",
          headers: {
            Authorization: "Bearer test-d1-proxy-secret",
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ sql: "SELECT 1" }),
        }),
        env,
        makeCtx(),
      );

      expect(res.status).toBe(200);
      const data = await res.json();
      expect(data.error).toBe("D1 query failed");
      consoleSpy.mockRestore();
    });
  });

  describe("routing", () => {
    it("handles /api/d1-query instead of forwarding to origin", async () => {
      const fetchMock = stubOriginFetch();
      const env = makeEnv();

      const res = await worker.fetch(
        makeRequest("/api/d1-query", {
          method: "POST",
          headers: {
            Authorization: "Bearer test-d1-proxy-secret",
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ sql: "SELECT 1" }),
        }),
        env,
        makeCtx(),
      );

      // Should be handled by Worker, NOT forwarded to origin
      expect(fetchMock).not.toHaveBeenCalled();
      expect(res.status).toBe(200);
      const data = await res.json();
      expect(data.success).toBe(true);
    });

    it("forwards GET /api/d1-query to origin (not handled by proxy)", async () => {
      const fetchMock = stubOriginFetch();
      const env = makeEnv();

      const res = await worker.fetch(
        makeRequest("/api/d1-query", { method: "GET" }),
        env,
        makeCtx(),
      );

      // GET method should be forwarded to origin (reserved path)
      expect(fetchMock).toHaveBeenCalledTimes(1);
      expect(res.status).toBe(200);
    });

    it("forwards other /api/* paths to origin", async () => {
      const fetchMock = stubOriginFetch();
      const env = makeEnv();

      const res = await worker.fetch(makeRequest("/api/health"), env, makeCtx());

      expect(fetchMock).toHaveBeenCalledTimes(1);
      const [url] = fetchMock.mock.calls[0];
      expect(url).toBe("https://origin.zhe.to/api/health");
      expect(res.status).toBe(200);
    });

    it("handles /api/d1-batch instead of forwarding to origin", async () => {
      const fetchMock = stubOriginFetch();
      const env = makeEnv();

      // Mock batch to return results
      env.DB.batch = vi
        .fn()
        .mockResolvedValue([{ results: [{ id: 1 }], meta: { changes: 1, last_row_id: 1 } }]);

      const res = await worker.fetch(
        makeRequest("/api/d1-batch", {
          method: "POST",
          headers: {
            Authorization: "Bearer test-d1-proxy-secret",
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            statements: [{ sql: "UPDATE links SET note = ? WHERE id = ?", params: ["test", 1] }],
          }),
        }),
        env,
        makeCtx(),
      );

      // Should be handled by Worker, NOT forwarded to origin
      expect(fetchMock).not.toHaveBeenCalled();
      expect(res.status).toBe(200);
      const data = await res.json();
      expect(data.success).toBe(true);
      expect(data.results).toHaveLength(1);
    });

    it("returns 401 for /api/d1-batch without auth", async () => {
      const env = makeEnv();

      const res = await worker.fetch(
        makeRequest("/api/d1-batch", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ statements: [{ sql: "SELECT 1" }] }),
        }),
        env,
        makeCtx(),
      );

      expect(res.status).toBe(401);
    });

    it("returns 400 for /api/d1-batch with empty statements", async () => {
      const env = makeEnv();

      const res = await worker.fetch(
        makeRequest("/api/d1-batch", {
          method: "POST",
          headers: {
            Authorization: "Bearer test-d1-proxy-secret",
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ statements: [] }),
        }),
        env,
        makeCtx(),
      );

      expect(res.status).toBe(400);
      const data = await res.json();
      expect(data.error).toContain("empty statements");
    });
  });
});
