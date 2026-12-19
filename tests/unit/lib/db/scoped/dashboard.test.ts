// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "bun:test";
import { getDashboardData } from "@/lib/db/scoped/dashboard";

const mockExecuteD1Batch = vi.fn();
vi.mock("@/lib/db/d1-client", () => ({
  executeD1Batch: (...args: unknown[]) => mockExecuteD1Batch(...args),
}));

beforeEach(() => {
  mockExecuteD1Batch.mockReset();
});

describe("getDashboardData", () => {
  it("loads links, tags, and linkTags in a single D1 batch", async () => {
    const now = 1_700_000_000_000;
    mockExecuteD1Batch.mockResolvedValueOnce([
      [
        {
          id: 1,
          user_id: "u1",
          folder_id: null,
          original_url: "https://example.com",
          slug: "abc",
          is_custom: 0,
          is_hidden: 0,
          expires_at: null,
          clicks: 5,
          title: null,
          meta_title: null,
          meta_description: null,
          meta_favicon: null,
          screenshot_url: null,
          note: null,
          created_at: now,
        },
      ],
      [{ id: "t1", user_id: "u1", name: "Work", color: "blue", created_at: now }],
      [{ link_id: 1, tag_id: "t1" }],
    ]);

    const data = await getDashboardData("u1");

    expect(mockExecuteD1Batch).toHaveBeenCalledOnce();
    const statements = mockExecuteD1Batch.mock.calls[0]?.[0] as Array<{
      sql: string;
      params: unknown[];
    }>;
    expect(statements).toHaveLength(3);
    expect(statements[0]?.params).toEqual(["u1"]);
    expect(statements[1]?.params).toEqual(["u1"]);
    expect(statements[2]?.params).toEqual(["u1"]);

    expect(data.links).toHaveLength(1);
    expect(data.links[0]?.slug).toBe("abc");
    expect(data.tags).toHaveLength(1);
    expect(data.tags[0]?.name).toBe("Work");
    expect(data.linkTags).toEqual([{ linkId: 1, tagId: "t1" }]);
  });

  it("handles empty batch response defensively", async () => {
    mockExecuteD1Batch.mockResolvedValueOnce([]);

    const data = await getDashboardData("u1");

    expect(data).toEqual({ links: [], tags: [], linkTags: [] });
  });
});
