import { beforeEach, describe, expect, it, vi } from "bun:test";
import { KV_DEFAULT_TTL_SEC } from "../src/redirect";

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
          for (let i = 0; i < aView.length; i++) result |= aView[i] ^ bView[i];
          return result === 0;
        },
      },
    },
    writable: true,
    configurable: true,
  });
}

describe("zhe-edge Worker — KV proxy (/api/kv-sync & /api/kv-status)", () => {
  let worker: { fetch: (req: Request, env: unknown, ctx: unknown) => Promise<Response> };

  beforeEach(async () => {
    vi.restoreAllMocks();
    const mod = await import("../src/index.js");
    worker = mod.default as unknown as typeof worker;
  });

  function makeEnv(kvOverrides?: Record<string, unknown>, dbRows: unknown[] = []) {
    return {
      LINKS_KV: {
        get: vi.fn().mockResolvedValue(null),
        put: vi.fn().mockResolvedValue(undefined),
        delete: vi.fn().mockResolvedValue(undefined),
        list: vi.fn().mockResolvedValue({ keys: [], list_complete: true }),
        ...kvOverrides,
      },
      DB: {
        prepare: vi.fn(() => ({
          bind: vi.fn().mockReturnThis(),
          all: vi.fn().mockResolvedValue({ results: dbRows, meta: { changes: 0, last_row_id: 0 } }),
          first: vi.fn().mockResolvedValue(null),
        })),
        batch: vi.fn().mockResolvedValue([]),
      },
      ORIGIN_URL: "https://origin.zhe.to",
      WORKER_SECRET: "worker-secret",
      D1_PROXY_SECRET: "proxy-secret",
    };
  }

  function authHeaders() {
    return {
      Authorization: "Bearer proxy-secret",
      "Content-Type": "application/json",
    };
  }

  it("rejects unauthorized /api/kv-sync and /api/kv-status requests with 401", async () => {
    const env = makeEnv();
    const res1 = await worker.fetch(
      new Request("https://zhe.to/api/kv-sync", {
        method: "POST",
        body: JSON.stringify({ action: "delete", slug: "a" }),
      }),
      env,
      { waitUntil: vi.fn() },
    );
    expect(res1.status).toBe(401);

    const res2 = await worker.fetch(
      new Request("https://zhe.to/api/kv-status", {
        headers: { Authorization: "Bearer wrong" },
      }),
      env,
      { waitUntil: vi.fn() },
    );
    expect(res2.status).toBe(401);
  });

  it("handles put action with default TTL and bounded future expiration", async () => {
    const env = makeEnv();
    const res1 = await worker.fetch(
      new Request("https://zhe.to/api/kv-sync", {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify({
          action: "put",
          slug: "abc",
          data: { id: 1, originalUrl: "https://example.com", expiresAt: null },
        }),
      }),
      env,
      { waitUntil: vi.fn() },
    );
    expect(res1.status).toBe(200);
    expect(env.LINKS_KV.put).toHaveBeenCalledWith(
      "abc",
      JSON.stringify({ id: 1, originalUrl: "https://example.com", expiresAt: null }),
      { expirationTtl: KV_DEFAULT_TTL_SEC },
    );

    const nearExpiry = Date.now() + 3_600_000;
    const res2 = await worker.fetch(
      new Request("https://zhe.to/api/kv-sync", {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify({
          action: "put",
          slug: "soon",
          data: { id: 2, originalUrl: "https://example.com", expiresAt: nearExpiry },
        }),
      }),
      env,
      { waitUntil: vi.fn() },
    );
    expect(res2.status).toBe(200);
    expect(env.LINKS_KV.put).toHaveBeenLastCalledWith(
      "soon",
      JSON.stringify({ id: 2, originalUrl: "https://example.com", expiresAt: nearExpiry }),
      { expiration: Math.floor(nearExpiry / 1000) },
    );
  });

  it("handles delete action", async () => {
    const env = makeEnv();
    const res = await worker.fetch(
      new Request("https://zhe.to/api/kv-sync", {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify({ action: "delete", slug: "gone" }),
      }),
      env,
      { waitUntil: vi.fn() },
    );
    expect(res.status).toBe(200);
    expect(env.LINKS_KV.delete).toHaveBeenCalledWith("gone");
  });

  it("handles bulk-put and reports partial failures", async () => {
    const env = makeEnv({
      put: vi.fn().mockResolvedValueOnce(undefined).mockRejectedValueOnce(new Error("kv quota")),
    });
    const res = await worker.fetch(
      new Request("https://zhe.to/api/kv-sync", {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify({
          action: "bulk-put",
          entries: [
            { slug: "ok", data: { id: 1, originalUrl: "https://a.com", expiresAt: null } },
            { slug: "fail", data: { id: 2, originalUrl: "https://b.com", expiresAt: null } },
          ],
        }),
      }),
      env,
      { waitUntil: vi.fn() },
    );
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ success: false, synced: 1, failed: 1 });
  });

  it("handles full-sync: writes active D1 links and deletes orphaned KV keys", async () => {
    const now = Date.now();
    const env = makeEnv(
      {
        list: vi
          .fn()
          .mockResolvedValueOnce({
            keys: [{ name: "keep" }, { name: "orphan" }],
            list_complete: false,
            cursor: "c1",
          })
          .mockResolvedValueOnce({
            keys: [{ name: "orphan2" }],
            list_complete: true,
          }),
      },
      [
        { id: 1, slug: "keep", original_url: "https://keep.com", expires_at: null },
        { id: 2, slug: "expired", original_url: "https://old.com", expires_at: now - 10_000 },
      ],
    );

    const res = await worker.fetch(
      new Request("https://zhe.to/api/kv-sync", {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify({ action: "full-sync" }),
      }),
      env,
      { waitUntil: vi.fn() },
    );
    expect(res.status).toBe(200);
    const body = (await res.json()) as Record<string, unknown>;
    expect(body).toMatchObject({ success: true, synced: 1, failed: 0, deleted: 2, total: 1 });
    expect(env.LINKS_KV.delete).toHaveBeenCalledWith("orphan");
    expect(env.LINKS_KV.delete).toHaveBeenCalledWith("orphan2");
  });

  it("skips orphan deletion during full-sync if any put fails", async () => {
    const env = makeEnv({ put: vi.fn().mockRejectedValue(new Error("put failed")) }, [
      { id: 1, slug: "a", original_url: "https://a.com", expires_at: null },
    ]);
    const res = await worker.fetch(
      new Request("https://zhe.to/api/kv-sync", {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify({ action: "full-sync" }),
      }),
      env,
      { waitUntil: vi.fn() },
    );
    const body = (await res.json()) as Record<string, unknown>;
    expect(body).toMatchObject({ success: false, synced: 0, failed: 1, deleted: 0, total: 1 });
    expect(env.LINKS_KV.delete).not.toHaveBeenCalled();
  });

  it("validates malformed payloads with 400", async () => {
    const env = makeEnv();
    for (const payload of [
      "not-json",
      { action: "unknown" },
      { action: "put", slug: "", data: { id: 1, originalUrl: "https://a.com" } },
      { action: "put", slug: "a", data: null },
      { action: "delete", slug: "" },
      { action: "bulk-put", entries: "bad" },
      {
        action: "bulk-put",
        entries: [{ slug: "", data: { id: 1, originalUrl: "https://a.com" } }],
      },
    ]) {
      const res = await worker.fetch(
        new Request("https://zhe.to/api/kv-sync", {
          method: "POST",
          headers: authHeaders(),
          body: typeof payload === "string" ? payload : JSON.stringify(payload),
        }),
        env,
        { waitUntil: vi.fn() },
      );
      expect(res.status).toBe(400);
    }
  });

  it("returns paginated kvKeyCount on GET /api/kv-status", async () => {
    const env = makeEnv({
      list: vi
        .fn()
        .mockResolvedValueOnce({
          keys: [{ name: "a" }, { name: "b" }],
          list_complete: false,
          cursor: "p2",
        })
        .mockResolvedValueOnce({ keys: [{ name: "c" }], list_complete: true }),
    });
    const res = await worker.fetch(
      new Request("https://zhe.to/api/kv-status", {
        headers: { Authorization: "Bearer proxy-secret" },
      }),
      env,
      { waitUntil: vi.fn() },
    );
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ success: true, kvKeyCount: 3 });
  });
});
