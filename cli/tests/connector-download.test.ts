import { mkdtemp, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "bun:test";
import { isPublicAddress } from "../src/connector/dns.js";
import { downloadMedia, makePoster } from "../src/connector/download.js";

const execute = vi.hoisted(() => vi.fn());
vi.mock("node:util", async (original) => ({
  ...(await original<typeof import("node:util")>()),
  promisify: () => execute,
}));
let dir: string;
const media = {
  id: "2000000000000000002",
  type: "VIDEO" as const,
  url: "https://video.twimg.com/ext_tw_video/2000000000000000002/pu/vid/1280x720/test.mp4",
};
const bytes = new Uint8Array(64);
bytes.set([0, 0, 0, 24, 102, 116, 121, 112, 105, 115, 111, 109]);
beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), "zhe-download-test-"));
  execute.mockReset().mockResolvedValue({
    stdout: JSON.stringify({
      format: { duration: "7.2" },
      streams: [{ codec_type: "video", width: 1280, height: 720, codec_name: "h264" }],
    }),
    stderr: "",
  });
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string) =>
      url.startsWith("https://cloudflare-dns.com/")
        ? Response.json({ Status: 0, Answer: [{ type: 1, data: "104.244.42.1" }] })
        : new Response(bytes, { headers: { "content-type": "video/mp4", "content-length": "64" } }),
    ),
  );
});
afterEach(async () => {
  vi.unstubAllGlobals();
  await rm(dir, { recursive: true, force: true });
});

describe("bounded local media capture", () => {
  it("persists every byte in order across multiple network chunks", async () => {
    vi.mocked(fetch).mockImplementation(async (url) =>
      String(url).includes("dns-query")
        ? Response.json({ Status: 0, Answer: [{ type: 1, data: "104.244.42.1" }] })
        : new Response(
            new ReadableStream({
              start(controller) {
                for (let offset = 0; offset < bytes.length; offset += 7)
                  controller.enqueue(bytes.slice(offset, offset + 7));
                controller.close();
              },
            }),
            { headers: { "content-type": "video/mp4", "content-length": "64" } },
          ),
    );
    const file = await downloadMedia(media, dir);
    expect(await readFile(file.path)).toEqual(Buffer.from(bytes));
    expect(file.size).toBe(bytes.length);
  });
  it("preserves cancellation during verification instead of reporting corrupt media", async () => {
    const controller = new AbortController();
    execute.mockImplementation(async () => {
      controller.abort();
      throw new Error("aborted");
    });
    await expect(downloadMedia(media, dir, controller.signal)).rejects.toMatchObject({
      code: "interrupted",
    });
  });
  it.each([true, false])("validates the generated poster JPEG header: %s", async (valid) => {
    const video = join(dir, "video.mp4");
    execute.mockImplementation(async () => {
      await writeFile(
        `${video}.jpg`,
        valid ? new Uint8Array([255, 216, 255, 1]) : new Uint8Array([1, 2, 3, 4]),
      );
      return { stdout: "" };
    });
    const result = await makePoster(video);
    if (valid) expect(result).toMatchObject({ mime: "image/jpeg", size: 4 });
    else expect(result).toBeNull();
  });
  it.each([
    { width: 5000, height: 4000, valid: true },
    { width: 10001, height: 1, valid: false },
    { width: 1, height: 10001, valid: false },
    { width: 6000, height: 4000, valid: false },
    { width: 0, height: 1, valid: false },
    { width: 1, height: -1, valid: false },
    { width: 1.5, height: 1, valid: false },
    { width: 1, height: null, valid: false },
  ])("checks Eagle dimensions before full decode: %j", async ({ width, height, valid }) => {
    const photo = {
      ...media,
      type: "PHOTO" as const,
      url: "https://pbs.twimg.com/media/synthetic.jpg",
    };
    vi.mocked(fetch).mockImplementation(async (url) =>
      String(url).includes("dns-query")
        ? Response.json({ Status: 0, Answer: [{ type: 1, data: "104.244.42.1" }] })
        : new Response(new Uint8Array([255, 216, 255]), {
            headers: { "content-type": "image/jpeg", "content-length": "3" },
          }),
    );
    execute.mockResolvedValue({
      stdout: JSON.stringify({ streams: [{ codec_type: "video", width, height }] }),
    });
    const result = downloadMedia(photo, dir, undefined, undefined, {
      maxPixels: 20_000_000,
      maxDimension: 10000,
    });
    if (valid) {
      await expect(result).resolves.toMatchObject({ width, height });
      expect(execute.mock.calls[1][1]).toEqual(expect.arrayContaining(["-threads", "1"]));
    } else {
      await expect(result).rejects.toMatchObject({ code: "invalid_media" });
      expect(execute).toHaveBeenCalledTimes(1);
      expect(execute.mock.calls[0][0]).toBe("ffprobe");
    }
  });
  it("checks public DNS, signature, length, hash and full decode before uploading", async () => {
    const progress = vi.fn();
    const file = await downloadMedia(media, dir, undefined, progress);
    expect(file).toMatchObject({
      size: 64,
      mime: "video/mp4",
      width: 1280,
      height: 720,
      duration: 7.2,
    });
    expect(file.sha256).toMatch(/^[a-f0-9]{64}$/);
    expect(execute.mock.calls.map((c) => c[0])).toEqual(["ffprobe", "ffmpeg"]);
    expect(await readdir(dir)).toHaveLength(1);
    expect(progress.mock.calls).toEqual([
      ["download", 0, 64],
      ["download", 64, 64],
      ["verify", 64, 64],
    ]);
  });
  it("downloads and verifies a GIF's MP4 with the same video safety checks", async () => {
    const file = await downloadMedia(
      { ...media, type: "GIF", url: "https://video.twimg.com/tweet_video/SyntheticGif_1.mp4" },
      dir,
    );
    expect(file).toMatchObject({ size: 64, mime: "video/mp4", duration: 7.2 });
    expect(file.sha256).toMatch(/^[a-f0-9]{64}$/);
    expect(execute.mock.calls.map((c) => c[0])).toEqual(["ffprobe", "ffmpeg"]);
  });
  it("treats photos as archives too", async () => {
    const photo = {
      ...media,
      type: "PHOTO" as const,
      url: "https://pbs.twimg.com/media/synthetic.jpg",
    };
    vi.mocked(fetch).mockImplementation(async (url) =>
      String(url).includes("dns-query")
        ? Response.json({ Status: 0, Answer: [{ type: 1, data: "104.244.42.1" }] })
        : new Response(new Uint8Array([255, 216, 255]), {
            headers: { "content-type": "image/jpeg", "content-length": "3" },
          }),
    );
    expect((await downloadMedia(photo, dir)).mime).toBe("image/jpeg");
  });
  it.each([
    { width: 0, height: 720 },
    { width: 1280, height: -1 },
  ])("rejects unusable video dimensions: %j", async (dimensions) => {
    execute.mockResolvedValue({
      stdout: JSON.stringify({
        format: { duration: "7.2" },
        streams: [{ codec_type: "video", codec_name: "h264", ...dimensions }],
      }),
      stderr: "",
    });
    await expect(downloadMedia(media, dir)).rejects.toThrow();
    expect(await readdir(dir)).toHaveLength(0);
  });
  it.each(["private DNS", "redirect", "size", "mime", "decode"])(
    "does not retain failed capture: %s",
    async (problem) => {
      if (problem === "private DNS")
        vi.mocked(fetch).mockResolvedValue(
          Response.json({ Status: 0, Answer: [{ type: 1, data: "127.0.0.1" }] }),
        );
      if (problem === "redirect")
        vi.mocked(fetch).mockImplementation(async (url) =>
          String(url).includes("dns-query")
            ? Response.json({ Status: 0, Answer: [{ type: 1, data: "104.244.42.1" }] })
            : new Response(null, {
                status: 302,
                headers: { location: "http://127.0.0.1/private" },
              }),
        );
      if (problem === "size" || problem === "mime")
        vi.mocked(fetch).mockImplementation(async (url) =>
          String(url).includes("dns-query")
            ? Response.json({ Status: 0, Answer: [{ type: 1, data: "104.244.42.1" }] })
            : new Response(bytes, {
                headers: {
                  "content-type": problem === "mime" ? "text/html" : "video/mp4",
                  "content-length": "65",
                },
              }),
        );
      if (problem === "decode") execute.mockRejectedValue(new Error("decoder failed"));
      await expect(downloadMedia(media, dir)).rejects.toThrow();
      expect(await readdir(dir)).toHaveLength(0);
    },
  );
  it("rejects redirects without a location header", async () => {
    vi.mocked(fetch).mockImplementation(async (url) => {
      if (String(url).includes("dns-query")) {
        return Response.json({ Status: 0, Answer: [{ type: 1, data: "104.244.42.1" }] });
      }
      return new Response(null, { status: 302 });
    });
    await expect(downloadMedia(media, dir)).rejects.toMatchObject({ code: "unsafe_redirect" });
  });

  it("follows one trusted redirect before downloading", async () => {
    let hops = 0;
    vi.mocked(fetch).mockImplementation(async (url) => {
      if (String(url).includes("dns-query")) {
        return Response.json({ Status: 0, Answer: [{ type: 1, data: "104.244.42.1" }] });
      }
      hops++;
      if (hops === 1) {
        return new Response(null, {
          status: 302,
          headers: {
            location: `https://video.twimg.com/ext_tw_video/${media.id}/pu/vid/1280x720/redirected.mp4`,
          },
        });
      }
      return new Response(bytes, {
        headers: { "content-type": "video/mp4", "content-length": "64" },
      });
    });
    expect((await downloadMedia(media, dir)).size).toBe(64);
    expect(hops).toBe(2);
  });

  it.each(["", "12.5", "0", "2"])(
    "rejects invalid content-length metadata: %s",
    async (declared) => {
      vi.mocked(fetch).mockImplementation(async (url) =>
        String(url).includes("dns-query")
          ? Response.json({ Status: 0, Answer: [{ type: 1, data: "104.244.42.1" }] })
          : new Response(bytes, {
              headers: { "content-type": "video/mp4", "content-length": declared },
            }),
      );
      await expect(downloadMedia(media, dir)).rejects.toMatchObject({
        code: "invalid_media_length",
      });
    },
  );

  it("rejects successful responses that omit a response body", async () => {
    vi.mocked(fetch).mockImplementation(async (url) =>
      String(url).includes("dns-query")
        ? Response.json({ Status: 0, Answer: [{ type: 1, data: "104.244.42.1" }] })
        : new Response(null, {
            status: 200,
            headers: { "content-type": "video/mp4", "content-length": "64" },
          }),
    );
    await expect(downloadMedia(media, dir)).rejects.toMatchObject({ code: "invalid_media_length" });
  });

  it("rejects videos whose duration cannot be decoded", async () => {
    execute.mockResolvedValue({
      stdout: JSON.stringify({
        format: { duration: "0" },
        streams: [{ codec_type: "video", width: 1280, height: 720, codec_name: "h264" }],
      }),
      stderr: "",
    });
    await expect(downloadMedia(media, dir)).rejects.toMatchObject({ code: "decode_failed" });
  });

  it("reports download_failed for unexpected upstream faults", async () => {
    vi.mocked(fetch).mockImplementation(async (url) => {
      if (String(url).includes("dns-query")) {
        return Response.json({ Status: 0, Answer: [{ type: 1, data: "104.244.42.1" }] });
      }
      throw new TypeError("network down");
    });
    await expect(downloadMedia(media, dir)).rejects.toMatchObject({ code: "download_failed" });
  });

  it("rejects redirect chains that never settle on a trusted CDN host", async () => {
    let hops = 0;
    vi.mocked(fetch).mockImplementation(async (url) => {
      if (String(url).includes("dns-query")) {
        return Response.json({ Status: 0, Answer: [{ type: 1, data: "104.244.42.1" }] });
      }
      hops++;
      if (hops <= 3) {
        return new Response(null, {
          status: 302,
          headers: {
            location: `https://video.twimg.com/ext_tw_video/${media.id}/pu/vid/1280x720/hop-${hops}.mp4`,
          },
        });
      }
      return new Response(bytes, {
        headers: { "content-type": "video/mp4", "content-length": "64" },
      });
    });
    await expect(downloadMedia(media, dir)).rejects.toMatchObject({ code: "unsafe_redirect" });
  });

  it("rejects an unrelated source before any network request", async () => {
    await expect(
      downloadMedia({ ...media, url: "https://attacker.invalid/a.mp4" }, dir),
    ).rejects.toThrow();
    expect(fetch).not.toHaveBeenCalled();
  });
  it("returns no poster on a decoder error", async () => {
    execute.mockRejectedValue(new Error("decode failed"));
    expect(await makePoster(join(dir, "missing.mp4"))).toBeNull();
  });
  it.each([
    "127.0.0.1",
    "10.0.0.1",
    "192.168.1.1",
    "172.16.0.1",
    "169.254.1.1",
    "100.64.0.1",
    "203.0.113.1",
    "198.51.100.1",
    "::1",
    "fc00::1",
    "2001:db8::1",
    "::ffff:127.0.0.1",
  ])("rejects non-public address %s", (address) => expect(isPublicAddress(address)).toBe(false));
});
