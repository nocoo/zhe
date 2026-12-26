"use client";

import ReactMarkdown, { type Options } from "react-markdown";
import remarkGfm from "remark-gfm";
import { cn } from "@/lib/utils";

export interface MarkdownPreviewProps {
  /** Markdown source text to render */
  content: string;
  /** Additional CSS class names */
  className?: string;
  /** Placeholder text when content is empty */
  placeholder?: string;
  urlTransform?: Options["urlTransform"];
  components?: Options["components"];
}

/**
 * MarkdownPreview — renders Markdown source as styled HTML.
 * Supports GFM (tables, task lists, strikethrough, autolinks) via remark-gfm.
 * Uses Tailwind Typography plugin (`prose`) for consistent styling.
 */
export function MarkdownPreview({
  content,
  className,
  placeholder = "预览将在此处显示...",
  urlTransform,
  components,
}: MarkdownPreviewProps) {
  if (!content.trim()) {
    return (
      <div className={cn("text-basalt-muted-foreground/50 italic text-sm", className)}>
        {placeholder}
      </div>
    );
  }

  return (
    <div
      className={cn(
        "prose prose-sm dark:prose-invert max-w-none",
        // Headings
        "prose-headings:font-semibold",
        // Links
        "prose-a:text-basalt-primary prose-a:no-underline hover:prose-a:underline",
        // Code blocks
        "prose-pre:bg-basalt-background prose-pre:rounded-basalt-widget",
        "prose-code:text-basalt-foreground prose-code:bg-basalt-background prose-code:rounded-basalt-xs prose-code:px-1 prose-code:py-1 prose-code:text-xs prose-code:before:content-none prose-code:after:content-none",
        // Keep transparent logos and diagrams readable in both themes.
        "prose-img:rounded-basalt-widget prose-img:bg-white prose-img:scheme-light",
        // Tables
        "prose-th:text-left",
        // Task lists
        "prose-li:marker:text-basalt-muted-foreground",
        className,
      )}
    >
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        {...(urlTransform ? { urlTransform } : {})}
        {...(components ? { components } : {})}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
