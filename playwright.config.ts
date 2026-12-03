import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 45000,

  expect: {
    timeout: 15000,
  },

  reporter: [
    ["list"],
    ["json", {
      outputFile: "/tmp/smartstore-e2e-results.json",
    }],
  ],

  outputDir: "/tmp/smartstore-e2e-artifacts",

  use: {
    baseURL:
      process.env.SMARTSTORE_BASE_URL ||
      "http://127.0.0.1:8085",

    browserName: "chromium",
    headless: true,
    screenshot: "only-on-failure",
    trace: "retain-on-failure",
    video: "off",
  },
});
