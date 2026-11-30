// Checks src/dates in several real time zones. CI runners are UTC, where bug 1 cannot be seen at all, so every check
// runs in a child process with process.env.TZ set: three US zones, UTC and one zone east of UTC. Exits non-zero on any
// failure.
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ZONES = ['America/Los_Angeles', 'America/Chicago', 'America/New_York', 'UTC', 'Pacific/Auckland'];
const self = fileURLToPath(import.meta.url);

if (process.env.DATES_CHILD) {
  const d = await import('../src/dates/index.js');
  const fails = [];
  const eq = (got, want, what) => { if (got !== want) fails.push(`${what}: got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`); };
  const tz = process.env.TZ;

  // 1. A date on file reads as that date.
  eq(d.localeDay('2026-03-15', 'en-US'), '3/15/2026', 'localeDay day');
  eq(d.localeDay('2026-03-01', 'en-US', { month: 'long', year: 'numeric' }), 'March 2026', 'localeDay first of the month');
  eq(d.localeDay('2026-03', 'en-US', { month: 'long', year: 'numeric' }), 'March 2026', 'localeDay month key');
  eq(d.localeDay('2026-01-01', 'en-US', { year: 'numeric' }), '2026', 'localeDay new year');
  // A timestamp is unchanged: same as the plain call, in the viewer's zone.
  const ts = '2026-03-15T03:30:00Z';
  eq(d.localeDay(ts, 'en-US'), new Date(ts).toLocaleDateString('en-US'), 'localeDay timestamp unchanged');
  const dt = new Date(2026, 2, 15, 23, 0);
  eq(d.localeDay(dt, 'en-US'), dt.toLocaleDateString('en-US'), 'localeDay Date unchanged');

  // 2. Today is the business-zone day, whatever the viewer's zone.
  // 2026-03-16T03:30Z is the evening of the 15th in Chicago (CDT, UTC-5): UTC says the 16th.
  const evening = new Date('2026-03-16T03:30:00Z');
  eq(d.todayInBusinessZone(evening), '2026-03-15', 'today in a Chicago evening');
  eq(evening.toISOString().slice(0, 10), '2026-03-16', 'control: the UTC day is already tomorrow');
  // 2026-11-01 is the US fall-back day: 05:30Z is 00:30 CDT, still the 1st.
  eq(d.todayInBusinessZone(new Date('2026-11-01T05:30:00Z')), '2026-11-01', 'today across the DST change');
  eq(d.dayInZone(evening, 'America/New_York'), '2026-03-15', 'dayInZone other zone');

  // Deadlines: day arithmetic, no zone drift.
  eq(d.daysBetween('2026-03-01', '2026-03-15'), 14, 'daysBetween');
  eq(d.daysBetween('2026-03-07', '2026-03-09'), 2, 'daysBetween across DST start');
  eq(d.daysUntil('2026-03-15', '2026-03-15'), 0, 'due today is 0');
  eq(d.isPastDue('2026-03-15', '2026-03-15'), false, 'not overdue on its own day');
  eq(d.isPastDue('2026-03-14', '2026-03-15'), true, 'overdue the day after');
  eq(d.isPastDue('2026-03-15T00:00:00', '2026-03-15'), false, 'a timestamp-shaped due date uses its day');

  eq(d.localYmd(new Date(2026, 2, 15, 23, 30)), '2026-03-15', 'localYmd uses the viewer calendar');

  if (fails.length) { console.log(`FAIL in ${tz}:\n  ` + fails.join('\n  ')); process.exit(1); }
  console.log(`ok   ${tz}`);
  process.exit(0);
}

// Control: prove the bug is real in a US zone, or a passing run here proves nothing.
const control = spawnSync(process.execPath, ['-e', "process.stdout.write(new Date('2026-03-15').toLocaleDateString('en-US'))"], { env: { ...process.env, TZ: 'America/Chicago' }, encoding: 'utf8' });
if (control.stdout !== '3/14/2026') { console.log(`FAIL control: expected the raw call to show 3/14/2026 in Chicago, got ${control.stdout}`); process.exit(1); }
console.log('ok   control: the raw call shows 3/14/2026 for the 15th in Chicago, so the bug is reproducible here');

let failed = 0;
for (const TZ of ZONES) {
  const r = spawnSync(process.execPath, [self], { env: { ...process.env, TZ, DATES_CHILD: '1' }, encoding: 'utf8' });
  process.stdout.write(r.stdout);
  if (r.status !== 0) { failed++; process.stdout.write(r.stderr || ''); }
}
if (failed) { console.error(`\n${failed} zone(s) failed`); process.exit(1); }
console.log('\nall date checks passed in every zone');
