"use client";

import { CommandItem } from "@nocoo/basalt/components/command-palette";
import { Lightbulb } from "@nocoo/basalt/icons";
import type { IdeaListItem } from "@/lib/db/scoped";
import { highlightMatches } from "@/models/links";
import type { Tag } from "@/models/types";
import { HighlightText } from "./highlight-text";
import { TagBadges } from "./tag-badges";

function formatIdeaDate(date: Date): string {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

interface IdeaResultItemProps {
  idea: IdeaListItem;
  trimmedQuery: string;
  tags: Tag[] | undefined;
  onNavigate: (ideaId: number) => void;
}

export function IdeaResultItem({ idea, trimmedQuery, tags, onNavigate }: IdeaResultItemProps) {
  const displayTitle = idea.title || formatIdeaDate(idea.createdAt);

  return (
    <CommandItem
      key={`idea-${idea.id}`}
      value={`idea-${idea.id}`}
      className="flex items-start gap-3 py-2"
      onSelect={() => onNavigate(idea.id)}
    >
      <div className="mt-1 shrink-0">
        <div className="flex h-3.5 w-3.5 items-center justify-center rounded-basalt-xs bg-basalt-accent">
          <Lightbulb className="w-2 h-2 text-basalt-muted-foreground/60" strokeWidth={2} />
        </div>
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium leading-tight">
          <HighlightText segments={highlightMatches(displayTitle, trimmedQuery)} />
        </p>
        {idea.excerpt && (
          <p className="mt-1 truncate text-xs leading-tight text-basalt-muted-foreground/70">
            <HighlightText segments={highlightMatches(idea.excerpt, trimmedQuery)} />
          </p>
        )}
        {tags && tags.length > 0 && (
          <div className="mt-1 flex flex-wrap items-center gap-2 text-basalt-xs leading-none text-basalt-muted-foreground">
            <TagBadges tags={tags} />
          </div>
        )}
      </div>
    </CommandItem>
  );
}
