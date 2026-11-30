// Builds test/fixture.jsx and checks every promise the Dialog makes, in Chromium. Exits non-zero on
// any failure, so CI fails when a change breaks focus, Escape, dismissal or naming.
//
// Timing note: Base UI's focus guards move focus back inside on the next animation frame. A probe
// that presses Tab again sooner than that sees focus "escape" when it has not. Every key press below
// waits 60 ms, which is still faster than a person.
import { build } from 'esbuild';
import { chromium } from 'playwright';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const out = join(here, 'out');
mkdirSync(out, { recursive: true });
await build({
  entryPoints: [join(here, 'fixture.jsx')], bundle: true, outfile: join(out, 'app.js'), jsx: 'automatic',
  define: { 'process.env.NODE_ENV': '"production"' }, logLevel: 'error',
});
writeFileSync(join(out, 'index.html'), '<!doctype html><html lang="en"><body><div id="root"></div><script src="app.js"></script></body></html>');

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
await page.goto('file://' + join(out, 'index.html'));

const failures = [];
const expect = (ok, what) => { if (!ok) failures.push(what); console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`); };
const state = () => page.evaluate(() => {
  const d = document.querySelector('[role=dialog]');
  const a = document.activeElement;
  if (!d) return { open: false, active: a.id || a.tagName };
  const b = d.getBoundingClientRect();
  return {
    open: true, name: d.getAttribute('aria-label'), inside: d.contains(a),
    centred: Math.abs(b.left - (innerWidth - b.right)) < 2,
    hidden: document.getElementById('root').getAttribute('aria-hidden') === 'true',
    unnamedClose: [...d.querySelectorAll('button')].filter((x) => !x.getAttribute('aria-label') && /^[\s✕×]*$/.test(x.textContent)).length,
  };
});
const press = async (k) => { await page.keyboard.press(k); await page.waitForTimeout(60); };

for (const [id, name, closesOnBackdrop] of [['form', 'Add employee', true], ['sticky', 'Report incident', false], ['detail', 'Test Person', true], ['autofocus', 'Confirm write', true]]) {
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.click(`#open-${id}`); await page.waitForTimeout(400);
  let s = await state();
  expect(s.open && s.name === name, `${id}: opens as a dialog named "${name}"`);
  expect(s.inside, `${id}: focus moves inside on open`);
  if (id === 'autofocus') {
    expect(await page.evaluate(() => document.activeElement.textContent) === 'Confirm', `${id}: an autoFocus child gets the initial focus`);
  }
  expect(s.centred, `${id}: is centred, not pinned to an edge`);
  expect(s.hidden, `${id}: the page behind is hidden from assistive technology`);
  expect(s.unnamedClose === 0, `${id}: no icon-only button without a name`);
  await page.mouse.move(5, 5); await page.mouse.wheel(0, 600); await page.waitForTimeout(150);
  expect(await page.evaluate(() => window.scrollY === 0), `${id}: the page behind does not scroll`);
  let escaped = 0;
  for (let i = 0; i < 20; i++) { await press('Tab'); if (!(await state()).inside) escaped++; }
  for (let i = 0; i < 10; i++) { await press('Shift+Tab'); if (!(await state()).inside) escaped++; }
  expect(escaped === 0, `${id}: Tab and Shift+Tab stay inside (${escaped}/30 escaped)`);
  await press('Escape'); await page.waitForTimeout(250);
  s = await state();
  expect(!s.open, `${id}: Escape closes it`);
  expect(s.active === `open-${id}`, `${id}: focus returns to the button that opened it (got ${s.active})`);
  await page.click(`#open-${id}`); await page.waitForTimeout(400);
  await page.mouse.click(4, 400); await page.waitForTimeout(250);
  s = await state();
  expect(s.open === !closesOnBackdrop, `${id}: a backdrop click ${closesOnBackdrop ? 'closes it' : 'leaves it open'}`);
  if (s.open) {
    expect(s.inside, `${id}: focus stays inside after a backdrop click`);
    await press('Escape'); await page.waitForTimeout(250);
  }
}
// SVG openers (a chart's <g role="button" tabindex="0"> or <circle tabindex="0">) are focusable but
// are not HTMLElements, and Base UI 1.9.0 only returns focus to an HTMLElement. Opened from the
// keyboard, closed by Escape, a backdrop click and the close button: focus must come back each time.
for (const id of ['svg-g', 'svg-circle']) {
  for (const how of ['Escape', 'backdrop', 'close button']) {
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.focus(`#open-${id}`); await press('Enter'); await page.waitForTimeout(400);
    let s = await state();
    expect(s.open && s.inside, `${id}: Enter on the SVG opener opens the dialog with focus inside`);
    if (how === 'Escape') await press('Escape');
    else if (how === 'backdrop') await page.mouse.click(4, 400);
    else await page.click('[role=dialog] [aria-label=Close]');
    await page.waitForTimeout(250);
    s = await state();
    expect(!s.open && s.active === `open-${id}`, `${id}: closed by ${how}, focus returns to the SVG opener (got ${s.active})`);
  }
}
expect(errors.length === 0, `no page errors (${errors.join('; ')})`);
await browser.close();
if (failures.length) { console.error(`\n${failures.length} check(s) failed`); process.exit(1); }
console.log('\nall checks passed');
