// @vitest-environment happy-dom

import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "bun:test";

const authMock = vi.fn();
const signInMock = vi.fn();
const redirectMock = vi.fn((..._args: unknown[]) => {
  throw new Error("NEXT_REDIRECT");
});
const localIdentityEnabledMock = vi.fn();

vi.mock("@/auth", () => ({
  auth: () => authMock(),
  signIn: (...args: unknown[]) => signInMock(...args),
}));

vi.mock("next/headers", () => ({
  headers: async () => new Headers(),
}));

vi.mock("next/navigation", () => ({
  redirect: (...args: unknown[]) => redirectMock(...args),
}));

vi.mock("@/lib/local-identity", () => ({
  localIdentityEnabled: () => localIdentityEnabledMock(),
}));

vi.mock("@/components/environment-control", () => ({
  EnvironmentControl: () => null,
}));

vi.mock("@nocoo/basalt", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@nocoo/basalt")>();
  return {
    ...actual,
    ThemeToggle: () => null,
  };
});

import Home from "@/app/page";

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("Home login badge page", () => {
  it("redirects authenticated users to dashboard overview", async () => {
    authMock.mockResolvedValue({ user: { id: "u1" } });
    await expect(Home()).rejects.toThrow("NEXT_REDIRECT");
    expect(redirectMock).toHaveBeenCalledWith("/dashboard/overview");
  });

  it("renders Basalt LoginScreen and LoginBadge with deterministic badgeId", async () => {
    authMock.mockResolvedValue(null);
    localIdentityEnabledMock.mockReturnValue(false);

    const element = await Home();
    const { container } = render(element);

    expect(container.querySelector('[data-slot="login-screen"]')).toBeTruthy();
    expect(container.querySelector('[data-slot="login-badge"]')).toBeTruthy();
    expect(screen.getByText("zhe.")).toBeTruthy();
    expect(screen.getByText("Visitor")).toBeTruthy();
    expect(screen.getByText(/^ID \d{4}-\d{4}$/)).toBeTruthy();
    expect(screen.getByText("就是这")).toBeTruthy();
    expect(screen.getByText("登录以管理您的短链接")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Continue with Google" })).toBeTruthy();
    expect(screen.getByText("Google OAuth")).toBeTruthy();
    expect(screen.queryByText("点击登录即表示您同意服务条款")).toBeNull();
    expect(container.querySelector('[data-slot="login-screen-footer"]')).toBeNull();
  });

  it("renders Local sign in label when local identity is enabled", async () => {
    authMock.mockResolvedValue(null);
    localIdentityEnabledMock.mockReturnValue(true);

    const element = await Home();
    render(element);

    expect(screen.getByRole("button", { name: "Local sign in" })).toBeTruthy();
    expect(screen.getByText("Local Fixture")).toBeTruthy();
  });
});
