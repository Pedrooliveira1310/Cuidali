import { defineConfig, devices } from "@playwright/test";
const iphone = process.env.E2E_IPHONE === "1";
export default defineConfig({
  testDir: "./tests",
  workers: 1,
  timeout: 60000,
  reporter: "list",
  use: {
    ...(iphone ? devices["iPhone 13"] : { viewport: { width: 390, height: 844 } }),
    baseURL: process.env.E2E_WEB_URL || "http://localhost:8081",
    serviceWorkers: "block",
    screenshot: "only-on-failure",
    trace: "retain-on-failure",
    launchOptions: iphone ? undefined : {
      executablePath: process.env.CHROMIUM_PATH || undefined,
      args: ["--no-sandbox"],
    },
  },
});
