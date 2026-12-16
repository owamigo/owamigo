import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "e2e",
  workers: 1,
  timeout: 90000,
  use: {
    baseURL: process.env.QA_ORIGIN || "http://127.0.0.1:3417",
    channel: process.env.CI ? "chromium" : "chrome",
    reducedMotion: "reduce",
  },
  webServer: process.env.CI
    ? {
        command: "npm start -- -p 3417",
        url: "http://127.0.0.1:3417",
        timeout: 120000,
      }
    : undefined,
});
