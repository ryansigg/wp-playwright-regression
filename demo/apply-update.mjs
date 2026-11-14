// Simulates updating the Demo CTA plugin from 1.0.0 to 2.0.0 (or back with --revert)
// by copying a release over the active plugin folder that WordPress loads.
//
//   node demo/apply-update.mjs            install 2.0.0 (the careless update)
//   node demo/apply-update.mjs --revert   reinstall 1.0.0
//
// By default it targets the demo site from demo/local-site.sh. Set DEMO_PLUGIN_DIR
// to point at another install's wp-content/plugins/demo-cta.

import { cpSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, resolve } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const version = process.argv.includes('--revert') ? '1.0.0' : '2.0.0';
const target = resolve(
  process.env.DEMO_PLUGIN_DIR ?? join(here, '..', '.demo-site', 'web', 'wp-content', 'plugins', 'demo-cta'),
);

rmSync(target, { recursive: true, force: true });
cpSync(join(here, 'releases', `demo-cta-${version}`), target, { recursive: true });
console.log(`Demo CTA ${version} installed at ${target}`);
if (version === '2.0.0') {
  console.log('Now run "npm run verify" and "npm run test:editor" to see what the update broke.');
}
