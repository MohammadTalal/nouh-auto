import { defineConfig, devices } from "@playwright/test";

try {
  process.loadEnvFile(".env.local");
} catch {
  // the tests fail with a clear message when the file is missing
}

const PORT = 3100;

// browser tests run on a phone-sized screen against a production build
export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: false,
  workers: 1,
  timeout: 60_000,
  reporter: "list",
  use: {
    baseURL: `http://dealer1.localhost:${PORT}`,
    trace: "retain-on-failure",
  },
  projects: [{ name: "phone", use: { ...devices["Pixel 7"] } }],
  webServer: [
    {
      command: `pnpm build && pnpm start --port ${PORT}`,
      port: PORT,
      env: {
        // no real emails from tests: leads are saved and the reason is stored on them
        RESEND_API_KEY: "",
      },
      reuseExistingServer: !process.env.CI,
      timeout: 240_000,
    },
  ],
});
