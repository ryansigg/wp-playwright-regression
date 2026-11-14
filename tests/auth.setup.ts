import { test as setup, expect } from '@playwright/test';
import { AUTH_FILE } from '../src/paths';

/**
 * Logs in once through wp-login.php and saves the session for the editor and
 * integrity projects. Use a dedicated test account, never a real admin password.
 */
setup('log in to wp-admin', async ({ page }) => {
  const user = process.env.WP_USERNAME;
  const pass = process.env.WP_PASSWORD;
  if (!user || !pass) {
    throw new Error('Set WP_USERNAME and WP_PASSWORD in .env (see .env.example).');
  }

  await page.goto('/wp-login.php');
  await page.locator('#user_login').fill(user);
  await page.locator('#user_pass').fill(pass);
  await page.locator('#wp-submit').click();

  await expect(page, 'Login failed: check the credentials in .env').toHaveURL(/\/wp-admin\/?/);
  await page.context().storageState({ path: AUTH_FILE });
});
