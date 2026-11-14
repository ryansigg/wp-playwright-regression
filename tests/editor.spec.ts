import { test, expect } from '@playwright/test';
import config from '../regression.config';
import { fetchAll, getRestNonce } from '../src/wp';

/**
 * Opens every page and post in the block editor and asks the editor itself which
 * blocks it could not validate. This is what an editor sees as "This block contains
 * unexpected or invalid content" after a plugin changes a block's saved markup, or
 * "Your site doesn't include support for this block" after a block plugin is removed.
 */

interface BlockProblem {
  name: string;
  problem: 'invalid' | 'missing-type';
  path: string;
}

const editor = config.editor ?? {};

for (const restBase of editor.postTypes ?? ['pages', 'posts']) {
  test(`editor: every ${restBase} item opens with valid blocks`, async ({ page }) => {
    test.setTimeout(60_000 + (editor.limit ?? 50) * 15_000);

    const nonce = await getRestNonce(page);
    const items = await fetchAll(page.request, restBase, nonce, editor.limit ?? 50);
    const failures: string[] = [];

    for (const item of items) {
      await test.step(`${item.type} #${item.id} ${item.slug}`, async () => {
        await page.goto(`/wp-admin/post.php?post=${item.id}&action=edit`);

        await page.waitForFunction(
          (id) => {
            const wp = (window as any).wp;
            const editorStore = wp?.data?.select('core/editor');
            return editorStore?.getCurrentPostId?.() === id && editorStore?.__unstableIsEditorReady?.() !== false;
          },
          item.id,
          { timeout: 30_000 },
        );
        // Blocks are parsed right after the post loads; give the store a beat to settle.
        await page.waitForFunction(() => {
          const wp = (window as any).wp;
          return wp.data.select('core/block-editor').getBlocks().length > 0 ||
            wp.data.select('core/editor').getEditedPostContent() === '';
        });

        const problems: BlockProblem[] = await page.evaluate(() => {
          const wp = (window as any).wp;
          const out: BlockProblem[] = [];
          const walk = (blocks: any[], path: string) =>
            blocks.forEach((b, i) => {
              const here = `${path}${i}:${b.name}`;
              if (b.name === 'core/missing') {
                out.push({ name: b.attributes?.originalName ?? 'unknown', problem: 'missing-type', path: here });
              } else if (b.isValid === false) {
                out.push({ name: b.name, problem: 'invalid', path: here });
              }
              walk(b.innerBlocks ?? [], `${here} > `);
            });
          walk(wp.data.select('core/block-editor').getBlocks(), '');
          return out;
        });

        for (const p of problems) {
          failures.push(
            `${item.type} #${item.id} "${item.title.raw ?? item.slug}": ` +
              (p.problem === 'invalid'
                ? `block ${p.name} failed validation (saved markup no longer matches what the block outputs) at ${p.path}`
                : `block type ${p.name} is not registered (its plugin is inactive or removed) at ${p.path}`),
          );
        }
      });
    }

    expect(failures, `Block editor problems:\n${failures.join('\n')}`).toEqual([]);
  });
}
