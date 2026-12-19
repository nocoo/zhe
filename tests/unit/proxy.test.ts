// @vitest-environment node

import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "bun:test";
import { unwrap } from "../test-utils";

vi.mock("@/auth", () => ({
  auth: vi.fn(),
}));

import { auth } from "@/auth";
import { config, proxy } from "@/proxy";

const BASE = "https://zhe.to";

function makeRequest(path: string): NextRequest {
  return new NextRequest(new URL(path, BASE));
}

describe("proxy", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it("scopes matcher strictly to /dashboard routes", () => {
    expect(config.matcher).toEqual(["/dashboard", "/dashboard/:path*"]);
  });

  it("passes through non-dashboard paths without calling auth", async () => {
    const res = await proxy(makeRequest("/api/health"));

    expect(res.headers.get("x-middleware-next")).toBe("1");
    expect(auth).not.toHaveBeenCalled();
  });

  it("redirects /dashboard to /?callbackUrl=%2Fdashboard when unauthenticated", async () => {
    vi.mocked(auth).mockResolvedValue(null as never);

    const res = await proxy(makeRequest("/dashboard"));

    expect(auth).toHaveBeenCalledTimes(1);
    expect(res.status).toBe(307);
    const location = new URL(unwrap(res.headers.get("location")));
    expect(location.pathname).toBe("/");
    expect(location.searchParams.get("callbackUrl")).toBe("/dashboard");
  });

  it("redirects /dashboard/links with callbackUrl when unauthenticated", async () => {
    vi.mocked(auth).mockResolvedValue({ user: null } as never);

    const res = await proxy(makeRequest("/dashboard/links"));

    expect(res.status).toBe(307);
    const location = new URL(unwrap(res.headers.get("location")));
    expect(location.pathname).toBe("/");
    expect(location.searchParams.get("callbackUrl")).toBe("/dashboard/links");
  });

  it("passes through /dashboard when session is valid", async () => {
    vi.mocked(auth).mockResolvedValue({ user: { id: "u1" } } as never);

    const res = await proxy(makeRequest("/dashboard"));

    expect(auth).toHaveBeenCalledTimes(1);
    expect(res.headers.get("x-middleware-next")).toBe("1");
  });
});
