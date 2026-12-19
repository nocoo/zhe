// @vitest-environment happy-dom

import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "bun:test";
import type { LinkTag } from "@/models/types";
import { makeLink, makeTag } from "../fixtures";
import { unwrap } from "../test-utils";

// ── Mocks ──

vi.mock("@/actions/links", () => ({
  updateLink: vi.fn(),
  updateLinkNote: vi.fn(),
}));

vi.mock("@/actions/links/metadata", () => ({
  batchRefreshLinkMetadata: vi.fn(),
  refreshLinkMetadata: vi.fn(),
}));

vi.mock("@/actions/links/screenshot", () => ({
  deleteScreenshot: vi.fn(),
  saveScreenshot: vi.fn(),
}));

vi.mock("@/actions/tags", () => ({
  createTag: vi.fn(),
  addTagToLink: vi.fn(),
  removeTagFromLink: vi.fn(),
}));

vi.mock("@/lib/utils", () => ({
  copyToClipboard: vi.fn(),
  cn: (...inputs: string[]) => inputs.join(" "),
  formatDate: (d: Date) => d.toISOString(),
  formatNumber: (n: number) => String(n),
}));

vi.mock("@/models/links", () => ({
  buildShortUrl: (site: string, slug: string) => `${site}/${slug}`,
  stripProtocol: (url: string) => url.replace(/^https?:\/\//, ""),
}));

import { updateLink, updateLinkNote } from "@/actions/links";
import { deleteScreenshot } from "@/actions/links/screenshot";
import { addTagToLink, createTag, removeTagFromLink } from "@/actions/tags";
import { type EditLinkCallbacks, useInlineLinkEditViewModel } from "@/viewmodels/useLinksViewModel";

// ── Helpers ──

function makeCallbacks(): EditLinkCallbacks {
  return {
    onLinkUpdated: vi.fn(),
    onTagCreated: vi.fn(),
    onLinkTagAdded: vi.fn(),
    onLinkTagRemoved: vi.fn(),
  };
}

// ── Tests ──

describe("useInlineLinkEditViewModel", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it.each(["missing-error", "throw"])(
    "preserves the screenshot when deletion fails: %s",
    async (mode) => {
      const link = makeLink({ screenshotUrl: "https://example.com/screenshot.png" });
      if (mode === "throw") vi.mocked(deleteScreenshot).mockRejectedValueOnce(new Error("network"));
      else vi.mocked(deleteScreenshot).mockResolvedValueOnce({ success: false });
      const { result } = renderHook(() =>
        useInlineLinkEditViewModel(link, [], [], makeCallbacks()),
      );
      await act(async () => result.current.screenshotAction?.run());
      expect(result.current.error).toBe("删除截图失败，请重试");
      expect(result.current.editScreenshotUrl).toBe(link.screenshotUrl ?? "");
    },
  );

  it("blocks save and repeated screenshot deletion while cleanup is pending", async () => {
    let finish: (value: { success: false }) => void = () => {};
    vi.mocked(deleteScreenshot).mockReturnValueOnce(
      new Promise((resolve) => {
        finish = resolve;
      }),
    );
    const link = makeLink({ screenshotUrl: "https://example.com/screenshot.png" });
    const { result } = renderHook(() => useInlineLinkEditViewModel(link, [], [], makeCallbacks()));
    act(() => {
      void result.current.screenshotAction?.run();
    });
    expect(result.current.screenshotAction?.disabled).toBe(true);
    await act(async () => {
      await result.current.screenshotAction?.run();
      expect(await result.current.saveEdit()).toBe(false);
    });
    expect(deleteScreenshot).toHaveBeenCalledOnce();
    expect(updateLink).not.toHaveBeenCalled();
    await act(async () => finish({ success: false }));
    expect(result.current.isDeletingScreenshot).toBe(false);
  });

  it("deletes an existing screenshot from the editor and updates its draft", async () => {
    const link = makeLink({ id: 7, screenshotUrl: "https://cdn.example.com/shot.png" });
    const callbacks = makeCallbacks();
    const updated = { ...link, screenshotUrl: null };
    vi.mocked(deleteScreenshot).mockResolvedValue({ success: true, data: updated });
    const { result } = renderHook(() => useInlineLinkEditViewModel(link, [], [], callbacks));

    expect(result.current.screenshotAction?.label).toBe("删除截图");
    await act(async () => result.current.screenshotAction?.run());

    expect(deleteScreenshot).toHaveBeenCalledWith(link.id, link.screenshotUrl);
    expect(result.current.editScreenshotUrl).toBe("");
    expect(result.current.screenshotAction).toBeNull();
    expect(callbacks.onLinkUpdated).toHaveBeenCalledWith(updated);
  });

  it("keeps the screenshot draft and exposes the server error when deletion fails", async () => {
    const link = makeLink({ screenshotUrl: "https://cdn.example.com/shot.png" });
    vi.mocked(deleteScreenshot).mockResolvedValue({ success: false, error: "Storage unavailable" });
    const { result } = renderHook(() => useInlineLinkEditViewModel(link, [], [], makeCallbacks()));

    await act(async () => result.current.screenshotAction?.run());

    expect(result.current.editScreenshotUrl).toBe(link.screenshotUrl ?? "");
    expect(result.current.error).toBe("Storage unavailable");
    expect(result.current.screenshotAction).not.toBeNull();
  });

  it.each(["https://github.com/nocoo/zhe", "https://x.com/person/status/1"])(
    "does not offer screenshot deletion for special sources (%s)",
    (originalUrl) => {
      const link = makeLink({ originalUrl, screenshotUrl: "https://cdn.example.com/shot.png" });
      const { result } = renderHook(() =>
        useInlineLinkEditViewModel(link, [], [], makeCallbacks()),
      );
      expect(result.current.screenshotAction).toBeNull();
    },
  );

  // ── Initial state ──

  describe("initial state", () => {
    it("initialises form fields from the link", () => {
      const link = makeLink({
        originalUrl: "https://test.com",
        slug: "my-slug",
        folderId: "f1",
        note: "my note",
        screenshotUrl: "https://img.example.com/shot.png",
      });
      const { result } = renderHook(() =>
        useInlineLinkEditViewModel(link, [], [], makeCallbacks()),
      );

      expect(result.current.editUrl).toBe("https://test.com");
      expect(result.current.editSlug).toBe("my-slug");
      expect(result.current.editFolderId).toBe("f1");
      expect(result.current.editNote).toBe("my note");
      expect(result.current.editScreenshotUrl).toBe("https://img.example.com/shot.png");
      expect(result.current.isSaving).toBe(false);
      expect(result.current.error).toBe("");
    });

    it("handles null folderId, note, and screenshotUrl gracefully", () => {
      const link = makeLink({ folderId: null, note: null, screenshotUrl: null });
      const { result } = renderHook(() =>
        useInlineLinkEditViewModel(link, [], [], makeCallbacks()),
      );

      expect(result.current.editFolderId).toBeNull();
      expect(result.current.editNote).toBe("");
      expect(result.current.editScreenshotUrl).toBe("");
    });
  });

  // ── Assigned tags computation ──

  describe("assigned tags", () => {
    it("computes assignedTagIds from linkTags", () => {
      const link = makeLink({ id: 5 });
      const tags = [makeTag({ id: "t1" }), makeTag({ id: "t2" }), makeTag({ id: "t3" })];
      const linkTags: LinkTag[] = [
        { linkId: 5, tagId: "t1" },
        { linkId: 5, tagId: "t3" },
        { linkId: 99, tagId: "t2" }, // different link
      ];

      const { result } = renderHook(() =>
        useInlineLinkEditViewModel(link, tags, linkTags, makeCallbacks()),
      );

      expect(result.current.assignedTagIds).toEqual(new Set(["t1", "t3"]));
      expect(result.current.assignedTags).toEqual([unwrap(tags[0]), unwrap(tags[2])]);
    });

    it("returns empty when no linkTags match", () => {
      const link = makeLink({ id: 1 });
      const tags = [makeTag({ id: "t1" })];
      const linkTags: LinkTag[] = [{ linkId: 99, tagId: "t1" }];

      const { result } = renderHook(() =>
        useInlineLinkEditViewModel(link, tags, linkTags, makeCallbacks()),
      );

      expect(result.current.assignedTagIds.size).toBe(0);
      expect(result.current.assignedTags).toEqual([]);
    });
  });

  // ── Save edit ──

  describe("saveEdit", () => {
    it("updates link and note, calls onLinkUpdated", async () => {
      const link = makeLink({ id: 1, note: "old note" });
      const cbs = makeCallbacks();
      const updatedLink = makeLink({ id: 1, originalUrl: "https://new.com", note: "new note" });

      vi.mocked(updateLink).mockResolvedValue({ success: true, data: updatedLink });
      vi.mocked(updateLinkNote).mockResolvedValue({ success: true });

      const { result } = renderHook(() => useInlineLinkEditViewModel(link, [], [], cbs));

      act(() => {
        result.current.setEditUrl("https://new.com");
      });
      act(() => {
        result.current.setEditNote("new note");
      });

      await act(async () => {
        await result.current.saveEdit();
      });

      expect(updateLink).toHaveBeenCalledWith(1, {
        originalUrl: "https://new.com",
        note: "new note",
      });
      expect(updateLinkNote).not.toHaveBeenCalled();
      expect(cbs.onLinkUpdated).toHaveBeenCalledWith({
        ...updatedLink,
        note: "new note",
        screenshotUrl: null,
      });
      expect(result.current.isSaving).toBe(false);
    });

    it("includes slug in updateLink payload when slug is changed", async () => {
      const link = makeLink({ id: 1, slug: "old-slug" });
      const cbs = makeCallbacks();
      const updatedLink = makeLink({ id: 1, slug: "new-slug" });

      vi.mocked(updateLink).mockResolvedValue({ success: true, data: updatedLink });

      const { result } = renderHook(() => useInlineLinkEditViewModel(link, [], [], cbs));

      act(() => {
        result.current.setEditSlug("new-slug");
      });

      await act(async () => {
        await result.current.saveEdit();
      });

      expect(updateLink).toHaveBeenCalledWith(
        1,
        expect.objectContaining({
          slug: "new-slug",
        }),
      );
    });

    it("omits slug from payload when slug is unchanged", async () => {
      const link = makeLink({ id: 1, slug: "abc123" });
      const cbs = makeCallbacks();

      vi.mocked(updateLink).mockResolvedValue({ success: true, data: makeLink({ id: 1 }) });

      const { result } = renderHook(() => useInlineLinkEditViewModel(link, [], [], cbs));

      // Do NOT change slug

      await act(async () => {
        await result.current.saveEdit();
      });

      const callArgs = unwrap(vi.mocked(updateLink).mock.calls[0])[1];
      expect(callArgs).not.toHaveProperty("slug");
    });

    it("skips updateLinkNote when note is unchanged", async () => {
      const link = makeLink({ id: 1, note: "same" });
      const cbs = makeCallbacks();

      vi.mocked(updateLink).mockResolvedValue({
        success: true,
        data: makeLink({ id: 1 }),
      });

      const { result } = renderHook(() => useInlineLinkEditViewModel(link, [], [], cbs));

      // Note remains 'same' — no change

      await act(async () => {
        await result.current.saveEdit();
      });

      expect(updateLinkNote).not.toHaveBeenCalled();
      expect(cbs.onLinkUpdated).toHaveBeenCalled();
    });

    it("sets error when updateLink fails", async () => {
      const link = makeLink({ id: 1 });
      const cbs = makeCallbacks();

      vi.mocked(updateLink).mockResolvedValue({
        success: false,
        error: "Invalid URL",
      });

      const { result } = renderHook(() => useInlineLinkEditViewModel(link, [], [], cbs));

      await act(async () => {
        await result.current.saveEdit();
      });

      expect(result.current.error).toBe("Invalid URL");
      expect(cbs.onLinkUpdated).not.toHaveBeenCalled();
    });

    it("keeps the draft and does not update the list if the atomic save fails", async () => {
      const cbs = makeCallbacks();
      vi.mocked(updateLink).mockResolvedValue({ success: false, error: "Save failed" });
      const { result } = renderHook(() => useInlineLinkEditViewModel(makeLink(), [], [], cbs));
      act(() => {
        result.current.setEditNote("new note");
        result.current.setEditTitle("new title");
      });
      await act(async () => {
        expect(await result.current.saveEdit()).toBe(false);
      });
      expect(cbs.onLinkUpdated).not.toHaveBeenCalled();
      expect(result.current.editNote).toBe("new note");
      expect(result.current.editTitle).toBe("new title");
      expect(result.current.error).toBe("Save failed");
    });

    it("clears note to null when edit note is empty/whitespace", async () => {
      const link = makeLink({ id: 1, note: "old note" });
      const cbs = makeCallbacks();

      vi.mocked(updateLink).mockResolvedValue({
        success: true,
        data: makeLink({ id: 1 }),
      });
      vi.mocked(updateLinkNote).mockResolvedValue({ success: true });

      const { result } = renderHook(() => useInlineLinkEditViewModel(link, [], [], cbs));

      act(() => {
        result.current.setEditNote("   ");
      });

      await act(async () => {
        await result.current.saveEdit();
      });

      expect(updateLink).toHaveBeenCalledWith(1, expect.objectContaining({ note: null }));
      expect(cbs.onLinkUpdated).toHaveBeenCalledWith(expect.objectContaining({ note: null }));
    });

    it("includes screenshotUrl in payload when changed", async () => {
      const link = makeLink({ id: 1, screenshotUrl: null });
      const cbs = makeCallbacks();

      vi.mocked(updateLink).mockResolvedValue({
        success: true,
        data: makeLink({ id: 1, screenshotUrl: "https://img.example.com/shot.png" }),
      });

      const { result } = renderHook(() => useInlineLinkEditViewModel(link, [], [], cbs));

      act(() => {
        result.current.setEditScreenshotUrl("https://img.example.com/shot.png");
      });

      await act(async () => {
        await result.current.saveEdit();
      });

      expect(updateLink).toHaveBeenCalledWith(
        1,
        expect.objectContaining({
          screenshotUrl: "https://img.example.com/shot.png",
        }),
      );
      expect(cbs.onLinkUpdated).toHaveBeenCalledWith(
        expect.objectContaining({ screenshotUrl: "https://img.example.com/shot.png" }),
      );
    });

    it("omits screenshotUrl from payload when unchanged", async () => {
      const link = makeLink({ id: 1, screenshotUrl: "https://img.example.com/existing.png" });
      const cbs = makeCallbacks();

      vi.mocked(updateLink).mockResolvedValue({
        success: true,
        data: makeLink({ id: 1, screenshotUrl: "https://img.example.com/existing.png" }),
      });

      const { result } = renderHook(() => useInlineLinkEditViewModel(link, [], [], cbs));

      // Do NOT change screenshotUrl

      await act(async () => {
        await result.current.saveEdit();
      });

      const callArgs = unwrap(vi.mocked(updateLink).mock.calls[0])[1];
      expect(callArgs).not.toHaveProperty("screenshotUrl");
    });

    it("clears screenshotUrl to null when emptied", async () => {
      const link = makeLink({ id: 1, screenshotUrl: "https://img.example.com/old.png" });
      const cbs = makeCallbacks();

      vi.mocked(updateLink).mockResolvedValue({
        success: true,
        data: makeLink({ id: 1 }),
      });

      const { result } = renderHook(() => useInlineLinkEditViewModel(link, [], [], cbs));

      act(() => {
        result.current.setEditScreenshotUrl("");
      });

      await act(async () => {
        await result.current.saveEdit();
      });

      expect(updateLink).toHaveBeenCalledWith(
        1,
        expect.objectContaining({
          screenshotUrl: null,
        }),
      );
      expect(cbs.onLinkUpdated).toHaveBeenCalledWith(
        expect.objectContaining({ screenshotUrl: null }),
      );
    });
  });

  // ── Tag operations ──

  describe("tag operations", () => {
    it("addTag optimistically adds and calls server", async () => {
      const link = makeLink({ id: 1 });
      const cbs = makeCallbacks();

      vi.mocked(addTagToLink).mockResolvedValue({ success: true });

      const { result } = renderHook(() => useInlineLinkEditViewModel(link, [], [], cbs));

      await act(async () => {
        await result.current.addTag("t1");
      });

      expect(cbs.onLinkTagAdded).toHaveBeenCalledWith({ linkId: 1, tagId: "t1" });
      expect(addTagToLink).toHaveBeenCalledWith(1, "t1");
    });

    it("addTag rolls back on server failure", async () => {
      const link = makeLink({ id: 1 });
      const cbs = makeCallbacks();

      vi.mocked(addTagToLink).mockResolvedValue({ success: false, error: "fail" });

      const { result } = renderHook(() => useInlineLinkEditViewModel(link, [], [], cbs));

      await act(async () => {
        await result.current.addTag("t1");
      });

      // Optimistic add then rollback remove
      expect(cbs.onLinkTagAdded).toHaveBeenCalledWith({ linkId: 1, tagId: "t1" });
      expect(cbs.onLinkTagRemoved).toHaveBeenCalledWith(1, "t1");
    });

    it("removeTag optimistically removes and calls server", async () => {
      const link = makeLink({ id: 1 });
      const cbs = makeCallbacks();

      vi.mocked(removeTagFromLink).mockResolvedValue({ success: true });

      const { result } = renderHook(() => useInlineLinkEditViewModel(link, [], [], cbs));

      await act(async () => {
        await result.current.removeTag("t1");
      });

      expect(cbs.onLinkTagRemoved).toHaveBeenCalledWith(1, "t1");
      expect(removeTagFromLink).toHaveBeenCalledWith(1, "t1");
    });

    it("removeTag rolls back on server failure", async () => {
      const link = makeLink({ id: 1 });
      const cbs = makeCallbacks();

      vi.mocked(removeTagFromLink).mockResolvedValue({ success: false, error: "fail" });

      const { result } = renderHook(() => useInlineLinkEditViewModel(link, [], [], cbs));

      await act(async () => {
        await result.current.removeTag("t1");
      });

      expect(cbs.onLinkTagRemoved).toHaveBeenCalledWith(1, "t1");
      expect(cbs.onLinkTagAdded).toHaveBeenCalledWith({ linkId: 1, tagId: "t1" });
    });
  });

  // ── Create and assign tag ──

  describe("createAndAssignTag", () => {
    it("creates tag, calls onTagCreated, then assigns to link", async () => {
      const link = makeLink({ id: 1 });
      const cbs = makeCallbacks();
      const newTag = makeTag({ id: "t-new", name: "work" });

      vi.mocked(createTag).mockResolvedValue({ success: true, data: newTag });
      vi.mocked(addTagToLink).mockResolvedValue({ success: true });

      const { result } = renderHook(() => useInlineLinkEditViewModel(link, [], [], cbs));

      await act(async () => {
        await result.current.createAndAssignTag("work");
      });

      expect(createTag).toHaveBeenCalledWith({ name: "work" });
      expect(cbs.onTagCreated).toHaveBeenCalledWith(newTag);
      expect(cbs.onLinkTagAdded).toHaveBeenCalledWith({ linkId: 1, tagId: "t-new" });
      expect(addTagToLink).toHaveBeenCalledWith(1, "t-new");
    });

    it("does not assign tag if createTag fails", async () => {
      const link = makeLink({ id: 1 });
      const cbs = makeCallbacks();

      vi.mocked(createTag).mockResolvedValue({ success: false, error: "Invalid name" });

      const { result } = renderHook(() => useInlineLinkEditViewModel(link, [], [], cbs));

      await act(async () => {
        await result.current.createAndAssignTag("");
      });

      expect(cbs.onTagCreated).not.toHaveBeenCalled();
      expect(cbs.onLinkTagAdded).not.toHaveBeenCalled();
    });

    it("handles saveEdit fallback error message when updateLink returns empty error", async () => {
      const link = makeLink({ id: 1, folderId: "f1", title: null });
      const cbs = makeCallbacks();

      vi.mocked(updateLink).mockResolvedValueOnce({ success: false, error: "" });

      const { result } = renderHook(() => useInlineLinkEditViewModel(link, [], [], cbs));

      act(() => {
        result.current.setEditFolderId(null);
        result.current.setEditTitle("New Title");
      });

      let saveOk: boolean | undefined;
      await act(async () => {
        saveOk = await result.current.saveEdit();
      });

      expect(saveOk).toBe(false);
      expect(result.current.error).toBe("Failed to update link");
      expect(updateLink).toHaveBeenCalledWith(
        1,
        expect.objectContaining({ folderId: null, title: "New Title" }),
      );
    });
  });
});
