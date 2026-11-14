import 'dotenv/config';
import { defineConfig, devices } from '@playwright/test';

import { AUTH_FILE } from './src/paths';
const mode = process.env.REGRESSION_MODE; // "baseline" | "verify" | undefined

const loggedIn = { storageState: AUTH_FILE };

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: [['list'], ['html', { open: 'never' }]],
  expect: { toHaveScreenshot: { maxDiffPixelRatio: 0.01, animations: 'disabled' } },
  use: {
    baseURL: process.env.WP_BASE_URL ?? 'http://localhost:8889',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'setup', testMatch: /auth\.setup\.ts/ },

    // Front end, logged out, as visitors see it.
    { name: 'smoke', testMatch: /smoke\.spec\.ts/, use: { ...devices['Desktop Chrome'] } },
    { name: 'smoke-mobile', testMatch: /smoke\.spec\.ts/, use: { ...devices['Pixel 7'] } },
    { name: 'a11y', testMatch: /a11y\.spec\.ts/, use: { ...devices['Desktop Chrome'] } },

    // Block editor, logged in.
    {
      name: 'editor',
      testMatch: /editor\.spec\.ts/,
      dependencies: ['setup'],
      use: { ...devices['Desktop Chrome'], ...loggedIn },
    },

    // Content integrity only runs through `npm run baseline` / `npm run verify`,
    // so a plain `playwright test` never overwrites or checks a baseline by accident.
    ...(mode
      ? [
          {
            name: 'integrity',
            testMatch: /integrity\.spec\.ts/,
            dependencies: ['setup'],
            use: { ...devices['Desktop Chrome'], ...loggedIn },
          },
        ]
      : []),
  ],
});
