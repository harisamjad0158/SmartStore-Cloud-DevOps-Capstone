import {
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

const mocks = vi.hoisted(() => ({
  auth: {
    currentUser: null as null | {
      getIdToken: () => Promise<string>;
    },
  },
  createUser: vi.fn(),
  signIn: vi.fn(),
  signOut: vi.fn(),
  reset: vi.fn(),
  verify: vi.fn(),
  updateProfile: vi.fn(),
}));

vi.mock("../../src/lib/firebase/client", () => ({
  getFirebaseAuth: () => mocks.auth,
}));

vi.mock("firebase/auth", () => ({
  createUserWithEmailAndPassword: mocks.createUser,
  signInWithEmailAndPassword: mocks.signIn,
  signOut: mocks.signOut,
  sendPasswordResetEmail: mocks.reset,
  sendEmailVerification: mocks.verify,
  updateProfile: mocks.updateProfile,
}));

import {
  registerCustomer,
  loginCustomer,
  logoutCustomer,
  resetCustomerPassword,
  getCustomerToken,
} from "../../src/services/auth";

const user = {
  uid: "customer-001",
  email: "customer@example.com",
};

beforeEach(() => {
  vi.resetAllMocks();

  mocks.auth.currentUser = null;

  mocks.createUser.mockResolvedValue({ user });
  mocks.signIn.mockResolvedValue({ user });
  mocks.updateProfile.mockResolvedValue(undefined);
  mocks.verify.mockResolvedValue(undefined);
  mocks.signOut.mockResolvedValue(undefined);
  mocks.reset.mockResolvedValue(undefined);
});

describe("Customer registration", () => {
  it("creates a customer account", async () => {
    const result = await registerCustomer(
      "Test Customer",
      "customer@example.com",
      "TestPassword123!",
    );

    expect(result).toEqual(user);

    expect(mocks.createUser).toHaveBeenCalledWith(
      mocks.auth,
      "customer@example.com",
      "TestPassword123!",
    );
  });

  it("trims customer name and email", async () => {
    await registerCustomer(
      "  Test Customer  ",
      " customer@example.com ",
      "TestPassword123!",
    );

    expect(mocks.updateProfile).toHaveBeenCalledWith(
      user,
      { displayName: "Test Customer" },
    );

    expect(mocks.createUser).toHaveBeenCalledWith(
      mocks.auth,
      "customer@example.com",
      "TestPassword123!",
    );
  });

  it("requests email verification", async () => {
    await registerCustomer(
      "Test Customer",
      "customer@example.com",
      "TestPassword123!",
    );

    expect(mocks.verify).toHaveBeenCalledWith(user);
  });

  it("rejects empty names", async () => {
    await expect(
      registerCustomer(
        "   ",
        "customer@example.com",
        "TestPassword123!",
      ),
    ).rejects.toThrow("Invalid customer name");

    expect(mocks.createUser).not.toHaveBeenCalled();
  });

  it("rejects excessively long names", async () => {
    await expect(
      registerCustomer(
        "a".repeat(101),
        "customer@example.com",
        "TestPassword123!",
      ),
    ).rejects.toThrow("Invalid customer name");
  });

  it("rejects short passwords", async () => {
    await expect(
      registerCustomer(
        "Customer",
        "customer@example.com",
        "123",
      ),
    ).rejects.toThrow(
      "Password must contain at least 8 characters",
    );

    expect(mocks.createUser).not.toHaveBeenCalled();
  });

  it("propagates registration errors", async () => {
    mocks.createUser.mockRejectedValueOnce(
      new Error("auth/email-already-in-use"),
    );

    await expect(
      registerCustomer(
        "Customer",
        "customer@example.com",
        "TestPassword123!",
      ),
    ).rejects.toThrow("auth/email-already-in-use");

    expect(mocks.updateProfile).not.toHaveBeenCalled();
    expect(mocks.verify).not.toHaveBeenCalled();
  });
});

describe("Customer login and logout", () => {
  it("returns the authenticated customer", async () => {
    await expect(
      loginCustomer(
        "customer@example.com",
        "TestPassword123!",
      ),
    ).resolves.toEqual(user);
  });

  it("trims the login email", async () => {
    await loginCustomer(
      " customer@example.com ",
      "TestPassword123!",
    );

    expect(mocks.signIn).toHaveBeenCalledWith(
      mocks.auth,
      "customer@example.com",
      "TestPassword123!",
    );
  });

  it("propagates invalid credential errors", async () => {
    mocks.signIn.mockRejectedValueOnce(
      new Error("auth/invalid-credential"),
    );

    await expect(
      loginCustomer(
        "customer@example.com",
        "incorrect-password",
      ),
    ).rejects.toThrow("auth/invalid-credential");
  });

  it("signs out the current customer", async () => {
    await logoutCustomer();

    expect(mocks.signOut).toHaveBeenCalledWith(
      mocks.auth,
    );
  });
});

describe("Password recovery", () => {
  it("requests a password reset email", async () => {
    await resetCustomerPassword(
      " customer@example.com ",
    );

    expect(mocks.reset).toHaveBeenCalledWith(
      mocks.auth,
      "customer@example.com",
    );
  });

  it("propagates password reset errors", async () => {
    mocks.reset.mockRejectedValueOnce(
      new Error("auth/invalid-email"),
    );

    await expect(
      resetCustomerPassword("invalid-email"),
    ).rejects.toThrow("auth/invalid-email");
  });
});

describe("Customer ID tokens", () => {
  it("rejects unauthenticated customers", async () => {
    await expect(
      getCustomerToken(),
    ).rejects.toThrow("Authentication required");
  });

  it("returns the authenticated customer token", async () => {
    mocks.auth.currentUser = {
      getIdToken: vi.fn().mockResolvedValue(
        "test-id-token",
      ),
    };

    await expect(
      getCustomerToken(),
    ).resolves.toBe("test-id-token");
  });
});
