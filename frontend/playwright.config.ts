import { defineConfig, devices } from "@playwright/test";

const PORT = 3100;

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: true,
  workers: 4,
  timeout: 20_000,
  use: {
    ...devices["Desktop Chrome"],
    channel: "chrome", // uses the installed Google Chrome, so there is no browser to download
    baseURL: `http://localhost:${PORT}`,
    screenshot: "only-on-failure",
  },
  // Tests the production build. Run `npm run build` first.
  webServer: {
    command: `npm run start -- --port ${PORT}`,
    port: PORT,
    reuseExistingServer: false,
  },
});
