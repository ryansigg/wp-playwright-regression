import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import config from '../regression.config';

const a11y = config.a11y ?? {};
const failOn = new Set(a11y.failOn ?? ['serious', 'critical']);

for (const check of config.pages.filter((p) => !p.skipA11y)) {
  test(`a11y: ${check.name} (${check.path})`, async ({ page }, testInfo) => {
    await page.goto(check.path, { waitUntil: 'load' });

    let builder = new AxeBuilder({ page });
    if (a11y.tags?.length) builder = builder.withTags(a11y.tags);
    if (a11y.disableRules?.length) builder = builder.disableRules(a11y.disableRules);
    for (const selector of a11y.exclude ?? []) builder = builder.exclude(selector);

    const results = await builder.analyze();
    await testInfo.attach('axe-results.json', {
      body: JSON.stringify(results.violations, null, 2),
      contentType: 'application/json',
    });

    const blocking = results.violations.filter((v) => v.impact && failOn.has(v.impact));
    const report = blocking
      .map((v) => {
        const where = v.nodes
          .slice(0, 3)
          .map((n) => `      ${n.target.join(' ')}`)
          .join('\n');
        return `  [${v.impact}] ${v.id}: ${v.help} (${v.nodes.length} element(s))\n${where}\n      ${v.helpUrl}`;
      })
      .join('\n');

    expect(blocking.length, `Accessibility violations on ${check.path}:\n${report}`).toBe(0);
  });
}
