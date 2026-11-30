// Every value shape the apps format, through the dates helpers and through the naive toLocaleDateString, in whatever
// zone the browser is in. test/dates.browser.mjs opens this page under several time zones and reads window.__dates.
import { localeDay, localYmd, dayInZone, todayInBusinessZone, isPastDue } from '../src/dates/index.js';

const LONG = { month: 'short', day: 'numeric', year: 'numeric' };
const MONTH = { month: 'short', year: 'numeric' };
// 02:00 UTC on 16 March is still the 15th in Chicago, whatever zone the browser is in.
const LATE_EVENING_CHICAGO = new Date('2026-03-16T02:00:00Z');
window.__dates = {
  zone: Intl.DateTimeFormat().resolvedOptions().timeZone,
  naive: new Date('2026-03-15').toLocaleDateString('en-US', LONG),
  day: localeDay('2026-03-15', 'en-US', LONG),
  yearStart: localeDay('2026-01-01', 'en-US', LONG),
  monthKey: localeDay('2026-03', 'en-US', MONTH),
  firstOfMonth: localeDay('2026-03-01', 'en-US', MONTH),
  timestamp: localeDay('2026-03-15T23:30:00Z', 'en-US', LONG),
  timestampNaive: new Date('2026-03-15T23:30:00Z').toLocaleDateString('en-US', LONG),
  localMidnightYmd: localYmd(new Date(2026, 2, 15)),
  businessDay: dayInZone(LATE_EVENING_CHICAGO),
  businessToday: todayInBusinessZone(LATE_EVENING_CHICAGO),
  dueTodayNotPast: isPastDue('2026-03-15', todayInBusinessZone(LATE_EVENING_CHICAGO)),
};
document.getElementById('root').textContent = JSON.stringify(window.__dates);
