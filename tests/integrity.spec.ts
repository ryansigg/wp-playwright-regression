import { test, expect } from '@playwright/test';
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname } from 'node:path';
import config from '../regression.config';
import { fetchAll, getRestNonce } from '../src/wp';
import { diffSnapshots, formatReport, snapshotItem, type ContentSnapshot } from '../src/snapshot';

/**
 * Content integrity across an update.
 *
 *   npm run baseline   before updating plugins, theme or core
 *   (update)
 *   npm run verify     after
 *
 * Compares saved block markup, titles, slugs, status, registered meta and the
 * rendered text of every item, so an update that rewrites, strips or stops
 * rendering content fails loudly instead of being found by a visitor.
 */

const integrity = config.integrity ?? {};
const baselineFile = integrity.baselineFile ?? 'baseline/content.json';
const mode = process.env.REGRESSION_MODE;

test(`content integrity (${mode})`, async ({ page, baseURL }, testInfo) => {
  test.setTimeout(5 * 60_000);
  const nonce = await getRestNonce(page);

  const snapshot: ContentSnapshot = { createdAt: new Date().toISOString(), baseURL: baseURL!, items: {} };
  for (const restBase of integrity.postTypes ?? ['pages', 'posts']) {
    for (const item of await fetchAll(page.request, restBase, nonce)) {
      snapshot.items[`${item.type}:${item.id}`] = snapshotItem(item, integrity.metaKeys ?? []);
    }
  }
  const count = Object.keys(snapshot.items).length;

  if (mode === 'baseline') {
    mkdirSync(dirname(baselineFile), { recursive: true });
    writeFileSync(baselineFile, JSON.stringify(snapshot, null, 2));
    testInfo.annotations.push({ type: 'baseline', description: `Saved ${count} items to ${baselineFile}` });
    console.log(`Baseline saved: ${count} items -> ${baselineFile}`);
    return;
  }

  expect(existsSync(baselineFile), `No baseline at ${baselineFile}. Run "npm run baseline" before the update.`).toBe(true);
  const before = JSON.parse(readFileSync(baselineFile, 'utf8')) as ContentSnapshot;
  const issues = diffSnapshots(before, snapshot);
  const report = formatReport(issues);

  await testInfo.attach('integrity-report.txt', { body: report, contentType: 'text/plain' });
  console.log(report);
  expect(issues, report).toEqual([]);
});
