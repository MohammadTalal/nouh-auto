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
        // Google comes from the local stand-in, never from Google (all made up)
        GOOGLE_API_BASE_URL: "http://127.0.0.1:3199",
        GOOGLE_OAUTH_CLIENT_ID: "test-client",
        GOOGLE_OAUTH_CLIENT_SECRET: "test-secret",
        GOOGLE_TOKEN_KEY: Buffer.alloc(32, 7).toString("base64"),
        CRON_SECRET: "test-cron-secret-0123456789abcdefghij",
      },
      reuseExistingServer: !process.env.CI,
      timeout: 240_000,
    },
  ],
});
