// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "bun:test";

const mockAuth = vi.fn();
vi.mock("@/auth", () => ({
  auth: (...args: unknown[]) => mockAuth(...args),
}));

const mockGetDashboardData = vi.fn();

vi.mock("@/lib/db/scoped", () => ({
  ScopedDB: vi.fn().mockImplementation(function () {
    return {
      getDashboardData: mockGetDashboardData,
    };
  }),
}));

import { getDashboardData } from "@/actions/dashboard";

describe("getDashboardData", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockAuth.mockResolvedValue({ user: { id: "user-1" } });
  });

  it("returns Unauthorized when not authenticated", async () => {
    mockAuth.mockResolvedValue(null);
    const result = await getDashboardData();
    expect(result).toEqual({ success: false, error: "Unauthorized" });
  });

  it("returns links, tags, and linkTags on success", async () => {
    const links = [{ id: 1, slug: "abc" }];
    const tags = [{ id: "t1", name: "tag" }];
    const linkTags = [{ linkId: 1, tagId: "t1" }];

    mockGetDashboardData.mockResolvedValue({ links, tags, linkTags });

    const result = await getDashboardData();

    expect(mockGetDashboardData).toHaveBeenCalledOnce();
    expect(result.success).toBe(true);
    expect(result.data).toEqual({ links, tags, linkTags } as typeof result.data);
  });

  it("returns error when db.getDashboardData throws", async () => {
    mockGetDashboardData.mockRejectedValue(new Error("DB down"));

    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    const result = await getDashboardData();
    spy.mockRestore();

    expect(result).toEqual({ success: false, error: "Failed to get dashboard data" });
  });

  it("returns empty arrays when DB returns empty", async () => {
    mockGetDashboardData.mockResolvedValue({ links: [], tags: [], linkTags: [] });

    const result = await getDashboardData();

    expect(result.success).toBe(true);
    expect(result.data).toEqual({ links: [], tags: [], linkTags: [] });
  });
});
