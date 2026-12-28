import { defineConfig, devices } from '@playwright/test';

// Browser tests run against the build in dist/ (`npm run build` first). The `live` project runs
// e2e/live.spec.ts against the deployed address in LIVE_URL.
const live = process.env['LIVE_URL'];
// A Mac draws with its graphics chip; the test server has none, which `SOFTWARE_3D=1` imitates.
const chip = process.platform === 'darwin' && !process.env['SOFTWARE_3D'];
const chrome = { ...devices['Desktop Chrome'], ...(chip ? { channel: 'chromium', launchOptions: { args: ['--use-angle=metal', '--enable-gpu'] } } : {}) };

export default defineConfig({
  testDir: 'e2e',
  timeout: chip ? 45_000 : 180_000,
  expect: { timeout: chip ? 5_000 : 30_000 },
  retries: process.env['CI'] ? 1 : 0,
  workers: 2,
  webServer: live ? undefined : { command: 'npx vite preview --port 4174 --strictPort', port: 4174, reuseExistingServer: false },
  use: { baseURL: live ?? 'http://localhost:4174', trace: 'retain-on-failure' },
  projects: [
    { name: 'laptop', testIgnore: /live\.spec/, use: chrome },
    { name: 'phone', testIgnore: /live\.spec/, use: { ...devices['iPhone 14'] } },
    ...(live ? [{ name: 'live', testMatch: /live\.spec/, use: { ...devices['Desktop Chrome'] } }] : []),
  ],
});
