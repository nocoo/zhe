"use client";

import { Button } from "@nocoo/basalt/components/button";
import { ImageIcon } from "@nocoo/basalt/icons";
import Image from "next/image";
import { Description, type LinkPreviewProps, TitleRow } from "./shared-rows";

export function ListView(props: LinkPreviewProps) {
  const image = props.screenshotUrl || props.faviconUrl;
  return (
    <div className="flex min-h-20 min-w-0 items-center gap-3 p-2.5">
      <a
        href={props.link.originalUrl}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="打开原链接"
        className="hidden h-16 w-24 shrink-0 items-center justify-center overflow-hidden rounded-basalt-widget border border-basalt-border/60 bg-basalt-accent sm:flex"
      >
        {image ? (
          <Image
            src={image}
            alt="链接预览"
            width={96}
            height={64}
            className={`h-full w-full ${props.screenshotUrl ? "object-cover object-top" : "object-contain"}`}
            unoptimized
          />
        ) : (
          <ImageIcon className="size-5 text-basalt-muted-foreground" />
        )}
      </a>
      <div className="min-w-0 flex-1 space-y-1">
        <TitleRow {...props} />
        {props.onOpenDetails ? (
          <Button
            variant="ghost"
            size="sm"
            className="h-6 max-w-full justify-start px-0 text-xs text-basalt-muted-foreground hover:text-basalt-foreground"
            onClick={props.onOpenDetails}
          >
            查看帖子详情
          </Button>
        ) : (
          <Description link={props.link} />
        )}
      </div>
    </div>
  );
}
