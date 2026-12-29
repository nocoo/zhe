import { afterEach, beforeEach, describe, expect, it, vi } from "bun:test";

const { mockExecuteD1Query, mockIsD1Configured } = vi.hoisted(() => ({
  mockExecuteD1Query: vi.fn(),
  mockIsD1Configured: vi.fn(),
}));

vi.mock("@/lib/db/d1-client", () => ({
  executeD1Query: mockExecuteD1Query,
  isD1Configured: mockIsD1Configured,
}));

import { GET } from "@/app/api/live/route";
import { handleLiveRequest, withDeadline } from "@/lib/live";

describe("/api/live", () => {
  beforeEach(() => {
    mockExecuteD1Query.mockReset();
    mockIsD1Configured.mockReset();
    mockIsD1Configured.mockReturnValue(true);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("returns 200 with required headers and checks.db=ok without success logging", async () => {
    mockExecuteD1Query.mockResolvedValue([{ ok: 1 }]);
    const logSpy = vi.spyOn(console, "log").mockImplementation(() => {});
    const infoSpy = vi.spyOn(console, "info").mockImplementation(() => {});

    const res = await GET();
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("application/json; charset=utf-8");
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(res.headers.get("x-content-type-options")).toBe("nosniff");
    expect(res.headers.get("x-robots-tag")).toBe("noindex");

    const data = await res.json();
    expect(data.status).toBe("ok");
    expect(data.version).toMatch(/^\d+\.\d+\.\d+$/);
    expect(data.checks).toEqual({ db: "ok" });
    expect(data.component).toBe("zhe");
    expect(data.database).toEqual({ connected: true });
    expect(typeof data.uptime).toBe("number");
    expect(Number.isNaN(new Date(data.timestamp).getTime())).toBe(false);
    expect(mockExecuteD1Query).toHaveBeenCalledWith("SELECT 1 AS ok");
    expect(logSpy).not.toHaveBeenCalled();
    expect(infoSpy).not.toHaveBeenCalled();
  });

  it("returns 503 down when D1 proxy credentials are missing", async () => {
    mockIsD1Configured.mockReturnValue(false);
    const errSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    const res = await handleLiveRequest();
    expect(res.status).toBe(503);
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(res.headers.get("x-robots-tag")).toBe("noindex");
    expect(res.headers.get("x-content-type-options")).toBe("nosniff");
    expect(await res.json()).toMatchObject({
      status: "down",
      checks: { db: "error" },
      database: { connected: false },
    });
    expect(errSpy).toHaveBeenCalledWith("live_check_missing_binding", "D1");
    expect(mockExecuteD1Query).not.toHaveBeenCalled();
  });

  it("returns 503 down without leaking raw DB error messages", async () => {
    mockExecuteD1Query.mockRejectedValue(new Error("secret d1 proxy token failed"));
    const errSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    const res = await handleLiveRequest();
    expect(res.status).toBe(503);
    const body = await res.text();
    expect(body).not.toContain("secret d1 proxy");
    expect(JSON.parse(body)).toMatchObject({
      status: "down",
      checks: { db: "error" },
      database: { connected: false },
    });
    expect(errSpy).toHaveBeenCalledWith("live_check_db_failed", "secret d1 proxy token failed");
  });

  it("returns 503 down when SELECT 1 AS ok returns unexpected row", async () => {
    mockExecuteD1Query.mockResolvedValue([{ ok: 0 }]);
    const errSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    const res = await handleLiveRequest();
    expect(res.status).toBe(503);
    expect(await res.json()).toMatchObject({ status: "down", checks: { db: "error" } });
    expect(errSpy).toHaveBeenCalledWith("live_check_db_failed", "unexpected_result");
  });

  it("returns 503 down when D1 probe exceeds shared deadline", async () => {
    mockExecuteD1Query.mockImplementation(() => new Promise(() => {}));
    const errSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    const res = await handleLiveRequest(20);
    expect(res.status).toBe(503);
    expect(await res.json()).toMatchObject({
      status: "down",
      checks: { db: "error" },
      database: { connected: false },
    });
    expect(errSpy).toHaveBeenCalledWith("live_check_db_failed", "live_timeout");
  });

  it("handles non-Error rejection and elapsed deadline", async () => {
    mockExecuteD1Query.mockRejectedValue("plain-failure");
    const errSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    const res = await handleLiveRequest();
    expect(res.status).toBe(503);
    expect(errSpy).toHaveBeenCalledWith("live_check_db_failed", "plain-failure");

    await expect(withDeadline(Promise.resolve("late"), Date.now() - 1)).rejects.toThrow(
      "live_timeout",
    );
  });
});
