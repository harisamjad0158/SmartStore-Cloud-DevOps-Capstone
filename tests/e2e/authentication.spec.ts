import { test, expect } from "@playwright/test";

test.describe("Authentication browser navigation", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");

    await expect(
      page.getByRole("link", {
        name: "Login",
        exact: true,
      }),
    ).toBeVisible();
  });

  test("anonymous customer navigation", async ({ page }) => {
    await expect(
      page.getByRole("link", {
        name: "Register",
        exact: true,
      }),
    ).toBeVisible();

    await expect(
      page.getByRole("button", {
        name: "Logout",
        exact: true,
      }),
    ).toHaveCount(0);
  });

  test("login navigation", async ({ page }) => {
    await page.getByRole("link", {
      name: "Login",
      exact: true,
    }).click();

    await expect(page).toHaveURL(
      /\/account\?mode=login/,
    );

    await expect(
      page.getByRole("heading", {
        name: "Welcome back",
      }),
    ).toBeVisible();
  });

  test("registration navigation", async ({ page }) => {
    await page.getByRole("link", {
      name: "Register",
      exact: true,
    }).click();

    await expect(page).toHaveURL(
      /\/account\?mode=register/,
    );

    await expect(
      page.getByLabel("Full name"),
    ).toBeVisible();

    await expect(
      page.locator("form").getByRole("button", {
        name: "Create account",
        exact: true,
      }),
    ).toBeVisible();
  });

  test("password recovery form", async ({ page }) => {
    await page.goto("/account?mode=reset");

    await expect(
      page.getByLabel("Email address"),
    ).toBeVisible();

    await expect(
      page.getByRole("button", {
        name: "Send reset email",
      }),
    ).toBeVisible();
  });

  test("invalid account mode fallback", async ({ page }) => {
    await page.goto("/account?mode=invalid");

    await expect(
      page.getByRole("heading", {
        name: "Welcome back",
      }),
    ).toBeVisible();
  });

  test("password visibility controls", async ({ page }) => {
    await page.goto("/account?mode=login");

    const password = page.getByLabel("Password", {
      exact: true,
    });

    await expect(password).toHaveAttribute(
      "type", "password",
    );

    await page.getByRole("button", {
      name: "Show password",
    }).click();

    await expect(password).toHaveAttribute(
      "type", "text",
    );

    await page.getByRole("button", {
      name: "Hide password",
    }).click();

    await expect(password).toHaveAttribute(
      "type", "password",
    );
  });

  test("required login fields prevent empty submission",
    async ({ page }) => {
      await page.goto("/account?mode=login");

      const email = page.getByLabel("Email address", {
        exact: true,
      });

      const password = page.getByLabel("Password", {
        exact: true,
      });

      await expect(email).toBeVisible();
      await expect(password).toBeVisible();

      const form = page.locator("form").filter({
        has: password,
      });

      await expect(form).toHaveCount(1);

      await expect(email).toHaveAttribute("required", "");
      await expect(password).toHaveAttribute("required", "");

      await expect(email).toHaveValue("");
      await expect(password).toHaveValue("");

      expect(await form.evaluate(element =>
        (element as HTMLFormElement).checkValidity()
      )).toBe(false);

      expect(await email.evaluate(element =>
        (element as HTMLInputElement).validity.valueMissing
      )).toBe(true);

      expect(await password.evaluate(element =>
        (element as HTMLInputElement).validity.valueMissing
      )).toBe(true);

      await email.fill("invalid-email");

      expect(await email.evaluate(element =>
        (element as HTMLInputElement).validity.typeMismatch
      )).toBe(true);

      await email.fill("customer@example.com");
      await password.fill("TestPassword123!");

      expect(await form.evaluate(element =>
        (element as HTMLFormElement).checkValidity()
      )).toBe(true);
    },
  );

  test("login and registration mode switching",
    async ({ page }) => {
      await page.goto("/account?mode=login");

      await page.getByRole("button", {
        name: "Create account",
        exact: true,
      }).click();

      await expect(
        page.getByLabel("Full name"),
      ).toBeVisible();

      await page.getByRole("button", {
        name: "Sign in",
        exact: true,
      }).click();

      await expect(
        page.getByRole("heading", {
          name: "Welcome back",
        }),
      ).toBeVisible();
    },
  );
});
