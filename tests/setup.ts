// loads local settings for tests that talk to local Supabase
try {
  process.loadEnvFile(".env.local");
} catch {
  // no file: unit tests still run, RLS tests fail with a clear message
}
