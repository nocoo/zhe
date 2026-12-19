// @vitest-environment happy-dom
import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "bun:test";
import { loadGitHubBookmarks } from "@/actions/github-connector";
import type { GitHubBookmark } from "@/lib/connector/github-jobs";
import { useGitHubBookmarks } from "@/viewmodels/useGitHubBookmarks";
import { makeLink } from "../fixtures";

vi.mock("@/actions/github-connector", () => ({ loadGitHubBookmarks: vi.fn() }));
const link = makeLink({ id: 1, originalUrl: "https://github.com/octocat/hello" });
const repository = {
  sourceFullName: "octocat/hello",
  fullName: "octocat/hello",
  description: "Repository description",
  stars: 1234,
  commits: 76,
  forks: 5,
  language: "TypeScript",
  defaultBranch: "main",
  pushedAt: null,
  archived: false,
  license: "MIT",
  topics: [],
  readmePath: "README.md",
};
const bookmark: GitHubBookmark = {
  linkId: 1,
  sourceUrl: link.originalUrl,
  state: "complete",
  repository,
  hasReadme: true,
  capturedAt: 1789171200000,
  updatedAt: 1,
  note: link.note,
  errorCode: null,
};
beforeEach(() => {
  vi.clearAllMocks();
  Object.defineProperty(document, "hidden", { configurable: true, value: false });
  vi.mocked(loadGitHubBookmarks).mockResolvedValue({ success: true, data: [bookmark] });
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("GitHub summary polling", () => {
  it("never overwrites curated fields from an older metadata polling response", async () => {
    const current = {
      ...link,
      title: "用户标题",
      note: "用户备注",
      metaTitle: repository.fullName,
      metaDescription: repository.description,
    };
    const update = vi.fn();
    vi.mocked(loadGitHubBookmarks).mockResolvedValue({
      success: true,
      data: [{ ...bookmark, note: "旧 AI 简介" }],
    });
    const { result } = renderHook(() => useGitHubBookmarks([current], update));
    await act(async () => {});
    expect(update).not.toHaveBeenCalled();
    vi.mocked(loadGitHubBookmarks).mockResolvedValue({
      success: true,
      data: [
        {
          ...bookmark,
          repository: { ...repository, description: "新原始简介" },
          note: "旧 AI 简介",
        },
      ],
    });
    await act(async () => result.current.refresh());
    expect(update).toHaveBeenLastCalledWith({ ...current, metaDescription: "新原始简介" });
  });

  it("refreshes and syncs metadata, skips hidden pages, stops on terminal state, and retains good snapshots on failure", async () => {
    vi.useFakeTimers();
    const update = vi.fn();
    const pendingBookmark: GitHubBookmark = { ...bookmark, state: "pending" };
    vi.mocked(loadGitHubBookmarks).mockResolvedValue({
      success: true,
      data: [pendingBookmark],
    });
    const { result } = renderHook(() => useGitHubBookmarks([link], update));
    await act(async () => {});
    expect(result.current.bookmarks.get(1)).toEqual(pendingBookmark);
    expect(update).toHaveBeenCalledWith(
      expect.objectContaining({ metaTitle: repository.fullName }),
    );
    vi.mocked(loadGitHubBookmarks).mockResolvedValueOnce({ success: false });
    await act(async () => result.current.refresh());
    expect(result.current.bookmarks.get(1)).toEqual(pendingBookmark);
    Object.defineProperty(document, "hidden", { configurable: true, value: true });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(15_000);
    });
    expect(loadGitHubBookmarks).toHaveBeenCalledTimes(2);
    Object.defineProperty(document, "hidden", { configurable: true, value: false });
    vi.mocked(loadGitHubBookmarks).mockResolvedValueOnce({ success: true, data: [bookmark] });
    await act(async () => {
      document.dispatchEvent(new Event("visibilitychange"));
    });
    expect(loadGitHubBookmarks).toHaveBeenCalledTimes(3);

    // Terminal state stops scheduled polling and visibilitychange re-polling
    await act(async () => {
      await vi.advanceTimersByTimeAsync(45_000);
    });
    await act(async () => {
      document.dispatchEvent(new Event("visibilitychange"));
    });
    expect(loadGitHubBookmarks).toHaveBeenCalledTimes(3);

    // Manual refresh still works on demand
    vi.mocked(loadGitHubBookmarks).mockRejectedValueOnce(new Error("offline"));
    await act(async () => result.current.refresh());
    expect(result.current.bookmarks.get(1)).toEqual(bookmark);
    expect(loadGitHubBookmarks).toHaveBeenCalledTimes(4);
  });
  it("batches only repository links and rejects stale source URLs", async () => {
    const update = vi.fn();
    const many = Array.from({ length: 81 }, (_, index) =>
      makeLink({ id: index + 1, originalUrl: `https://github.com/test/repo-${index}` }),
    );
    vi.mocked(loadGitHubBookmarks).mockResolvedValue({ success: true, data: [bookmark] });
    const { result, rerender } = renderHook(({ links }) => useGitHubBookmarks(links, update), {
      initialProps: { links: many },
    });
    await act(async () => {});
    expect(loadGitHubBookmarks).toHaveBeenCalledTimes(2);
    expect(vi.mocked(loadGitHubBookmarks).mock.calls[0]?.[0]).toHaveLength(80);
    expect(result.current.bookmarks.size).toBe(0);
    rerender({ links: [] });
    await act(async () => {});
    expect(result.current.bookmarks.size).toBe(0);
  });
});
