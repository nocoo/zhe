// @vitest-environment happy-dom

import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "bun:test";
import type { XMedia } from "@/cli/src/connector/core";
import { useMediaLightbox } from "@/viewmodels/useMediaLightbox";

const photo1: XMedia = { id: "m1", type: "PHOTO", url: "https://s.zhe.to/1.jpg" };
const photo2: XMedia = { id: "m2", type: "PHOTO", url: "https://s.zhe.to/2.jpg" };
const video3: XMedia = {
  id: "m3",
  type: "VIDEO",
  url: "https://s.zhe.to/3.mp4",
  thumbnail_url: "https://s.zhe.to/3.jpg",
};

describe("useMediaLightbox", () => {
  it("handles empty items as no-ops", () => {
    const { result } = renderHook(() => useMediaLightbox([]));
    expect(result.current.open).toBe(false);
    expect(result.current.activeItem).toBeNull();
    expect(result.current.hasMultiple).toBe(false);

    act(() => {
      result.current.openAt(0);
      result.current.openById("m1");
      result.current.select(0);
      result.current.prev();
      result.current.next();
    });

    expect(result.current.open).toBe(false);
    expect(result.current.currentIndex).toBe(0);
    expect(result.current.activeItem).toBeNull();
  });

  it("opens by index or id, clamps bounds, selects, and closes", () => {
    const items = [photo1, photo2, video3];
    const { result } = renderHook(() => useMediaLightbox(items));

    act(() => result.current.openById("missing"));
    expect(result.current.open).toBe(false);

    act(() => result.current.openById("m2"));
    expect(result.current.open).toBe(true);
    expect(result.current.currentIndex).toBe(1);
    expect(result.current.activeItem).toEqual(photo2);
    expect(result.current.hasMultiple).toBe(true);

    act(() => result.current.openAt(99));
    expect(result.current.currentIndex).toBe(2);
    expect(result.current.activeItem).toEqual(video3);

    act(() => result.current.select(-4));
    expect(result.current.currentIndex).toBe(0);
    expect(result.current.activeItem).toEqual(photo1);

    act(() => result.current.close());
    expect(result.current.open).toBe(false);
    expect(result.current.activeItem).toBeNull();
  });

  it("wraps prev and next on multi-item lists and is no-op on single-item list", () => {
    const { result: single } = renderHook(() => useMediaLightbox([photo1]));
    expect(single.current.hasMultiple).toBe(false);
    act(() => single.current.openAt(0));
    act(() => single.current.prev());
    expect(single.current.currentIndex).toBe(0);
    act(() => single.current.next());
    expect(single.current.currentIndex).toBe(0);

    const { result } = renderHook(() => useMediaLightbox([photo1, photo2, video3]));
    act(() => result.current.openAt(0));

    act(() => result.current.prev());
    expect(result.current.currentIndex).toBe(2);

    act(() => result.current.next());
    expect(result.current.currentIndex).toBe(0);

    act(() => result.current.next());
    expect(result.current.currentIndex).toBe(1);
  });

  it("supports ArrowLeft and ArrowRight only when open with multiple items and safe targets", () => {
    const { result } = renderHook(() => useMediaLightbox([photo1, photo2, video3]));

    act(() => {
      window.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", cancelable: true }));
    });
    expect(result.current.open).toBe(false);

    act(() => result.current.openAt(0));

    act(() => {
      window.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", cancelable: true }));
    });
    expect(result.current.currentIndex).toBe(1);

    act(() => {
      window.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowLeft", cancelable: true }));
    });
    expect(result.current.currentIndex).toBe(0);

    act(() => {
      window.dispatchEvent(
        new KeyboardEvent("keydown", { key: "ArrowRight", ctrlKey: true, cancelable: true }),
      );
      window.dispatchEvent(
        new KeyboardEvent("keydown", { key: "ArrowRight", metaKey: true, cancelable: true }),
      );
      window.dispatchEvent(
        new KeyboardEvent("keydown", { key: "ArrowRight", altKey: true, cancelable: true }),
      );
      window.dispatchEvent(
        new KeyboardEvent("keydown", { key: "ArrowRight", isComposing: true, cancelable: true }),
      );
    });
    expect(result.current.currentIndex).toBe(0);

    const prevented = new KeyboardEvent("keydown", { key: "ArrowRight", cancelable: true });
    prevented.preventDefault();
    act(() => {
      window.dispatchEvent(prevented);
    });
    expect(result.current.currentIndex).toBe(0);

    const input = document.createElement("input");
    const video = document.createElement("video");
    document.body.append(input, video);
    act(() => {
      input.dispatchEvent(
        new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true, cancelable: true }),
      );
      video.dispatchEvent(
        new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true, cancelable: true }),
      );
    });
    expect(result.current.currentIndex).toBe(0);
    input.remove();
    video.remove();
  });

  it("clamps currentIndex when items shrink while open", () => {
    const { result, rerender } = renderHook(({ items }) => useMediaLightbox(items), {
      initialProps: { items: [photo1, photo2, video3] },
    });

    act(() => result.current.openAt(2));
    expect(result.current.currentIndex).toBe(2);

    rerender({ items: [photo1] });
    expect(result.current.open).toBe(true);
    expect(result.current.currentIndex).toBe(0);
    expect(result.current.activeItem).toEqual(photo1);

    rerender({ items: [] });
    expect(result.current.open).toBe(false);
    expect(result.current.activeItem).toBeNull();
  });
});
