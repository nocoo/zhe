"use client";

import { LayerCard } from "@nocoo/basalt";
import { Badge } from "@nocoo/basalt/components/badge";
import { Button } from "@nocoo/basalt/components/button";
import { Pencil, Tag as TagIcon, Trash2 } from "@nocoo/basalt/icons";
import { memo } from "react";
import type { IdeaListItem } from "@/lib/db/scoped";
import { cn, formatDate } from "@/lib/utils";
import { getTagStyles } from "@/models/tags";
import type { Tag } from "@/models/types";
import { CardActions } from "./card-actions";

/**
 * Format date for display. Falls back to formatDate for full date.
 */
function formatRelativeDate(date: Date): string {
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (diffDays === 0) {
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    if (diffHours === 0) {
      const diffMinutes = Math.floor(diffMs / (1000 * 60));
      if (diffMinutes < 1) return "Just now";
      return `${diffMinutes}m ago`;
    }
    return `${diffHours}h ago`;
  }
  if (diffDays === 1) return "Yesterday";
  if (diffDays < 7) return `${diffDays}d ago`;
  return formatDate(date);
}

/**
 * Format date for title display when no title is provided.
 */
function formatTitleDate(date: Date): string {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

export interface IdeaCardProps {
  idea: IdeaListItem;
  tags?: Tag[];
  onEdit: (idea: IdeaListItem) => void;
  onDelete: (idea: IdeaListItem) => void;
  onClick?: (idea: IdeaListItem) => void;
  className?: string;
}

/**
 * IdeaCard - Grid view card for displaying an idea.
 * Shows title (or timestamp), excerpt, tags, and action buttons.
 *
 * Open action is a full-bleed sibling <button> (z-0). Content is
 * pointer-events-none so clicks hit that button; edit/delete re-enable
 * pointer events. Avoids button-in-button hydration errors.
 */
export const IdeaCard = memo(function IdeaCard({
  idea,
  tags = [],
  onEdit,
  onDelete,
  onClick,
  className,
}: IdeaCardProps) {
  const displayTitle = idea.title || formatTitleDate(idea.createdAt);

  const ideaTags = tags.filter((tag) => idea.tagIds.includes(tag.id));

  const handleOpen = () => {
    onClick?.(idea);
  };

  return (
    <LayerCard
      padding="none"
      data-card-actions-container
      className={cn(
        "group relative flex h-full w-full flex-col p-2.5 text-left transition-shadow hover:ring-basalt-border",
        className,
      )}
    >
      <button
        type="button"
        className="absolute inset-0 z-0 rounded-basalt-card cursor-pointer"
        onClick={handleOpen}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            handleOpen();
          }
        }}
        aria-label={`打开想法 ${displayTitle}`}
      />

      <div className="relative z-10 flex flex-col flex-1 pointer-events-none">
        <h3 className="mb-1 line-clamp-1 text-sm font-medium text-basalt-foreground">
          {displayTitle}
        </h3>

        <div className="mb-2 min-h-10">
          {idea.excerpt && (
            <p className="line-clamp-3 wrap-anywhere text-[13px] leading-5 text-basalt-muted-foreground">
              {idea.excerpt}
            </p>
          )}
        </div>

        {ideaTags.length > 0 && (
          <div className="mb-2 flex flex-wrap gap-1">
            {ideaTags.slice(0, 3).map((tag) => {
              const styles = getTagStyles(tag.name, tag.color);
              return (
                <Badge key={tag.id} className="max-w-full py-0 text-[11px]" style={styles.badge}>
                  <span className="truncate" title={tag.name}>
                    {tag.name}
                  </span>
                </Badge>
              );
            })}
            {ideaTags.length > 3 && (
              <Badge variant="outline" className="py-0 text-[11px]">
                +{ideaTags.length - 3}
              </Badge>
            )}
          </div>
        )}

        <div className="mt-auto flex items-center justify-between border-t border-basalt-border/30 pt-1.5">
          <span className="text-[11px] tabular-nums text-basalt-muted-foreground">
            {formatRelativeDate(idea.updatedAt)}
          </span>
          <CardActions
            className="relative z-10"
            primary={
              <Button
                variant="ghost"
                size="sm"
                className="w-8 px-0"
                onClick={() => onEdit(idea)}
                aria-label="编辑想法"
              >
                <Pencil aria-hidden />
              </Button>
            }
            secondary={[
              {
                label: "删除想法",
                icon: Trash2,
                destructive: true,
                onSelect: () => onDelete(idea),
              },
            ]}
          />
        </div>
      </div>
    </LayerCard>
  );
});

export interface IdeaRowProps {
  idea: IdeaListItem;
  tags?: Tag[];
  onEdit: (idea: IdeaListItem) => void;
  onDelete: (idea: IdeaListItem) => void;
  onClick?: (idea: IdeaListItem) => void;
  className?: string;
}

/**
 * IdeaRow - List view row for displaying an idea.
 * Same open-button overlay pattern as IdeaCard.
 */
export const IdeaRow = memo(function IdeaRow({
  idea,
  tags = [],
  onEdit,
  onDelete,
  onClick,
  className,
}: IdeaRowProps) {
  const displayTitle = idea.title || formatTitleDate(idea.createdAt);

  const ideaTags = tags.filter((tag) => idea.tagIds.includes(tag.id));

  const handleOpen = () => {
    onClick?.(idea);
  };

  return (
    <LayerCard
      padding="none"
      data-card-actions-container
      className={cn(
        "group relative flex w-full items-center gap-3 px-3 py-2 text-left transition-shadow hover:ring-basalt-border",
        className,
      )}
    >
      <button
        type="button"
        className="absolute inset-0 z-0 rounded-basalt-card cursor-pointer"
        onClick={handleOpen}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            handleOpen();
          }
        }}
        aria-label={`打开想法 ${displayTitle}`}
      />

      <div className="relative z-10 flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-basalt-background pointer-events-none">
        <TagIcon className="h-3.5 w-3.5 text-basalt-muted-foreground" strokeWidth={1.5} />
      </div>

      <div className="relative z-10 flex-1 min-w-0 pointer-events-none">
        <div className="flex items-center gap-2">
          <h3 className="font-medium text-basalt-foreground truncate">{displayTitle}</h3>
          {ideaTags.length > 0 && (
            <div className="hidden sm:flex items-center gap-1">
              {ideaTags.slice(0, 2).map((tag) => {
                const styles = getTagStyles(tag.name, tag.color);
                return (
                  <span
                    key={tag.id}
                    className="inline-block h-2 w-2 rounded-full"
                    style={styles.dot}
                    title={tag.name}
                  />
                );
              })}
              {ideaTags.length > 2 && (
                <span className="text-xs text-basalt-muted-foreground">+{ideaTags.length - 2}</span>
              )}
            </div>
          )}
        </div>
        {idea.excerpt && (
          <p className="text-sm text-basalt-muted-foreground truncate mt-0.5">{idea.excerpt}</p>
        )}
      </div>

      <span className="relative z-10 hidden md:block text-xs text-basalt-muted-foreground whitespace-nowrap pointer-events-none">
        {formatRelativeDate(idea.updatedAt)}
      </span>

      <CardActions
        className="relative z-10"
        primary={
          <Button
            variant="ghost"
            size="sm"
            className="w-8 px-0"
            onClick={() => onEdit(idea)}
            aria-label="编辑想法"
          >
            <Pencil aria-hidden />
          </Button>
        }
        secondary={[
          { label: "删除想法", icon: Trash2, destructive: true, onSelect: () => onDelete(idea) },
        ]}
      />
    </LayerCard>
  );
});
