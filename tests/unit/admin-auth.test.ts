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
  requireAdmin,
} from "../../src/lib/security/admin-auth";

import {
  requireCustomer,
} from "../../src/lib/security/customer-auth";

function request(token?: string) {
  return new Request(
    "http://localhost/api/admin/products",
    {
      headers: token
        ? { Authorization: token }
        : {},
    },
  );
}

describe("Administrator authorization", () => {
  beforeEach(() => {
    vi.resetAllMocks();

    mocks.verifyIdToken.mockResolvedValue({
      uid: "admin-test",
      email_verified: true,
      admin: true,
    });
  });

  it("accepts verified administrators", async () => {
    await expect(
      requireAdmin(request("Bearer valid-token")),
    ).resolves.toEqual({
      uid: "admin-test",
    });
  });

  it("checks token revocation", async () => {
    await requireAdmin(request("Bearer valid-token"));

    expect(mocks.verifyIdToken)
      .toHaveBeenCalledWith("valid-token", true);
  });

  it("rejects anonymous requests", async () => {
    await expect(
      requireAdmin(request()),
    ).rejects.toMatchObject({ status: 401 });

    expect(mocks.verifyIdToken)
      .not.toHaveBeenCalled();
  });

  it("rejects invalid authentication schemes", async () => {
    await expect(
      requireAdmin(request("Basic abc")),
    ).rejects.toMatchObject({ status: 401 });
  });

  it("rejects invalid or revoked tokens", async () => {
    mocks.verifyIdToken.mockRejectedValue(
      new Error("Invalid token"),
    );

    await expect(
      requireAdmin(request("Bearer invalid-token")),
    ).rejects.toMatchObject({ status: 401 });
  });

  it.each([
    undefined,
    null,
    false,
    "true",
    1,
    {},
    [],
  ])("rejects invalid admin claim %j", async claim => {
    mocks.verifyIdToken.mockResolvedValue({
      uid: "customer-test",
      email_verified: true,
      admin: claim,
    });

    await expect(
      requireAdmin(request("Bearer customer-token")),
    ).rejects.toMatchObject({ status: 403 });
  });

  it("rejects unverified administrators", async () => {
    mocks.verifyIdToken.mockResolvedValue({
      uid: "admin-test",
      email_verified: false,
      admin: true,
    });

    await expect(
      requireAdmin(request("Bearer admin-token")),
    ).rejects.toMatchObject({ status: 403 });
  });

  it("rejects oversized tokens", async () => {
    await expect(
      requireAdmin(
        request("Bearer " + "a".repeat(8193)),
      ),
    ).rejects.toMatchObject({ status: 401 });
  });

  it("does not trust client role headers", async () => {
    mocks.verifyIdToken.mockResolvedValue({
      uid: "customer-test",
      email_verified: true,
    });

    const forgedRequest = new Request(
      "http://localhost/api/admin/products",
      {
        headers: {
          Authorization: "Bearer customer-token",
          "X-Admin": "true",
          "X-Role": "admin",
        },
      },
    );

    await expect(
      requireAdmin(forgedRequest),
    ).rejects.toMatchObject({ status: 403 });
  });

  it("preserves the existing customer contract", async () => {
    await expect(
      requireCustomer(request("Bearer valid-token")),
    ).resolves.toEqual({
      uid: "admin-test",
    });
  });
});
