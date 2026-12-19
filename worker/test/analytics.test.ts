import { describe, expect, it, vi } from "bun:test";
import { parseBrowser, parseDevice, parseOS, recordClickAsync } from "../src/analytics";
import type { Env } from "../src/types";

describe("parseDevice", () => {
  it.each([
    ["", "unknown"],
    ["Mozilla/5.0 (iPad; CPU OS 14_0 like Mac OS X)", "tablet"],
    ["Mozilla/5.0 (Linux; Android 9; SM-T510)", "tablet"],
    ["Mozilla/5.0 (iPhone; CPU iPhone OS 14_0 like Mac OS X)", "mobile"],
    ["Mozilla/5.0 (Linux; Android 10; Mobile)", "mobile"],
    ["Mozilla/5.0 (Windows NT 10.0; Win64; x64)", "desktop"],
    ["Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)", "desktop"],
    ["Mozilla/5.0 (X11; Linux x86_64)", "desktop"],
    ["curl/7.68.0", "unknown"],
  ])("classifies %j as %s", (ua, expected) => {
    expect(parseDevice(ua)).toBe(expected);
  });
});

describe("parseBrowser", () => {
  it.each([
    ["", "Unknown"],
    ["Mozilla/5.0 Edg/91.0", "Edge"],
    ["Mozilla/5.0 OPR/77.0", "Opera"],
    ["Mozilla/5.0 Opera/12.0", "Opera"],
    ["Mozilla/5.0 Chrome/91.0 Safari/537.36", "Chrome"],
    ["Mozilla/5.0 Safari/605.1.15", "Safari"],
    ["Mozilla/5.0 Firefox/89.0", "Firefox"],
    ["Mozilla/5.0 MSIE 10.0", "IE"],
    ["Mozilla/5.0 Trident/7.0", "IE"],
    ["Mozilla/5.0 Chromium/91.0", "Chromium"],
    ["Mozilla/5.0 Chrome/91.0 Chromium/91.0", "Chromium"],
    ["custom-bot", "Unknown"],
  ])("detects browser in %j", (ua, expected) => {
    expect(parseBrowser(ua)).toBe(expected);
  });
});

describe("parseOS", () => {
  it.each([
    ["", "Unknown"],
    ["Mozilla/5.0 (iPhone; CPU iPhone OS 14_0 like Mac OS X)", "iOS"],
    ["Mozilla/5.0 (iPad; CPU OS 14_0 like Mac OS X)", "iOS"],
    ["Mozilla/5.0 (iPod touch; CPU iPhone OS 14_0 like Mac OS X)", "iOS"],
    ["Mozilla/5.0 (Linux; Android 10)", "Android"],
    ["Mozilla/5.0 (Windows NT 10.0; Win64; x64)", "Windows 10"],
    ["Mozilla/5.0 (Windows NT 6.3; Win64; x64)", "Windows 8.1"],
    ["Mozilla/5.0 (Windows NT 6.2; Win64; x64)", "Windows 8"],
    ["Mozilla/5.0 (Windows NT 6.1; Win64; x64)", "Windows 7"],
    ["Mozilla/5.0 (Windows NT 5.1)", "Windows"],
    ["Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)", "macOS"],
    ["Mozilla/5.0 (X11; Linux x86_64)", "Linux"],
    ["Mozilla/5.0 (X11; CrOS x86_64 13904.0.0)", "Chrome OS"],
    ["Mozilla/5.0 (compatible; Googlebot/2.1)", "Unknown"],
  ])("detects OS in %j", (ua, expected) => {
    expect(parseOS(ua)).toBe(expected);
  });
});

describe("recordClickAsync", () => {
  it("batches analytics insert and link click increment directly into D1 without blocking", async () => {
    const waitUntil = vi.fn((promise: Promise<unknown>) => void promise);
    const ctx = { waitUntil } as unknown as ExecutionContext;
    const bindCalls: unknown[][] = [];
    const prepareCalls: string[] = [];
    const prepare = vi.fn((sql: string) => {
      prepareCalls.push(sql);
      return {
        bind: vi.fn((...args: unknown[]) => {
          bindCalls.push(args);
          return { sql, args };
        }),
      };
    });
    const batch = vi.fn().mockResolvedValue([]);

    const request = new Request("https://zhe.to/abc", {
      headers: {
        "user-agent": "Mozilla/5.0 (iPhone; CPU iPhone OS 14_0 like Mac OS X) Chrome/91.0",
        referer: "https://example.com/",
        "CF-IPCountry": "US",
      },
    });
    Object.assign(request, { cf: { city: "Seattle" } });

    recordClickAsync(ctx, { DB: { prepare, batch } } as unknown as Env, 42, request);

    expect(waitUntil).toHaveBeenCalledOnce();
    await waitUntil.mock.calls[0][0];

    expect(prepareCalls[0]).toContain("INSERT INTO analytics");
    expect(prepareCalls[1]).toBe("UPDATE links SET clicks = clicks + 1 WHERE id = ?");
    expect(bindCalls[0]).toEqual([
      42,
      "US",
      "Seattle",
      "mobile",
      "Chrome",
      "iOS",
      "https://example.com/",
      "worker",
      expect.any(Number),
    ]);
    expect(bindCalls[1]).toEqual([42]);
    expect(batch).toHaveBeenCalledTimes(1);
  });

  it("logs and swallows D1 batch failures", async () => {
    const waitUntil = vi.fn((promise: Promise<unknown>) => void promise);
    const ctx = { waitUntil } as unknown as ExecutionContext;
    const prepare = vi.fn(() => ({ bind: vi.fn(() => ({})) }));
    const batch = vi.fn().mockRejectedValue(new Error("D1 unavailable"));
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    recordClickAsync(
      ctx,
      { DB: { prepare, batch } } as unknown as Env,
      1,
      new Request("https://zhe.to/x"),
    );

    await waitUntil.mock.calls[0][0];
    expect(errorSpy).toHaveBeenCalledWith("Failed to record click:", expect.any(Error));

    errorSpy.mockRestore();
  });
});
