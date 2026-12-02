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
    // first, so it is up before the app starts
    {
      command: "node tests/e2e/google-stub.mjs",
      url: "http://127.0.0.1:3199/health",
      reuseExistingServer: !process.env.CI,
    },
    {
      command: `pnpm build && pnpm start --port ${PORT}`,
      port: PORT,
      env: {
        // no real emails from tests: leads are saved and the reason is stored on them
        RESEND_API_KEY: "",
        // Google reviews come from the local stand-in, never from Google
        GOOGLE_PLACES_API_KEY: "test-key",
        GOOGLE_PLACES_BASE_URL: "http://127.0.0.1:3199",
      },
      reuseExistingServer: !process.env.CI,
      timeout: 240_000,
    },
  ],
});
