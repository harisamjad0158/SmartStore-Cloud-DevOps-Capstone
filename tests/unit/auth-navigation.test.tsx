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
  render,
  screen,
  waitFor,
  fireEvent,
} from "@testing-library/react";

import userEvent from "@testing-library/user-event";
import type { User } from "firebase/auth";

const mocks = vi.hoisted(() => ({
  useAuth: vi.fn(),
  logoutCustomer: vi.fn(),
}));

vi.mock("../../src/context/auth-context", () => ({
  useAuth: mocks.useAuth,
}));

vi.mock("../../src/services/auth", () => ({
  logoutCustomer: mocks.logoutCustomer,
}));

import {
  AuthNavigation,
} from "../../src/components/auth/auth-navigation";

const customer = {
  uid: "test-customer",
  displayName: "Test Customer",
  email: "customer@example.com",
  emailVerified: true,
} as User;

function authenticate(overrides: Partial<User> = {}) {
  mocks.useAuth.mockReturnValue({
    user: { ...customer, ...overrides },
    loading: false,
    error: null,
  });
}

async function openAccountMenu() {
  const interaction = userEvent.setup();

  await interaction.click(
    screen.getByRole("button", {
      name: /my account/i,
    }),
  );

  return interaction;
}

describe("Authentication navigation", () => {
  beforeEach(() => {
    vi.resetAllMocks();

    mocks.useAuth.mockReturnValue({
      user: null,
      loading: false,
      error: null,
    });

    mocks.logoutCustomer.mockResolvedValue(undefined);
  });

  afterEach(cleanup);

  it("displays the Login link for anonymous customers", () => {
    render(<AuthNavigation />);

    expect(
      screen.getByRole("link", { name: "Login" }),
    ).toHaveAttribute("href", "/account?mode=login");
  });

  it("displays the Register link", () => {
    render(<AuthNavigation />);

    expect(
      screen.getByRole("link", { name: "Register" }),
    ).toHaveAttribute("href", "/account?mode=register");
  });

  it("hides authenticated controls from anonymous customers", () => {
    render(<AuthNavigation />);

    expect(
      screen.queryByRole("button", { name: /my account/i }),
    ).not.toBeInTheDocument();

    expect(
      screen.queryByRole("button", { name: "Logout" }),
    ).not.toBeInTheDocument();
  });

  it("displays the authentication loading state", () => {
    mocks.useAuth.mockReturnValue({
      user: null,
      loading: true,
      error: null,
    });

    render(<AuthNavigation />);

    expect(screen.getByRole("status"))
      .toHaveTextContent("Loading account");
  });

  it("hides login controls while authentication loads", () => {
    mocks.useAuth.mockReturnValue({
      user: null,
      loading: true,
      error: null,
    });

    render(<AuthNavigation />);

    expect(
      screen.queryByRole("link", { name: "Login" }),
    ).not.toBeInTheDocument();
  });

  it("handles authentication configuration errors", () => {
    mocks.useAuth.mockReturnValue({
      user: null,
      loading: false,
      error: "Authentication unavailable",
    });

    render(<AuthNavigation />);

    expect(
      screen.getByRole("link", {
        name: "Account unavailable",
      }),
    ).toHaveAttribute("href", "/account");
  });

  it("displays the authenticated customer name", () => {
    authenticate();
    render(<AuthNavigation />);

    expect(
      screen.getByRole("button", {
        name: /test customer.*my account/i,
      }),
    ).toBeInTheDocument();
  });

  it("uses a fallback when the customer name is missing", () => {
    authenticate({ displayName: null });
    render(<AuthNavigation />);

    expect(
      screen.getByRole("button", {
        name: /customer.*my account/i,
      }),
    ).toBeInTheDocument();
  });

  it("hides Login and Register after authentication", () => {
    authenticate();
    render(<AuthNavigation />);

    expect(
      screen.queryByRole("link", { name: "Login" }),
    ).not.toBeInTheDocument();

    expect(
      screen.queryByRole("link", { name: "Register" }),
    ).not.toBeInTheDocument();
  });

  it("updates navigation when authentication state changes", () => {
    const { rerender } = render(<AuthNavigation />);

    authenticate();
    rerender(<AuthNavigation />);

    expect(
      screen.getByRole("button", { name: /my account/i }),
    ).toBeInTheDocument();
  });

  it("starts with the account dropdown closed", () => {
    authenticate();
    render(<AuthNavigation />);

    expect(
      screen.getByRole("button", { name: /my account/i }),
    ).toHaveAttribute("aria-expanded", "false");
  });

  it("opens the account dropdown", async () => {
    authenticate();
    render(<AuthNavigation />);

    await openAccountMenu();

    expect(
      screen.getByRole("button", { name: /my account/i }),
    ).toHaveAttribute("aria-expanded", "true");
  });

  it("displays the customer email", async () => {
    authenticate();
    render(<AuthNavigation />);

    await openAccountMenu();

    expect(
      screen.getByText("customer@example.com"),
    ).toBeInTheDocument();
  });

  it("displays verified email status", async () => {
    authenticate();
    render(<AuthNavigation />);

    await openAccountMenu();

    expect(
      screen.getByText("Email verified"),
    ).toBeInTheDocument();
  });

  it("displays pending email verification", async () => {
    authenticate({ emailVerified: false });
    render(<AuthNavigation />);

    await openAccountMenu();

    expect(
      screen.getByText("Email verification pending"),
    ).toBeInTheDocument();
  });
});

describe("Account dropdown and logout", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    authenticate();
    mocks.logoutCustomer.mockResolvedValue(undefined);
  });

  afterEach(cleanup);

  it("provides the correct profile link", async () => {
    render(<AuthNavigation />);
    await openAccountMenu();

    expect(
      screen.getByRole("link", { name: "My Profile" }),
    ).toHaveAttribute("href", "/account");
  });

  it("provides the correct orders link", async () => {
    render(<AuthNavigation />);
    await openAccountMenu();

    expect(
      screen.getByRole("link", { name: "My Orders" }),
    ).toHaveAttribute("href", "/orders");
  });

  it("provides the correct account settings link", async () => {
    render(<AuthNavigation />);
    await openAccountMenu();

    expect(
      screen.getByRole("link", { name: "Account Settings" }),
    ).toHaveAttribute("href", "/account#account-settings");
  });

  it("closes when the account trigger is clicked again", async () => {
    render(<AuthNavigation />);
    const interaction = await openAccountMenu();

    await interaction.click(
      screen.getByRole("button", {
        name: /my account/i,
      }),
    );

    expect(
      screen.queryByRole("button", { name: "Logout" }),
    ).not.toBeInTheDocument();
  });

  it("closes when clicking outside", async () => {
    render(
      <>
        <AuthNavigation />
        <button type="button">Outside</button>
      </>,
    );

    const interaction = await openAccountMenu();

    await interaction.click(
      screen.getByRole("button", { name: "Outside" }),
    );

    expect(
      screen.queryByRole("button", { name: "Logout" }),
    ).not.toBeInTheDocument();
  });

  it("closes with Escape and restores keyboard focus", async () => {
    render(<AuthNavigation />);

    const interaction = await openAccountMenu();

    screen.getByRole("button", {
      name: "Logout",
    }).focus();

    await interaction.keyboard("{Escape}");

    expect(
      screen.getByRole("button", {
        name: /my account/i,
      }),
    ).toHaveFocus();

    expect(
      screen.queryByRole("button", { name: "Logout" }),
    ).not.toBeInTheDocument();
  });

  it("executes logout successfully", async () => {
    render(<AuthNavigation />);

    const interaction = await openAccountMenu();

    await interaction.click(
      screen.getByRole("button", { name: "Logout" }),
    );

    await waitFor(() => {
      expect(mocks.logoutCustomer)
        .toHaveBeenCalledTimes(1);

      expect(
        screen.queryByRole("button", { name: "Logout" }),
      ).not.toBeInTheDocument();
    });
  });

  it("handles logout failure without exposing internal errors", async () => {
    mocks.logoutCustomer.mockRejectedValue(
      new Error("Internal authentication failure"),
    );

    render(<AuthNavigation />);

    const interaction = await openAccountMenu();

    await interaction.click(
      screen.getByRole("button", { name: "Logout" }),
    );

    expect(
      await screen.findByRole("alert"),
    ).toHaveTextContent(
      "Unable to log out. Please try again.",
    );

    expect(
      screen.queryByText("Internal authentication failure"),
    ).not.toBeInTheDocument();
  });

  it("prevents duplicate logout requests", async () => {
    let finish!: () => void;

    mocks.logoutCustomer.mockReturnValue(
      new Promise<void>(resolve => {
        finish = resolve;
      }),
    );

    render(<AuthNavigation />);
    await openAccountMenu();

    const button = screen.getByRole("button", {
      name: "Logout",
    });

    fireEvent.click(button);

    expect(
      screen.getByRole("button", {
        name: "Logging out...",
      }),
    ).toBeDisabled();

    fireEvent.click(button);

    expect(mocks.logoutCustomer)
      .toHaveBeenCalledTimes(1);

    await act(async () => {
      finish();
    });
  });

  it("restores anonymous navigation after logout", async () => {
    const { rerender } = render(<AuthNavigation />);

    const interaction = await openAccountMenu();

    await interaction.click(
      screen.getByRole("button", { name: "Logout" }),
    );

    mocks.useAuth.mockReturnValue({
      user: null,
      loading: false,
      error: null,
    });

    rerender(<AuthNavigation />);

    expect(
      screen.getByRole("link", { name: "Login" }),
    ).toBeInTheDocument();

    expect(
      screen.getByRole("link", { name: "Register" }),
    ).toBeInTheDocument();
  });
});
