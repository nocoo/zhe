// @vitest-environment node
vi.unmock("@/lib/kv/client");

import { afterEach, beforeEach, describe, expect, it, vi } from "bun:test";
import {
  isKVConfigured,
  type KVLinkData,
  kvBulkPutLinks,
  kvDeleteLink,
  kvFullSync,
  kvGetStatus,
  kvPutLink,
} from "@/lib/kv/client";
import { unwrap } from "../test-utils";

const mockFetch = vi.fn();
global.fetch = Object.assign(mockFetch, { preconnect: fetch.preconnect });

const VALID_ENV = {
  D1_PROXY_URL: "https://zhe-edge-test.workers.dev",
  D1_PROXY_SECRET: "test-d1-proxy-secret",
};

function setEnv(overrides: Partial<typeof VALID_ENV> = {}) {
  const env = { ...VALID_ENV, ...overrides };
  process.env.D1_PROXY_URL = env.D1_PROXY_URL;
  process.env.D1_PROXY_SECRET = env.D1_PROXY_SECRET;
}

function clearEnv() {
  delete process.env.D1_PROXY_URL;
  delete process.env.D1_PROXY_SECRET;
}

const sampleData: KVLinkData = {
  id: 42,
  originalUrl: "https://example.com",
  expiresAt: null,
};

describe("isKVConfigured", () => {
  afterEach(() => clearEnv());

  it("returns true when proxy env vars are set", () => {
    setEnv();
    expect(isKVConfigured()).toBe(true);
  });

  it("returns false when D1_PROXY_URL is missing", () => {
    process.env.D1_PROXY_SECRET = "secret";
    expect(isKVConfigured()).toBe(false);
  });

  it("returns false when D1_PROXY_SECRET is missing", () => {
    process.env.D1_PROXY_URL = "https://worker.example.com";
    expect(isKVConfigured()).toBe(false);
  });

  it("returns false when all env vars are missing or empty", () => {
    expect(isKVConfigured()).toBe(false);
    process.env.D1_PROXY_URL = "";
    process.env.D1_PROXY_SECRET = "";
    expect(isKVConfigured()).toBe(false);
  });
});

describe("kvPutLink", () => {
  beforeEach(() => mockFetch.mockReset());
  afterEach(() => clearEnv());

  it("silently skips when KV is not configured", async () => {
    await kvPutLink("test-slug", sampleData);
    expect(mockFetch).not.toHaveBeenCalled();
  });

  it("sends POST /api/kv-sync put request", async () => {
    setEnv({ D1_PROXY_URL: "https://zhe-edge-test.workers.dev/" });
    mockFetch.mockResolvedValueOnce({ ok: true });

    await kvPutLink("my-slug", sampleData);

    expect(mockFetch).toHaveBeenCalledOnce();
    const [url, init] = unwrap(mockFetch.mock.calls[0]);
    expect(url).toBe("https://zhe-edge-test.workers.dev/api/kv-sync");
    expect(init.method).toBe("POST");
    expect(init.headers).toEqual({
      Authorization: "Bearer test-d1-proxy-secret",
      "Content-Type": "application/json",
    });
    expect(JSON.parse(init.body)).toEqual({ action: "put", slug: "my-slug", data: sampleData });
    expect(init.signal).toBeInstanceOf(AbortSignal);
  });

  it("logs error without throwing on non-ok response or network error", async () => {
    setEnv();
    const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    mockFetch.mockResolvedValueOnce({ ok: false, status: 403, text: async () => "Forbidden" });

    await expect(kvPutLink("slug", sampleData)).resolves.toBeUndefined();
    expect(consoleSpy).toHaveBeenCalledWith(
      expect.stringContaining("KV put failed"),
      403,
      "Forbidden",
    );

    mockFetch.mockRejectedValueOnce(new Error("Network error"));
    await expect(kvPutLink("slug", sampleData)).resolves.toBeUndefined();
    expect(consoleSpy).toHaveBeenCalledWith(
      expect.stringContaining("KV put error"),
      expect.any(Error),
    );
    consoleSpy.mockRestore();
  });
});

describe("kvDeleteLink", () => {
  beforeEach(() => mockFetch.mockReset());
  afterEach(() => clearEnv());

  it("silently skips when KV is not configured", async () => {
    await kvDeleteLink("test-slug");
    expect(mockFetch).not.toHaveBeenCalled();
  });

  it("sends POST /api/kv-sync delete request", async () => {
    setEnv();
    mockFetch.mockResolvedValueOnce({ ok: true });

    await kvDeleteLink("my-slug");

    expect(mockFetch).toHaveBeenCalledOnce();
    const [url, init] = unwrap(mockFetch.mock.calls[0]);
    expect(url).toBe("https://zhe-edge-test.workers.dev/api/kv-sync");
    expect(init.method).toBe("POST");
    expect(JSON.parse(init.body)).toEqual({ action: "delete", slug: "my-slug" });
  });

  it("logs error without throwing on non-ok response or network error", async () => {
    setEnv();
    const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    mockFetch.mockResolvedValueOnce({ ok: false, status: 500, text: async () => "Err" });

    await expect(kvDeleteLink("slug")).resolves.toBeUndefined();
    expect(consoleSpy).toHaveBeenCalledWith(
      expect.stringContaining("KV delete failed"),
      500,
      "Err",
    );

    mockFetch.mockRejectedValueOnce(new Error("timeout"));
    await expect(kvDeleteLink("slug")).resolves.toBeUndefined();
    expect(consoleSpy).toHaveBeenCalledWith(
      expect.stringContaining("KV delete error"),
      expect.any(Error),
    );
    consoleSpy.mockRestore();
  });
});

describe("kvBulkPutLinks", () => {
  beforeEach(() => mockFetch.mockReset());
  afterEach(() => clearEnv());

  it("returns zeros when not configured or empty", async () => {
    expect(await kvBulkPutLinks([{ slug: "a", data: sampleData }])).toEqual({
      success: 0,
      failed: 0,
    });
    setEnv();
    expect(await kvBulkPutLinks([])).toEqual({ success: 0, failed: 0 });
    expect(mockFetch).not.toHaveBeenCalled();
  });

  it("sends bulk-put chunks and aggregates counts", async () => {
    setEnv();
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ success: true, synced: 2, failed: 0 }),
    });

    const entries = [
      { slug: "a", data: sampleData },
      { slug: "b", data: { id: 2, originalUrl: "https://b.com", expiresAt: 1700000000000 } },
    ];
    const result = await kvBulkPutLinks(entries);

    expect(result).toEqual({ success: 2, failed: 0 });
    const [url, init] = unwrap(mockFetch.mock.calls[0]);
    expect(url).toBe("https://zhe-edge-test.workers.dev/api/kv-sync");
    expect(JSON.parse(init.body)).toEqual({ action: "bulk-put", entries });
  });

  it("counts failures on non-ok response or network error", async () => {
    setEnv();
    const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    mockFetch.mockResolvedValueOnce({ ok: false, status: 500, text: async () => "Err" });
    expect(await kvBulkPutLinks([{ slug: "a", data: sampleData }])).toEqual({
      success: 0,
      failed: 1,
    });

    mockFetch.mockRejectedValueOnce(new Error("down"));
    expect(await kvBulkPutLinks([{ slug: "b", data: sampleData }])).toEqual({
      success: 0,
      failed: 1,
    });
    consoleSpy.mockRestore();
  });
});

describe("kvFullSync", () => {
  beforeEach(() => mockFetch.mockReset());
  afterEach(() => clearEnv());

  it("returns error when not configured", async () => {
    const res = await kvFullSync();
    expect(res.error).toBe("KV not configured");
  });

  it("returns Worker full-sync summary", async () => {
    setEnv();
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        success: true,
        synced: 10,
        failed: 0,
        deleted: 2,
        total: 10,
        durationMs: 55,
      }),
    });
    const res = await kvFullSync();
    expect(res).toEqual({ synced: 10, failed: 0, deleted: 2, total: 10, durationMs: 55 });
  });

  it("returns error on non-ok response or network exception", async () => {
    setEnv();
    mockFetch.mockResolvedValueOnce({ ok: false, status: 500, text: async () => "fail" });
    const res1 = await kvFullSync();
    expect(res1.error).toContain("500");

    mockFetch.mockRejectedValueOnce(new Error("timeout"));
    const res2 = await kvFullSync();
    expect(res2.error).toBe("timeout");
  });
});

describe("kvGetStatus", () => {
  beforeEach(() => mockFetch.mockReset());
  afterEach(() => clearEnv());

  it("returns null when not configured", async () => {
    expect(await kvGetStatus()).toEqual({ kvKeyCount: null });
  });

  it("returns kvKeyCount from Worker /api/kv-status", async () => {
    setEnv();
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ success: true, kvKeyCount: 18 }),
    });
    expect(await kvGetStatus()).toEqual({ kvKeyCount: 18 });
  });

  it("returns error flag on HTTP failure or network exception", async () => {
    setEnv();
    mockFetch.mockResolvedValueOnce({ ok: false, status: 500 });
    expect(await kvGetStatus()).toEqual({ kvKeyCount: null, error: true });

    mockFetch.mockRejectedValueOnce(new Error("offline"));
    expect(await kvGetStatus()).toEqual({ kvKeyCount: null, error: true });
  });
});
