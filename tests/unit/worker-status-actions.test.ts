// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "bun:test";

const mockGetSession = vi.fn();
vi.mock("@/lib/auth-context", () => ({
  getSession: (...args: unknown[]) => mockGetSession(...args),
}));

const mockKvGetStatus = vi.fn();
vi.mock("@/lib/kv/client", () => ({
  kvGetStatus: () => mockKvGetStatus(),
}));

vi.spyOn(console, "error").mockImplementation(() => {});

import { getWorkerHealth } from "@/actions/worker-status";
import { unwrap } from "../test-utils";

describe("getWorkerHealth action", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns error when not authenticated", async () => {
    mockGetSession.mockResolvedValue(null);

    const result = await getWorkerHealth();
    expect(result.success).toBe(false);
    expect(result.error).toBe("Unauthorized");
  });

  it("returns error when user id is missing", async () => {
    mockGetSession.mockResolvedValue({ user: {} });

    const result = await getWorkerHealth();
    expect(result.success).toBe(false);
    expect(result.error).toBe("Unauthorized");
  });

  it("returns live KV status from Worker", async () => {
    mockGetSession.mockResolvedValue({ user: { id: "user-1" } });
    mockKvGetStatus.mockResolvedValue({ kvKeyCount: 50 });

    const result = await getWorkerHealth();
    expect(result.success).toBe(true);
    expect(unwrap(result.data)).toEqual({ mode: "edge", kvKeyCount: 50 });
  });

  it("returns null kvKeyCount when Worker KV status is unavailable", async () => {
    mockGetSession.mockResolvedValue({ user: { id: "user-1" } });
    mockKvGetStatus.mockResolvedValue({ kvKeyCount: null, error: true });

    const result = await getWorkerHealth();
    expect(result.success).toBe(true);
    expect(unwrap(result.data)).toEqual({ mode: "edge", kvKeyCount: null });
  });

  it("returns error when an unexpected exception occurs", async () => {
    mockGetSession.mockRejectedValue(new Error("Session exploded"));

    const result = await getWorkerHealth();
    expect(result.success).toBe(false);
    expect(result.error).toBe("Failed to get KV cache status");
  });
});
