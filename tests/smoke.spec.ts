import { test, expect } from '@playwright/test';
import config from '../regression.config';

/** PHP notices and fatals that leak into the page when WP_DEBUG_DISPLAY is on, or on a bad host. */
const PHP_ERROR =
  /(Fatal error|Parse error|Warning|Notice|Deprecated):\s.+\son line\s\d+|There has been a critical error on this website/i;

const ignoredConsole = config.ignore?.consoleErrors ?? [];
const ignoredRequests = config.ignore?.failedRequests ?? [];

for (const check of config.pages) {
  test(`${check.name} (${check.path})`, async ({ page, baseURL }) => {
    const problems: string[] = [];
    const origin = new URL(baseURL!).origin;

    page.on('console', (msg) => {
      if (msg.type() !== 'error') return;
      const text = msg.text();
      // The browser logs the 404 document itself; that is expected for expectStatus 404.
      if (check.expectStatus && /status of 404/.test(text)) return;
      if (!ignoredConsole.some((re) => re.test(text))) problems.push(`Console error: ${text}`);
    });
    page.on('pageerror', (err) => problems.push(`Uncaught JS error: ${err.message}`));
    page.on('requestfailed', (req) => {
      const url = req.url();
      if (!ignoredRequests.some((re) => re.test(url))) {
        problems.push(`Request failed: ${url} (${req.failure()?.errorText})`);
      }
    });
    page.on('response', (res) => {
      const url = res.url();
      const isDocument = res.request().resourceType() === 'document' && res.request().frame() === page.mainFrame();
      if (isDocument || !url.startsWith(origin) || res.status() < 400) return;
      if (!ignoredRequests.some((re) => re.test(url))) problems.push(`HTTP ${res.status()}: ${url}`);
    });

    const response = await page.goto(check.path, { waitUntil: 'load' });
    expect(response, 'No response for the page').not.toBeNull();

    const status = response!.status();
    if (check.expectStatus) {
      expect(status, 'Unexpected HTTP status').toBe(check.expectStatus);
    } else {
      expect(status, 'Page returned an error status').toBeLessThan(400);
    }

    const body = await page.locator('body').innerText();
    expect(body, 'PHP error text is visible on the page').not.toMatch(PHP_ERROR);

    for (const selector of check.selectors ?? []) {
      await expect(page.locator(selector).first(), `Missing element: ${selector}`).toBeVisible();
    }
    for (const text of check.text ?? []) {
      expect(body, `Missing text: "${text}"`).toContain(text);
    }

    // Images that finished loading but have no pixels are broken (bad src, missing file, wrong MIME).
    const brokenImages = await page.$$eval('img', (imgs) =>
      imgs
        .filter((img) => img.complete && img.naturalWidth === 0 && !!img.getAttribute('src'))
        .map((img) => img.currentSrc || img.src),
    );
    for (const src of brokenImages) problems.push(`Broken image: ${src}`);

    if (check.visual) {
      await expect(page).toHaveScreenshot(`${check.name.replace(/\W+/g, '-').toLowerCase()}.png`, {
        fullPage: true,
      });
    }

    expect(problems, problems.join('\n')).toEqual([]);
  });
}
