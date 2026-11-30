// The dates helpers in Chromium, under the time zones the apps' users are in. Each zone also shows the naive
// toLocaleDateString result, so a pass proves the browser zone really changed (a UTC browser would hide the bug).
import { build } from 'esbuild';
import { chromium } from 'playwright';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const failures = [];
const expect = (ok, what) => { if (!ok) failures.push(what); console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`); };

const out = join(here, 'out-dates');
mkdirSync(out, { recursive: true });
await build({ entryPoints: [join(here, 'dates.fixture.js')], bundle: true, outfile: join(out, 'app.js'), logLevel: 'error' });
writeFileSync(join(out, 'index.html'), '<!doctype html><html lang="en"><body><div id="root"></div><script src="app.js"></script></body></html>');

const ZONES = { 'America/Los_Angeles': 'west', 'America/Chicago': 'west', 'America/New_York': 'west', 'UTC': 'utc', 'Pacific/Auckland': 'east' };
const browser = await chromium.launch();
for (const [timezoneId, side] of Object.entries(ZONES)) {
  const context = await browser.newContext({ timezoneId });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto('file://' + join(out, 'index.html'));
  const d = await page.evaluate(() => window.__dates);
  expect(d.zone === timezoneId, `${timezoneId}: the browser is in that zone`);
  expect(d.naive === (side === 'west' ? 'Mar 14, 2026' : 'Mar 15, 2026'), `${timezoneId}: the naive way shows ${d.naive} (the defect ${side === 'west' ? 'is' : 'is not'} visible here)`);
  expect(d.day === 'Mar 15, 2026', `${timezoneId}: a date on file reads as that day (${d.day})`);
  expect(d.yearStart === 'Jan 1, 2026', `${timezoneId}: the first of the year stays in its year (${d.yearStart})`);
  expect(d.monthKey === 'Mar 2026', `${timezoneId}: a month key reads as that month (${d.monthKey})`);
  expect(d.firstOfMonth === 'Mar 2026', `${timezoneId}: a month label for the 1st reads as that month (${d.firstOfMonth})`);
  expect(d.timestamp === d.timestampNaive, `${timezoneId}: a timestamp is formatted as before (${d.timestamp})`);
  expect(d.localMidnightYmd === '2026-03-15', `${timezoneId}: localYmd names the local day`);
  expect(d.businessDay === '2026-03-15' && d.businessToday === '2026-03-15', `${timezoneId}: 02:00 UTC on the 16th is the 15th in the business zone (${d.businessDay})`);
  expect(d.dueTodayNotPast === false, `${timezoneId}: a deadline is not past due on its own day in the business zone`);
  expect(errors.length === 0, `${timezoneId}: no page errors (${errors.join('; ')})`);
  await context.close();
}
await browser.close();
if (failures.length) { console.error(`\n${failures.length} check(s) failed`); process.exit(1); }
console.log('\nall dates checks passed');
