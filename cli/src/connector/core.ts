// Portable X contracts: shipped with the CLI and reused by the server.
export interface XVideoVariant {
  url: string;
  width: number;
  height: number;
  bitrate: number;
}

export interface XVideoAttempt {
  width: number;
  height: number;
  size: number;
}

export const MEDIA_FAILURE_CODES = [
  "media_too_large",
  "video_variant_unavailable",
  "media_http_error",
  "unsupported_media_type",
  "invalid_media_length",
  "invalid_media",
  "download_failed",
  "decode_failed",
  "size_mismatch",
  "unsafe_redirect",
  "unsafe_media_address",
  "media_dns_unavailable",
  "upload_failed",
  "interrupted",
] as const;
export type MediaFailureCode = (typeof MEDIA_FAILURE_CODES)[number];

export interface XMedia {
  id: string;
  type: "PHOTO" | "VIDEO" | "GIF";
  url: string;
  thumbnail_url?: string | undefined;
  width?: number | undefined;
  height?: number | undefined;
  duration?: number | undefined;
  /** Local source choices; the server does not publish these URLs. */
  variants?: XVideoVariant[] | undefined;
  videoAttempts?: XVideoAttempt[] | undefined;
  archiveError?: MediaFailureCode | undefined;
  /** Populated from the published attachment, never trusted from a capture. */
  size?: number | undefined;
  resolution?: string | undefined;
}

export interface XPost {
  id: string;
  text: string;
  url: string;
  created_at: string;
  lang: string;
  author: {
    id: string;
    username: string;
    name: string;
    profile_image_url: string;
    followers_count: number;
    is_verified: boolean;
  };
  metrics: {
    retweet_count: number;
    like_count: number;
    reply_count: number;
    quote_count: number;
    view_count: number;
    bookmark_count: number;
  };
  entities: { hashtags: string[]; mentioned_users: string[]; urls: string[] };
  is_retweet: boolean;
  is_quote: boolean;
  is_reply: boolean;
  reply_to_id?: string | undefined;
  media: XMedia[];
  quoted_tweet?: XPost | undefined;
}

export interface XCapture {
  tweet: XPost;
  media: XMedia[];
}

export class ConnectorError extends Error {
  constructor(
    public code: string,
    public status = 0,
  ) {
    super(code);
    this.name = "ConnectorError";
  }
}

export function record(value: unknown): Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

const text = (value: unknown): string => (typeof value === "string" ? value : "");
const count = (value: unknown): number => {
  const n = Number(value);
  return Number.isSafeInteger(n) && n >= 0 ? n : 0;
};
const items = (value: unknown): Record<string, unknown>[] =>
  Array.isArray(value) ? value.slice(0, 100).map(record) : [];

export function canonicalXPost(raw: string): { id: string; url: string } | null {
  try {
    const url = new URL(raw);
    const match =
      /^\/(?:[a-zA-Z0-9_]{1,50}|i\/web)\/status\/(\d{1,22})(?:\/(?:video|photo)\/[1-4])?\/?$/.exec(
        url.pathname,
      );
    if (
      url.protocol !== "https:" ||
      url.port ||
      url.username ||
      url.password ||
      ![
        "x.com",
        "www.x.com",
        "mobile.x.com",
        "twitter.com",
        "www.twitter.com",
        "mobile.twitter.com",
      ].includes(url.hostname) ||
      !match?.[1]
    )
      return null;
    return { id: match[1], url: `https://x.com/i/status/${match[1]}` };
  } catch {
    return null;
  }
}

// Reject redirects too at the download boundary. Never fetch arbitrary URLs from a post.
export function mediaUrl(
  raw: string,
  mediaId: string,
  kind: "video" | "poster" | "photo",
): string | null {
  try {
    const url = new URL(raw);
    if (
      url.protocol !== "https:" ||
      url.port ||
      url.username ||
      url.password ||
      url.hash ||
      !/^\d{1,22}$/.test(mediaId)
    )
      return null;
    const path =
      kind === "photo"
        ? /^\/media\/[A-Za-z0-9_-]+(?:\.(?:jpg|jpeg|png|webp))?$/
        : kind === "poster"
          ? new RegExp(
              `^/(?:(?:amplify_video_thumb|ext_tw_video_thumb)/${mediaId}/(?:pu/)?img|tweet_video_thumb)/[A-Za-z0-9_-]+(?:\\.(?:jpg|jpeg|png|webp))?$`,
            )
          : new RegExp(
              `^/(?:(?:amplify_video|ext_tw_video)/${mediaId}/(?:pu/)?vid/(?:avc1/)?[0-9]+x[0-9]+|tweet_video)/[A-Za-z0-9_-]+\\.mp4$`,
            );
    const queryKeys = kind === "video" ? ["tag"] : ["format", "name"];
    if (
      url.hostname !== (kind === "video" ? "video.twimg.com" : "pbs.twimg.com") ||
      !path.test(url.pathname) ||
      [...url.searchParams.keys()].some((key) => !queryKeys.includes(key))
    )
      return null;
    return url.href;
  } catch {
    return null;
  }
}

function parseMediaItem(raw: Record<string, unknown>): XMedia | null {
  const id = text(raw.id_str);
  if (raw.ext_media_availability && record(raw.ext_media_availability).status !== "Available")
    return null;
  const dimensions = record(raw.original_info);
  if (raw.type === "photo") {
    const url = mediaUrl(text(raw.media_url_https), id, "photo");
    return url
      ? {
          id,
          type: "PHOTO",
          url,
          width: count(dimensions.width),
          height: count(dimensions.height),
        }
      : null;
  }
  if (raw.type !== "video" && raw.type !== "animated_gif") return null;
  const info = record(raw.video_info);
  const variants = items(info.variants)
    .filter((v) => v.content_type === "video/mp4")
    .sort((a, b) => count(b.bitrate) - count(a.bitrate));
  const url = variants.map((v) => mediaUrl(text(v.url), id, "video")).find(Boolean);
  if (!url) return null;
  const resolution = /\/(\d+)x(\d+)\//.exec(new URL(url).pathname);
  return {
    id,
    type: raw.type === "video" ? "VIDEO" : "GIF",
    url,
    thumbnail_url: mediaUrl(text(raw.media_url_https), id, "poster") ?? undefined,
    width: count(dimensions.width) || count(resolution?.[1]),
    height: count(dimensions.height) || count(resolution?.[2]),
    duration: count(info.duration_millis) / 1000,
    ...(raw.type === "video"
      ? {
          variants: variants.flatMap((v) => {
            const candidate = mediaUrl(text(v.url), id, "video");
            const dims = candidate && /\/(\d+)x(\d+)\//.exec(new URL(candidate).pathname);
            return candidate && dims
              ? [
                  {
                    url: candidate,
                    width: Number(dims[1]),
                    height: Number(dims[2]),
                    bitrate: count(v.bitrate),
                  },
                ]
              : [];
          }),
        }
      : {}),
  };
}

function normalizeMedia(
  legacy: Record<string, unknown>,
  postId: string,
  allowReferenced: boolean,
): XMedia[] {
  const own: XMedia[] = [];
  const ownIds = new Set<string>();
  const referenced: XMedia[] = [];
  const referencedIds = new Set<string>();
  let referencedSourceId: string | null = null;
  for (const raw of items(record(legacy.extended_entities).media).slice(0, 16)) {
    const parsed = parseMediaItem(raw);
    if (!parsed) continue;
    const sourceId = text(raw.source_status_id_str);
    if (!sourceId || sourceId === postId) {
      if (!ownIds.has(parsed.id)) {
        ownIds.add(parsed.id);
        own.push(parsed);
      }
      continue;
    }
    if (!allowReferenced) continue;
    referencedSourceId ??= sourceId;
    if (sourceId !== referencedSourceId || referencedIds.has(parsed.id)) continue;
    referencedIds.add(parsed.id);
    referenced.push(parsed);
  }
  return own.length > 0 ? own : referenced;
}

export function normalizeXPost(raw: unknown, targetId: string, depth = 0): XCapture | null {
  const wrapper = record(raw);
  const tw = record(wrapper.tweet ?? wrapper);
  const legacy = record(tw.legacy);
  if (
    tw.rest_id !== targetId ||
    !/^\d{1,22}$/.test(targetId) ||
    tw.__typename === "TweetUnavailable"
  )
    return null;
  const user = record(record(record(tw.core).user_results).result);
  const userLegacy = record(user.legacy);
  if (userLegacy.protected === true || record(user.privacy).protected === true) return null;
  const username = text(userLegacy.screen_name) || text(record(user.core).screen_name);
  if (!/^[a-zA-Z0-9_]{1,50}$/.test(username)) return null;
  const note = record(record(record(tw.note_tweet).note_tweet_results).result);
  const body = text(note.text) || text(legacy.full_text);
  if (!body || body.length > 100_000) return null;
  const date = new Date(text(legacy.created_at));
  if (!Number.isFinite(date.getTime())) return null;
  const entities = record(note.entity_set ?? legacy.entities);
  const avatar = text(userLegacy.profile_image_url_https) || text(record(user.avatar).image_url);
  const ownOrEmbeddedMedia = normalizeMedia(legacy, targetId, depth === 0);
  const quote = record(record(tw.quoted_status_result).result);
  const quoteId = text(record(quote.tweet ?? quote).rest_id);
  const quotedCapture = depth === 0 && quoteId ? normalizeXPost(quote, quoteId, 1) : null;
  const quoted = quotedCapture?.tweet;
  const media = ownOrEmbeddedMedia.length > 0 ? ownOrEmbeddedMedia : (quotedCapture?.media ?? []);
  // The task is bound to the focal post; promoted 1-hop media moves onto the focal post while quoted.media stays empty.
  if (quoted) quoted.media = [];
  const tweet: XPost = {
    id: targetId,
    text: body,
    url: `https://x.com/${username}/status/${targetId}`,
    created_at: date.toISOString(),
    lang: text(legacy.lang).slice(0, 20),
    author: {
      id: text(user.rest_id),
      username,
      name: (text(userLegacy.name) || text(record(user.core).name)).slice(0, 200),
      profile_image_url: /^https:\/\/pbs\.twimg\.com\/profile_images\/[A-Za-z0-9_/.-]+$/.test(
        avatar,
      )
        ? avatar
        : "",
      followers_count: count(userLegacy.followers_count),
      is_verified: user.is_blue_verified === true || userLegacy.verified === true,
    },
    metrics: {
      retweet_count: count(legacy.retweet_count),
      like_count: count(legacy.favorite_count),
      reply_count: count(legacy.reply_count),
      quote_count: count(legacy.quote_count),
      view_count: count(record(tw.views).count),
      bookmark_count: count(legacy.bookmark_count),
    },
    entities: {
      hashtags: items(entities.hashtags)
        .map((e) => text(e.text))
        .filter(Boolean),
      mentioned_users: items(entities.user_mentions)
        .map((e) => text(e.screen_name))
        .filter(Boolean),
      urls: items(entities.urls)
        .map((e) => text(e.expanded_url))
        .filter((url) => /^https?:\/\//.test(url)),
    },
    is_retweet: Boolean(legacy.retweeted_status_id_str),
    is_quote: Boolean(quoteId),
    is_reply: Boolean(legacy.in_reply_to_status_id_str),
    reply_to_id: text(legacy.in_reply_to_status_id_str) || undefined,
    media,
    quoted_tweet: quoted,
  };
  return { tweet, media };
}

export function collectTweetEntities(payload: unknown): Map<string, unknown> {
  const found = new Map<string, unknown>();
  const stack: unknown[] = [payload];
  const seen = new Set<object>();
  while (stack.length && seen.size < 50_000) {
    const value = stack.pop();
    if (!value || typeof value !== "object" || seen.has(value)) continue;
    seen.add(value);
    const obj = record(value);
    if (
      typeof obj.rest_id === "string" &&
      typeof record(obj.legacy).full_text === "string" &&
      obj.core
    )
      found.set(obj.rest_id, obj);
    const children = Array.isArray(value) ? value : Object.values(obj);
    for (const child of children.slice(0, 50_000 - seen.size)) {
      if (child && typeof child === "object") stack.push(child);
    }
  }
  return found;
}

export const MAX_VIDEO_BYTES = 100_000_000;
export const MAX_IMAGE_BYTES = 10 * 1024 * 1024;

export function videoResolution(width: number, height: number): string {
  const short = Math.min(width, height);
  return short === 2160 ? "4K" : `${short}p`;
}

export function videoFileSize(bytes: number): string {
  if (bytes < 1000) return `${bytes} B`;
  if (bytes < 1_000_000) return `${Math.round(bytes / 1000)} KB`;
  return `${(bytes / 1_000_000).toLocaleString("en-US", { maximumFractionDigits: 1 })} MB`;
}

export function verifySignature(bytes: Uint8Array, mime: string): void {
  const text = new TextDecoder("ascii");
  if (mime === "video/mp4" && bytes.length >= 24) {
    const size = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength).getUint32(0);
    if (
      size >= 16 &&
      size <= 4096 &&
      text.decode(bytes.slice(4, 8)) === "ftyp" &&
      /^(isom|iso[2-9]|mp4[12]|avc1|M4V |MSNV|dash)$/.test(text.decode(bytes.slice(8, 12)))
    )
      return;
  }
  if (mime === "image/jpeg" && bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255) return;
  if (
    mime === "image/png" &&
    bytes.length >= 24 &&
    [137, 80, 78, 71, 13, 10, 26, 10].every((b, i) => bytes[i] === b)
  )
    return;
  if (
    mime === "image/webp" &&
    text.decode(bytes.slice(0, 4)) === "RIFF" &&
    text.decode(bytes.slice(8, 12)) === "WEBP"
  )
    return;
  throw new ConnectorError("invalid_media", 415);
}
