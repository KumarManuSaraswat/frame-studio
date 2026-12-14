import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./tests",
  testMatch: "**/*.spec.ts",
  use: { baseURL: "http://localhost:3140", channel: process.env.BROWSER_CHANNEL || "chrome" },
  webServer: {
    command: "npm run dev -- -p 3140",
    url: "http://localhost:3140",
    reuseExistingServer: true,
    timeout: 120000
  },
});
