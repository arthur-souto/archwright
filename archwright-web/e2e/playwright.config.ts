import { defineConfig, devices } from '@playwright/test';

const PORT = 4300;
const DIST_PORT = 4310;

export default defineConfig({
  testDir: '.',
  fullyParallel: true,
  forbidOnly: Boolean(process.env['CI']),
  retries: process.env['CI'] ? 1 : 0,
  reporter: process.env['CI']
    ? [['github'], ['html', { open: 'never', outputFolder: '../playwright-report' }]]
    : 'list',
  outputDir: '../test-results',
  use: {
    baseURL: `http://localhost:${String(PORT)}`,
    trace: 'retain-on-failure',
    locale: 'pt-BR',
  },
  projects: [
    {
      name: 'desktop',
      testIgnore: /dist\.spec\.ts/,
      use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } },
    },
    {
      name: 'mobile',
      testIgnore: /dist\.spec\.ts/,
      use: { ...devices['Pixel 7'], viewport: { width: 390, height: 844 } },
    },
    {
      name: 'dist',
      testMatch: /dist\.spec\.ts/,
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 1440, height: 900 },
        baseURL: `http://localhost:${String(DIST_PORT)}`,
      },
    },
  ],
  webServer: [
    {
      command: `npx ng serve --port ${String(PORT)} --configuration development`,
      url: `http://localhost:${String(PORT)}`,
      reuseExistingServer: !process.env['CI'],
      timeout: 120_000,
      cwd: '..',
    },
    {
      command: `node scripts/serve-dist.mjs ${String(DIST_PORT)}`,
      url: `http://localhost:${String(DIST_PORT)}`,
      reuseExistingServer: !process.env['CI'],
      timeout: 30_000,
      cwd: '..',
    },
  ],
});
