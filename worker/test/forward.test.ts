import { describe, expect, it, vi } from "bun:test";
import { forwardToOrigin } from "../src/forward";
import type { Env } from "../src/types";

describe("forwardToOrigin", () => {
  it("forwards GET and preserves host and client IP headers without legacy analytics headers", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response("ok", { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);

    const request = new Request("https://zhe.to/dashboard?tab=1", {
      method: "GET",
      headers: {
        Host: "zhe.to",
        "CF-Connecting-IP": "203.0.113.5",
        "CF-IPCountry": "JP",
      },
    });
    Object.assign(request, { cf: { city: "Tokyo" } });

    await forwardToOrigin(request, { ORIGIN_URL: "https://origin.zhe.to/" } as Env);

    expect(fetchMock).toHaveBeenCalledWith(
      "https://origin.zhe.to/dashboard?tab=1",
      expect.objectContaining({
        method: "GET",
        redirect: "manual",
      }),
    );
    const headers = (fetchMock.mock.calls[0][1] as RequestInit).headers as Headers;
    expect(headers.get("X-Forwarded-For")).toBe("203.0.113.5");
    expect(headers.get("X-Forwarded-Host")).toBe("zhe.to");
    expect(headers.get("X-Real-Host")).toBe("zhe.to");
    expect(headers.has("x-vercel-ip-country")).toBe(false);
    expect(headers.has("x-vercel-ip-city")).toBe(false);

    vi.unstubAllGlobals();
  });

  it("includes the body for mutating methods", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response("ok"));
    vi.stubGlobal("fetch", fetchMock);

    const request = new Request("https://zhe.to/api/hook", {
      method: "POST",
      body: JSON.stringify({ ok: true }),
    });

    await forwardToOrigin(request, { ORIGIN_URL: "https://origin.zhe.to" } as Env);

    const init = fetchMock.mock.calls[0][1] as RequestInit;
    expect(init.method).toBe("POST");
    expect(init.body).toBe(request.body);

    vi.unstubAllGlobals();
  });

  it("omits the body for HEAD requests", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(null, { status: 204 }));
    vi.stubGlobal("fetch", fetchMock);

    const request = new Request("https://zhe.to/assets/app.js", { method: "HEAD" });
    await forwardToOrigin(request, { ORIGIN_URL: "https://origin.zhe.to" } as Env);

    const init = fetchMock.mock.calls[0][1] as RequestInit;
    expect(init.method).toBe("HEAD");
    expect(init).not.toHaveProperty("body");

    vi.unstubAllGlobals();
  });

  it("preserves incoming X-Forwarded-Host and X-Forwarded-Proto on localhost/127.0.0.1", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response("ok"));
    vi.stubGlobal("fetch", fetchMock);

    const request = new Request("http://127.0.0.1:8788/dashboard", {
      headers: {
        "X-Forwarded-Host": "zhe.dev.hexly.ai",
        "X-Forwarded-Proto": "https",
      },
    });
    await forwardToOrigin(request, { ORIGIN_URL: "http://127.0.0.1:7006" } as Env);

    const headers = (fetchMock.mock.calls[0][1] as RequestInit).headers as Headers;
    expect(headers.get("X-Forwarded-Proto")).toBe("https");
    expect(headers.get("X-Forwarded-Host")).toBe("zhe.dev.hexly.ai");
    expect(headers.get("X-Real-Host")).toBe("zhe.dev.hexly.ai");

    vi.unstubAllGlobals();
  });

  it("falls back to local url.host and http when local request omits forwarded headers", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response("ok"));
    vi.stubGlobal("fetch", fetchMock);

    const request = new Request("http://localhost:17006/dashboard");
    await forwardToOrigin(request, { ORIGIN_URL: "http://127.0.0.1:17007" } as Env);

    const headers = (fetchMock.mock.calls[0][1] as RequestInit).headers as Headers;
    expect(headers.get("X-Forwarded-Proto")).toBe("http");
    expect(headers.get("X-Forwarded-Host")).toBe("localhost:17006");
    expect(headers.get("X-Real-Host")).toBe("localhost:17006");

    vi.unstubAllGlobals();
  });
});
