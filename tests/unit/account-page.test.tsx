import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import {
  cleanup,
  render,
  screen,
  waitFor,
} from "@testing-library/react";

import userEvent from "@testing-library/user-event";

const mocks = vi.hoisted(() => ({
  useAuth: vi.fn(),
  useSearchParams: vi.fn(),
  loginCustomer: vi.fn(),
  registerCustomer: vi.fn(),
  logoutCustomer: vi.fn(),
  resetCustomerPassword: vi.fn(),
  sendEmailVerification: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useSearchParams: mocks.useSearchParams,
}));

vi.mock("../../src/context/auth-context", () => ({
  useAuth: mocks.useAuth,
}));

vi.mock("../../src/services/auth", () => ({
  loginCustomer: mocks.loginCustomer,
  registerCustomer: mocks.registerCustomer,
  logoutCustomer: mocks.logoutCustomer,
  resetCustomerPassword: mocks.resetCustomerPassword,
}));

vi.mock("firebase/auth", () => ({
  sendEmailVerification: mocks.sendEmailVerification,
}));

import AccountPage from "../../src/app/account/page";

function setMode(mode: string) {
  mocks.useSearchParams.mockReturnValue(
    new URLSearchParams({ mode }),
  );
}

describe("Customer account page", () => {
  beforeEach(() => {
    vi.resetAllMocks();

    mocks.useAuth.mockReturnValue({
      user: null,
      loading: false,
      error: null,
    });

    setMode("login");

    mocks.loginCustomer.mockResolvedValue({});
    mocks.registerCustomer.mockResolvedValue({});
    mocks.logoutCustomer.mockResolvedValue(undefined);
    mocks.resetCustomerPassword.mockResolvedValue(undefined);
    mocks.sendEmailVerification.mockResolvedValue(undefined);
  });

  afterEach(cleanup);

  it("opens the login form", () => {
    render(<AccountPage />);

    expect(
      screen.getByRole("heading", {
        name: "Welcome back",
      }),
    ).toBeInTheDocument();
  });

  it("opens registration directly from the URL", () => {
    setMode("register");
    render(<AccountPage />);

    expect(
      screen.getByLabelText("Full name"),
    ).toBeInTheDocument();
  });

  it("opens password recovery directly from the URL", () => {
    setMode("reset");
    render(<AccountPage />);

    expect(
      screen.getByRole("button", {
        name: "Send reset email",
      }),
    ).toBeInTheDocument();
  });

  it("falls back to login for invalid URL modes", () => {
    setMode("invalid");
    render(<AccountPage />);

    expect(
      screen.getByRole("heading", {
        name: "Welcome back",
      }),
    ).toBeInTheDocument();
  });

  it("toggles password visibility", async () => {
    render(<AccountPage />);
    const interaction = userEvent.setup();

    const password = screen.getByLabelText("Password");

    expect(password).toHaveAttribute("type", "password");

    await interaction.click(
      screen.getByRole("button", {
        name: "Show password",
      }),
    );

    expect(password).toHaveAttribute("type", "text");

    await interaction.click(
      screen.getByRole("button", {
        name: "Hide password",
      }),
    );

    expect(password).toHaveAttribute("type", "password");
  });

  it("submits customer login credentials", async () => {
    render(<AccountPage />);
    const interaction = userEvent.setup();

    await interaction.type(
      screen.getByLabelText("Email address"),
      "customer@example.com",
    );

    await interaction.type(
      screen.getByLabelText("Password"),
      "TestPassword123!",
    );

    await interaction.click(
      screen.getByRole("button", {
        name: "Sign in securely",
      }),
    );

    await waitFor(() => {
      expect(mocks.loginCustomer).toHaveBeenCalledWith(
        "customer@example.com",
        "TestPassword123!",
      );
    });
  });

  it("handles incorrect login credentials safely", async () => {
    mocks.loginCustomer.mockRejectedValue(
      new Error("auth/invalid-credential"),
    );

    render(<AccountPage />);
    const interaction = userEvent.setup();

    await interaction.type(
      screen.getByLabelText("Email address"),
      "customer@example.com",
    );

    await interaction.type(
      screen.getByLabelText("Password"),
      "WrongPassword",
    );

    await interaction.click(
      screen.getByRole("button", {
        name: "Sign in securely",
      }),
    );

    expect(
      await screen.findByRole("alert"),
    ).toHaveTextContent("Unable to complete the request");
  });

  it("submits password recovery requests", async () => {
    setMode("reset");
    render(<AccountPage />);

    const interaction = userEvent.setup();

    await interaction.type(
      screen.getByLabelText("Email address"),
      "customer@example.com",
    );

    await interaction.click(
      screen.getByRole("button", {
        name: "Send reset email",
      }),
    );

    await waitFor(() => {
      expect(
        mocks.resetCustomerPassword,
      ).toHaveBeenCalledWith("customer@example.com");
    });
  });

  it("displays the authenticated customer profile", () => {
    mocks.useAuth.mockReturnValue({
      user: {
        displayName: "Test Customer",
        email: "customer@example.com",
        emailVerified: true,
      },
      loading: false,
      error: null,
    });

    render(<AccountPage />);

    expect(
      screen.getByText("Email verified"),
    ).toBeInTheDocument();

    expect(
      screen.getByRole("link", { name: "My Orders" }),
    ).toHaveAttribute("href", "/orders");

    expect(
      screen.getByRole("button", { name: "Sign out" }),
    ).toBeInTheDocument();
  });

  it("submits registration details", async () => {
    setMode("register");
    render(<AccountPage />);

    const interaction = userEvent.setup();

    await interaction.type(
      screen.getByLabelText("Full name"),
      "Test Customer",
    );

    await interaction.type(
      screen.getByLabelText("Email address"),
      "customer@example.com",
    );

    await interaction.type(
      screen.getByLabelText("Password"),
      "TestPassword123!",
    );

    await interaction.click(
      screen.getAllByRole("button", {
        name: "Create account",
      }).find(button =>
        button.getAttribute("type") === "submit"
      )!,
    );

    await waitFor(() => {
      expect(mocks.registerCustomer).toHaveBeenCalledWith(
        "Test Customer",
        "customer@example.com",
        "TestPassword123!",
      );
    });
  });
});
