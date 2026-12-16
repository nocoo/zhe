"use client";

import { Button } from "@nocoo/basalt";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@nocoo/basalt/components/dialog";
import { ChevronLeft, ChevronRight, Download, ImageOff, Play, Video, X } from "@nocoo/basalt/icons";
import { useEffect, useRef, useState } from "react";
import type { XMedia } from "@/cli/src/connector/core";
import { cn } from "@/lib/utils";
import { useMediaDownload } from "@/viewmodels/useMediaDownload";

const FLOATING_ICON_BUTTON_CLASS =
  "flex size-10 [@media(pointer:coarse)]:size-11 items-center justify-center rounded-full border border-white/15 bg-black/50 text-white/90 backdrop-blur-sm transition-colors hover:bg-white/15 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80 disabled:cursor-not-allowed disabled:opacity-50";

function LightboxDownloadButton({ media, index }: { media: XMedia; index: number }) {
  const { pending, download } = useMediaDownload(media);
  const label = `下载${media.type === "PHOTO" ? "图片" : media.type === "GIF" ? "GIF" : "视频"} ${index + 1}`;
  return (
    <button
      type="button"
      disabled={pending}
      aria-busy={pending}
      aria-label={label}
      title={label}
      onClick={() => void download()}
      className={FLOATING_ICON_BUTTON_CLASS}
    >
      <Download
        className={cn("size-5", pending && "animate-pulse")}
        strokeWidth={1.5}
        aria-hidden
      />
    </button>
  );
}

function LightboxStageMedia({ media, index }: { media: XMedia; index: number }) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div className="pointer-events-auto flex flex-col items-center justify-center gap-3 rounded-basalt-widget border border-white/15 bg-black/60 px-6 py-5 text-white/80 backdrop-blur-sm">
        <ImageOff className="size-8" strokeWidth={1.5} aria-hidden />
        <span role="status" className="text-sm">
          {media.type === "PHOTO" ? "图片暂时无法加载" : "媒体暂时无法播放"}
        </span>
        <Button
          size="sm"
          variant="outline"
          className="border-white/25 bg-white/10 text-white hover:bg-white/20 hover:text-white"
          onClick={() => setFailed(false)}
        >
          重试
        </Button>
      </div>
    );
  }

  if (media.type === "PHOTO") {
    return (
      <img
        src={media.url}
        alt={`帖子图片 ${index + 1}`}
        className="pointer-events-auto h-full w-auto max-h-full max-w-full select-none object-contain"
        onError={() => setFailed(true)}
      />
    );
  }

  return (
    <video
      src={media.url}
      poster={media.thumbnail_url}
      controls
      autoPlay
      playsInline
      loop={media.type === "GIF"}
      muted={media.type === "GIF"}
      aria-label={media.type === "GIF" ? "已归档的 X GIF" : "已归档的 X 视频"}
      className="pointer-events-auto h-full w-auto max-h-full max-w-full object-contain"
      onError={() => setFailed(true)}
    >
      <track kind="captions" />
    </video>
  );
}

export function XMediaLightbox({
  items,
  open,
  currentIndex,
  activeItem,
  onClose,
  onSelect,
  onPrev,
  onNext,
}: {
  items: XMedia[];
  open: boolean;
  currentIndex: number;
  activeItem: XMedia | null;
  onClose: () => void;
  onSelect: (index: number) => void;
  onPrev: () => void;
  onNext: () => void;
}) {
  const thumbRefs = useRef<Map<number, HTMLButtonElement>>(new Map());
  const hasMultiple = items.length > 1;

  useEffect(() => {
    if (!open || !hasMultiple) return;
    thumbRefs.current.get(currentIndex)?.scrollIntoView?.({
      block: "nearest",
      inline: "center",
      behavior: "smooth",
    });
  }, [open, hasMultiple, currentIndex]);

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) onClose();
      }}
    >
      <DialogContent
        showCloseButton={false}
        className="x-media-lightbox fixed inset-0 top-0 left-0 flex h-dvh w-screen max-h-none max-w-none translate-x-0 translate-y-0 flex-col overflow-hidden rounded-none border-0 bg-black/92 p-0 text-white shadow-none ring-0 backdrop-blur-md focus:outline-none sm:w-screen sm:p-0"
      >
        <DialogTitle className="sr-only">
          {items.length > 0 ? `媒体预览 (${currentIndex + 1}/${items.length})` : "媒体预览"}
        </DialogTitle>
        <DialogDescription className="sr-only">使用左右方向键切换，按 Esc 退出</DialogDescription>

        <button
          type="button"
          tabIndex={-1}
          aria-label="关闭预览背景"
          onClick={onClose}
          className="absolute inset-0 z-0 cursor-default bg-transparent"
        />

        <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-center justify-between p-4 sm:p-5">
          {hasMultiple ? (
            <span
              data-testid="x-lightbox-counter"
              className="pointer-events-auto rounded-full border border-white/15 bg-black/50 px-3 py-1.5 text-xs font-medium tabular-nums text-white/90 backdrop-blur-sm"
            >
              {currentIndex + 1} / {items.length}
            </span>
          ) : (
            <span />
          )}

          <div className="pointer-events-auto flex items-center gap-2">
            {activeItem && (
              <LightboxDownloadButton key={activeItem.id} media={activeItem} index={currentIndex} />
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="关闭预览"
              title="关闭 (Esc)"
              className={FLOATING_ICON_BUTTON_CLASS}
            >
              <X className="size-5" strokeWidth={1.5} aria-hidden />
            </button>
          </div>
        </div>

        <div className="pointer-events-none relative z-10 flex min-h-0 flex-1 items-center justify-center px-3 py-4 sm:px-16 sm:py-5">
          {activeItem && (
            <LightboxStageMedia key={activeItem.id} media={activeItem} index={currentIndex} />
          )}

          {hasMultiple && (
            <>
              <button
                type="button"
                onClick={onPrev}
                aria-label="上一张"
                className={cn(
                  FLOATING_ICON_BUTTON_CLASS,
                  "pointer-events-auto absolute left-3 top-1/2 z-20 -translate-y-1/2 sm:left-5",
                )}
              >
                <ChevronLeft className="size-5" strokeWidth={1.5} aria-hidden />
              </button>
              <button
                type="button"
                onClick={onNext}
                aria-label="下一张"
                className={cn(
                  FLOATING_ICON_BUTTON_CLASS,
                  "pointer-events-auto absolute right-3 top-1/2 z-20 -translate-y-1/2 sm:right-5",
                )}
              >
                <ChevronRight className="size-5" strokeWidth={1.5} aria-hidden />
              </button>
            </>
          )}
        </div>

        {hasMultiple && (
          <div
            data-testid="x-lightbox-thumbnails"
            className="relative z-20 w-full shrink-0 overflow-x-auto px-4 pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
          >
            <div className="mx-auto flex w-max items-center gap-2">
              {items.map((item, idx) => {
                const isActive = idx === currentIndex;
                const thumbSrc = item.type === "PHOTO" ? item.url : item.thumbnail_url;
                return (
                  <button
                    key={`${item.id}:${item.url}:${item.thumbnail_url ?? ""}`}
                    type="button"
                    ref={(node) => {
                      if (node) thumbRefs.current.set(idx, node);
                      else thumbRefs.current.delete(idx);
                    }}
                    aria-label={`切换到第 ${idx + 1} 项`}
                    aria-current={isActive ? "true" : undefined}
                    data-active={isActive ? "true" : undefined}
                    onClick={() => onSelect(idx)}
                    className={cn(
                      "relative flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-basalt-widget bg-white/10 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white sm:h-16 sm:w-16",
                      isActive
                        ? "scale-105 opacity-100 ring-2 ring-white motion-reduce:transform-none"
                        : "opacity-50 ring-1 ring-white/20 hover:opacity-85",
                    )}
                  >
                    {thumbSrc ? (
                      <img src={thumbSrc} alt="" className="h-full w-full object-cover" />
                    ) : (
                      <Video className="size-5 text-white/70" strokeWidth={1.5} aria-hidden />
                    )}
                    {thumbSrc && item.type !== "PHOTO" && (
                      <span
                        className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/25"
                        aria-hidden
                      >
                        <Play className="size-4 fill-current text-white" />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
