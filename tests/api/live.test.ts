/**
 * API E2E Tests for GET /api/live
 *
 * Tests the liveness probe endpoint via real HTTP requests.
 * Validates status code, response body, and cache headers
 * from the perspective of an external monitoring service.
 */
import { describe, expect, it } from "bun:test";
import { apiGet, jsonResponse } from "./helpers/http";

describe("GET /api/live", () => {
  it("returns 200 with ok status, version, and component", async () => {
    const res = await apiGet("/api/live");
    const { status, body } = await jsonResponse<{
      status: string;
      version: string;
      component: string;
    }>(res);

    expect(status).toBe(200);
    expect(body.status).toBe("ok");
    expect(body.version).toEqual(expect.any(String));
    expect(body.component).toBe("zhe");
  });

  it("sets required B2 headers for monitoring accuracy", async () => {
    const res = await apiGet("/api/live");

    expect(res.headers.get("content-type")).toBe("application/json; charset=utf-8");
    expect(res.headers.get("cache-control")).toContain("no-store");
    expect(res.headers.get("x-robots-tag")).toBe("noindex");
    expect(res.headers.get("x-content-type-options")).toBe("nosniff");
  });

  it("returns required fields: checks, component, status, version, timestamp, uptime, database", async () => {
    const res = await apiGet("/api/live");
    const { body } = await jsonResponse<Record<string, unknown>>(res);

    expect(Object.keys(body).sort()).toEqual([
      "checks",
      "component",
      "database",
      "status",
      "timestamp",
      "uptime",
      "version",
    ]);
    expect(body.checks).toEqual({ db: "ok" });
  });
});
