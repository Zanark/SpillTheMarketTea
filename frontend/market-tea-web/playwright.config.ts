import { defineConfig, devices } from "@playwright/test";
import { resolve } from "node:path";

const prefix = process.env.NEXT_PUBLIC_BASE_PATH || "";
const reviewOrigin = process.env.MARKET_TEA_TEST_ORIGIN;
export default defineConfig({
  testDir: "./tests/browser",
  fullyParallel: false,
  workers: 1,
  retries: 0,
  use: {
    ...devices["Desktop Chrome"], channel: process.env.CI ? undefined : "msedge",
    baseURL: `${reviewOrigin || "http://127.0.0.1:4173"}${prefix}/`,
    viewport: { width: 1440, height: 1000 },
    trace: "retain-on-failure",
  },
  webServer: reviewOrigin ? undefined : {
    command: `node "${resolve(__dirname, "..", "..", "tools", "serve-static.mjs")}"`,
    url: `http://127.0.0.1:4173${prefix}/`,
    reuseExistingServer: false,
    timeout: 20_000,
  },
});
