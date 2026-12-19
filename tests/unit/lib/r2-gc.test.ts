import { afterEach, beforeEach, describe, expect, it, vi } from "bun:test";
import { drainR2Deletions } from "@/lib/r2/gc";

const mockExecuteD1Query = vi.fn();
const mockExecuteD1Batch = vi.fn();
vi.mock("@/lib/db/d1-client", () => ({
  executeD1Query: (...args: unknown[]) => mockExecuteD1Query(...args),
  executeD1Batch: (...args: unknown[]) => mockExecuteD1Batch(...args),
}));

const mockDeleteR2Object = vi.fn();
const mockDeleteR2Objects = vi.fn();
vi.mock("@/lib/r2/client", () => ({
  deleteR2Object: (...args: unknown[]) => mockDeleteR2Object(...args),
  deleteR2Objects: (...args: unknown[]) => mockDeleteR2Objects(...args),
}));

beforeEach(() => {
  mockExecuteD1Query.mockReset();
  mockExecuteD1Batch.mockReset();
  mockDeleteR2Object.mockReset();
  mockDeleteR2Objects.mockReset();
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("drainR2Deletions", () => {
  it("returns 0 immediately when the pending queue is empty", async () => {
    mockExecuteD1Batch.mockResolvedValueOnce([[], []]);

    expect(await drainR2Deletions("u1")).toBe(0);
    expect(mockExecuteD1Batch).toHaveBeenCalledOnce();
    expect(mockDeleteR2Object).not.toHaveBeenCalled();
    expect(mockDeleteR2Objects).not.toHaveBeenCalled();
    expect(mockExecuteD1Query).not.toHaveBeenCalled();
  });

  it("handles missing second batch result defensively", async () => {
    mockExecuteD1Batch.mockResolvedValueOnce([]);

    expect(await drainR2Deletions()).toBe(0);
  });

  it("runs the global cron path without user filter and skips keys re-referenced since selection", async () => {
    mockExecuteD1Batch
      .mockImplementationOnce(async (statements: Array<{ sql: string }>) => {
        expect(statements).toHaveLength(2);
        expect(statements[0]?.sql.startsWith("DELETE FROM x_media")).toBe(true);
        expect(statements[0]?.sql).not.toContain("user_id=?");
        expect(statements[1]?.sql).toContain("FROM r2_deletions d");
        expect(statements[1]?.sql).not.toContain("user_id=?");
        return [[], [{ key: "orphan.png", created_at: 123 }]];
      })
      .mockImplementationOnce(async (statements: Array<{ sql: string }>) => {
        expect(statements).toHaveLength(1);
        expect(statements[0]?.sql.startsWith("SELECT 1 FROM uploads")).toBe(true);
        return [[{ "1": 1 }]];
      });

    expect(await drainR2Deletions()).toBe(0);
    expect(mockDeleteR2Object).not.toHaveBeenCalled();
    expect(mockDeleteR2Objects).not.toHaveBeenCalled();
    expect(mockExecuteD1Query).not.toHaveBeenCalled();
  });

  it("acknowledges a single drained key after a successful R2 delete", async () => {
    mockExecuteD1Batch
      .mockResolvedValueOnce([[], [{ key: "gone.png", created_at: 9 }]])
      .mockResolvedValueOnce([[]]);
    mockDeleteR2Object.mockResolvedValueOnce(undefined);
    mockExecuteD1Query.mockResolvedValueOnce([]);

    expect(await drainR2Deletions()).toBe(1);
    expect(mockDeleteR2Object).toHaveBeenCalledWith("gone.png");
    expect(mockDeleteR2Objects).not.toHaveBeenCalled();
    expect(mockExecuteD1Query).toHaveBeenCalledWith(
      "DELETE FROM r2_deletions WHERE key=? AND created_at=?",
      ["gone.png", 9],
    );
  });

  it("batches multi-key R2 deletions and D1 acknowledgements", async () => {
    mockExecuteD1Batch
      .mockResolvedValueOnce([
        [],
        [
          { key: "a.png", created_at: 1 },
          { key: "kept.png", created_at: 2 },
          { key: "b.png", created_at: 3 },
        ],
      ])
      .mockResolvedValueOnce([[], [{ "1": 1 }], []])
      .mockResolvedValueOnce([[], []]);
    mockDeleteR2Objects.mockResolvedValueOnce(2);

    expect(await drainR2Deletions("u1")).toBe(2);
    expect(mockDeleteR2Objects).toHaveBeenCalledWith(["a.png", "b.png"]);
    expect(mockDeleteR2Object).not.toHaveBeenCalled();
    const ackCall = mockExecuteD1Batch.mock.calls[2]?.[0] as Array<{
      sql: string;
      params: unknown[];
    }>;
    expect(ackCall).toEqual([
      { sql: "DELETE FROM r2_deletions WHERE key=? AND created_at=?", params: ["a.png", 1] },
      { sql: "DELETE FROM r2_deletions WHERE key=? AND created_at=?", params: ["b.png", 3] },
    ]);
  });

  it("falls back to per-key deletion when deleteR2Objects partially fails", async () => {
    mockExecuteD1Batch
      .mockResolvedValueOnce([
        [],
        [
          { key: "a.png", created_at: 1 },
          { key: "b.png", created_at: 2 },
        ],
      ])
      .mockResolvedValueOnce([[], []]);
    mockDeleteR2Objects.mockResolvedValueOnce(1);
    mockDeleteR2Object
      .mockResolvedValueOnce(undefined)
      .mockRejectedValueOnce(new Error("single delete failed"));
    mockExecuteD1Query.mockResolvedValueOnce([]);

    expect(await drainR2Deletions("u1")).toBe(1);
    expect(mockDeleteR2Object).toHaveBeenCalledTimes(2);
    expect(mockExecuteD1Query).toHaveBeenCalledOnce();
    expect(mockExecuteD1Query).toHaveBeenCalledWith(
      "DELETE FROM r2_deletions WHERE key=? AND created_at=?",
      ["a.png", 1],
    );
  });

  it("falls back to per-key deletion when deleteR2Objects throws", async () => {
    mockExecuteD1Batch
      .mockResolvedValueOnce([
        [],
        [
          { key: "a.png", created_at: 1 },
          { key: "b.png", created_at: 2 },
        ],
      ])
      .mockResolvedValueOnce([[], []]);
    mockDeleteR2Objects.mockRejectedValueOnce(new Error("batch unavailable"));
    mockDeleteR2Object.mockResolvedValue(undefined);
    mockExecuteD1Query.mockResolvedValue([]);

    expect(await drainR2Deletions("u1")).toBe(2);
    expect(mockDeleteR2Object).toHaveBeenCalledTimes(2);
    expect(mockExecuteD1Query).toHaveBeenCalledTimes(2);
  });

  it.each([
    { domain: undefined, publicDomain: "" },
    { domain: "", publicDomain: "" },
    { domain: "https://cdn.example.com", publicDomain: "https://cdn.example.com" },
    { domain: "https://cdn.example.com/", publicDomain: "https://cdn.example.com" },
  ] as const)(
    "filters referenced screenshots with public domain %#",
    async ({ domain, publicDomain }) => {
      vi.stubEnv("R2_PUBLIC_DOMAIN", domain);
      const fixedNow = 1_700_000_000_000;
      vi.spyOn(Date, "now").mockReturnValue(fixedNow);
      const key = "shots/a.webp";
      mockExecuteD1Batch
        .mockResolvedValueOnce([[], [{ key, created_at: 42 }]])
        .mockResolvedValueOnce([[]]);
      mockDeleteR2Object.mockResolvedValueOnce(undefined);
      mockExecuteD1Query.mockResolvedValueOnce([]);

      expect(await drainR2Deletions(undefined, fixedNow)).toBe(1);

      const selectionCall = mockExecuteD1Batch.mock.calls[0]?.[0] as Array<{
        sql: string;
        params: unknown[];
      }>;
      expect(selectionCall[1]?.params).toEqual([fixedNow, publicDomain]);
      const recheckCall = mockExecuteD1Batch.mock.calls[1]?.[0] as Array<{
        sql: string;
        params: unknown[];
      }>;
      expect(recheckCall[0]?.params).toEqual([
        key,
        key,
        key,
        Math.max(fixedNow, Date.now()),
        `${publicDomain}/${key}`,
      ]);
    },
  );
});
