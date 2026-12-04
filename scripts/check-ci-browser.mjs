import { accessSync, constants } from 'node:fs';
import { createRequire } from 'node:module';
import { chromium, firefox, webkit } from 'playwright';

const require = createRequire(import.meta.url);
const { version } = require('playwright-core/package.json');
const image = process.env.PLAYWRIGHT_CI_IMAGE ?? '';
const [tag, digest] = image.split('@');
if (tag !== `mcr.microsoft.com/playwright:v${version}-noble` || !/^sha256:[a-f0-9]{64}$/.test(digest ?? '')) {
  throw new Error(`Das Playwright-Image muss zu ${version} passen und per SHA-256-Digest fixiert sein.`);
}
const engines = { chromium, firefox, webkit };
const name = process.argv[2];
if (!Object.hasOwn(engines, name)) throw new Error('Unbekannter Playwright-Browser.');
const executable = engines[name].executablePath();
accessSync(executable, constants.X_OK);
console.log('Playwright %s (%s): %s', version, name, executable);
