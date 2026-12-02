import {
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

const mocks = vi.hoisted(() => ({
  verifyIdToken: vi.fn(),
  getApp: vi.fn(),
  getAdminFirestore: vi.fn(),
}));

vi.mock("firebase-admin/app", () => ({
  getApp: mocks.getApp,
}));

vi.mock("firebase-admin/auth", () => ({
  getAuth: () => ({
    verifyIdToken: mocks.verifyIdToken,
  }),
}));

vi.mock("../../src/lib/firebase/admin", () => ({
  getAdminFirestore: mocks.getAdminFirestore,
}));

import {
  requireCustomer,
} from "../../src/lib/security/customer-auth";

function request(authorization?: string) {
  return new Request("http://localhost/api/orders", {
    headers: authorization
      ? { Authorization: authorization }
      : {},
  });
}

describe("Customer authentication", () => {
  beforeEach(() => {
    vi.resetAllMocks();

    mocks.verifyIdToken.mockResolvedValue({
      uid: "customer-a",
      email_verified: true,
    });
  });

  it("rejects missing authorization", async () => {
    await expect(requireCustomer(request()))
      .rejects.toMatchObject({ status: 401 });
  });

  it("rejects invalid authentication schemes", async () => {
    await expect(requireCustomer(request("Basic abc")))
      .rejects.toMatchObject({ status: 401 });
  });

  it("rejects missing bearer tokens", async () => {
    await expect(requireCustomer(request("Bearer")))
      .rejects.toMatchObject({ status: 401 });
  });

  it("rejects malformed bearer tokens", async () => {
    await expect(requireCustomer(
      request("Bearer token extra"),
    )).rejects.toMatchObject({ status: 401 });
  });

  it("rejects oversized tokens", async () => {
    await expect(requireCustomer(
      request("Bearer " + "a".repeat(8193)),
    )).rejects.toMatchObject({ status: 401 });
  });

  it("accepts verified customers", async () => {
    await expect(requireCustomer(
      request("Bearer valid-token"),
    )).resolves.toEqual({
      uid: "customer-a",
    });
  });

  it("checks token revocation", async () => {
    await requireCustomer(request("Bearer valid-token"));

    expect(mocks.verifyIdToken)
      .toHaveBeenCalledWith("valid-token", true);
  });

  it("rejects unverified customers", async () => {
    mocks.verifyIdToken.mockResolvedValue({
      uid: "customer-a",
      email_verified: false,
    });

    await expect(requireCustomer(
      request("Bearer valid-token"),
    )).rejects.toMatchObject({ status: 403 });
  });

  it("rejects missing email verification claims", async () => {
    mocks.verifyIdToken.mockResolvedValue({
      uid: "customer-a",
    });

    await expect(requireCustomer(
      request("Bearer valid-token"),
    )).rejects.toMatchObject({ status: 403 });
  });

  it.each([
    "expired-token",
    "revoked-token",
    "invalid-token",
    "disabled-user",
  ])("rejects %s", async token => {
    mocks.verifyIdToken.mockRejectedValue(
      new Error("Authentication failed"),
    );

    await expect(requireCustomer(
      request(`Bearer ${token}`),
    )).rejects.toMatchObject({ status: 401 });
  });

  it("does not verify missing tokens", async () => {
    await expect(requireCustomer(request()))
      .rejects.toThrow();

    expect(mocks.verifyIdToken)
      .not.toHaveBeenCalled();
  });

  it("returns only required customer information", async () => {
    mocks.verifyIdToken.mockResolvedValue({
      uid: "customer-a",
      email_verified: true,
      email: "customer@example.com",
      name: "Test Customer",
    });

    await expect(requireCustomer(
      request("Bearer valid-token"),
    )).resolves.toEqual({
      uid: "customer-a",
    });
  });
});
