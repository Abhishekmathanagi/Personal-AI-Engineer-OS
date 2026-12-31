import { defineConfig, devices } from "@playwright/test";

const APP_PORT = 3100;
const API_PORT = 8100;
export const SUPABASE_PORT = 54399;
const OPENAI_PORT = 54398;

const SUPABASE_URL = `http://localhost:${SUPABASE_PORT}`;

/** Runs the real frontend, backend and database. Only Supabase and OpenAI are replaced by stand-ins. */
export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: true,
  workers: 4,
  timeout: 20_000,
  use: {
    ...devices["Desktop Chrome"],
    channel: "chrome", // uses the installed Google Chrome, so there is no browser to download
    baseURL: `http://localhost:${APP_PORT}`,
    timezoneId: "Asia/Kolkata",
    screenshot: "only-on-failure",
  },
  webServer: [
    {
      command: "node tests/e2e/fake-supabase.mjs",
      port: SUPABASE_PORT,
      env: { PORT: String(SUPABASE_PORT) },
    },
    {
      command: "node tests/e2e/fake-openai.mjs",
      port: OPENAI_PORT,
      env: { PORT: String(OPENAI_PORT) },
    },
    {
      // Starts from empty tables every time. This database is only used by these tests.
      command: `.venv/bin/alembic downgrade base && .venv/bin/alembic upgrade head && .venv/bin/uvicorn app.main:app --port ${API_PORT}`,
      cwd: "../backend",
      url: `http://localhost:${API_PORT}/api/health`,
      env: {
        DATABASE_URL: "postgresql+psycopg://career_os:career_os_dev@localhost:5433/career_os_e2e",
        SUPABASE_URL,
        CORS_ORIGINS: `http://localhost:${APP_PORT}`,
        OPENAI_API_KEY: "e2e",
        OPENAI_BASE_URL: `http://localhost:${OPENAI_PORT}/v1`,
        OPENAI_MAX_RETRIES: "0",
      },
    },
    {
      command: `npm run build && npm run start -- --port ${APP_PORT}`,
      port: APP_PORT,
      timeout: 120_000,
      env: {
        NEXT_PUBLIC_SUPABASE_URL: SUPABASE_URL,
        NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "e2e",
        NEXT_PUBLIC_API_URL: `http://localhost:${API_PORT}`,
      },
    },
  ],
});
