// @vitest-environment happy-dom

import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "bun:test";

// ---------------------------------------------------------------------------
// Mocks
// ---------------------------------------------------------------------------

const mockGetWebhookToken = vi.fn();
const mockCreateWebhookToken = vi.fn();
const mockRevokeWebhookToken = vi.fn();
const mockUpdateWebhookRateLimit = vi.fn();
const mockMigrateFromWebhookAction = vi.fn();

const mockToastSuccess = vi.fn();
const mockToastError = vi.fn();
vi.mock("@nocoo/basalt/components/toast", () => ({
  toast: {
    success: (...args: unknown[]) => mockToastSuccess(...args),
    danger: (...args: unknown[]) => mockToastError(...args),
  },
}));

vi.mock("@/actions/webhook", () => ({
  getWebhookToken: (...args: unknown[]) => mockGetWebhookToken(...args),
  createWebhookToken: (...args: unknown[]) => mockCreateWebhookToken(...args),
  revokeWebhookToken: (...args: unknown[]) => mockRevokeWebhookToken(...args),
  updateWebhookRateLimit: (...args: unknown[]) => mockUpdateWebhookRateLimit(...args),
}));

vi.mock("@/actions/api-keys", () => ({
  migrateFromWebhookAction: (...args: unknown[]) => mockMigrateFromWebhookAction(...args),
}));

// Import after mocks
import { useWebhookViewModel } from "@/viewmodels/useWebhookViewModel";
import { unwrap } from "../test-utils";

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe("useWebhookViewModel", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetWebhookToken.mockResolvedValue({ success: true, data: null });
  });

  // ====================================================================
  // SSR prefetch (initialData)
  // ====================================================================

  it("skips fetch and uses initialData when provided", () => {
    const prefetched = {
      token: "prefetched-token",
      createdAt: "2026-01-15T00:00:00.000Z",
      rateLimit: 8,
    };

    const { result } = renderHook(() => useWebhookViewModel(prefetched));

    // Loading should be false immediately
    expect(result.current.isLoading).toBe(false);
    expect(result.current.token).toBe("prefetched-token");
    expect(result.current.createdAt).toBe("2026-01-15T00:00:00.000Z");
    expect(result.current.rateLimit).toBe(8);
    expect(result.current.webhookUrl).toBe(
      "http://localhost:3000/api/link/create/prefetched-token",
    );
    expect(result.current.tmpUploadUrl).toBe(
      "http://localhost:3000/api/tmp/upload/prefetched-token",
    );
    // Server action should NOT be called
    expect(mockGetWebhookToken).not.toHaveBeenCalled();
  });

  it("uses default rateLimit when initialData omits it", () => {
    const prefetched = {
      token: "prefetched-token",
      createdAt: "2026-01-15T00:00:00.000Z",
    };

    const { result } = renderHook(() => useWebhookViewModel(prefetched));

    expect(result.current.rateLimit).toBe(5);
    expect(mockGetWebhookToken).not.toHaveBeenCalled();
  });

  // ====================================================================
  // Initial state & loading
  // ====================================================================

  it("returns initial state with loading true", () => {
    // Never resolve — so we catch the initial state
    mockGetWebhookToken.mockReturnValue(new Promise(() => {}));

    const { result } = renderHook(() => useWebhookViewModel());

    expect(result.current.token).toBeNull();
    expect(result.current.createdAt).toBeNull();
    expect(result.current.isLoading).toBe(true);
    expect(result.current.isGenerating).toBe(false);
    expect(result.current.isRevoking).toBe(false);
    expect(result.current.webhookUrl).toBeNull();
    expect(result.current.tmpUploadUrl).toBeNull();
  });

  it("loads existing token on mount", async () => {
    mockGetWebhookToken.mockResolvedValue({
      success: true,
      data: { token: "abc-123", createdAt: "2026-01-15T00:00:00.000Z" },
    });

    const { result } = renderHook(() => useWebhookViewModel());

    await waitFor(
      () => {
        expect(result.current.isLoading).toBe(false);
      },
      { interval: 5 },
    );

    expect(result.current.token).toBe("abc-123");
    expect(result.current.createdAt).toBe("2026-01-15T00:00:00.000Z");
    expect(result.current.webhookUrl).toBe("http://localhost:3000/api/link/create/abc-123");
    expect(result.current.tmpUploadUrl).toBe("http://localhost:3000/api/tmp/upload/abc-123");
  });

  it("sets token to null when no token exists", async () => {
    mockGetWebhookToken.mockResolvedValue({ success: true, data: null });

    const { result } = renderHook(() => useWebhookViewModel());

    await waitFor(
      () => {
        expect(result.current.isLoading).toBe(false);
      },
      { interval: 5 },
    );

    expect(result.current.token).toBeNull();
    expect(result.current.webhookUrl).toBeNull();
    expect(result.current.tmpUploadUrl).toBeNull();
  });

  it("handles load failure gracefully", async () => {
    mockGetWebhookToken.mockResolvedValue({ success: false, error: "Unauthorized" });

    const { result } = renderHook(() => useWebhookViewModel());

    await waitFor(
      () => {
        expect(result.current.isLoading).toBe(false);
      },
      { interval: 5 },
    );

    expect(result.current.token).toBeNull();
  });

  // ====================================================================
  // handleGenerate
  // ====================================================================

  it("generates a new token", async () => {
    const { result } = renderHook(() => useWebhookViewModel());

    await waitFor(() => expect(result.current.isLoading).toBe(false), { interval: 5 });

    mockCreateWebhookToken.mockResolvedValue({
      success: true,
      data: { token: "new-token-456", createdAt: "2026-02-01T00:00:00.000Z" },
    });

    await act(async () => {
      await result.current.handleGenerate();
    });

    expect(mockCreateWebhookToken).toHaveBeenCalledOnce();
    expect(result.current.token).toBe("new-token-456");
    expect(result.current.createdAt).toBe("2026-02-01T00:00:00.000Z");
    expect(result.current.webhookUrl).toBe("http://localhost:3000/api/link/create/new-token-456");
    expect(result.current.tmpUploadUrl).toBe("http://localhost:3000/api/tmp/upload/new-token-456");
    expect(result.current.isGenerating).toBe(false);
  });

  it("sets isGenerating while generating", async () => {
    const { result } = renderHook(() => useWebhookViewModel());

    await waitFor(() => expect(result.current.isLoading).toBe(false), { interval: 5 });

    let resolveCreate!: (v: unknown) => void;
    mockCreateWebhookToken.mockReturnValue(
      new Promise((r) => {
        resolveCreate = r;
      }),
    );

    let generatePromise: Promise<void>;
    act(() => {
      generatePromise = result.current.handleGenerate();
    });

    expect(result.current.isGenerating).toBe(true);

    await act(async () => {
      resolveCreate({ success: true, data: { token: "x", createdAt: "2026-01-01" } });
      await unwrap(generatePromise);
    });

    expect(result.current.isGenerating).toBe(false);
  });

  it("handles generate failure gracefully", async () => {
    const { result } = renderHook(() => useWebhookViewModel());

    await waitFor(() => expect(result.current.isLoading).toBe(false), { interval: 5 });

    mockCreateWebhookToken.mockResolvedValue({ success: false, error: "Server error" });

    await act(async () => {
      await result.current.handleGenerate();
    });

    expect(result.current.token).toBeNull();
    expect(result.current.isGenerating).toBe(false);
  });

  // ====================================================================
  // handleRevoke
  // ====================================================================

  it("revokes a token", async () => {
    mockGetWebhookToken.mockResolvedValue({
      success: true,
      data: { token: "existing-token", createdAt: "2026-01-15T00:00:00.000Z" },
    });

    const { result } = renderHook(() => useWebhookViewModel());

    await waitFor(() => expect(result.current.token).toBe("existing-token"), { interval: 5 });

    mockRevokeWebhookToken.mockResolvedValue({ success: true });

    await act(async () => {
      await result.current.handleRevoke();
    });

    expect(mockRevokeWebhookToken).toHaveBeenCalledOnce();
    expect(result.current.token).toBeNull();
    expect(result.current.createdAt).toBeNull();
    expect(result.current.webhookUrl).toBeNull();
    expect(result.current.tmpUploadUrl).toBeNull();
    expect(result.current.isRevoking).toBe(false);
  });

  it("sets isRevoking while revoking", async () => {
    mockGetWebhookToken.mockResolvedValue({
      success: true,
      data: { token: "existing-token", createdAt: "2026-01-15T00:00:00.000Z" },
    });

    const { result } = renderHook(() => useWebhookViewModel());

    await waitFor(() => expect(result.current.token).toBe("existing-token"), { interval: 5 });

    let resolveRevoke!: (v: unknown) => void;
    mockRevokeWebhookToken.mockReturnValue(
      new Promise((r) => {
        resolveRevoke = r;
      }),
    );

    let revokePromise: Promise<void>;
    act(() => {
      revokePromise = result.current.handleRevoke();
    });

    expect(result.current.isRevoking).toBe(true);

    await act(async () => {
      resolveRevoke({ success: true });
      await unwrap(revokePromise);
    });

    expect(result.current.isRevoking).toBe(false);
  });

  it("keeps token if revoke fails", async () => {
    mockGetWebhookToken.mockResolvedValue({
      success: true,
      data: { token: "existing-token", createdAt: "2026-01-15T00:00:00.000Z" },
    });

    const { result } = renderHook(() => useWebhookViewModel());

    await waitFor(() => expect(result.current.token).toBe("existing-token"), { interval: 5 });

    mockRevokeWebhookToken.mockResolvedValue({ success: false, error: "DB error" });

    await act(async () => {
      await result.current.handleRevoke();
    });

    expect(result.current.token).toBe("existing-token");
    expect(result.current.isRevoking).toBe(false);
  });

  // ====================================================================
  // webhookUrl derivation
  // ====================================================================

  it("derives webhookUrl from siteUrl and token", async () => {
    mockGetWebhookToken.mockResolvedValue({
      success: true,
      data: { token: "my-token", createdAt: "2026-01-01" },
    });

    const { result } = renderHook(() => useWebhookViewModel());

    await waitFor(() => expect(result.current.isLoading).toBe(false), { interval: 5 });

    expect(result.current.webhookUrl).toBe("http://localhost:3000/api/link/create/my-token");
    expect(result.current.tmpUploadUrl).toBe("http://localhost:3000/api/tmp/upload/my-token");
  });

  // ====================================================================
  // rateLimit
  // ====================================================================

  it("defaults rateLimit to RATE_LIMIT_DEFAULT_MAX (5)", async () => {
    const { result } = renderHook(() => useWebhookViewModel());

    await waitFor(() => expect(result.current.isLoading).toBe(false), { interval: 5 });

    expect(result.current.rateLimit).toBe(5);
  });

  it("loads rateLimit from existing token data", async () => {
    mockGetWebhookToken.mockResolvedValue({
      success: true,
      data: { token: "abc-123", createdAt: "2026-01-15", rateLimit: 8 },
    });

    const { result } = renderHook(() => useWebhookViewModel());

    await waitFor(() => expect(result.current.isLoading).toBe(false), { interval: 5 });

    expect(result.current.rateLimit).toBe(8);
  });

  it("falls back to default when rateLimit is missing from token data", async () => {
    mockGetWebhookToken.mockResolvedValue({
      success: true,
      data: { token: "abc-123", createdAt: "2026-01-15" },
    });

    const { result } = renderHook(() => useWebhookViewModel());

    await waitFor(() => expect(result.current.isLoading).toBe(false), { interval: 5 });

    expect(result.current.rateLimit).toBe(5);
  });

  it("sets rateLimit from handleGenerate response", async () => {
    const { result } = renderHook(() => useWebhookViewModel());

    await waitFor(() => expect(result.current.isLoading).toBe(false), { interval: 5 });

    mockCreateWebhookToken.mockResolvedValue({
      success: true,
      data: { token: "new-token", createdAt: "2026-02-01", rateLimit: 7 },
    });

    await act(async () => {
      await result.current.handleGenerate();
    });

    expect(result.current.rateLimit).toBe(7);
  });

  it("resets rateLimit to default on revoke", async () => {
    mockGetWebhookToken.mockResolvedValue({
      success: true,
      data: { token: "existing", createdAt: "2026-01-15", rateLimit: 9 },
    });

    const { result } = renderHook(() => useWebhookViewModel());

    await waitFor(() => expect(result.current.rateLimit).toBe(9), { interval: 5 });

    mockRevokeWebhookToken.mockResolvedValue({ success: true });

    await act(async () => {
      await result.current.handleRevoke();
    });

    expect(result.current.rateLimit).toBe(5);
  });

  // ====================================================================
  // handleRateLimitChange
  // ====================================================================

  it("optimistically updates rateLimit and confirms from server", async () => {
    mockGetWebhookToken.mockResolvedValue({
      success: true,
      data: { token: "abc", createdAt: "2026-01-15", rateLimit: 5 },
    });

    const { result } = renderHook(() => useWebhookViewModel());

    await waitFor(() => expect(result.current.isLoading).toBe(false), { interval: 5 });

    mockUpdateWebhookRateLimit.mockResolvedValue({
      success: true,
      data: { rateLimit: 8 },
    });

    await act(async () => {
      await result.current.handleRateLimitChange(8);
    });

    expect(mockUpdateWebhookRateLimit).toHaveBeenCalledWith(8);
    expect(result.current.rateLimit).toBe(8);
  });

  it("keeps optimistic value when server confirms same value", async () => {
    mockGetWebhookToken.mockResolvedValue({
      success: true,
      data: { token: "abc", createdAt: "2026-01-15", rateLimit: 5 },
    });

    const { result } = renderHook(() => useWebhookViewModel());

    await waitFor(() => expect(result.current.isLoading).toBe(false), { interval: 5 });

    mockUpdateWebhookRateLimit.mockResolvedValue({
      success: true,
      data: { rateLimit: 3 },
    });

    await act(async () => {
      await result.current.handleRateLimitChange(3);
    });

    // Server confirmed 3, should stay 3
    expect(result.current.rateLimit).toBe(3);
  });

  it("handles server clamping the rate limit value", async () => {
    mockGetWebhookToken.mockResolvedValue({
      success: true,
      data: { token: "abc", createdAt: "2026-01-15", rateLimit: 5 },
    });

    const { result } = renderHook(() => useWebhookViewModel());

    await waitFor(() => expect(result.current.isLoading).toBe(false), { interval: 5 });

    // Client sends 15 but server clamps to 10
    mockUpdateWebhookRateLimit.mockResolvedValue({
      success: true,
      data: { rateLimit: 10 },
    });

    await act(async () => {
      await result.current.handleRateLimitChange(15);
    });

    // Should use server-clamped value
    expect(result.current.rateLimit).toBe(10);
  });

  it("keeps optimistic value when updateWebhookRateLimit fails", async () => {
    mockGetWebhookToken.mockResolvedValue({
      success: true,
      data: { token: "abc", createdAt: "2026-01-15", rateLimit: 5 },
    });

    const { result } = renderHook(() => useWebhookViewModel());

    await waitFor(() => expect(result.current.isLoading).toBe(false), { interval: 5 });

    mockUpdateWebhookRateLimit.mockResolvedValue({
      success: false,
      error: "DB error",
    });

    await act(async () => {
      await result.current.handleRateLimitChange(7);
    });

    // Optimistic value stays since we don't rollback
    expect(result.current.rateLimit).toBe(7);
  });

  // ====================================================================
  // handleMigrate
  // ====================================================================

  it("migrates to API key successfully", async () => {
    mockGetWebhookToken.mockResolvedValue({
      success: true,
      data: { token: "abc", createdAt: "2026-01-15", rateLimit: 5 },
    });

    const { result } = renderHook(() => useWebhookViewModel());

    await waitFor(() => expect(result.current.isLoading).toBe(false), { interval: 5 });

    mockMigrateFromWebhookAction.mockResolvedValue({
      success: true,
      data: {
        id: "key-123",
        prefix: "zhe_abcdefgh",
        name: "Migrated from Webhook",
        scopes: "links:read,links:write",
        createdAt: "2026-01-15T00:00:00.000Z",
        fullKey: "zhe_abcdefghijklmnopqrstuvwxyz12345",
      },
    });

    await act(async () => {
      await result.current.handleMigrate();
    });

    expect(mockMigrateFromWebhookAction).toHaveBeenCalledOnce();
    expect(result.current.migratedApiKey).toBe("zhe_abcdefghijklmnopqrstuvwxyz12345");
    expect(result.current.isMigrating).toBe(false);
  });

  it("sets isMigrating while migrating", async () => {
    mockGetWebhookToken.mockResolvedValue({
      success: true,
      data: { token: "abc", createdAt: "2026-01-15", rateLimit: 5 },
    });

    const { result } = renderHook(() => useWebhookViewModel());

    await waitFor(() => expect(result.current.isLoading).toBe(false), { interval: 5 });

    let resolveMigrate!: (v: unknown) => void;
    mockMigrateFromWebhookAction.mockReturnValue(
      new Promise((r) => {
        resolveMigrate = r;
      }),
    );

    let migratePromise: Promise<void>;
    act(() => {
      migratePromise = result.current.handleMigrate();
    });

    expect(result.current.isMigrating).toBe(true);

    await act(async () => {
      resolveMigrate({ success: true, data: { fullKey: "zhe_test" } });
      await unwrap(migratePromise);
    });

    expect(result.current.isMigrating).toBe(false);
  });

  it("handles migrate failure gracefully", async () => {
    mockGetWebhookToken.mockResolvedValue({
      success: true,
      data: { token: "abc", createdAt: "2026-01-15", rateLimit: 5 },
    });

    const { result } = renderHook(() => useWebhookViewModel());

    await waitFor(() => expect(result.current.isLoading).toBe(false), { interval: 5 });

    mockMigrateFromWebhookAction.mockResolvedValue({
      success: false,
      error: "Server error",
    });

    await act(async () => {
      await result.current.handleMigrate();
    });

    expect(result.current.migratedApiKey).toBeNull();
    expect(result.current.isMigrating).toBe(false);
  });

  it("handles empty error fallback in all action failure notifications", async () => {
    const { result } = renderHook(() => useWebhookViewModel());
    await waitFor(() => expect(result.current.isLoading).toBe(false), { interval: 5 });

    mockCreateWebhookToken.mockResolvedValueOnce({ success: false, error: "" });
    await act(async () => {
      await result.current.handleGenerate();
    });
    expect(mockToastError).toHaveBeenCalledWith("生成失败");
    expect(result.current.isGenerating).toBe(false);
    expect(result.current.token).toBeNull();

    mockRevokeWebhookToken.mockResolvedValueOnce({ success: false, error: "" });
    await act(async () => {
      await result.current.handleRevoke();
    });
    expect(mockToastError).toHaveBeenCalledWith("撤销失败");
    expect(result.current.isRevoking).toBe(false);

    mockUpdateWebhookRateLimit.mockResolvedValueOnce({ success: false, error: "" });
    await act(async () => {
      await result.current.handleRateLimitChange(10);
    });
    expect(mockToastError).toHaveBeenCalledWith("更新速率限制失败");

    mockMigrateFromWebhookAction.mockResolvedValueOnce({ success: false, error: "" });
    await act(async () => {
      await result.current.handleMigrate();
    });
    expect(mockToastError).toHaveBeenCalledWith("迁移失败");
    expect(result.current.isMigrating).toBe(false);
    expect(result.current.migratedApiKey).toBeNull();
  });

  it("drops late mount-load response when unmounted before fetch completes", async () => {
    let resolveMount: ((v: unknown) => void) | undefined;
    mockGetWebhookToken.mockImplementationOnce(
      () =>
        new Promise((r) => {
          resolveMount = r;
        }),
    );
    const { result, unmount } = renderHook(() => useWebhookViewModel());
    expect(result.current.isLoading).toBe(true);

    unmount();

    await act(async () => {
      resolveMount?.({
        success: true,
        data: { token: "late-token", createdAt: "2026-01-15", rateLimit: 10 },
      });
    });

    expect(result.current.token).toBeNull();
  });
});
