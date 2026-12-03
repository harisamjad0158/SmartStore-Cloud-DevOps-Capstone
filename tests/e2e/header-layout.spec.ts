import { test, expect } from "@playwright/test";

const desktopWidths = [1024, 1280, 1440, 1920];

for (const width of desktopWidths) {
  test(`desktop header alignment at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");

    await expect(
      page.getByRole("link", { name: "Login", exact: true })
    ).toBeVisible();

    const logo = page.locator(".store-header-logo");
    const search = page.getByRole("search");
    const actions = page.locator(".store-header-actions");

    await expect(logo).toBeVisible();
    await expect(search).toBeVisible();
    await expect(actions).toBeVisible();

    const l = await logo.boundingBox();
    const s = await search.boundingBox();
    const a = await actions.boundingBox();

    if (!l || !s || !a) {
      throw new Error("Missing header element bounds");
    }

    expect(s.x).toBeGreaterThanOrEqual(l.x + l.width - 1);
    expect(a.x).toBeGreaterThanOrEqual(s.x + s.width - 1);

    const center = (b: { y: number; height: number }) =>
      b.y + b.height / 2;

    expect(Math.abs(center(l) - center(s))).toBeLessThan(3);
    expect(Math.abs(center(a) - center(s))).toBeLessThan(3);

    expect(s.width).toBeGreaterThanOrEqual(180);
  });
}

for (const width of [320, 390, 768]) {
  test(`mobile header layout at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.goto("/");

    await expect(
      page.getByRole("link", { name: "Login", exact: true })
    ).toBeVisible();

    const logo = await page.locator(".store-header-logo").boundingBox();
    const search = await page.getByRole("search").boundingBox();
    const actions = await page.locator(".store-header-actions").boundingBox();

    if (!logo || !search || !actions) {
      throw new Error("Missing header element bounds");
    }

    expect(search.y).toBeGreaterThanOrEqual(
      Math.max(logo.y + logo.height, actions.y + actions.height) - 1
    );

    const overflow = await page.evaluate(() =>
      document.documentElement.scrollWidth >
      document.documentElement.clientWidth + 1
    );

    expect(overflow).toBe(false);

    await expect(
      page.getByRole("search").getByRole("button", { name: "Search" })
    ).toBeVisible();
  });
}
