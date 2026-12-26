"use client";

import { Button } from "@nocoo/basalt/components/button";
import { toast } from "@nocoo/basalt/components/toast";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@nocoo/basalt/components/tooltip";
import { FolderOpen } from "@nocoo/basalt/icons";
import type { ReactNode, Ref } from "react";
import { cn, copyToClipboard, formatRelativeTime } from "@/lib/utils";
import type { BookmarkAction } from "@/models/bookmark-actions";
import { getTagStyles } from "@/models/tags";
import type { Link, Tag } from "@/models/types";
import { BookmarkActions } from "./bookmark-actions";

export function BookmarkCardFooter({
  link,
  folder,
  tags,
  actions,
  triggerRef,
  compact = false,
  dense = false,
  meta,
  showClassification = true,
}: {
  link: Link;
  folder: string;
  tags: Tag[];
  actions: BookmarkAction[];
  triggerRef: Ref<HTMLButtonElement>;
  compact?: boolean;
  dense?: boolean;
  meta?: ReactNode;
  showClassification?: boolean;
}) {
  const date = new Date(link.createdAt);
  const timestamp = new Intl.DateTimeFormat("sv-SE", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    timeZoneName: "longOffset",
  }).format(date);
  return (
    <div
      className={cn(
        "mt-auto shrink-0",
        compact && "sm:flex sm:items-center sm:border-t sm:border-basalt-border/60",
      )}
      data-bookmark-footer
    >
      {showClassification && (
        <div
          className={cn(
            "flex min-w-0 flex-1 items-center gap-basalt-space-lg",
            dense ? "h-7 px-3" : "h-9 px-basalt-card-sm",
          )}
          data-bookmark-classification
        >
          <span
            className="inline-flex min-w-0 max-w-2/5 shrink-0 items-center gap-basalt-space-sm text-basalt-xs text-basalt-muted-foreground"
            title={folder}
          >
            <FolderOpen className="size-3.5 shrink-0" strokeWidth={1.5} aria-hidden />
            <span className="truncate">{folder}</span>
          </span>
          {tags.length > 0 && (
            <ul
              aria-label="收藏标签"
              // biome-ignore lint/a11y/noNoninteractiveTabindex: Keyboard users must be able to scroll overflowing tags.
              tabIndex={0}
              onKeyDown={(event) => {
                if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
                event.preventDefault();
                event.currentTarget.scrollLeft += event.key === "ArrowRight" ? 40 : -40;
              }}
              className="flex h-full min-w-0 flex-1 items-center gap-basalt-space-sm overflow-x-auto overscroll-x-contain whitespace-nowrap rounded-basalt-widget [scrollbar-width:thin] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-basalt-ring"
            >
              {tags.map((tag) => (
                <li
                  key={tag.id}
                  className="shrink-0 rounded-full px-basalt-space-lg py-basalt-space-sm text-basalt-xs leading-none"
                  style={getTagStyles(tag.name, tag.color).badge}
                >
                  {tag.name}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
      <div
        className={cn(
          "flex shrink-0 items-center justify-between gap-basalt-space-lg border-t border-basalt-border/60",
          dense ? "min-h-8 px-3 py-1" : "min-h-10 px-basalt-card-sm py-basalt-space-sm",
          compact && "sm:border-t-0",
        )}
        data-bookmark-action-row
      >
        <div className="flex min-w-0 items-center gap-1">
          {meta}
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="sm"
                  className={cn(
                    "min-w-0 shrink-0 text-basalt-xs font-normal tabular-nums text-basalt-muted-foreground [@media(pointer:coarse)]:min-h-11",
                    meta ? "h-6 px-1" : "-ml-basalt-space-lg px-basalt-space-lg",
                  )}
                  aria-label="复制收藏时间"
                  onClick={async () => {
                    if (await copyToClipboard(timestamp)) toast.success("已复制收藏时间");
                    else toast.danger("复制失败，请重试");
                  }}
                >
                  <time dateTime={date.toISOString()} suppressHydrationWarning>
                    {formatRelativeTime(date.toISOString())}
                  </time>
                </Button>
              </TooltipTrigger>
              <TooltipContent>收藏于 {timestamp} · 点击复制</TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </div>
        <BookmarkActions actions={actions} triggerRef={triggerRef} />
      </div>
    </div>
  );
}
