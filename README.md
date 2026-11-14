# wp-playwright-regression

A config-driven [Playwright](https://playwright.dev) regression suite for WordPress sites. Run it before and after you update plugins, a theme or core, and it tells you what the update broke before a visitor or an editor finds it.

Most update problems on WordPress sites are quiet. Nothing white-screens; a shortcode just starts printing as raw text, a "cleanup" routine deletes a custom field, or a block plugin changes its saved markup and every existing instance shows "This block contains unexpected or invalid content" the next time someone opens the page. This suite is built to catch exactly those.

## What it checks

| Check | Command | Catches |
| --- | --- | --- |
| **Page health** | `npm run test:smoke` | Error status codes, visible PHP notices and fatals, console errors, uncaught JS errors, failed or 404 assets, broken images, missing elements or text. Desktop and mobile. Optional screenshot comparison. |
| **Accessibility** | `npm run test:a11y` | WCAG 2.2 AA violations from [axe-core](https://github.com/dequelabs/axe-core). Serious and critical issues fail; everything else is attached to the report. |
| **Block editor** | `npm run test:editor` | Opens every page and post in the block editor and asks the editor which blocks failed validation or belong to a plugin that is no longer active. |
| **Content integrity** | `npm run baseline` then `npm run verify` | Snapshots every item's saved block markup, title, slug, status, registered meta and rendered text, then diffs after the update: deleted or emptied fields, rewritten blocks, changed slugs (old URLs that will 404), shortcodes that stopped rendering. |

Everything site-specific lives in one file, [`regression.config.ts`](regression.config.ts). The specs never need editing.

## Try it on the demo site

The repo includes a throwaway WordPress site (PHP's built-in server plus SQLite, no Docker or MySQL) and a demo plugin with a deliberately careless 2.0.0 release.

You need Node 20+, PHP 8.1+ with `pdo_sqlite` and `gd`, git and curl.

```bash
npm install
npx playwright install chromium
cp .env.example .env

npm run demo:setup     # downloads WordPress 7.1, installs it, seeds pages, posts and a menu
npm run demo:start     # http://localhost:8889  (admin / password)

npm test               # all checks pass on the clean site
npm run baseline       # snapshot content before the update
npm run demo:update    # install Demo CTA 2.0.0
npm run verify         # fails, see below
npm run test:editor    # fails, see below
```

Demo CTA 2.0.0 makes three changes that real plugin updates make all the time. The suite catches all three:

```
3 change(s) in 1 item(s) since the baseline:

page #6 "About"
  [meta] Meta "subtitle" was emptied (data loss): was "A small team that has been helping since day one"
  [text] Rendered text changed at character 57:
      before: ...planning lead Sam, workshop facilitator Book a call...
      after:  ...planning lead Sam, workshop facilitator [demo_cta]...
  [unrendered-shortcode] Raw shortcode now visible to visitors: [demo_cta] (its plugin may be inactive or renamed it)
```

```
Block editor problems:
page #5 "Home": block demo/notice failed validation (saved markup no longer matches what the block outputs) at 3:demo/notice
```

The smoke test fails too, because "Book a call" is gone from the About page. `npm run demo:reset` reinstalls 1.0.0, but the deleted field stays deleted, just as it would on a real site. That is the point of taking the baseline first. Run `npm run demo:stop` when you're done; delete `.demo-site/` to start over.

## Use it on your site

Point it at a **staging copy or local clone** of the site, not production, and use a dedicated test account.

1. Copy `.env.example` to `.env` and set `WP_BASE_URL`, `WP_USERNAME` and `WP_PASSWORD`. The account needs to be able to edit pages and posts.
2. Edit `regression.config.ts`: list the pages that matter, the text and selectors each one must have, the post types to check, and any meta keys you care about (they must be registered with `show_in_rest`).
3. Run `npm test` and fix or accept what it finds. Use `ignore` in the config for known console noise, and `a11y.disableRules` or `a11y.exclude` for issues you have accepted (third-party embeds, for example).

Then, for every update:

```bash
npm run baseline     # right before
# update plugins / theme / core
npm test             # page health, accessibility, editor
npm run verify       # content integrity against the baseline
npx playwright show-report
```

Take the baseline right before the update. Edits made between the baseline and the verify run show up as changes too.

### A real finding from building this

The first accessibility run on a fresh WordPress 7.1 install with Twenty Twenty-Five failed on every page with a serious `list` violation. With no navigation menu created, the header's fallback page list renders a `<ul>` directly inside another `<ul>`. Creating a real menu fixes it, which is why the demo seed creates one. It's a good example of what an accessibility check can catch: nobody would notice it by looking at the page.

## Configuration

```ts
export default defineConfig({
  pages: [
    { name: 'Home', path: '/', selectors: ['header', 'main', 'footer'], text: ['Welcome'] },
    { name: 'Pricing', path: '/pricing/', visual: true },              // also compare a screenshot
    { name: 'Not found', path: '/nope/', expectStatus: 404, skipA11y: true },
  ],
  ignore: { consoleErrors: [/third-party-widget/], failedRequests: [/\/favicon\.ico$/] },
  a11y: { tags: ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'], failOn: ['serious', 'critical'], disableRules: [], exclude: [] },
  editor: { postTypes: ['pages', 'posts'], limit: 50 },
  integrity: { postTypes: ['pages', 'posts', 'products'], metaKeys: ['subtitle'], baselineFile: 'baseline/content.json' },
});
```

Post types are REST bases (`pages`, `posts`, or a custom type's `rest_base`). Content is read through the REST API in edit context, so drafts and private items are included and no application password is needed: the suite logs in once and uses a REST nonce from the session.

## CI

[`.github/workflows/regression.yml`](.github/workflows/regression.yml) builds the demo site on every push, runs the full suite, applies the 2.0.0 update, and passes only if `verify` and the editor check both fail. In other words, CI tests that the suite still catches what it is meant to catch. To run against your own staging site instead, replace the demo steps with your `WP_BASE_URL` and credentials as repository secrets.

## Layout

```
regression.config.ts    the one file to edit
playwright.config.ts    projects: setup, smoke, smoke-mobile, a11y, editor, integrity
tests/                  auth.setup, smoke, a11y, editor, integrity specs
src/                    config types, REST helpers, snapshot and diff
demo/                   local site script, seed content, Demo CTA 1.0.0 and 2.0.0
```

## License

MIT
