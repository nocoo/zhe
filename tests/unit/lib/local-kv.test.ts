import { afterEach, expect, it, vi } from "bun:test";
import { kvBulkPutLinks, kvDeleteLink, kvGetStatus, kvPutLink } from "@/lib/kv/client";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

it("routes KV mutations and status checks through the configured Worker proxy", async () => {
  vi.stubEnv("D1_PROXY_URL", "http://127.0.0.1:8788");
  vi.stubEnv("D1_PROXY_SECRET", "fixture-secret");
  const request = vi
    .fn<(...args: Parameters<typeof fetch>) => ReturnType<typeof fetch>>()
    .mockImplementation(async () =>
      Response.json({ success: true, synced: 1, failed: 0, kvKeyCount: 1 }),
    );
  vi.stubGlobal("fetch", Object.assign(request, { preconnect: fetch.preconnect }));
  const data = { id: 1, originalUrl: "https://example.com", expiresAt: null };
  await kvPutLink("test", data);
  await kvDeleteLink("test");
  await kvBulkPutLinks([{ slug: "test", data }]);
  await kvGetStatus();
  expect(request).toHaveBeenCalledTimes(4);
  for (const [url] of request.mock.calls.slice(0, 3)) {
    expect(String(url)).toBe("http://127.0.0.1:8788/api/kv-sync");
  }
  expect(String(request.mock.calls[3]?.[0])).toBe("http://127.0.0.1:8788/api/kv-status");
});
