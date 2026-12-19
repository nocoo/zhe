// @vitest-environment happy-dom
import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "bun:test";
import { loadXBookmarks } from "@/actions/connector";
import { normalizeXPost } from "@/cli/src/connector/core";
import type { XBookmark } from "@/lib/connector/jobs";
import type { Link } from "@/models/types";
import { useXBookmarks } from "@/viewmodels/useXBookmarks";

vi.mock("@/actions/connector", () => ({ loadXBookmarks: vi.fn() }));
const link: Link = {
  id: 1,
  userId: "owner",
  originalUrl: "https://x.com/example/status/12345",
  slug: "test",
  isHidden: false,
  isCustom: false,
  clicks: 0,
  createdAt: new Date(),
  expiresAt: null,
  folderId: null,
  note: null,
  screenshotUrl: null,
  title: null,
  metaTitle: null,
  metaDescription: null,
  metaFavicon: null,
};
const tweet = normalizeXPost(
  {
    rest_id: "12345",
    legacy: { full_text: "Ready after the poll", created_at: "2026-09-12T00:00:00Z" },
    core: { user_results: { result: { legacy: { screen_name: "example", name: "Example" } } } },
  },
  "12345",
)?.tweet;
if (!tweet) throw new Error("Invalid synthetic tweet");
const bookmark: XBookmark = { linkId: 1, state: "complete", tweet, errorCode: null, updatedAt: 1 };
const pendingBookmark: XBookmark = { ...bookmark, state: "pending" };
beforeEach(() => {
  vi.useFakeTimers();
  vi.clearAllMocks();
  vi.mocked(loadXBookmarks).mockResolvedValue({ success: true, data: [bookmark] });
  Object.defineProperty(document, "hidden", { configurable: true, value: false });
});
afterEach(() => vi.useRealTimers());

describe("automatic X card refresh", () => {
  it("batches only X links, refreshes active content, and stops when all items reach terminal state", async () => {
    const update = vi.fn();
    vi.mocked(loadXBookmarks)
      .mockResolvedValueOnce({ success: true, data: [pendingBookmark] })
      .mockResolvedValueOnce({ success: true, data: [bookmark] });
    const { result } = renderHook(() =>
      useXBookmarks([link, { ...link, id: 2, originalUrl: "https://example.com" }], update),
    );
    await act(async () => {});
    expect(loadXBookmarks).toHaveBeenCalledWith([1]);
    expect(result.current[0].get(1)?.tweet?.text).toBe("Ready after the poll");
    expect(update).toHaveBeenCalledWith(
      expect.objectContaining({ id: 1, metaDescription: "Ready after the poll" }),
    );
    await act(async () => {
      await vi.advanceTimersByTimeAsync(15_000);
    });
    expect(loadXBookmarks).toHaveBeenCalledTimes(2);

    // Now terminal ("complete") — polling stops automatically and ignores visibilitychange
    await act(async () => {
      await vi.advanceTimersByTimeAsync(45_000);
    });
    await act(async () => {
      document.dispatchEvent(new Event("visibilitychange"));
    });
    expect(loadXBookmarks).toHaveBeenCalledTimes(2);
  });
  it("refreshes immediately on demand and continues polling while non-terminal", async () => {
    const update = vi.fn();
    vi.mocked(loadXBookmarks).mockResolvedValue({ success: true, data: [pendingBookmark] });
    const { result, unmount } = renderHook(() => useXBookmarks([link], update));
    await act(async () => {});
    await act(async () => {
      result.current[2]();
    });
    expect(loadXBookmarks).toHaveBeenCalledTimes(2);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(15_000);
    });
    expect(loadXBookmarks).toHaveBeenCalledTimes(3);
    unmount();
  });
  it("skips polling entirely when enabled=false", async () => {
    const update = vi.fn();
    renderHook(() => useXBookmarks([link], update, false));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(30_000);
    });
    expect(loadXBookmarks).not.toHaveBeenCalled();
  });
  it("ignores late responses after unmount and does not resurrect deleted cards", async () => {
    let finish: (value: { success: boolean; data: XBookmark[] }) => void = () => {};
    vi.mocked(loadXBookmarks).mockReturnValue(
      new Promise((resolve) => {
        finish = resolve;
      }),
    );
    const update = vi.fn();
    const { unmount } = renderHook(() => useXBookmarks([link], update));
    unmount();
    await act(async () => {
      finish({ success: true, data: [bookmark] });
    });
    expect(update).not.toHaveBeenCalled();
  });
  it("keeps a saved correction when an older poll response arrives", async () => {
    const update = vi.fn();
    vi.mocked(loadXBookmarks).mockResolvedValue({ success: true, data: [pendingBookmark] });
    const { result } = renderHook(() => useXBookmarks([link], update));
    await act(async () => {});
    const corrected = { ...pendingBookmark, updatedAt: 2 };
    act(() => result.current[1](new Map([[1, corrected]])));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(15_000);
    });
    expect(result.current[0].get(1)).toBe(corrected);
  });
  it("does not overwrite a link whose URL changed while enrichment was in flight", async () => {
    const update = vi.fn();
    const { result } = renderHook(() =>
      useXBookmarks([{ ...link, originalUrl: "https://x.com/example/status/999" }], update),
    );
    await act(async () => {});
    expect(update).not.toHaveBeenCalled();
    expect(result.current[0].has(1)).toBe(false);
  });
  it("pauses while hidden and resumes when the page becomes visible", async () => {
    Object.defineProperty(document, "hidden", { configurable: true, value: true });
    const update = vi.fn();
    const { unmount } = renderHook(() => useXBookmarks([link], update));
    await act(async () => {});
    expect(loadXBookmarks).not.toHaveBeenCalled();
    Object.defineProperty(document, "hidden", { configurable: true, value: false });
    await act(async () => {
      document.dispatchEvent(new Event("visibilitychange"));
    });
    expect(loadXBookmarks).toHaveBeenCalledOnce();
    unmount();
    await act(async () => {
      await vi.advanceTimersByTimeAsync(60_000);
    });
    expect(loadXBookmarks).toHaveBeenCalledOnce();
  });

  it("handles empty link list, unmatching tweets, and already matching metadata", async () => {
    const update = vi.fn();
    const { result, unmount } = renderHook(() => useXBookmarks([] as Link[], update));
    expect(result.current[0].size).toBe(0);
    unmount();

    const matchingLink: Link = {
      ...link,
      id: 2,
      originalUrl: "https://x.com/example/status/12345",
      metaTitle: "Example (@example)",
      metaDescription: "Ready after the poll",
    };
    const matchingBookmark: XBookmark = {
      linkId: 2,
      state: "pending",
      tweet,
      errorCode: null,
      updatedAt: 1,
    };
    vi.mocked(loadXBookmarks).mockResolvedValueOnce({
      success: true,
      data: [matchingBookmark],
    });

    const hook2 = renderHook(() => useXBookmarks([matchingLink], update));
    await act(async () => {});
    expect(loadXBookmarks).toHaveBeenCalledWith([2]);
    expect(hook2.result.current[0].get(2)?.tweet?.text).toBe("Ready after the poll");
    expect(update).not.toHaveBeenCalled();

    const mismatchBookmark: XBookmark = {
      linkId: 2,
      state: "complete",
      tweet: { ...tweet, id: "99999" },
      errorCode: null,
      updatedAt: 2,
    };
    vi.mocked(loadXBookmarks).mockResolvedValueOnce({
      success: true,
      data: [mismatchBookmark],
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(15_000);
    });
    expect(loadXBookmarks).toHaveBeenCalledWith([2]);
    expect(hook2.result.current[0].has(2)).toBe(false);
    expect(update).not.toHaveBeenCalled();
    hook2.unmount();
  });

  it("handles poll failure or loadXBookmarks unsuccessful response", async () => {
    const update = vi.fn();
    vi.mocked(loadXBookmarks).mockResolvedValueOnce({ success: false, data: [] });
    const { result } = renderHook(() => useXBookmarks([link], update));
    await act(async () => {});
    expect(result.current[0].size).toBe(0);

    // Poll throws network error
    vi.mocked(loadXBookmarks).mockRejectedValueOnce(new Error("offline"));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(15_000);
    });
    expect(result.current[0].size).toBe(0);

    // loadXBookmarks returns undefined data
    vi.mocked(loadXBookmarks).mockResolvedValueOnce({
      success: true,
      data: undefined as unknown as XBookmark[],
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(15_000);
    });
    expect(result.current[0].size).toBe(0);
  });
});
