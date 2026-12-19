import { afterEach, beforeEach, describe, expect, it, vi } from "bun:test";
import { ApiClient, ApiClientError } from "../src/api/client.js";
import { CLI_VERSION } from "../src/version.js";

const mockFetch = vi.fn();
global.fetch = mockFetch;

const openAsBlobMock = vi.hoisted(() => vi.fn(async () => new Blob(["connector-upload-payload"])));
vi.mock("node:fs", async (importOriginal) => ({
  ...(await importOriginal<typeof import("node:fs")>()),
  openAsBlob: openAsBlobMock,
}));

describe("ApiClient", () => {
  beforeEach(() => {
    mockFetch.mockReset();
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe("constructor", () => {
    it("sets default version in user agent", () => {
      const client = new ApiClient("zhe_testkey");
      // Access internal state via a request
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        headers: new Headers(),
        json: async () => ({ links: [] }),
      });
      client.listLinks();
      const [, options] = mockFetch.mock.calls[0] as [string, RequestInit];
      const headers = options.headers as Record<string, string>;
      expect(headers["User-Agent"]).toBe(`zhe-cli/${CLI_VERSION}`);
    });

    it("allows custom version", () => {
      const customVersion = `${CLI_VERSION}-custom`;
      const client = new ApiClient("zhe_testkey", customVersion);
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        headers: new Headers(),
        json: async () => ({ links: [] }),
      });
      client.listLinks();
      const [, options] = mockFetch.mock.calls[0] as [string, RequestInit];
      const headers = options.headers as Record<string, string>;
      expect(headers["User-Agent"]).toBe(`zhe-cli/${customVersion}`);
    });
  });

  describe("listLinks", () => {
    it("returns links from API", async () => {
      const links = [{ id: 1, slug: "test", originalUrl: "https://example.com" }];
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        headers: new Headers(),
        json: async () => ({ links }),
      });

      const client = new ApiClient("zhe_testkey");
      const result = await client.listLinks();

      expect(result.links).toEqual(links);
      expect(mockFetch).toHaveBeenCalledOnce();
      const [url, options] = mockFetch.mock.calls[0] as [string, RequestInit];
      expect(url).toBe("https://zhe.to/api/v1/links");
      expect(options.headers).toHaveProperty("Authorization", "Bearer zhe_testkey");
    });

    it("appends query params for limit, offset, folderId", async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        headers: new Headers(),
        json: async () => ({ links: [] }),
      });

      const client = new ApiClient("zhe_testkey");
      await client.listLinks({ limit: 10, offset: 5, folderId: "folder-123" });

      const [url] = mockFetch.mock.calls[0] as [string];
      expect(url).toContain("limit=10");
      expect(url).toContain("offset=5");
      expect(url).toContain("folderId=folder-123");
    });

    it("appends query param for keyword search", async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        headers: new Headers(),
        json: async () => ({ links: [] }),
      });

      const client = new ApiClient("zhe_testkey");
      await client.listLinks({ query: "github" });

      const [url] = mockFetch.mock.calls[0] as [string];
      expect(url).toContain("q=github");
    });

    it("sets folderId=null for inbox filter", async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        headers: new Headers(),
        json: async () => ({ links: [] }),
      });

      const client = new ApiClient("zhe_testkey");
      await client.listLinks({ inbox: true });

      const [url] = mockFetch.mock.calls[0] as [string];
      expect(url).toContain("folderId=null");
    });

    it("appends tagId param for tag filter", async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        headers: new Headers(),
        json: async () => ({ links: [] }),
      });

      const client = new ApiClient("zhe_testkey");
      await client.listLinks({ tagId: "tag-123" });

      const [url] = mockFetch.mock.calls[0] as [string];
      expect(url).toContain("tagId=tag-123");
    });

    it("preserves per-link tags arrays in the response", async () => {
      const links = [
        {
          id: 1,
          slug: "first",
          tags: [
            { id: "t1", name: "work", color: "#ff0000", createdAt: "2026-04-01T00:00:00.000Z" },
          ],
        },
        { id: 2, slug: "second", tags: [] },
      ];
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        headers: new Headers(),
        json: async () => ({ links, total: 2 }),
      });

      const client = new ApiClient("zhe_testkey");
      const result = await client.listLinks();

      expect(result.links).toHaveLength(2);
      expect(result.links[0]?.tags?.[0]?.name).toBe("work");
      expect(result.links[1]?.tags).toEqual([]);
    });
  });

  describe("getLink", () => {
    it("returns link details by ID", async () => {
      const link = { id: 123, slug: "my-link" };
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        headers: new Headers(),
        json: async () => ({ link }),
      });

      const client = new ApiClient("zhe_testkey");
      const result = await client.getLink(123);

      expect(result.link).toEqual(link);
      const [url] = mockFetch.mock.calls[0] as [string];
      expect(url).toBe("https://zhe.to/api/v1/links/123");
    });

    it("preserves tags array on the returned link", async () => {
      const link = {
        id: 123,
        slug: "my-link",
        tags: [
          { id: "t1", name: "work", color: "#ff0000", createdAt: "2026-04-01T00:00:00.000Z" },
          { id: "t2", name: "urgent", color: "#00ff00", createdAt: "2026-04-01T00:00:00.000Z" },
        ],
      };
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        headers: new Headers(),
        json: async () => ({ link }),
      });

      const client = new ApiClient("zhe_testkey");
      const result = await client.getLink(123);

      expect(result.link.tags).toHaveLength(2);
      expect(result.link.tags?.[0]?.name).toBe("work");
      expect(result.link.tags?.[1]?.color).toBe("#00ff00");
    });

    it("throws ApiClientError on 404", async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 404,
        headers: new Headers(),
        json: async () => ({ error: "Not found" }),
      });

      const client = new ApiClient("zhe_testkey");
      await expect(client.getLink(999)).rejects.toThrow(ApiClientError);
    });
  });

  describe("createLink", () => {
    it("creates a link and returns response", async () => {
      const link = { id: 1, slug: "new-link", shortUrl: "https://zhe.to/new-link" };
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 201,
        headers: new Headers(),
        json: async () => ({ link }),
      });

      const client = new ApiClient("zhe_testkey");
      const result = await client.createLink({ url: "https://example.com" });

      expect(result.link).toEqual(link);
      const [url, options] = mockFetch.mock.calls[0] as [string, RequestInit];
      expect(url).toBe("https://zhe.to/api/v1/links");
      expect(options.method).toBe("POST");
      expect(JSON.parse(options.body as string)).toEqual({
        url: "https://example.com",
      });
    });

    it("sends optional fields when provided", async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 201,
        headers: new Headers(),
        json: async () => ({ link: {} }),
      });

      const client = new ApiClient("zhe_testkey");
      await client.createLink({
        url: "https://example.com",
        slug: "custom",
        folderId: "folder-1",
        note: "My note",
        expiresAt: "2027-01-01",
      });

      const [, options] = mockFetch.mock.calls[0] as [string, RequestInit];
      const body = JSON.parse(options.body as string);
      expect(body.slug).toBe("custom");
      expect(body.folderId).toBe("folder-1");
      expect(body.note).toBe("My note");
      expect(body.expiresAt).toBe("2027-01-01");
    });

    it("throws ApiClientError on 409 conflict", async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 409,
        headers: new Headers(),
        json: async () => ({ error: "Slug already in use" }),
      });

      const client = new ApiClient("zhe_testkey");
      await expect(
        client.createLink({ url: "https://example.com", slug: "taken" }),
      ).rejects.toThrow(ApiClientError);
    });
  });

  describe("updateLink", () => {
    it("updates a link", async () => {
      const link = { id: 123, slug: "updated" };
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        headers: new Headers(),
        json: async () => ({ link }),
      });

      const client = new ApiClient("zhe_testkey");
      const result = await client.updateLink(123, { slug: "updated" });

      expect(result.link).toEqual(link);
      const [url, options] = mockFetch.mock.calls[0] as [string, RequestInit];
      expect(url).toBe("https://zhe.to/api/v1/links/123");
      expect(options.method).toBe("PATCH");
    });

    it("sends metadata fields when provided", async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        headers: new Headers(),
        json: async () => ({ link: {} }),
      });

      const client = new ApiClient("zhe_testkey");
      await client.updateLink(123, {
        metaTitle: "My Title",
        metaDescription: "My Description",
        screenshotUrl: "https://example.com/ss.png",
      });

      const [, options] = mockFetch.mock.calls[0] as [string, RequestInit];
      const body = JSON.parse(options.body as string);
      expect(body.metaTitle).toBe("My Title");
      expect(body.metaDescription).toBe("My Description");
      expect(body.screenshotUrl).toBe("https://example.com/ss.png");
    });

    it("sends tag operations when provided", async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        headers: new Headers(),
        json: async () => ({ link: {} }),
      });

      const client = new ApiClient("zhe_testkey");
      await client.updateLink(123, {
        addTags: ["tag-1"],
        removeTags: ["tag-2"],
      });

      const [, options] = mockFetch.mock.calls[0] as [string, RequestInit];
      const body = JSON.parse(options.body as string);
      expect(body.addTags).toEqual(["tag-1"]);
      expect(body.removeTags).toEqual(["tag-2"]);
    });
  });

  describe("deleteLink", () => {
    it("deletes a link", async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 204,
        headers: new Headers(),
        json: async () => ({}),
      });

      const client = new ApiClient("zhe_testkey");
      await client.deleteLink(123);

      const [url, options] = mockFetch.mock.calls[0] as [string, RequestInit];
      expect(url).toBe("https://zhe.to/api/v1/links/123");
      expect(options.method).toBe("DELETE");
    });
  });

  describe("listFolders", () => {
    it("returns folders from API", async () => {
      const folders = [
        { id: "folder-1", name: "Work", icon: "briefcase", createdAt: "2026-01-01" },
      ];
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        headers: new Headers(),
        json: async () => ({ folders }),
      });

      const client = new ApiClient("zhe_testkey");
      const result = await client.listFolders();

      expect(result.folders).toEqual(folders);
      const [url] = mockFetch.mock.calls[0] as [string];
      expect(url).toBe("https://zhe.to/api/v1/folders");
    });
  });

  describe("createFolder", () => {
    it("POSTs name + icon and returns folder", async () => {
      const folder = {
        id: "folder-new",
        name: "Reading",
        icon: "📚",
        createdAt: "2026-01-02",
      };
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 201,
        headers: new Headers(),
        json: async () => ({ folder }),
      });

      const client = new ApiClient("zhe_testkey");
      const result = await client.createFolder({ name: "Reading", icon: "📚" });

      expect(result.folder).toEqual(folder);
      const [url, options] = mockFetch.mock.calls[0] as [string, RequestInit];
      expect(url).toBe("https://zhe.to/api/v1/folders");
      expect(options.method).toBe("POST");
      const body = JSON.parse(options.body as string);
      expect(body).toEqual({ name: "Reading", icon: "📚" });
    });

    it("POSTs without icon when omitted", async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 201,
        headers: new Headers(),
        json: async () => ({
          folder: {
            id: "folder-2",
            name: "Plain",
            icon: "folder",
            createdAt: "2026-01-02",
          },
        }),
      });

      const client = new ApiClient("zhe_testkey");
      await client.createFolder({ name: "Plain" });

      const [, options] = mockFetch.mock.calls[0] as [string, RequestInit];
      const body = JSON.parse(options.body as string);
      expect(body).toEqual({ name: "Plain" });
    });

    it("throws on 400 error", async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 400,
        headers: new Headers(),
        json: async () => ({ error: "name cannot be empty" }),
      });

      const client = new ApiClient("zhe_testkey");
      await expect(client.createFolder({ name: "" })).rejects.toThrow(ApiClientError);
    });
  });

  describe("updateFolder", () => {
    it("PATCHes folder by id with partial body", async () => {
      const folder = {
        id: "folder-1",
        name: "Work Renamed",
        icon: "💼",
        createdAt: "2026-01-01",
      };
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        headers: new Headers(),
        json: async () => ({ folder }),
      });

      const client = new ApiClient("zhe_testkey");
      const result = await client.updateFolder("folder-1", {
        name: "Work Renamed",
        icon: "💼",
      });

      expect(result.folder).toEqual(folder);
      const [url, options] = mockFetch.mock.calls[0] as [string, RequestInit];
      expect(url).toBe("https://zhe.to/api/v1/folders/folder-1");
      expect(options.method).toBe("PATCH");
      const body = JSON.parse(options.body as string);
      expect(body).toEqual({ name: "Work Renamed", icon: "💼" });
    });

    it("supports name-only update", async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        headers: new Headers(),
        json: async () => ({
          folder: {
            id: "folder-1",
            name: "Renamed",
            icon: "folder",
            createdAt: "2026-01-01",
          },
        }),
      });

      const client = new ApiClient("zhe_testkey");
      await client.updateFolder("folder-1", { name: "Renamed" });

      const [, options] = mockFetch.mock.calls[0] as [string, RequestInit];
      const body = JSON.parse(options.body as string);
      expect(body).toEqual({ name: "Renamed" });
    });

    it("throws ApiClientError on 404", async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 404,
        headers: new Headers(),
        json: async () => ({ error: "Folder not found" }),
      });

      const client = new ApiClient("zhe_testkey");
      await expect(client.updateFolder("missing", { name: "x" })).rejects.toThrow(ApiClientError);
    });
  });

  describe("deleteFolder", () => {
    it("DELETEs folder by id", async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        headers: new Headers(),
        json: async () => ({ success: true }),
      });

      const client = new ApiClient("zhe_testkey");
      await client.deleteFolder("folder-1");

      const [url, options] = mockFetch.mock.calls[0] as [string, RequestInit];
      expect(url).toBe("https://zhe.to/api/v1/folders/folder-1");
      expect(options.method).toBe("DELETE");
    });

    it("throws ApiClientError on 404", async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 404,
        headers: new Headers(),
        json: async () => ({ error: "Folder not found" }),
      });

      const client = new ApiClient("zhe_testkey");
      await expect(client.deleteFolder("missing")).rejects.toThrow(ApiClientError);
    });
  });

  describe("listTags", () => {
    it("returns tags from API", async () => {
      const tags = [{ id: "tag-1", name: "Important", color: "#ff0000", createdAt: "2026-01-01" }];
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        headers: new Headers(),
        json: async () => ({ tags }),
      });

      const client = new ApiClient("zhe_testkey");
      const result = await client.listTags();

      expect(result.tags).toEqual(tags);
      const [url] = mockFetch.mock.calls[0] as [string];
      expect(url).toBe("https://zhe.to/api/v1/tags");
    });
  });

  describe("createTag", () => {
    it("POSTs name + color and returns tag", async () => {
      const tag = {
        id: "tag-new",
        name: "Reading",
        color: "#3b82f6",
        createdAt: "2026-01-02",
      };
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 201,
        headers: new Headers(),
        json: async () => ({ tag }),
      });

      const client = new ApiClient("zhe_testkey");
      const result = await client.createTag({
        name: "Reading",
        color: "#3b82f6",
      });

      expect(result.tag).toEqual(tag);
      const [url, options] = mockFetch.mock.calls[0] as [string, RequestInit];
      expect(url).toBe("https://zhe.to/api/v1/tags");
      expect(options.method).toBe("POST");
      const body = JSON.parse(options.body as string);
      expect(body).toEqual({ name: "Reading", color: "#3b82f6" });
    });

    it("throws on 400 error", async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 400,
        headers: new Headers(),
        json: async () => ({ error: "name cannot be empty" }),
      });

      const client = new ApiClient("zhe_testkey");
      await expect(client.createTag({ name: "", color: "#ffffff" })).rejects.toThrow(
        ApiClientError,
      );
    });
  });

  describe("updateTag", () => {
    it("PATCHes tag by id with partial body", async () => {
      const tag = {
        id: "tag-1",
        name: "Renamed",
        color: "#00ff00",
        createdAt: "2026-01-01",
      };
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        headers: new Headers(),
        json: async () => ({ tag }),
      });

      const client = new ApiClient("zhe_testkey");
      const result = await client.updateTag("tag-1", {
        name: "Renamed",
        color: "#00ff00",
      });

      expect(result.tag).toEqual(tag);
      const [url, options] = mockFetch.mock.calls[0] as [string, RequestInit];
      expect(url).toBe("https://zhe.to/api/v1/tags/tag-1");
      expect(options.method).toBe("PATCH");
      const body = JSON.parse(options.body as string);
      expect(body).toEqual({ name: "Renamed", color: "#00ff00" });
    });

    it("supports color-only update", async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        headers: new Headers(),
        json: async () => ({
          tag: {
            id: "tag-1",
            name: "Important",
            color: "#aa00aa",
            createdAt: "2026-01-01",
          },
        }),
      });

      const client = new ApiClient("zhe_testkey");
      await client.updateTag("tag-1", { color: "#aa00aa" });

      const [, options] = mockFetch.mock.calls[0] as [string, RequestInit];
      const body = JSON.parse(options.body as string);
      expect(body).toEqual({ color: "#aa00aa" });
    });

    it("throws ApiClientError on 404", async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 404,
        headers: new Headers(),
        json: async () => ({ error: "Tag not found" }),
      });

      const client = new ApiClient("zhe_testkey");
      await expect(client.updateTag("missing", { name: "x" })).rejects.toThrow(ApiClientError);
    });
  });

  describe("deleteTag", () => {
    it("DELETEs tag by id", async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        headers: new Headers(),
        json: async () => ({ success: true }),
      });

      const client = new ApiClient("zhe_testkey");
      await client.deleteTag("tag-1");

      const [url, options] = mockFetch.mock.calls[0] as [string, RequestInit];
      expect(url).toBe("https://zhe.to/api/v1/tags/tag-1");
      expect(options.method).toBe("DELETE");
    });

    it("throws ApiClientError on 404", async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 404,
        headers: new Headers(),
        json: async () => ({ error: "Tag not found" }),
      });

      const client = new ApiClient("zhe_testkey");
      await expect(client.deleteTag("missing")).rejects.toThrow(ApiClientError);
    });
  });

  describe("verifyKey", () => {
    it("returns true for valid key", async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        headers: new Headers(),
        json: async () => ({ links: [] }),
      });

      const client = new ApiClient("zhe_testkey");
      const result = await client.verifyKey();

      expect(result).toBe(true);
    });

    it("returns false for 401", async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 401,
        headers: new Headers(),
        json: async () => ({ error: "Unauthorized" }),
      });

      const client = new ApiClient("zhe_badkey");
      const result = await client.verifyKey();

      expect(result).toBe(false);
    });

    it("accepts an authenticated key without links:read", async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 403,
        headers: new Headers(),
        json: async () => ({ error: "Insufficient permissions. Required scope: links:read" }),
      });

      const client = new ApiClient("zhe_limited");
      const result = await client.verifyKey();

      expect(result).toBe(true);
    });

    it.each(["Forbidden", "Permission denied. Check your API Key scopes."])(
      "does not mistake an unrelated 403 for verified identity: %s",
      async (message) => {
        mockFetch.mockResolvedValueOnce({
          ok: false,
          status: 403,
          headers: new Headers(),
          json: async () => ({ error: message }),
        });
        await expect(new ApiClient("zhe_limited").verifyKey()).rejects.toMatchObject({
          status: 403,
          message,
        });
      },
    );

    it("throws for other errors", async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 500,
        headers: new Headers(),
        json: async () => ({ error: "Server error" }),
      });

      const client = new ApiClient("zhe_testkey");
      await expect(client.verifyKey()).rejects.toThrow(ApiClientError);
    });
  });

  describe("error handling", () => {
    it("throws ApiClientError with status for HTTP errors", async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 500,
        headers: new Headers(),
        json: async () => ({ error: "Internal error" }),
      });

      const client = new ApiClient("zhe_testkey");
      try {
        await client.listLinks();
        expect.fail("Should have thrown");
      } catch (e) {
        expect(e).toBeInstanceOf(ApiClientError);
        const err = e as ApiClientError;
        expect(err.status).toBe(500);
        expect(err.message).toBe("Internal error");
      }
    });

    it("uses default error message when API returns no error field", async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 429,
        headers: new Headers(),
        json: async () => ({}),
      });

      const client = new ApiClient("zhe_testkey");
      try {
        await client.listLinks();
        expect.fail("Should have thrown");
      } catch (e) {
        expect(e).toBeInstanceOf(ApiClientError);
        const err = e as ApiClientError;
        expect(err.message).toBe("Rate limit exceeded. Try again later.");
      }
    });

    it("logs warning when rate limit is low", async () => {
      const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        headers: new Headers({ "X-RateLimit-Remaining": "5" }),
        json: async () => ({ links: [] }),
      });

      const client = new ApiClient("zhe_testkey");
      await client.listLinks();

      expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining("Rate limit low"));
      warnSpy.mockRestore();
    });

    it("handles network timeout", async () => {
      const abortError = new Error("aborted");
      abortError.name = "AbortError";
      mockFetch.mockRejectedValueOnce(abortError);

      const client = new ApiClient("zhe_testkey");
      await expect(client.listLinks()).rejects.toThrow("Request timed out");
    });

    it("handles DNS failure", async () => {
      const dnsError = new Error("getaddrinfo ENOTFOUND zhe.to");
      mockFetch.mockRejectedValueOnce(dnsError);

      const client = new ApiClient("zhe_testkey");
      await expect(client.listLinks()).rejects.toThrow("Could not reach zhe.to");
    });

    it("handles generic network error", async () => {
      mockFetch.mockRejectedValueOnce(new Error("Network failed"));

      const client = new ApiClient("zhe_testkey");
      await expect(client.listLinks()).rejects.toThrow("Network error");
    });

    it("re-throws ApiClientError as-is", async () => {
      const apiError = new ApiClientError(400, "Bad request");
      mockFetch.mockRejectedValueOnce(apiError);

      const client = new ApiClient("zhe_testkey");
      try {
        await client.listLinks();
        expect.fail("Should have thrown");
      } catch (e) {
        expect(e).toBe(apiError);
      }
    });

    it("handles response JSON parse error", async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 400,
        headers: new Headers(),
        json: async () => {
          throw new Error("Invalid JSON");
        },
      });

      const client = new ApiClient("zhe_testkey");
      try {
        await client.listLinks();
        expect.fail("Should have thrown");
      } catch (e) {
        expect(e).toBeInstanceOf(ApiClientError);
        const err = e as ApiClientError;
        expect(err.status).toBe(400);
        expect(err.message).toBe("Invalid request"); // Falls back to default
      }
    });

    it("uses default message for unknown status codes", async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 418, // I'm a teapot
        headers: new Headers(),
        json: async () => ({}),
      });

      const client = new ApiClient("zhe_testkey");
      try {
        await client.listLinks();
        expect.fail("Should have thrown");
      } catch (e) {
        expect(e).toBeInstanceOf(ApiClientError);
        const err = e as ApiClientError;
        expect(err.message).toBe("HTTP error 418");
      }
    });
  });

  // ── Ideas ──

  describe("listIdeas", () => {
    it("returns ideas from API", async () => {
      const ideas = [
        {
          id: 1,
          title: "Test Idea",
          excerpt: "Some text",
          tags: [],
          createdAt: "2026-01-15",
          updatedAt: "2026-01-15",
        },
      ];
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        headers: new Headers(),
        json: async () => ({ ideas }),
      });

      const client = new ApiClient("zhe_testkey");
      const result = await client.listIdeas();

      expect(result.ideas).toEqual(ideas);
      const [url] = mockFetch.mock.calls[0] as [string];
      expect(url).toBe("https://zhe.to/api/v1/ideas");
    });

    it("appends query params for limit, offset, tagId", async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        headers: new Headers(),
        json: async () => ({ ideas: [] }),
      });

      const client = new ApiClient("zhe_testkey");
      await client.listIdeas({ limit: 10, offset: 5, tagId: "tag-123" });

      const [url] = mockFetch.mock.calls[0] as [string];
      expect(url).toContain("limit=10");
      expect(url).toContain("offset=5");
      expect(url).toContain("tagId=tag-123");
    });

    it("appends query param for keyword search", async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        headers: new Headers(),
        json: async () => ({ ideas: [] }),
      });

      const client = new ApiClient("zhe_testkey");
      await client.listIdeas({ q: "react" });

      const [url] = mockFetch.mock.calls[0] as [string];
      expect(url).toContain("q=react");
    });
  });

  describe("getIdea", () => {
    it("returns idea details by ID", async () => {
      const idea = { id: 42, title: "My Idea", content: "Full content", tags: [] };
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        headers: new Headers(),
        json: async () => ({ idea }),
      });

      const client = new ApiClient("zhe_testkey");
      const result = await client.getIdea(42);

      expect(result.idea).toEqual(idea);
      const [url] = mockFetch.mock.calls[0] as [string];
      expect(url).toBe("https://zhe.to/api/v1/ideas/42");
    });

    it("throws ApiClientError on 404", async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 404,
        headers: new Headers(),
        json: async () => ({ error: "Not found" }),
      });

      const client = new ApiClient("zhe_testkey");
      await expect(client.getIdea(999)).rejects.toThrow(ApiClientError);
    });
  });

  describe("createIdea", () => {
    it("creates an idea and returns response", async () => {
      const idea = { id: 1, title: null, content: "My thought", tags: [] };
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 201,
        headers: new Headers(),
        json: async () => ({ idea }),
      });

      const client = new ApiClient("zhe_testkey");
      const result = await client.createIdea({ content: "My thought" });

      expect(result.idea).toEqual(idea);
      const [url, options] = mockFetch.mock.calls[0] as [string, RequestInit];
      expect(url).toBe("https://zhe.to/api/v1/ideas");
      expect(options.method).toBe("POST");
      expect(JSON.parse(options.body as string)).toEqual({
        content: "My thought",
      });
    });

    it("sends optional fields when provided", async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 201,
        headers: new Headers(),
        json: async () => ({ idea: {} }),
      });

      const client = new ApiClient("zhe_testkey");
      await client.createIdea({
        content: "Body text",
        title: "My Title",
        tagIds: ["tag-1", "tag-2"],
      });

      const [, options] = mockFetch.mock.calls[0] as [string, RequestInit];
      const body = JSON.parse(options.body as string);
      expect(body.content).toBe("Body text");
      expect(body.title).toBe("My Title");
      expect(body.tagIds).toEqual(["tag-1", "tag-2"]);
    });

    it("throws ApiClientError on 400 validation error", async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 400,
        headers: new Headers(),
        json: async () => ({ error: "Invalid tag IDs" }),
      });

      const client = new ApiClient("zhe_testkey");
      await expect(client.createIdea({ content: "Test", tagIds: ["invalid"] })).rejects.toThrow(
        ApiClientError,
      );
    });
  });

  describe("updateIdea", () => {
    it("updates an idea", async () => {
      const idea = { id: 42, title: "Updated", content: "New content", tags: [] };
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        headers: new Headers(),
        json: async () => ({ idea }),
      });

      const client = new ApiClient("zhe_testkey");
      const result = await client.updateIdea(42, { title: "Updated" });

      expect(result.idea).toEqual(idea);
      const [url, options] = mockFetch.mock.calls[0] as [string, RequestInit];
      expect(url).toBe("https://zhe.to/api/v1/ideas/42");
      expect(options.method).toBe("PATCH");
    });

    it("sends content, title, and tagIds when provided", async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        headers: new Headers(),
        json: async () => ({ idea: {} }),
      });

      const client = new ApiClient("zhe_testkey");
      await client.updateIdea(42, {
        content: "New content",
        title: null,
        tagIds: ["tag-1"],
      });

      const [, options] = mockFetch.mock.calls[0] as [string, RequestInit];
      const body = JSON.parse(options.body as string);
      expect(body.content).toBe("New content");
      expect(body.title).toBeNull();
      expect(body.tagIds).toEqual(["tag-1"]);
    });
  });

  describe("deleteIdea", () => {
    it("deletes an idea", async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 204,
        headers: new Headers(),
        json: async () => ({}),
      });

      const client = new ApiClient("zhe_testkey");
      await client.deleteIdea(42);

      const [url, options] = mockFetch.mock.calls[0] as [string, RequestInit];
      expect(url).toBe("https://zhe.to/api/v1/ideas/42");
      expect(options.method).toBe("DELETE");
    });
  });

  // ── Todos ──

  describe("listTodos", () => {
    it("returns todos from API", async () => {
      const todos = [{ id: 1, title: "Task", parentId: null, position: 0, done: false }];
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        headers: new Headers(),
        json: async () => ({ todos, total: 1 }),
      });

      const client = new ApiClient("zhe_testkey");
      const result = await client.listTodos();

      expect(result.todos).toEqual(todos);
      const [url] = mockFetch.mock.calls[0] as [string];
      expect(url).toBe("https://zhe.to/api/v1/todos");
    });
  });

  describe("getTodo", () => {
    it("returns todo detail by ID", async () => {
      const todo = { id: 3, title: "Detail", content: "Body" };
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        headers: new Headers(),
        json: async () => ({ todo }),
      });

      const client = new ApiClient("zhe_testkey");
      const result = await client.getTodo(3);
      expect(result.todo).toEqual(todo);
    });
  });

  describe("listTodoTags", () => {
    it("returns tag names", async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        headers: new Headers(),
        json: async () => ({ tags: ["work"] }),
      });

      const client = new ApiClient("zhe_testkey");
      const result = await client.listTodoTags();
      expect(result.tags).toEqual(["work"]);
    });
  });

  describe("createTodo", () => {
    it("creates a todo", async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 201,
        headers: new Headers(),
        json: async () => ({ todo: { id: 1, title: "New" } }),
      });

      const client = new ApiClient("zhe_testkey");
      await client.createTodo({ title: "New" });

      const [url, options] = mockFetch.mock.calls[0] as [string, RequestInit];
      expect(url).toBe("https://zhe.to/api/v1/todos");
      expect(options.method).toBe("POST");
    });
  });

  describe("updateTodo", () => {
    it("patches a todo", async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        headers: new Headers(),
        json: async () => ({ todo: { id: 2, title: "Done", done: true } }),
      });

      const client = new ApiClient("zhe_testkey");
      await client.updateTodo(2, { done: true });

      const [url, options] = mockFetch.mock.calls[0] as [string, RequestInit];
      expect(url).toBe("https://zhe.to/api/v1/todos/2");
      expect(options.method).toBe("PATCH");
    });
  });

  describe("moveTodo", () => {
    it("posts move payload", async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        headers: new Headers(),
        json: async () => ({ move: { movedId: 2, newParentId: 1 } }),
      });

      const client = new ApiClient("zhe_testkey");
      await client.moveTodo(2, { parentId: 1, position: 0 });

      const [url, options] = mockFetch.mock.calls[0] as [string, RequestInit];
      expect(url).toBe("https://zhe.to/api/v1/todos/2/move");
      expect(options.method).toBe("POST");
    });
  });

  describe("reorderTodos", () => {
    it("posts reorder payload", async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        headers: new Headers(),
        json: async () => ({ orderedIds: [2, 1] }),
      });

      const client = new ApiClient("zhe_testkey");
      await client.reorderTodos({ parentId: null, orderedIds: [2, 1] });

      const [url] = mockFetch.mock.calls[0] as [string];
      expect(url).toBe("https://zhe.to/api/v1/todos/reorder");
    });
  });

  describe("deleteTodo", () => {
    it("deletes a todo", async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 204,
        headers: new Headers(),
        json: async () => ({}),
      });

      const client = new ApiClient("zhe_testkey");
      await client.deleteTodo(9);

      const [url, options] = mockFetch.mock.calls[0] as [string, RequestInit];
      expect(url).toBe("https://zhe.to/api/v1/todos/9");
      expect(options.method).toBe("DELETE");
    });
  });

  describe("connector jobs", () => {
    it("claims connector work and preserves source headers", async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        headers: new Headers(),
        json: async () => ({ job: null }),
      });
      const client = new ApiClient("zhe_testkey");
      await client.claimConnectorJob();
      const [, options] = mockFetch.mock.calls[0] as [string, RequestInit];
      expect(options.method).toBe("POST");
      expect(new Headers(options.headers).get("X-Connector-Sources")).toBe("github,x,screenshot");
    });

    it("still supports the legacy X-only claim endpoint", async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        headers: new Headers(),
        json: async () => ({ job: null }),
      });
      const client = new ApiClient("zhe_testkey");
      await client.claimXJob();
      const [url, options] = mockFetch.mock.calls[0] as [string, RequestInit];
      expect(url).toBe("https://zhe.to/api/v1/connector");
      expect(new Headers(options.headers).has("X-Connector-Sources")).toBe(false);
      expect(options.method).toBe("POST");
    });

    it("posts connector actions under the source-specific job path", async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        headers: new Headers(),
        json: async () => ({ ok: true }),
      });
      const client = new ApiClient("zhe_testkey");
      await client.connectorAction(
        {
          source: "github",
          fullName: "octocat/Hello-World",
          linkId: 3,
          userId: "owner",
          sourceUrl: "https://github.com/octocat/Hello-World",
          leaseToken: "lease",
          leaseUntil: Date.now() + 1000,
          attempts: 1,
        },
        { action: "complete" },
      );
      const [url, options] = mockFetch.mock.calls[0] as [string, RequestInit];
      expect(url).toBe("https://zhe.to/api/v1/connector/github/jobs/3");
      expect(new Headers(options.headers).get("X-Connector-Lease")).toBe("lease");
      expect(options.method).toBe("POST");
    });

    it("uses longer upload timeouts for binary connector bodies", async () => {
      const timeoutSpy = vi.spyOn(global, "setTimeout");
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        headers: new Headers(),
        json: async () => ({}),
      });
      const client = new ApiClient("zhe_testkey");
      await client.uploadScreenshot(
        {
          source: "screenshot",
          linkId: 1,
          userId: "owner",
          sourceUrl: "https://example.com/article",
          leaseToken: "lease-token",
          leaseUntil: Date.now() + 60_000,
          attempts: 1,
        },
        { path: "/tmp/preview.webp", mime: "image/webp", size: 8, sha256: "a".repeat(64) },
      );
      expect(openAsBlobMock).toHaveBeenCalledOnce();
      expect(timeoutSpy.mock.calls.some(([, ms]) => ms === 120_000)).toBe(true);
      timeoutSpy.mockRestore();
    });
  });
});
