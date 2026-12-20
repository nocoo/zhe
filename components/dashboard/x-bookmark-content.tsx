"use client";

import { Avatar, AvatarFallback, AvatarImage, Button, LayerCard } from "@nocoo/basalt";
import {
  ArrowUpRight,
  BadgeCheck,
  Clock3,
  Download,
  Eye,
  FileText,
  Heart,
  ImageOff,
  Link2,
  MessageCircle,
  Play,
  Quote as QuoteIcon,
  Repeat2,
  Video,
} from "@nocoo/basalt/icons";
import { useState } from "react";
import { videoFileSize, videoResolution, type XMedia, type XPost } from "@/cli/src/connector/core";
import { XIcon } from "@/components/x-icon";
import type { XBookmark } from "@/lib/connector/jobs";
import { cn } from "@/lib/utils";
import { linkPresentation } from "@/models/link-presentation";
import type { Link } from "@/models/types";
import {
  getXContentTypes,
  getXPostPresentation,
  X_CONTENT_TYPES,
  type XContentType,
  xMediaFailureMessage,
} from "@/models/x-bookmarks";
import { formatCount, formatTweetDate } from "@/models/xray";
import { useGifPlayback } from "@/viewmodels/useGifPlayback";
import { useMediaDownload } from "@/viewmodels/useMediaDownload";
import { useMediaLightbox } from "@/viewmodels/useMediaLightbox";
import { IconAction } from "./icon-action";
import { CardText, CardTitleText } from "./link-card-parts/curated-text";
import { XMediaLightbox } from "./x-media-lightbox";

export function XSourceBadge({
  type = "text",
  compact = false,
}: {
  type?: XContentType;
  compact?: boolean;
}) {
  return (
    <span
      title="来源：X"
      className={cn(
        "inline-flex shrink-0 items-center",
        compact
          ? "text-basalt-muted-foreground/70"
          : "gap-1.5 rounded-basalt-widget bg-basalt-foreground px-2 py-1.5 text-basalt-background",
      )}
    >
      <XIcon className="size-3.5" />
      <span className="sr-only">X · </span>
      <span
        className={
          compact
            ? "sr-only"
            : "border-l border-basalt-background/25 pl-2 text-[11px] font-medium leading-none"
        }
      >
        {type === "video" ? (
          <>
            <Video className="size-3.5" strokeWidth={1.5} aria-hidden />
            <span className="sr-only">视频</span>
          </>
        ) : (
          X_CONTENT_TYPES.find((item) => item.value === type)?.label
        )}
      </span>
    </span>
  );
}

function stripTrailingMediaTco(text: string): string {
  return text.replace(/(?:\s+https?:\/\/t\.co\/[\w-]+)+$/u, "").trimEnd();
}

function formatArchiveSummary(media: XMedia): string | null {
  if (media.type === "PHOTO" || !media.size) return null;
  const parts = ["已归档"];
  if (media.resolution || (media.width && media.height)) {
    parts.push(media.resolution || videoResolution(media.width ?? 0, media.height ?? 0));
  }
  parts.push(videoFileSize(media.size));
  return parts.join(" · ");
}

function PostText({ text, compact = false }: { text: string; compact?: boolean }) {
  const [expanded, setExpanded] = useState(false);
  const collapsible = text.length > 600;
  return (
    <div>
      <p
        className={cn(
          "whitespace-pre-wrap break-words text-basalt-foreground",
          compact ? "line-clamp-3 text-[13px] leading-5" : "text-sm leading-6",
          !compact && collapsible && !expanded && "line-clamp-6",
        )}
      >
        {text}
      </p>
      {!compact && collapsible && (
        <Button
          variant="ghost"
          size="sm"
          aria-expanded={expanded}
          onClick={() => setExpanded(!expanded)}
          className="-ml-2 mt-1 text-basalt-primary"
        >
          {expanded ? "收起全文" : "展开全文"}
        </Button>
      )}
    </div>
  );
}

function MediaDownload({ media, index }: { media: XMedia; index: number }) {
  const { pending, download } = useMediaDownload(media);
  const label = `下载${media.type === "PHOTO" ? "图片" : media.type === "GIF" ? "GIF" : "视频"} ${index + 1}`;
  return (
    <IconAction
      label={label}
      loading={pending}
      icon={<Download aria-hidden />}
      onClick={() => void download()}
    />
  );
}

function PostMedia({
  media,
  index,
  compact = false,
  onPreview,
}: {
  media: XMedia;
  index: number;
  compact?: boolean;
  onPreview?: (() => void) | undefined;
}) {
  const [failed, setFailed] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [posterFailed, setPosterFailed] = useState(false);
  const videoRef = useGifPlayback(media.type === "GIF" ? media.url : null, failed);
  // Stored dimensions include manual corrections. Older captures default to
  // landscape without loading a player or probing media metadata.
  const aspectRatio = media.width && media.height ? `${media.width}/${media.height}` : "16/9";
  const archiveLabel = compact ? formatArchiveSummary(media) : null;
  const archiveBadge = archiveLabel ? (
    <span
      data-testid="x-media-archive-badge"
      className="pointer-events-none absolute bottom-2 left-2 inline-flex items-center gap-1 rounded-full border border-white/15 bg-black/65 px-2 py-0.5 text-[10px] font-medium leading-4 text-white/95 backdrop-blur-sm tabular-nums"
    >
      <span className="size-1.5 shrink-0 rounded-full bg-emerald-400" aria-hidden />
      {archiveLabel}
    </span>
  ) : null;
  const mediaBadge = (
    <span
      data-testid="x-media-type-badge"
      className="pointer-events-none absolute left-3 top-3 inline-flex items-center gap-1 rounded-full border border-white/20 bg-black/60 px-2 py-1 text-[11px] font-medium text-white backdrop-blur-sm"
    >
      {media.type === "GIF" ? (
        "GIF"
      ) : (
        <>
          <Video className="size-3.5" strokeWidth={1.5} aria-hidden />
          <span className="sr-only">视频</span>
        </>
      )}
      {!!media.duration &&
        ` · ${Math.floor(media.duration / 60)}:${String(Math.floor(media.duration % 60)).padStart(2, "0")}`}
    </span>
  );
  if (failed)
    return (
      <div className="flex min-h-32 flex-col items-center justify-center gap-3 rounded-basalt-widget border border-dashed border-basalt-border bg-basalt-background/60 p-3 text-basalt-muted-foreground">
        <ImageOff className="size-6" strokeWidth={1.5} aria-hidden />
        <span role="status" className="text-xs">
          {media.type === "PHOTO" ? "图片暂时无法加载" : "媒体暂时无法播放"}
        </span>
        <Button size="sm" variant="outline" onClick={() => setFailed(false)}>
          重试
        </Button>
      </div>
    );
  if (media.type === "VIDEO" && !playing)
    return (
      <Button
        variant="ghost"
        className="group/media relative block h-auto w-full overflow-hidden rounded-basalt-widget border border-basalt-border/60 bg-basalt-accent p-0 hover:bg-basalt-accent"
        aria-label={`播放视频 ${index + 1}`}
        aria-haspopup={onPreview ? "dialog" : undefined}
        onClick={onPreview ?? (() => setPlaying(true))}
      >
        {media.thumbnail_url && !posterFailed ? (
          <img
            src={media.thumbnail_url}
            alt=""
            loading="lazy"
            decoding="async"
            className="block h-auto w-full object-cover"
            style={{ aspectRatio }}
            onError={() => setPosterFailed(true)}
          />
        ) : (
          <span
            className="relative block w-full overflow-hidden bg-linear-to-br from-secondary to-accent"
            style={{ aspectRatio }}
          >
            <XIcon
              className="absolute -bottom-3 -right-3 size-28 text-basalt-foreground/[0.06]"
              aria-hidden
            />
          </span>
        )}
        <span
          className="pointer-events-none absolute inset-0 flex items-center justify-center"
          aria-hidden
        >
          <span className="flex size-10 items-center justify-center rounded-basalt-widget border border-white/30 bg-black/45 text-white shadow-sm backdrop-blur-sm transition-colors group-hover/media:bg-black/65">
            <Play className="size-4 fill-current" />
          </span>
        </span>
        {mediaBadge}
        {archiveBadge}
      </Button>
    );
  if (media.type !== "PHOTO")
    return (
      <div className="relative overflow-hidden rounded-basalt-widget border border-basalt-border/60 bg-black">
        <video
          ref={videoRef}
          src={media.type === "GIF" ? undefined : media.url}
          poster={media.thumbnail_url}
          controls
          autoPlay
          playsInline
          loop={media.type === "GIF"}
          muted={media.type === "GIF"}
          preload="none"
          aria-label={media.type === "GIF" ? "已归档的 X GIF" : "已归档的 X 视频"}
          className={cn(
            "mx-auto block w-full object-contain",
            compact ? "max-h-64" : "max-h-[32rem]",
          )}
          style={{ aspectRatio }}
          onError={() => setFailed(true)}
        >
          <track kind="captions" />
        </video>
        {mediaBadge}
        {archiveBadge}
      </div>
    );
  return (
    <Button
      variant="ghost"
      className="block h-auto w-full overflow-hidden rounded-basalt-widget border border-basalt-border/60 bg-basalt-background/60 p-0"
      aria-label={`查看图片 ${index + 1}`}
      aria-haspopup={onPreview ? "dialog" : undefined}
      onClick={onPreview}
    >
      <img
        src={media.url}
        alt={`帖子图片 ${index + 1}`}
        loading="lazy"
        decoding="async"
        className="block h-auto w-full object-cover transition-opacity hover:opacity-90"
        style={{ aspectRatio: `auto ${aspectRatio}` }}
        onError={() => setFailed(true)}
      />
    </Button>
  );
}

function MediaGrid({ media, compact = false }: { media: XMedia[]; compact?: boolean }) {
  const previewItems = media.filter((item) => item.type !== "GIF");
  const lightbox = useMediaLightbox(previewItems);
  if (!media.length) return null;
  const collage = media.length > 1 && media.every((item) => item.type === "PHOTO");
  const visible = compact ? media.slice(0, collage ? 4 : 1) : media;
  return (
    <>
      <div
        className={cn("relative", collage ? "columns-2 gap-1 space-y-1" : "grid gap-2")}
        data-testid="x-media-grid"
      >
        {visible.map((item, index) => (
          <div
            key={`${item.id}:${item.url}:${item.thumbnail_url ?? ""}`}
            className="min-h-0 min-w-0 break-inside-avoid"
          >
            <PostMedia
              media={item}
              index={index}
              compact={compact}
              onPreview={item.type !== "GIF" ? () => lightbox.openById(item.id) : undefined}
            />
            {!compact && item.type !== "PHOTO" && (
              <div className="mt-2 flex justify-end">
                <MediaDownload media={item} index={index} />
              </div>
            )}
          </div>
        ))}
        {visible.length < media.length && (
          <span className="pointer-events-none absolute right-2 top-2 rounded-full bg-black/60 px-2 py-1 text-[11px] text-white">
            {media.length} 个附件
          </span>
        )}
      </div>
      <XMediaLightbox
        items={previewItems}
        open={lightbox.open}
        currentIndex={lightbox.currentIndex}
        activeItem={lightbox.activeItem}
        onClose={lightbox.close}
        onSelect={lightbox.select}
        onPrev={lightbox.prev}
        onNext={lightbox.next}
      />
    </>
  );
}

function PostLinks({
  links,
  headline,
  compact = false,
}: {
  links: ReturnType<typeof getXPostPresentation>["links"];
  headline?: string | null;
  compact?: boolean;
}) {
  if (!links.length) return null;
  return (
    <div className={compact ? "space-y-1.5" : "space-y-2"}>
      {(compact ? links.slice(0, 1) : links).map(({ url, hostname, isXArticle, isArticle }) => {
        const pathname = new URL(url).pathname;
        const compactLabel =
          headline ||
          (isXArticle ? "阅读 X 文章" : pathname === "/" ? hostname : `${hostname}${pathname}`);
        if (compact) {
          return (
            <a
              key={url}
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              title={url}
              className="group/article flex min-w-0 items-center gap-1.5 rounded-basalt-widget border border-basalt-border/60 bg-basalt-background/50 px-2.5 py-1.5 text-xs text-basalt-foreground transition-colors hover:border-basalt-primary/30 hover:bg-basalt-accent/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-basalt-ring"
              data-testid="x-link-preview"
            >
              {isArticle ? (
                <FileText
                  className="size-3.5 shrink-0 text-basalt-muted-foreground"
                  strokeWidth={1.5}
                  aria-hidden
                />
              ) : (
                <Link2
                  className="size-3.5 shrink-0 text-basalt-muted-foreground"
                  strokeWidth={1.5}
                  aria-hidden
                />
              )}
              <span className="min-w-0 flex-1 truncate font-medium">{compactLabel}</span>
              {(headline || isXArticle) && (
                <span className="shrink-0 text-[11px] text-basalt-muted-foreground">
                  {hostname}
                </span>
              )}
              <ArrowUpRight
                className="size-3.5 shrink-0 text-basalt-muted-foreground transition-colors group-hover/article:text-basalt-primary"
                strokeWidth={1.5}
                aria-hidden
              />
            </a>
          );
        }
        return (
          <a
            key={url}
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            title={url}
            className="group/article relative block overflow-hidden rounded-basalt-widget border border-basalt-border/70 bg-basalt-background/60 p-4 text-basalt-foreground transition-colors hover:border-basalt-primary/30 hover:bg-basalt-accent/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-basalt-ring"
            data-testid="x-link-preview"
          >
            {isXArticle && (
              <XIcon className="pointer-events-none absolute -right-3 -top-3 size-28 text-basalt-foreground/[0.035]" />
            )}
            <div className="relative space-y-2">
              <div className="flex items-center gap-1.5 text-[11px] font-medium text-basalt-muted-foreground">
                {isArticle ? (
                  <FileText className="size-3.5 shrink-0" strokeWidth={1.5} aria-hidden />
                ) : (
                  <Link2 className="size-3.5 shrink-0" strokeWidth={1.5} aria-hidden />
                )}
                {isXArticle ? "X 文章" : "分享链接"}
              </div>
              <p className="break-words text-base font-medium leading-5">
                {headline || (isXArticle ? "阅读 X 文章" : hostname)}
              </p>
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="min-w-0 truncate text-basalt-muted-foreground">
                  {headline || isXArticle ? hostname : pathname === "/" ? "外部网站" : pathname}
                </span>
                <span className="inline-flex shrink-0 items-center gap-1 font-medium text-basalt-foreground group-hover/article:text-basalt-primary">
                  {isArticle ? "阅读全文" : "打开链接"}
                  <ArrowUpRight className="size-3.5" strokeWidth={1.5} aria-hidden />
                </span>
              </div>
            </div>
          </a>
        );
      })}
    </div>
  );
}

function Quote({ tweet, compact = false }: { tweet: XPost; compact?: boolean }) {
  const { text, links } = getXPostPresentation(tweet);
  return (
    <blockquote
      aria-label="引用的 X 帖子"
      className={cn(
        "min-w-0 rounded-basalt-widget border border-basalt-border/60 bg-basalt-background/40",
        compact ? "space-y-1 p-2" : "space-y-2 p-4",
      )}
    >
      <div className={cn("flex min-w-0 items-center", compact ? "gap-1.5" : "gap-2")}>
        <Avatar className={compact ? "size-5" : "size-6"}>
          <AvatarImage
            src={tweet.author.profile_image_url}
            alt=""
            className="[dynamic-range-limit:standard]"
          />
          <AvatarFallback>{tweet.author.name.slice(0, 1)}</AvatarFallback>
        </Avatar>
        <a
          href={tweet.url}
          target="_blank"
          rel="noopener noreferrer"
          className="min-w-0 truncate text-xs font-semibold hover:underline"
        >
          {tweet.author.name}{" "}
          <span className="font-normal text-basalt-muted-foreground">@{tweet.author.username}</span>
        </a>
        <QuoteIcon
          className={cn(
            "ml-auto shrink-0 text-basalt-muted-foreground",
            compact ? "size-3.5" : "size-4",
          )}
          strokeWidth={1.5}
          aria-label="引用"
        />
      </div>
      {text && <PostText text={text} compact={compact} />}
      {!compact && <PostLinks links={links} />}
    </blockquote>
  );
}

export function XBookmarkContent({
  bookmark,
  note,
  title,
  originalTitle,
  compact = false,
}: {
  bookmark: XBookmark;
  note?: string | null;
  title?: string | null;
  originalTitle?: string | null;
  compact?: boolean;
}) {
  const tweet = bookmark.tweet;
  if (!tweet) return null;
  const { text, links } = getXPostPresentation(tweet);
  const displayText =
    compact && tweet.media.length > 0 && links.length === 0 ? stripTrailingMediaTco(text) : text;
  const standaloneLink = !text && links.length === 1;
  const authorTitle = `${tweet.author.name} (@${tweet.author.username})`;
  const display = linkPresentation({
    title: title ?? null,
    note: note ?? null,
    metaTitle: originalTitle || authorTitle,
    metaDescription: text,
    originalUrl: tweet.url,
  });
  const rawHeadline = originalTitle?.trim();
  const headline = rawHeadline && rawHeadline !== authorTitle ? rawHeadline : null;
  const date = formatTweetDate(tweet.created_at);
  const showArchiveRows =
    !compact && tweet.media.some((media) => media.type !== "PHOTO" && media.size);
  const metrics = [
    { icon: Heart, label: "喜欢", count: tweet.metrics.like_count },
    { icon: Repeat2, label: "转帖", count: tweet.metrics.retweet_count },
    { icon: MessageCircle, label: "回复", count: tweet.metrics.reply_count },
    { icon: Eye, label: "浏览", count: tweet.metrics.view_count },
  ];
  return (
    <LayerCard.Body
      className={compact ? "space-y-2 p-2.5" : "space-y-3 p-5"}
      data-testid="x-bookmark-content"
    >
      {title?.trim() && (
        <div className="min-w-0 text-sm font-semibold">
          <CardTitleText title={display.title} />
        </div>
      )}
      <div className={cn("flex items-center", compact ? "gap-2" : "gap-2.5")}>
        <Avatar className={cn("shrink-0 ring-1 ring-basalt-border/60", compact && "size-6")}>
          <AvatarImage
            src={tweet.author.profile_image_url}
            alt={tweet.author.name}
            className="[dynamic-range-limit:standard]"
          />
          <AvatarFallback>{tweet.author.name.slice(0, 1) || "X"}</AvatarFallback>
        </Avatar>
        {compact ? (
          <div className="flex min-w-0 flex-1 items-center gap-1.5">
            <a
              href={`https://x.com/${tweet.author.username}`}
              target="_blank"
              rel="noopener noreferrer"
              className="max-w-[55%] shrink-0 truncate text-xs font-semibold hover:underline"
            >
              {tweet.author.name}
            </a>
            {tweet.author.is_verified && (
              <BadgeCheck
                className="size-3 shrink-0 text-basalt-muted-foreground"
                strokeWidth={1.5}
                aria-label="认证账号"
              />
            )}
            <span className="min-w-0 truncate text-[11px] text-basalt-muted-foreground">
              @{tweet.author.username}
            </span>
          </div>
        ) : (
          <div className="min-w-0 flex-1 space-y-0.5">
            <div className="flex items-center gap-1.5">
              <a
                href={`https://x.com/${tweet.author.username}`}
                target="_blank"
                rel="noopener noreferrer"
                className="min-w-0 truncate text-sm font-semibold hover:underline"
              >
                {tweet.author.name}
              </a>
              {tweet.author.is_verified && (
                <BadgeCheck
                  className="size-3.5 shrink-0 text-basalt-muted-foreground"
                  strokeWidth={1.5}
                  aria-label="认证账号"
                />
              )}
            </div>
            <div className="flex min-w-0 items-center gap-1.5 text-xs text-basalt-muted-foreground">
              <span className="truncate">@{tweet.author.username}</span>
              <span aria-hidden>·</span>
              <time dateTime={tweet.created_at} title={date} className="shrink-0">
                {date.split(" ")[0]}
              </time>
            </div>
          </div>
        )}
        <XSourceBadge type={getXContentTypes(tweet)[0] ?? "text"} compact={compact} />
      </div>
      <CardText text={display.note} code />
      {displayText && <PostText key={tweet.id} text={displayText} compact={compact} />}
      <MediaGrid media={tweet.media} compact={compact} />
      {(showArchiveRows || bookmark.mediaErrors?.length) && (
        <div
          className="space-y-1.5 text-xs leading-5 text-basalt-muted-foreground"
          data-testid="x-video-archive-info"
        >
          {showArchiveRows &&
            tweet.media
              .filter((media) => media.type !== "PHOTO" && media.size)
              .map((media) => (
                <p key={media.id} className="flex flex-wrap items-center gap-x-2 tabular-nums">
                  <span>已归档</span>
                  {media.resolution || (media.width && media.height) ? (
                    <span>
                      {media.resolution || videoResolution(media.width ?? 0, media.height ?? 0)}
                    </span>
                  ) : null}
                  <span>{videoFileSize(media.size ?? 0)}</span>
                </p>
              ))}
          {bookmark.mediaErrors?.map((error) => (
            <p key={error.mediaId} className="break-words text-basalt-warning" role="status">
              {xMediaFailureMessage(error.code, error.attempts, error.type)}
            </p>
          ))}
        </div>
      )}
      <PostLinks links={links} headline={standaloneLink ? headline : null} compact={compact} />
      {tweet.quoted_tweet && (!compact || !tweet.media.length) && (
        <Quote tweet={tweet.quoted_tweet} compact={compact} />
      )}
      {!compact && (
        <section
          className="border-t border-basalt-border/60 pt-3 text-xs text-basalt-muted-foreground"
          aria-label="帖子统计"
        >
          <div className="grid grid-cols-4 gap-2">
            {metrics.map(({ icon: Icon, label, count }) => (
              <span
                key={label}
                title={`${label} ${count}`}
                className="inline-flex items-center justify-center gap-1.5 tabular-nums first:justify-start last:justify-end"
              >
                <Icon className="size-3.5 shrink-0" strokeWidth={1.5} aria-hidden />
                <span aria-hidden className="font-medium">
                  {formatCount(count)}
                </span>
                <span className="sr-only">
                  {label} {count}
                </span>
              </span>
            ))}
          </div>
        </section>
      )}
    </LayerCard.Body>
  );
}

export function XBookmarkPending({ link, compact = false }: { link: Link; compact?: boolean }) {
  const display = linkPresentation(link);
  return (
    <LayerCard.Body className={compact ? "space-y-2 p-2.5" : "space-y-3 p-5"}>
      <div className={cn("flex items-center", compact ? "gap-2" : "gap-3")}>
        <span
          className={cn(
            "flex shrink-0 items-center justify-center rounded-full border border-basalt-border/60 bg-basalt-background/60 text-basalt-muted-foreground",
            compact ? "size-6" : "size-9",
          )}
        >
          <Clock3 className={compact ? "size-3.5" : "size-4"} strokeWidth={1.5} aria-hidden />
        </span>
        {compact ? (
          <div className="flex min-w-0 flex-1 items-center gap-1.5">
            <p className="shrink-0 text-xs font-semibold">已保存的 X 帖子</p>
            <span className="truncate text-[11px] text-basalt-muted-foreground">待补全</span>
          </div>
        ) : (
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold">已保存的 X 帖子</p>
            <p className="text-xs text-basalt-muted-foreground">内容暂未补全</p>
          </div>
        )}
        <XSourceBadge type="pending" compact={compact} />
      </div>
      {(link.title || link.metaTitle) && (
        <div className={compact ? "text-[13px] font-medium leading-5" : "text-sm font-medium"}>
          <CardTitleText title={display.title} original={display.originalTitle} />
        </div>
      )}
      <CardText text={display.note} code />
      <p
        className={cn(
          "text-basalt-muted-foreground",
          compact
            ? "line-clamp-2 text-xs leading-5"
            : "rounded-basalt-widget border border-dashed border-basalt-border bg-basalt-background/40 p-4 text-sm leading-6",
        )}
      >
        {link.metaDescription || "帖子内容尚未补全，可以先打开原帖查看。"}
      </p>
    </LayerCard.Body>
  );
}
