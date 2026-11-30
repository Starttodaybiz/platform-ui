// Checks every promise cardButton makes, in Chromium, using the real keyboard. Exits non-zero on any failure.
import { build } from 'esbuild';
import { chromium } from 'playwright';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cardButton } from '../src/card-button/index.js';

const here = dirname(fileURLToPath(import.meta.url));
const failures = [];
const expect = (ok, what) => { if (!ok) failures.push(what); console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`); };

// Plain-Node checks: the helper is plain JS, so app tests can import it without a JSX hook.
expect(Object.keys(cardButton(undefined)).length === 0, 'no handler: no props at all (a plain div, never a dead button)');
expect(cardButton(() => {})['aria-haspopup'] === 'dialog', 'default: announces that it opens a dialog');
expect(!('aria-haspopup' in cardButton(() => {}, { opens: null })), 'opens: null: no popup is claimed');

const out = join(here, 'out-card-button');
mkdirSync(out, { recursive: true });
await build({
  entryPoints: [join(here, 'card-button.fixture.jsx')], bundle: true, outfile: join(out, 'app.js'), jsx: 'automatic',
  define: { 'process.env.NODE_ENV': '"production"' }, logLevel: 'error',
});
writeFileSync(join(out, 'index.html'), '<!doctype html><html lang="en"><body><div id="root"></div><script src="app.js"></script></body></html>');

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
await page.goto('file://' + join(out, 'index.html'));
const press = async (k) => { await page.keyboard.press(k); await page.waitForTimeout(60); };
const active = () => page.evaluate(() => document.activeElement.id || document.activeElement.tagName);
const dialog = () => page.evaluate(() => document.querySelector('[role=dialog]')?.getAttribute('aria-label') ?? null);

await page.focus('#before');
await press('Tab');
expect((await active()) === 'card', 'Tab moves from the page onto the card');
const role = await page.evaluate(() => [document.activeElement.getAttribute('role'), document.activeElement.getAttribute('aria-haspopup')]);
expect(role[0] === 'button' && role[1] === 'dialog', 'the card is announced as a button that opens a dialog');
const outline = await page.evaluate(() => getComputedStyle(document.activeElement).outlineStyle);
expect(outline !== 'none', `keyboard focus on the card is visible (outline: ${outline})`);

await press('Enter'); await page.waitForTimeout(400);
expect((await dialog()) === 'Detail: card', 'Enter opens the card\'s dialog');
await press('Escape'); await page.waitForTimeout(300);
expect((await dialog()) === null && (await active()) === 'card', 'Escape closes it and focus returns to the card');

await page.evaluate(() => window.scrollTo(0, 0));
await page.keyboard.down(' '); await page.waitForTimeout(30); await page.keyboard.up(' '); await page.waitForTimeout(400);
expect((await dialog()) === 'Detail: card', 'Space opens the card\'s dialog');
expect(await page.evaluate(() => window.scrollY === 0), 'Space does not scroll the page');
await press('Escape'); await page.waitForTimeout(300);

await page.focus('#inner-input');
await page.keyboard.type('a b'); await press('Enter'); await page.waitForTimeout(300);
expect((await dialog()) === null, 'typing (Space, Enter) in a field inside a card does not open the card');
expect(await page.evaluate(() => document.getElementById('inner-input').value === 'a b'), 'the field keeps what was typed, spaces included');

expect(await page.evaluate(() => !document.getElementById('tile-static').hasAttribute('role') && !document.getElementById('tile-static').hasAttribute('tabindex')),
  'a shared tile given no handler stays a plain, unfocusable div');
await page.focus('#tile-clickable'); await press('Enter'); await page.waitForTimeout(400);
expect((await dialog()) === 'Detail: tile', 'the same tile given a handler opens from the keyboard');
await press('Escape'); await page.waitForTimeout(300);

await page.focus('#nav-row'); await press('Enter'); await page.waitForTimeout(150);
expect(await page.evaluate(() => /navigated 1/.test(document.getElementById('nav-row').textContent)), 'a navigating row activates on Enter');
expect(await page.evaluate(() => !document.getElementById('nav-row').hasAttribute('aria-haspopup')), 'a navigating row claims no popup');

expect(errors.length === 0, `no page errors (${errors.join('; ')})`);
await browser.close();
if (failures.length) { console.error(`\n${failures.length} check(s) failed`); process.exit(1); }
console.log('\nall card-button checks passed');
