"use client";

import { Button } from "@nocoo/basalt/components/button";
import { ImageIcon } from "@nocoo/basalt/icons";
import Image from "next/image";
import { XIcon } from "@/components/x-icon";
import { Description, type LinkPreviewProps, TitleRow } from "./shared-rows";

export function GridView(props: LinkPreviewProps) {
  const image = props.screenshotUrl || props.faviconUrl;
  const preview = image ? (
    <Image
      src={image}
      alt="链接预览"
      fill
      className={props.screenshotUrl ? "object-cover object-top" : "object-contain p-10"}
      unoptimized
    />
  ) : props.onOpenDetails ? (
    <XIcon className="size-10 text-basalt-muted-foreground" />
  ) : (
    <ImageIcon className="size-8 text-basalt-muted-foreground" />
  );
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {props.onOpenDetails ? (
        <div className="relative flex min-h-0 flex-1 overflow-hidden border-b border-basalt-border/60 bg-basalt-accent">
          <Button
            variant="ghost"
            className="relative flex h-full min-h-0 w-full flex-1 items-center justify-center p-0"
            onClick={props.onOpenDetails}
            aria-label="查看帖子详情"
          >
            {preview}
          </Button>
        </div>
      ) : (
        <a
          href={props.link.originalUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="打开原链接"
          className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden border-b border-basalt-border/60 bg-basalt-accent"
        >
          {preview}
        </a>
      )}
      <div className="shrink-0 space-y-2 p-3">
        <TitleRow {...props} />
        <div className="h-10">
          <Description link={props.link} fill />
        </div>
      </div>
    </div>
  );
}
