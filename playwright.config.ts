import { defineConfig } from '@playwright/test';

const port = parseInt(process.env.PW_DASH_PORT ?? '3399', 10);

export default defineConfig({
  testDir: './tests/e2e',
  testMatch: 'dashboard.ui.spec.ts',
  workers: 1,
  fullyParallel: false,
  timeout: 30_000,
  use: {
    baseURL: `http://127.0.0.1:${port}`,
    trace: 'on-first-retry',
  },
  webServer: {
    command: `PW_DASH_PORT=${port} npx ts-node tests/e2e/dashboard.mock.server.ts`,
    url: `http://127.0.0.1:${port}`,
    timeout: 30_000,
    reuseExistingServer: false,
  },
});
