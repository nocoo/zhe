// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "bun:test";

const mockGetAuthContext = vi.fn();
vi.mock("@/lib/auth-context", () => ({
  getAuthContext: (...args: unknown[]) => mockGetAuthContext(...args),
}));

const mockSaveLinkOrganization = vi.fn();
vi.mock("@/lib/db/scoped/link-organization", () => ({
  saveLinkOrganization: (...args: unknown[]) => mockSaveLinkOrganization(...args),
}));

import { applyLinkOrganization } from "@/actions/link-organization";
import type { LinkOrganizationInput } from "@/lib/db/scoped/link-organization";
import { makeLink, makeTag } from "../fixtures";

const sampleInput: LinkOrganizationInput = {
  linkId: 42,
  revision: 3,
  title: "书签管理",
  note: "整理后的备注",
  folderId: "folder-1",
  tagIds: ["tag-1", "tag-2"],
};

describe("applyLinkOrganization action", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns Unauthorized without calling save when unauthenticated", async () => {
    mockGetAuthContext.mockResolvedValue(null);

    const result = await applyLinkOrganization(sampleInput);

    expect(result).toEqual({ success: false, error: "Unauthorized" });
    expect(mockSaveLinkOrganization).not.toHaveBeenCalled();
  });

  it("saves organization with authenticated userId and returns saved data", async () => {
    const saved = {
      link: makeLink({ id: 42, title: "书签管理", note: "整理后的备注", folderId: "folder-1" }),
      tags: [makeTag({ id: "tag-1", name: "Docs" })],
    };
    mockGetAuthContext.mockResolvedValue({ userId: "user-1", db: {} });
    mockSaveLinkOrganization.mockResolvedValue(saved);

    const result = await applyLinkOrganization(sampleInput);

    expect(mockSaveLinkOrganization).toHaveBeenCalledWith("user-1", sampleInput);
    expect(result).toEqual({ success: true, data: saved });
  });

  it("returns conflict guidance without leaking internal error details", async () => {
    mockGetAuthContext.mockResolvedValue({ userId: "user-1", db: {} });
    mockSaveLinkOrganization.mockRejectedValue(new Error("organization_conflict"));

    const result = await applyLinkOrganization(sampleInput);

    expect(result).toEqual({
      success: false,
      error:
        "未保存：链接、来源资料或分类可能已更新，请重新生成；如仍失败请重试。当前编辑内容已保留。",
    });
  });

  it("masks validation errors thrown by saveLinkOrganization", async () => {
    mockGetAuthContext.mockResolvedValue({ userId: "user-1", db: {} });
    mockSaveLinkOrganization.mockRejectedValue(new Error("整理内容格式无效"));

    const invalidInput: LinkOrganizationInput = {
      ...sampleInput,
      title: "字".repeat(33),
    };
    const result = await applyLinkOrganization(invalidInput);

    expect(mockSaveLinkOrganization).toHaveBeenCalledWith("user-1", invalidInput);
    expect(result).toEqual({
      success: false,
      error:
        "未保存：链接、来源资料或分类可能已更新，请重新生成；如仍失败请重试。当前编辑内容已保留。",
    });
  });
});
