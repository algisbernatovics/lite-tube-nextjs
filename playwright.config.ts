import { defineConfig, devices } from '@playwright/test';

const APP_PORT = 3100;
const FIXTURE_PORT = 4010;
const FIXTURE_ORIGIN = `http://127.0.0.1:${FIXTURE_PORT}`;

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: `http://localhost:${APP_PORT}`,
    trace: 'on-first-retry',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
  webServer: [
    {
      command: 'node e2e/fixture-server.mjs',
      url: `${FIXTURE_ORIGIN}/health`,
      reuseExistingServer: !process.env.CI,
    },
    {
      command: `npm run dev -- --port ${APP_PORT}`,
      url: `http://localhost:${APP_PORT}`,
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
      env: {
        YOUTUBE_API_KEY: 'test-key',
        YOUTUBE_API_BASE_URL: `${FIXTURE_ORIGIN}/youtube/v3`,
        YOUTUBE_WEB_ORIGIN: FIXTURE_ORIGIN,
      },
    },
  ],
});
