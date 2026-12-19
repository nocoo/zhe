// @vitest-environment happy-dom

import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "bun:test";
import { makeUpload } from "../fixtures";
import { unwrap } from "../test-utils";

// ---------------------------------------------------------------------------
// Mocks
// ---------------------------------------------------------------------------

const mockGetPresignedUploadUrl = vi.fn();
const mockRecordUpload = vi.fn();
const mockFetchUploads = vi.fn();
const mockDeleteUploadAction = vi.fn();

vi.mock("@/actions/upload", () => ({
  getPresignedUploadUrl: (...args: unknown[]) => mockGetPresignedUploadUrl(...args),
  recordUpload: (...args: unknown[]) => mockRecordUpload(...args),
  deleteUpload: (...args: unknown[]) => mockDeleteUploadAction(...args),
}));

vi.mock("@/actions/upload-read", () => ({
  getUploads: (...args: unknown[]) => mockFetchUploads(...args),
}));

vi.mock("@/models/upload", async (importOriginal) => {
  const original = await importOriginal<typeof import("@/models/upload")>();
  return {
    ...original,
    // Keep real implementations for pure functions
    validateUploadRequest: original.validateUploadRequest,
    formatFileSize: original.formatFileSize,
    isImageType: original.isImageType,
    isPngFile: original.isPngFile,
    replaceExtension: original.replaceExtension,
    convertPngToJpeg: vi.fn(),
  };
});

const mockCopyToClipboard = vi.fn();
vi.mock("@/lib/utils", () => ({
  copyToClipboard: (...args: unknown[]) => mockCopyToClipboard(...args),
  cn: (...inputs: string[]) => inputs.join(" "),
  formatDate: (d: Date) => d.toISOString(),
  formatNumber: (n: number) => String(n),
}));

import { convertPngToJpeg, DEFAULT_JPEG_QUALITY } from "@/models/upload";
// Import after mocks
import { useUploadItemViewModel, useUploadsViewModel } from "@/viewmodels/useUploadViewModel";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function makeFile(name = "photo.png", type = "image/png", size = 1024): File {
  const content = new Uint8Array(size);
  return new File([content], name, { type });
}

// Mock global fetch
const mockFetch = vi.fn();

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe("useUploadsViewModel", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
    // Mock global fetch for R2 PUT
    vi.stubGlobal("fetch", mockFetch);
    // Mock crypto.randomUUID
    vi.stubGlobal("crypto", {
      ...globalThis.crypto,
      randomUUID: () => "mock-uuid-1234",
    });
    // Default: empty uploads from server
    mockFetchUploads.mockResolvedValue({ success: true, data: [] });
    localStorage.removeItem("autoConvertPng");
    localStorage.removeItem("jpegQuality");
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("skips fetch and uses initialUploads when provided", () => {
    const prefetched = [makeUpload({ id: 10 }), makeUpload({ id: 20 })];

    const { result } = renderHook(() => useUploadsViewModel(prefetched));

    // Loading should be false immediately
    expect(result.current.loading).toBe(false);
    expect(result.current.uploads).toEqual(prefetched);
    // Server action should NOT be called
    expect(mockFetchUploads).not.toHaveBeenCalled();
  });

  it("returns loading=true initially, then loads data", async () => {
    const uploads = [makeUpload({ id: 1 }), makeUpload({ id: 2 })];
    mockFetchUploads.mockResolvedValue({ success: true, data: uploads });

    const { result } = renderHook(() => useUploadsViewModel());

    expect(result.current.loading).toBe(true);
    expect(result.current.uploads).toEqual([]);

    await act(async () => {});

    expect(result.current.loading).toBe(false);
    expect(result.current.uploads).toEqual(uploads);
    expect(result.current.uploadingFiles).toEqual([]);
    expect(result.current.isDragOver).toBe(false);
  });

  it("setIsDragOver toggles drag state", async () => {
    const { result } = renderHook(() => useUploadsViewModel());
    await act(async () => {});

    act(() => {
      result.current.setIsDragOver(true);
    });
    expect(result.current.isDragOver).toBe(true);

    act(() => {
      result.current.setIsDragOver(false);
    });
    expect(result.current.isDragOver).toBe(false);
  });

  describe("handleFiles — full upload flow", () => {
    it("validates, gets presigned URL, PUTs to R2, records in DB on success", async () => {
      const upload = makeUpload({ id: 42 });
      mockGetPresignedUploadUrl.mockResolvedValue({
        success: true,
        data: {
          uploadUrl: "https://r2.example.com/presigned",
          publicUrl: "https://s.zhe.to/20260212/uuid.png",
          key: "20260212/uuid.png",
        },
      });
      mockFetch.mockResolvedValue({ ok: true });
      mockRecordUpload.mockResolvedValue({ success: true, data: upload });

      const { result } = renderHook(() => useUploadsViewModel());
      await act(async () => {});

      await act(async () => {
        result.current.handleFiles([makeFile()]);
        // Let all promises resolve
        await vi.runAllTimersAsync();
      });

      // Presigned URL was requested
      expect(mockGetPresignedUploadUrl).toHaveBeenCalledWith({
        fileName: "photo.png",
        fileType: "image/png",
        fileSize: 1024,
      });

      // File was PUT to R2
      expect(mockFetch).toHaveBeenCalledWith(
        "https://r2.example.com/presigned",
        expect.objectContaining({
          method: "PUT",
          headers: { "Content-Type": "image/png" },
        }),
      );

      // Upload was recorded in DB
      expect(mockRecordUpload).toHaveBeenCalledWith({
        key: "20260212/uuid.png",
        fileName: "photo.png",
        fileType: "image/png",
        fileSize: 1024,
        publicUrl: "https://s.zhe.to/20260212/uuid.png",
      });

      // Upload was added to the list
      expect(result.current.uploads).toEqual([upload]);
    });

    it("accepts any file type (no whitelist restriction)", async () => {
      const upload = makeUpload({ id: 99 });
      mockGetPresignedUploadUrl.mockResolvedValue({
        success: true,
        data: {
          uploadUrl: "https://r2.example.com/presigned",
          publicUrl: "https://s.zhe.to/20260212/uuid.exe",
          key: "20260212/uuid.exe",
        },
      });
      mockFetch.mockResolvedValue({ ok: true });
      mockRecordUpload.mockResolvedValue({ success: true, data: upload });

      const { result } = renderHook(() => useUploadsViewModel());
      await act(async () => {});

      await act(async () => {
        result.current.handleFiles([makeFile("app.exe", "application/x-msdownload", 100)]);
        await vi.runAllTimersAsync();
      });

      // Should call presigned URL (type is accepted)
      expect(mockGetPresignedUploadUrl).toHaveBeenCalled();
    });

    it("shows error when file size exceeds limit", async () => {
      const { result } = renderHook(() => useUploadsViewModel());
      await act(async () => {});

      await act(async () => {
        // 11MB file
        result.current.handleFiles([makeFile("huge.png", "image/png", 11 * 1024 * 1024)]);
        await vi.runAllTimersAsync();
      });

      expect(mockGetPresignedUploadUrl).not.toHaveBeenCalled();
    });

    it("shows error when presigned URL request fails", async () => {
      mockGetPresignedUploadUrl.mockResolvedValue({
        success: false,
        error: "R2 error",
      });

      const { result } = renderHook(() => useUploadsViewModel());
      await act(async () => {});

      await act(async () => {
        result.current.handleFiles([makeFile()]);
        await vi.runAllTimersAsync();
      });

      expect(mockFetch).not.toHaveBeenCalled();
      expect(mockRecordUpload).not.toHaveBeenCalled();
      expect(result.current.uploads).toEqual([]);
    });

    it("shows error when R2 PUT fails", async () => {
      mockGetPresignedUploadUrl.mockResolvedValue({
        success: true,
        data: {
          uploadUrl: "https://r2.example.com/presigned",
          publicUrl: "https://s.zhe.to/20260212/uuid.png",
          key: "20260212/uuid.png",
        },
      });
      mockFetch.mockResolvedValue({ ok: false, status: 500 });

      const { result } = renderHook(() => useUploadsViewModel());
      await act(async () => {});

      await act(async () => {
        result.current.handleFiles([makeFile()]);
        await vi.runAllTimersAsync();
      });

      expect(mockRecordUpload).not.toHaveBeenCalled();
      expect(result.current.uploads).toEqual([]);
    });

    it("shows error when fetch throws (network error)", async () => {
      mockGetPresignedUploadUrl.mockResolvedValue({
        success: true,
        data: {
          uploadUrl: "https://r2.example.com/presigned",
          publicUrl: "https://s.zhe.to/20260212/uuid.png",
          key: "20260212/uuid.png",
        },
      });
      mockFetch.mockRejectedValue(new Error("Network error"));

      const { result } = renderHook(() => useUploadsViewModel());
      await act(async () => {});

      await act(async () => {
        result.current.handleFiles([makeFile()]);
        await vi.runAllTimersAsync();
      });

      expect(mockRecordUpload).not.toHaveBeenCalled();
      expect(result.current.uploads).toEqual([]);
    });

    it("shows error when recordUpload fails", async () => {
      mockGetPresignedUploadUrl.mockResolvedValue({
        success: true,
        data: {
          uploadUrl: "https://r2.example.com/presigned",
          publicUrl: "https://s.zhe.to/20260212/uuid.png",
          key: "20260212/uuid.png",
        },
      });
      mockFetch.mockResolvedValue({ ok: true });
      mockRecordUpload.mockResolvedValue({
        success: false,
        error: "DB write failed",
      });

      const { result } = renderHook(() => useUploadsViewModel());
      await act(async () => {});

      await act(async () => {
        result.current.handleFiles([makeFile()]);
        await vi.runAllTimersAsync();
      });

      // Upload should NOT be added to the list
      expect(result.current.uploads).toEqual([]);
    });
  });

  describe("handleDelete", () => {
    it("removes a video's cascaded poster while preserving unrelated uploads", async () => {
      const video = makeUpload({ id: 1, fileType: "video/mp4" });
      const poster = makeUpload({ id: 2, fileType: "image/jpeg" });
      const unrelated = makeUpload({ id: 3 });
      mockDeleteUploadAction.mockResolvedValue({ success: true });
      mockFetchUploads.mockResolvedValue({ success: true, data: [unrelated] });
      const { result } = renderHook(() => useUploadsViewModel([video, poster, unrelated]));

      await act(async () => {
        expect(await result.current.handleDelete(video.id)).toBe(true);
        expect(await result.current.handleDelete(poster.id)).toBe(true);
      });

      expect(result.current.uploads).toEqual([unrelated]);
      expect(mockDeleteUploadAction).toHaveBeenCalledTimes(1);
    });

    it("removes upload from list on success", async () => {
      const uploads = [makeUpload({ id: 1 }), makeUpload({ id: 2 })];
      mockFetchUploads.mockResolvedValue({ success: true, data: uploads });
      mockDeleteUploadAction.mockResolvedValue({ success: true });

      const { result } = renderHook(() => useUploadsViewModel());
      await act(async () => {});

      let success: boolean = false;
      await act(async () => {
        success = await result.current.handleDelete(1);
      });

      expect(success).toBe(true);
      expect(result.current.uploads).toHaveLength(1);
      expect(unwrap(result.current.uploads[0]).id).toBe(2);
    });

    it("returns false and keeps upload on failure", async () => {
      const uploads = [makeUpload({ id: 1 })];
      mockFetchUploads.mockResolvedValue({ success: true, data: uploads });
      mockDeleteUploadAction.mockResolvedValue({ success: false });

      const { result } = renderHook(() => useUploadsViewModel());
      await act(async () => {});

      let success: boolean = true;
      await act(async () => {
        success = await result.current.handleDelete(1);
      });

      expect(success).toBe(false);
      expect(result.current.uploads).toHaveLength(1);
    });
  });

  describe("refreshUploads", () => {
    it("replaces uploads with fresh server data", async () => {
      const initial = [makeUpload({ id: 1 })];
      mockFetchUploads.mockResolvedValue({ success: true, data: initial });

      const { result } = renderHook(() => useUploadsViewModel());
      await act(async () => {});

      const freshUploads = [makeUpload({ id: 2 }), makeUpload({ id: 3 })];
      mockFetchUploads.mockResolvedValue({ success: true, data: freshUploads });

      await act(async () => {
        await result.current.refreshUploads();
      });

      expect(result.current.uploads).toEqual(freshUploads);
    });

    it("keeps existing uploads if refresh fails", async () => {
      const initial = [makeUpload({ id: 1 })];
      mockFetchUploads.mockResolvedValue({ success: true, data: initial });

      const { result } = renderHook(() => useUploadsViewModel());
      await act(async () => {});

      mockFetchUploads.mockResolvedValue({ success: false });

      await act(async () => {
        await result.current.refreshUploads();
      });

      expect(result.current.uploads).toEqual(initial);
    });
  });

  describe("dismissUploadingFile", () => {
    it("removes a file from the uploading list", async () => {
      // Set up a failed upload so there's an item in uploadingFiles
      // Use a file exceeding the size limit (11MB) to trigger a validation error
      const { result } = renderHook(() => useUploadsViewModel());
      await act(async () => {});

      await act(async () => {
        result.current.handleFiles([
          makeFile("huge.bin", "application/octet-stream", 11 * 1024 * 1024),
        ]);
        await vi.runAllTimersAsync();
      });

      expect(result.current.uploadingFiles).toHaveLength(1);
      const tempId = unwrap(result.current.uploadingFiles[0]).id;

      act(() => {
        result.current.dismissUploadingFile(tempId);
      });

      expect(result.current.uploadingFiles).toHaveLength(0);
    });
  });

  describe("autoConvertPng", () => {
    it("defaults to false when localStorage has no value", async () => {
      const { result } = renderHook(() => useUploadsViewModel());
      await act(async () => {});

      expect(result.current.autoConvertPng).toBe(false);
    });

    it("reads initial value from localStorage", async () => {
      localStorage.setItem("autoConvertPng", "true");

      const { result } = renderHook(() => useUploadsViewModel());
      await act(async () => {});

      expect(result.current.autoConvertPng).toBe(true);
    });

    it("reads false from localStorage", async () => {
      localStorage.setItem("autoConvertPng", "false");

      const { result } = renderHook(() => useUploadsViewModel());
      await act(async () => {});

      expect(result.current.autoConvertPng).toBe(false);
    });

    it("persists true to localStorage when toggled on", async () => {
      const { result } = renderHook(() => useUploadsViewModel());
      await act(async () => {});

      act(() => {
        result.current.setAutoConvertPng(true);
      });

      expect(localStorage.getItem("autoConvertPng")).toBe("true");
      expect(result.current.autoConvertPng).toBe(true);
    });

    it("persists false to localStorage when toggled off", async () => {
      localStorage.setItem("autoConvertPng", "true");

      const { result } = renderHook(() => useUploadsViewModel());
      await act(async () => {});

      act(() => {
        result.current.setAutoConvertPng(false);
      });

      expect(localStorage.getItem("autoConvertPng")).toBe("false");
      expect(result.current.autoConvertPng).toBe(false);
    });

    it("can be toggled on and off", async () => {
      const { result } = renderHook(() => useUploadsViewModel());
      await act(async () => {});

      act(() => {
        result.current.setAutoConvertPng(true);
      });
      expect(result.current.autoConvertPng).toBe(true);

      act(() => {
        result.current.setAutoConvertPng(false);
      });
      expect(result.current.autoConvertPng).toBe(false);
    });

    it("converts PNG to JPEG before upload when enabled", async () => {
      const convertedFile = makeFile("photo.jpg", "image/jpeg", 800);
      vi.mocked(convertPngToJpeg).mockResolvedValue(convertedFile);

      const upload = makeUpload({ id: 50 });
      mockGetPresignedUploadUrl.mockResolvedValue({
        success: true,
        data: {
          uploadUrl: "https://r2.example.com/presigned",
          publicUrl: "https://s.zhe.to/20260212/uuid.jpg",
          key: "20260212/uuid.jpg",
        },
      });
      mockFetch.mockResolvedValue({ ok: true });
      mockRecordUpload.mockResolvedValue({ success: true, data: upload });

      const { result } = renderHook(() => useUploadsViewModel());
      await act(async () => {});

      act(() => {
        result.current.setAutoConvertPng(true);
      });

      await act(async () => {
        result.current.handleFiles([makeFile("photo.png", "image/png", 1024)]);
        await vi.runAllTimersAsync();
      });

      // Should have called convertPngToJpeg
      expect(convertPngToJpeg).toHaveBeenCalled();

      // Presigned URL should use the converted file's metadata
      expect(mockGetPresignedUploadUrl).toHaveBeenCalledWith({
        fileName: "photo.jpg",
        fileType: "image/jpeg",
        fileSize: 800,
      });

      // PUT should use converted file type
      expect(mockFetch).toHaveBeenCalledWith(
        "https://r2.example.com/presigned",
        expect.objectContaining({
          headers: { "Content-Type": "image/jpeg" },
        }),
      );
    });

    it("does not convert PNG when autoConvertPng is false", async () => {
      const upload = makeUpload({ id: 51 });
      mockGetPresignedUploadUrl.mockResolvedValue({
        success: true,
        data: {
          uploadUrl: "https://r2.example.com/presigned",
          publicUrl: "https://s.zhe.to/20260212/uuid.png",
          key: "20260212/uuid.png",
        },
      });
      mockFetch.mockResolvedValue({ ok: true });
      mockRecordUpload.mockResolvedValue({ success: true, data: upload });

      const { result } = renderHook(() => useUploadsViewModel());
      await act(async () => {});

      await act(async () => {
        result.current.handleFiles([makeFile("photo.png", "image/png", 1024)]);
        await vi.runAllTimersAsync();
      });

      expect(convertPngToJpeg).not.toHaveBeenCalled();
      expect(mockGetPresignedUploadUrl).toHaveBeenCalledWith({
        fileName: "photo.png",
        fileType: "image/png",
        fileSize: 1024,
      });
    });

    it("does not convert non-PNG files even when enabled", async () => {
      const upload = makeUpload({ id: 52 });
      mockGetPresignedUploadUrl.mockResolvedValue({
        success: true,
        data: {
          uploadUrl: "https://r2.example.com/presigned",
          publicUrl: "https://s.zhe.to/20260212/uuid.jpg",
          key: "20260212/uuid.jpg",
        },
      });
      mockFetch.mockResolvedValue({ ok: true });
      mockRecordUpload.mockResolvedValue({ success: true, data: upload });

      const { result } = renderHook(() => useUploadsViewModel());
      await act(async () => {});

      act(() => {
        result.current.setAutoConvertPng(true);
      });

      await act(async () => {
        result.current.handleFiles([makeFile("photo.jpg", "image/jpeg", 1024)]);
        await vi.runAllTimersAsync();
      });

      expect(convertPngToJpeg).not.toHaveBeenCalled();
    });

    it("falls back to original file when conversion fails", async () => {
      vi.mocked(convertPngToJpeg).mockRejectedValue(new Error("Canvas error"));

      const upload = makeUpload({ id: 53 });
      mockGetPresignedUploadUrl.mockResolvedValue({
        success: true,
        data: {
          uploadUrl: "https://r2.example.com/presigned",
          publicUrl: "https://s.zhe.to/20260212/uuid.png",
          key: "20260212/uuid.png",
        },
      });
      mockFetch.mockResolvedValue({ ok: true });
      mockRecordUpload.mockResolvedValue({ success: true, data: upload });

      const { result } = renderHook(() => useUploadsViewModel());
      await act(async () => {});

      act(() => {
        result.current.setAutoConvertPng(true);
      });

      await act(async () => {
        result.current.handleFiles([makeFile("photo.png", "image/png", 1024)]);
        await vi.runAllTimersAsync();
      });

      // Should fall back to original PNG
      expect(mockGetPresignedUploadUrl).toHaveBeenCalledWith({
        fileName: "photo.png",
        fileType: "image/png",
        fileSize: 1024,
      });
    });
  });

  describe("jpegQuality", () => {
    it("defaults to DEFAULT_JPEG_QUALITY when localStorage has no value", async () => {
      const { result } = renderHook(() => useUploadsViewModel());
      await act(async () => {});

      expect(result.current.jpegQuality).toBe(DEFAULT_JPEG_QUALITY);
    });

    it("reads initial value from localStorage", async () => {
      localStorage.setItem("jpegQuality", "75");

      const { result } = renderHook(() => useUploadsViewModel());
      await act(async () => {});

      expect(result.current.jpegQuality).toBe(75);
    });

    it("ignores invalid localStorage value and falls back to default", async () => {
      localStorage.setItem("jpegQuality", "abc");

      const { result } = renderHook(() => useUploadsViewModel());
      await act(async () => {});

      expect(result.current.jpegQuality).toBe(DEFAULT_JPEG_QUALITY);
    });

    it("persists value to localStorage when set", async () => {
      const { result } = renderHook(() => useUploadsViewModel());
      await act(async () => {});

      act(() => {
        result.current.setJpegQuality(75);
      });

      expect(localStorage.getItem("jpegQuality")).toBe("75");
      expect(result.current.jpegQuality).toBe(75);
    });

    it("passes quality to convertPngToJpeg when uploading", async () => {
      const convertedFile = makeFile("photo.jpg", "image/jpeg", 800);
      vi.mocked(convertPngToJpeg).mockResolvedValue(convertedFile);

      const upload = makeUpload({ id: 60 });
      mockGetPresignedUploadUrl.mockResolvedValue({
        success: true,
        data: {
          uploadUrl: "https://r2.example.com/presigned",
          publicUrl: "https://s.zhe.to/20260212/uuid.jpg",
          key: "20260212/uuid.jpg",
        },
      });
      mockFetch.mockResolvedValue({ ok: true });
      mockRecordUpload.mockResolvedValue({ success: true, data: upload });

      const { result } = renderHook(() => useUploadsViewModel());
      await act(async () => {});

      act(() => {
        result.current.setAutoConvertPng(true);
        result.current.setJpegQuality(75);
      });

      await act(async () => {
        result.current.handleFiles([makeFile("photo.png", "image/png", 1024)]);
        await vi.runAllTimersAsync();
      });

      // Should pass normalized quality (75 / 100 = 0.75)
      expect(convertPngToJpeg).toHaveBeenCalledWith(expect.any(File), 0.75);
    });

    it("uses default quality when jpegQuality not changed", async () => {
      const convertedFile = makeFile("photo.jpg", "image/jpeg", 800);
      vi.mocked(convertPngToJpeg).mockResolvedValue(convertedFile);

      const upload = makeUpload({ id: 61 });
      mockGetPresignedUploadUrl.mockResolvedValue({
        success: true,
        data: {
          uploadUrl: "https://r2.example.com/presigned",
          publicUrl: "https://s.zhe.to/20260212/uuid.jpg",
          key: "20260212/uuid.jpg",
        },
      });
      mockFetch.mockResolvedValue({ ok: true });
      mockRecordUpload.mockResolvedValue({ success: true, data: upload });

      const { result } = renderHook(() => useUploadsViewModel());
      await act(async () => {});

      act(() => {
        result.current.setAutoConvertPng(true);
      });

      await act(async () => {
        result.current.handleFiles([makeFile("photo.png", "image/png", 1024)]);
        await vi.runAllTimersAsync();
      });

      // Should pass normalized default quality (90 / 100 = 0.9)
      expect(convertPngToJpeg).toHaveBeenCalledWith(expect.any(File), 0.9);
    });
  });
});

// ---------------------------------------------------------------------------
// useUploadItemViewModel
// ---------------------------------------------------------------------------

describe("useUploadItemViewModel", () => {
  const mockOnDelete = vi.fn<(id: number) => Promise<boolean>>();
  const upload = makeUpload({ id: 42, publicUrl: "https://s.zhe.to/20260212/test.png" });

  beforeEach(() => {
    vi.useFakeTimers();
    mockOnDelete.mockClear();
    mockCopyToClipboard.mockReset();
    vi.stubGlobal("alert", vi.fn());
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("returns correct initial state", () => {
    const { result } = renderHook(() => useUploadItemViewModel(upload, mockOnDelete));

    expect(result.current.copied).toBe(false);
    expect(result.current.isDeleting).toBe(false);
  });

  it("handleCopy copies publicUrl and sets copied=true, then false after 2s", async () => {
    mockCopyToClipboard.mockResolvedValue(true);

    const { result } = renderHook(() => useUploadItemViewModel(upload, mockOnDelete));

    await act(async () => {
      await result.current.handleCopy();
    });

    expect(mockCopyToClipboard).toHaveBeenCalledWith("https://s.zhe.to/20260212/test.png");
    expect(result.current.copied).toBe(true);

    act(() => {
      vi.advanceTimersByTime(2000);
    });

    expect(result.current.copied).toBe(false);
  });

  it("handleCopy does not set copied when copyToClipboard fails", async () => {
    mockCopyToClipboard.mockResolvedValue(false);

    const { result } = renderHook(() => useUploadItemViewModel(upload, mockOnDelete));

    await act(async () => {
      await result.current.handleCopy();
    });

    expect(result.current.copied).toBe(false);
  });

  it("handleDelete calls onDelete and resets isDeleting on success", async () => {
    mockOnDelete.mockResolvedValue(true);

    const { result } = renderHook(() => useUploadItemViewModel(upload, mockOnDelete));

    await act(async () => {
      await result.current.handleDelete();
    });

    expect(mockOnDelete).toHaveBeenCalledWith(42);
    expect(result.current.isDeleting).toBe(false);
  });

  it("handleDelete shows alert on failure", async () => {
    mockOnDelete.mockResolvedValue(false);

    const { result } = renderHook(() => useUploadItemViewModel(upload, mockOnDelete));

    await act(async () => {
      await result.current.handleDelete();
    });

    expect(globalThis.alert).toHaveBeenCalledWith("删除失败，请重试");
    expect(result.current.isDeleting).toBe(false);
  });
});
