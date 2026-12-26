"use client";

import type { HighlightSegment } from "@/models/links";

/** Render text with highlighted keyword matches. */
export function HighlightText({
  segments,
  className,
}: {
  segments: HighlightSegment[];
  className?: string;
}) {
  return (
    <span className={className}>
      {segments.map((seg, i) => {
        const key = `${seg.highlight ? "h" : "t"}-${i}-${seg.text}`;
        return seg.highlight ? (
          <mark
            key={key}
            className="rounded-basalt-xs bg-basalt-warning-tint px-1 text-basalt-foreground"
          >
            {seg.text}
          </mark>
        ) : (
          <span key={key}>{seg.text}</span>
        );
      })}
    </span>
  );
}
