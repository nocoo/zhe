"use client";

import { Button } from "@nocoo/basalt/components/button";
import { Input } from "@nocoo/basalt/components/input";
import { Popover, PopoverContent, PopoverTrigger } from "@nocoo/basalt/components/popover";
import { Plus, X } from "@nocoo/basalt/icons";
import { useState } from "react";
import { getTagStyles } from "@/models/tags";
import type { Tag } from "@/models/types";

// ── TagBadge ──

interface TagBadgeProps {
  tag: Tag;
  /** When provided, shows a remove (X) button */
  onRemove?: (tagId: string) => void;
  /** Size variant — "sm" for compact read-only badges, "md" (default) for editable badges */
  size?: "sm" | "md";
}

/** A single tag badge with optional remove button */
export function TagBadge({ tag, onRemove, size = "md" }: TagBadgeProps) {
  const styles = getTagStyles(tag.name, tag.color);

  if (size === "sm") {
    return (
      <span
        className="inline-flex max-w-full items-center gap-1 rounded-full px-2 py-0 text-basalt-xs font-medium"
        style={styles.badge}
        data-testid="tag-badge"
        data-tag-name={tag.name}
        title={tag.name}
      >
        <span className="h-1 w-1 shrink-0 rounded-full" style={styles.dot} />
        <span className="truncate">{tag.name}</span>
      </span>
    );
  }

  return (
    <span
      className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-basalt-xs font-medium leading-none"
      style={styles.badge}
      data-testid="tag-badge"
      data-tag-name={tag.name}
    >
      <span className="h-1.5 w-1.5 rounded-full" style={styles.dot} />
      {tag.name}
      {onRemove && (
        <button
          type="button"
          onClick={() => onRemove(tag.id)}
          className="ml-1 rounded-full p-1 transition-colors hover:bg-basalt-hover"
          aria-label={`Remove tag ${tag.name}`}
        >
          <X className="h-2.5 w-2.5" />
        </button>
      )}
    </span>
  );
}

// ── TagPicker ──

interface TagPickerProps {
  allTags: Tag[];
  assignedTagIds: Set<string>;
  onSelectTag: (tagId: string) => void;
  onCreateTag: (name: string) => void;
  /** Label text for the trigger button */
  triggerLabel?: string;
  /** Popover content width */
  popoverWidth?: string;
}

/** Popover-based tag picker with search + create-new capability */
export function TagPicker({
  allTags,
  assignedTagIds,
  onSelectTag,
  onCreateTag,
  triggerLabel = "标签",
  popoverWidth = "w-56",
}: TagPickerProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");

  const unassignedTags = allTags.filter((t) => !assignedTagIds.has(t.id));

  const handleSelect = (tagId: string) => {
    onSelectTag(tagId);
    setSearch("");
    setOpen(false);
  };

  const handleCreate = () => {
    const trimmed = search.trim();
    if (!trimmed) return;
    onCreateTag(trimmed);
    setSearch("");
    setOpen(false);
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          className="inline-flex items-center gap-1 rounded-full border border-dashed border-basalt-border px-2 py-1 text-basalt-xs leading-none text-basalt-muted-foreground hover:text-basalt-foreground hover:border-basalt-foreground/30 transition-colors"
          aria-label="Add tag"
          data-testid="tag-picker-trigger"
        >
          <Plus className="h-3 w-3" />
          {triggerLabel}
        </button>
      </PopoverTrigger>
      <PopoverContent className={`${popoverWidth} p-2`} align="start">
        <Input
          placeholder="搜索或创建标签..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
        <div
          className="mt-1 flex max-h-64 flex-col overflow-y-auto"
          role="listbox"
          aria-label="标签"
        >
          {unassignedTags
            .filter((t) => t.name.toLowerCase().includes(search.toLowerCase()))
            .map((tag) => {
              const styles = getTagStyles(tag.name, tag.color);
              return (
                <Button
                  key={tag.id}
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="justify-start gap-2"
                  onClick={() => handleSelect(tag.id)}
                  role="option"
                  aria-selected={false}
                >
                  <span className="size-2 rounded-full" style={styles.dot} />
                  <span className="truncate">{tag.name}</span>
                </Button>
              );
            })}
          {unassignedTags.filter((tag) => tag.name.toLowerCase().includes(search.toLowerCase()))
            .length === 0 && !search.trim() ? (
            <p className="py-3 text-center text-sm text-basalt-muted-foreground">未找到标签</p>
          ) : null}
          {search.trim() &&
            !allTags.some((t) => t.name.toLowerCase() === search.trim().toLowerCase()) && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="justify-start gap-2"
                onClick={handleCreate}
                data-testid="tag-create-option"
              >
                <Plus className="size-3.5" />
                <span className="truncate">创建 &ldquo;{search.trim()}&rdquo;</span>
              </Button>
            )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
