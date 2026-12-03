import { test, expect } from "@playwright/test";

const viewports = [
  { name: "small-mobile", width: 320, height: 568 },
  { name: "mobile", width: 390, height: 844 },
  { name: "landscape", width: 844, height: 390 },
  { name: "tablet", width: 768, height: 1024 },
  { name: "desktop", width: 1440, height: 900 },
];

const routes = [
  "/",
  "/shop",
  "/account?mode=login",
  "/account?mode=register",
  "/cart",
];

for (const viewport of viewports) {
  test.describe(viewport.name, () => {
    test.use({
      viewport: {
        width: viewport.width,
        height: viewport.height,
      },
    });

    for (const route of routes) {
      test(`responsive layout: ${route}`, async ({ page }) => {
        const response = await page.goto(route);

        expect(response?.ok()).toBe(true);

        await expect(
          page.getByRole("link", {
            name: "Login",
            exact: true,
          }),
        ).toBeVisible();

        await expect(
          page.getByRole("link", {
            name: "Register",
            exact: true,
          }),
        ).toBeVisible();

        await page.evaluate(async () => {
          await document.fonts.ready;
        });

        const layout = await page.evaluate(() => ({
          viewport: document.documentElement.clientWidth,
          content: document.documentElement.scrollWidth,
        }));

        expect(
          layout.content,
          `Horizontal overflow on ${route}`,
        ).toBeLessThanOrEqual(layout.viewport + 1);

        const login = page.getByRole("link", {
          name: "Login",
          exact: true,
        });

        await expect(login).toBeInViewport();

        const bounds = await login.boundingBox();

        expect(bounds).not.toBeNull();

        if (bounds) {
          expect(bounds.height).toBeGreaterThanOrEqual(24);
        }
      });
    }
  });
}
