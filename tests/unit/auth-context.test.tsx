import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import {
  act,
  cleanup,
  renderHook,
  waitFor,
} from "@testing-library/react";

import type { User } from "firebase/auth";

const mocks = vi.hoisted(() => ({
  getFirebaseAuth: vi.fn(),
  onIdTokenChanged: vi.fn(),
  unsubscribe: vi.fn(),
}));

vi.mock("../../src/lib/firebase/client", () => ({
  getFirebaseAuth: mocks.getFirebaseAuth,
}));

vi.mock("firebase/auth", () => ({
  onIdTokenChanged: mocks.onIdTokenChanged,
}));

import {
  AuthProvider,
  useAuth,
} from "../../src/context/auth-context";

describe("Authentication context", () => {
  beforeEach(() => {
    vi.resetAllMocks();

    mocks.getFirebaseAuth.mockReturnValue({});
    mocks.onIdTokenChanged.mockReturnValue(
      mocks.unsubscribe,
    );
  });

  afterEach(() => {
    cleanup();
  });

  it("starts in a loading state", () => {
    const { result } = renderHook(
      () => useAuth(),
      { wrapper: AuthProvider },
    );

    expect(result.current).toEqual({
      user: null,
      loading: true,
      error: null,
    });
  });

  it("rejects consumers outside AuthProvider", () => {
    expect(() => renderHook(() => useAuth()))
      .toThrow("useAuth must be used within AuthProvider");
  });

  it("handles authenticated customers", async () => {
    const { result } = renderHook(
      () => useAuth(),
      { wrapper: AuthProvider },
    );

    await waitFor(() => {
      expect(mocks.onIdTokenChanged)
        .toHaveBeenCalledTimes(1);
    });

    const user = {
      uid: "customer-test",
      emailVerified: true,
    } as User;

    act(() => {
      mocks.onIdTokenChanged.mock.calls[0][1](user);
    });

    expect(result.current.user).toEqual(user);
    expect(result.current.loading).toBe(false);
    expect(result.current.error).toBeNull();
  });

  it("handles signed-out customers", async () => {
    const { result } = renderHook(
      () => useAuth(),
      { wrapper: AuthProvider },
    );

    await waitFor(() => {
      expect(mocks.onIdTokenChanged)
        .toHaveBeenCalledTimes(1);
    });

    act(() => {
      mocks.onIdTokenChanged.mock.calls[0][1](null);
    });

    expect(result.current).toEqual({
      user: null,
      loading: false,
      error: null,
    });
  });

  it("handles authentication listener errors", async () => {
    const { result } = renderHook(
      () => useAuth(),
      { wrapper: AuthProvider },
    );

    await waitFor(() => {
      expect(mocks.onIdTokenChanged)
        .toHaveBeenCalledTimes(1);
    });

    act(() => {
      mocks.onIdTokenChanged.mock.calls[0][2](
        new Error("Authentication failed"),
      );
    });

    expect(result.current).toEqual({
      user: null,
      loading: false,
      error: "Authentication unavailable",
    });
  });

  it("handles missing Firebase configuration", async () => {
    mocks.getFirebaseAuth.mockImplementation(() => {
      throw new Error("Missing configuration");
    });

    const { result } = renderHook(
      () => useAuth(),
      { wrapper: AuthProvider },
    );

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(result.current.user).toBeNull();
    expect(result.current.error).toBe(
      "Authentication configuration unavailable",
    );
  });

  it("unsubscribes when the provider unmounts", async () => {
    const { unmount } = renderHook(
      () => useAuth(),
      { wrapper: AuthProvider },
    );

    await waitFor(() => {
      expect(mocks.onIdTokenChanged)
        .toHaveBeenCalledTimes(1);
    });

    unmount();

    expect(mocks.unsubscribe)
      .toHaveBeenCalledTimes(1);
  });
});
