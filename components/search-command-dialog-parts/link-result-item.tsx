"use client";

import { Button } from "@nocoo/basalt/components/button";
import { CommandItem } from "@nocoo/basalt/components/command-palette";
import { Copy, FolderOpen, Link2 } from "@nocoo/basalt/icons";
import Image from "next/image";
import type { HighlightSegment } from "@/models/links";
import { buildShortUrl, extractHostname, highlightMatches } from "@/models/links";
import type { Link, Tag } from "@/models/types";
import { HighlightText } from "./highlight-text";
import { TagBadges } from "./tag-badges";

interface LinkResultItemProps {
  link: Link;
  trimmedQuery: string;
  folderName: string | null;
  tags: Tag[] | undefined;
  siteUrl: string;
  onOpenOriginalUrl: (url: string) => void;
  onCopyShortUrl: (slug: string) => void;
  onNavigateToFolder: (folderId: string) => void;
}

function Favicon({ src }: { src: string | null | undefined }) {
  if (src) {
    return (
      <Image
        src={src}
        alt=""
        width={14}
        height={14}
        className="w-3.5 h-3.5 box-content rounded-basalt-xs bg-white p-0.5 object-contain scheme-light"
        unoptimized
      />
    );
  }
  return (
    <div className="flex h-3.5 w-3.5 items-center justify-center rounded-basalt-xs bg-basalt-accent">
      <Link2 className="w-2 h-2 text-basalt-muted-foreground/60" strokeWidth={2} />
    </div>
  );
}

function highlight(text: string, query: string): HighlightSegment[] {
  return highlightMatches(text, query);
}

function LinkMetaRow({
  link,
  trimmedQuery,
  folderName,
  tags,
  siteUrl,
  onCopyShortUrl,
  onNavigateToFolder,
}: Omit<LinkResultItemProps, "onOpenOriginalUrl">) {
  return (
    <div className="mt-1 flex flex-wrap items-center gap-2 text-basalt-xs leading-none text-basalt-muted-foreground">
      <span className="flex shrink-0 items-center gap-1">
        <Link2 className="size-2.5 text-basalt-muted-foreground/60" strokeWidth={1.5} />
        <HighlightText segments={highlight(link.slug, trimmedQuery)} />
      </span>
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label={`Copy ${buildShortUrl(siteUrl, link.slug)}`}
        className="h-5 w-5 shrink-0 text-basalt-muted-foreground/60 hover:text-basalt-foreground"
        onClick={(e) => {
          e.stopPropagation();
          onCopyShortUrl(link.slug);
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.stopPropagation();
            onCopyShortUrl(link.slug);
          }
        }}
      >
        <Copy className="size-2.5" />
      </Button>

      {folderName && link.folderId && (
        <>
          <span className="text-basalt-border">·</span>
          <Button
            variant="ghost"
            size="sm"
            className="h-5 shrink-0 gap-1 px-1 text-basalt-xs font-normal text-basalt-muted-foreground/60 hover:text-basalt-foreground"
            onClick={(e) => {
              e.stopPropagation();
              if (link.folderId) onNavigateToFolder(link.folderId);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.stopPropagation();
                if (link.folderId) onNavigateToFolder(link.folderId);
              }
            }}
          >
            <FolderOpen className="size-2.5" />
            {folderName}
          </Button>
        </>
      )}

      {tags && tags.length > 0 && (
        <>
          <span className="text-basalt-border">·</span>
          <TagBadges tags={tags} />
        </>
      )}
    </div>
  );
}

export function LinkResultItem(props: LinkResultItemProps) {
  const { link, trimmedQuery, onOpenOriginalUrl } = props;
  const hostname = extractHostname(link.originalUrl);
  const titleText = link.metaTitle || hostname;

  return (
    <CommandItem
      key={link.id}
      value={link.slug}
      className="flex items-start gap-3 py-2"
      onSelect={() => onOpenOriginalUrl(link.originalUrl)}
    >
      <div className="mt-1 shrink-0">
        <Favicon src={link.metaFavicon} />
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium leading-tight">
          <HighlightText segments={highlight(titleText, trimmedQuery)} />
        </p>
        {link.metaDescription && (
          <p className="mt-1 truncate text-xs leading-tight text-basalt-muted-foreground/70">
            <HighlightText segments={highlight(link.metaDescription, trimmedQuery)} />
          </p>
        )}
        {link.note && (
          <p className="mt-1 truncate text-xs italic leading-tight text-basalt-muted-foreground/60">
            <HighlightText segments={highlight(link.note, trimmedQuery)} />
          </p>
        )}
        <LinkMetaRow {...props} />
      </div>
    </CommandItem>
  );
}
