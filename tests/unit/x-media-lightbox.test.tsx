// @vitest-environment happy-dom

import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "bun:test";
import type { XMedia, XPost } from "@/cli/src/connector/core";
import { XBookmarkContent } from "@/components/dashboard/x-bookmark-content";
import type { XBookmark } from "@/lib/connector/jobs";

const mockDownload = vi.fn().mockResolvedValue(undefined);

vi.mock("@/viewmodels/useMediaDownload", () => ({
  useMediaDownload: () => ({ pending: false, download: mockDownload }),
}));

function makeBookmark(media: XMedia[]): XBookmark {
  const tweet: XPost = {
    id: "tweet-1",
    url: "https://x.com/example/status/1",
    text: "Immersive media post",
    created_at: "2026-12-01T10:00:00.000Z",
    lang: "en",
    is_retweet: false,
    is_quote: false,
    is_reply: false,
    author: {
      id: "u1",
      name: "Alice",
      username: "alice",
      profile_image_url: "https://s.zhe.to/avatar.jpg",
      is_verified: true,
      followers_count: 100,
    },
    metrics: {
      retweet_count: 1,
      reply_count: 2,
      like_count: 3,
      quote_count: 0,
      view_count: 100,
      bookmark_count: 4,
    },
    entities: {
      urls: [],
      hashtags: [],
      mentioned_users: [],
    },
    media,
  };
  return {
    linkId: 1,
    state: "complete",
    tweet,
    errorCode: null,
    updatedAt: 1,
  };
}

const photos: XMedia[] = [
  { id: "p1", type: "PHOTO", url: "https://s.zhe.to/p1.jpg", width: 1200, height: 900 },
  { id: "p2", type: "PHOTO", url: "https://s.zhe.to/p2.jpg", width: 800, height: 1200 },
  { id: "p3", type: "PHOTO", url: "https://s.zhe.to/p3.jpg", width: 900, height: 900 },
];

beforeEach(() => {
  mockDownload.mockClear();
});

afterEach(() => {
  cleanup();
});

describe("XMediaLightbox", () => {
  it("opens full-viewport overlay on multi-photo click with bottom strip, arrow navigation, and close controls", () => {
    render(<XBookmarkContent bookmark={makeBookmark(photos)} compact />);

    fireEvent.click(screen.getByRole("button", { name: "查看图片 2" }));

    const dialog = screen.getByRole("dialog");
    expect(dialog).toBeInTheDocument();
    expect(screen.queryByText("已保存到您的 Zhe 存储")).toBeNull();
    expect(within(dialog).getByTestId("x-lightbox-counter")).toHaveTextContent("2 / 3");
    expect(within(dialog).getByRole("img", { name: "帖子图片 2" })).toHaveAttribute(
      "src",
      "https://s.zhe.to/p2.jpg",
    );

    const strip = within(dialog).getByTestId("x-lightbox-thumbnails");
    const thumbs = within(strip).getAllByRole("button");
    expect(thumbs).toHaveLength(3);
    expect(thumbs[1]).toHaveAttribute("aria-current", "true");

    fireEvent.click(within(strip).getByRole("button", { name: "切换到第 1 项" }));
    expect(within(dialog).getByTestId("x-lightbox-counter")).toHaveTextContent("1 / 3");
    expect(within(dialog).getByRole("img", { name: "帖子图片 1" })).toHaveAttribute(
      "src",
      "https://s.zhe.to/p1.jpg",
    );

    fireEvent.keyDown(window, { key: "ArrowRight" });
    expect(within(dialog).getByTestId("x-lightbox-counter")).toHaveTextContent("2 / 3");

    fireEvent.keyDown(window, { key: "ArrowLeft" });
    expect(within(dialog).getByTestId("x-lightbox-counter")).toHaveTextContent("1 / 3");

    fireEvent.click(within(dialog).getByRole("button", { name: "下一张" }));
    expect(within(dialog).getByTestId("x-lightbox-counter")).toHaveTextContent("2 / 3");

    fireEvent.click(within(dialog).getByRole("button", { name: "上一张" }));
    expect(within(dialog).getByTestId("x-lightbox-counter")).toHaveTextContent("1 / 3");

    fireEvent.click(within(dialog).getByRole("button", { name: "关闭预览" }));
    expect(screen.queryByRole("dialog")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "查看图片 1" }));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "查看图片 3" }));
    fireEvent.click(screen.getByRole("button", { name: "关闭预览背景" }));
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("omits bottom thumbnail strip and arrows for single-photo posts and supports download", () => {
    const single = photos.slice(0, 1);
    render(<XBookmarkContent bookmark={makeBookmark(single)} />);

    fireEvent.click(screen.getByRole("button", { name: "查看图片 1" }));

    const dialog = screen.getByRole("dialog");
    expect(within(dialog).queryByTestId("x-lightbox-thumbnails")).toBeNull();
    expect(within(dialog).queryByTestId("x-lightbox-counter")).toBeNull();
    expect(within(dialog).queryByRole("button", { name: "上一张" })).toBeNull();
    expect(within(dialog).queryByRole("button", { name: "下一张" })).toBeNull();

    fireEvent.click(within(dialog).getByRole("button", { name: "下载图片 1" }));
    expect(mockDownload).toHaveBeenCalledOnce();
  });

  it("opens video directly in the immersive lightbox with autoplay controls", () => {
    const video: XMedia = {
      id: "v1",
      type: "VIDEO",
      url: "https://s.zhe.to/v1.mp4",
      thumbnail_url: "https://s.zhe.to/v1.jpg",
      width: 1280,
      height: 720,
      duration: 12,
    };
    render(<XBookmarkContent bookmark={makeBookmark([video])} compact />);

    fireEvent.click(screen.getByRole("button", { name: "播放视频 1" }));

    const dialog = screen.getByRole("dialog");
    const player = within(dialog).getByLabelText("已归档的 X 视频");
    expect(player.tagName).toBe("VIDEO");
    expect(player).toHaveAttribute("src", "https://s.zhe.to/v1.mp4");
    expect(player).toHaveAttribute("controls");
    expect(player).toHaveAttribute("autoplay");
  });

  it("renders compact video archive metadata as a poster overlay and strips trailing t.co links", () => {
    const video: XMedia = {
      id: "v-archive",
      type: "VIDEO",
      url: "https://s.zhe.to/v1.mp4",
      thumbnail_url: "https://s.zhe.to/v1.jpg",
      width: 1280,
      height: 720,
      duration: 52,
      size: 14_200_000,
    };
    const bookmark = makeBookmark([video]);
    if (bookmark.tweet) {
      bookmark.tweet.text = "这些台词听起来很震撼 #中国 https://t.co/2xxEaptgOo";
    }
    const { rerender } = render(<XBookmarkContent bookmark={bookmark} compact />);

    expect(screen.getByTestId("x-media-archive-badge")).toHaveTextContent(
      "已归档 · 720p · 14.2 MB",
    );
    expect(screen.queryByTestId("x-video-archive-info")).toBeNull();
    expect(screen.getByText("这些台词听起来很震撼 #中国")).toBeInTheDocument();
    expect(screen.queryByText(/t\.co\/2xxEaptgOo/)).toBeNull();

    rerender(
      <XBookmarkContent
        bookmark={{
          ...bookmark,
          mediaErrors: [{ mediaId: "v-err", code: "download_failed", attempts: [], type: "VIDEO" }],
        }}
        compact
      />,
    );
    expect(screen.getByTestId("x-video-archive-info")).toHaveTextContent("媒体下载中断");
  });

  it("renders compact nested link previews as a single-line row without the 分享链接 label", () => {
    const bookmark = makeBookmark([]);
    if (bookmark.tweet) {
      bookmark.tweet.entities.urls = [
        "https://x.com/romainhuet/status/2134115830837526898/video/1",
      ];
    }
    render(<XBookmarkContent bookmark={bookmark} compact />);

    const preview = screen.getByTestId("x-link-preview");
    expect(preview).toHaveTextContent("x.com/romainhuet/status/2134115830837526898/video/1");
    expect(preview).not.toHaveTextContent("分享链接");
  });
});
