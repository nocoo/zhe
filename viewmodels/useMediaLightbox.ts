"use client";

import { useCallback, useEffect, useState } from "react";
import type { XMedia } from "@/cli/src/connector/core";

function clampIndex(index: number, length: number): number {
  return Math.min(Math.max(index, 0), length - 1);
}

export function useMediaLightbox(items: XMedia[]) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const count = items.length;
  const open = activeIndex !== null && count > 0;
  const currentIndex = open ? clampIndex(activeIndex, count) : 0;
  const activeItem = open ? (items[currentIndex] ?? null) : null;
  const hasMultiple = count > 1;

  const openAt = useCallback(
    (index: number) => {
      if (count === 0) return;
      setActiveIndex(clampIndex(index, count));
    },
    [count],
  );

  const openById = useCallback(
    (id: string) => {
      const index = items.findIndex((item) => item.id === id);
      if (index !== -1) openAt(index);
    },
    [items, openAt],
  );

  const close = useCallback(() => {
    setActiveIndex(null);
  }, []);

  const select = useCallback(
    (index: number) => {
      if (count === 0) return;
      setActiveIndex(clampIndex(index, count));
    },
    [count],
  );

  const prev = useCallback(() => {
    if (count <= 1) return;
    setActiveIndex((current) => {
      const base = current === null ? 0 : clampIndex(current, count);
      return (base - 1 + count) % count;
    });
  }, [count]);

  const next = useCallback(() => {
    if (count <= 1) return;
    setActiveIndex((current) => {
      const base = current === null ? 0 : clampIndex(current, count);
      return (base + 1) % count;
    });
  }, [count]);

  useEffect(() => {
    if (!open || !hasMultiple) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.isComposing) return;
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target;
      if (
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target instanceof HTMLSelectElement ||
        target instanceof HTMLVideoElement
      ) {
        return;
      }
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        prev();
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        next();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, hasMultiple, prev, next]);

  return {
    open,
    currentIndex,
    activeItem,
    hasMultiple,
    openAt,
    openById,
    close,
    select,
    prev,
    next,
  };
}
