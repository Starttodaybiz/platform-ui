// SHOWING A DATE ON FILE AS THAT DATE, AND KNOWING WHAT DAY IT IS, IN EVERY TIME ZONE.
//
// Two bugs ran through the apps.
//
// 1. A date on file shown as the day before. Postgres date columns arrive as '2026-03-15' (due dates, filing dates,
//    expiries). new Date('2026-03-15') reads that as midnight UTC, and toLocaleDateString then shows it in the viewer's
//    zone, so anywhere west of UTC (every US zone) the 15th reads as the 14th. A month key ('2026-03') shifts to the
//    month before the same way. localeDay() fixes it: a bare day or month is formatted in UTC, so it reads as written
//    everywhere. Anything else (a full timestamp, a Date) is formatted exactly as before, in the viewer's zone. It
//    changes the output only for the input that was wrong, so it is safe without knowing the column's type.
//
// 2. "Today" taken as the UTC day: new Date().toISOString().slice(0, 10). In US evenings that is already tomorrow,
//    so date-input defaults and due-today/overdue flags were a day off, and on the servers (UTC) there is no local
//    zone at all. The owner decided on 2026-11-30 that one business time zone, America/Chicago, decides what day it
//    is for deadlines, in the browser and on the server alike. todayInBusinessZone() is that day.
//
// Plain JS with no JSX and no dependencies, so it runs in server code, client code and bare-Node tests.

export const BUSINESS_TIME_ZONE = 'America/Chicago';

export const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;
export const MONTH_ONLY = /^\d{4}-\d{2}$/;

/**
 * toLocaleDateString, with a date on file shown as that date in every zone.
 * - 'YYYY-MM-DD' → that day; 'YYYY-MM' → that month (pass options such as { month: 'long', year: 'numeric' }).
 * - a timestamp string, a number or a Date → exactly as `new Date(value).toLocaleDateString(locale, options)`.
 */
export function localeDay(value, locale, options) {
  const opts = { ...(options || {}) };
  let v = value;
  if (typeof v === 'string' && MONTH_ONLY.test(v)) { v = `${v}-01`; opts.timeZone = 'UTC'; }
  else if (typeof v === 'string' && DATE_ONLY.test(v)) opts.timeZone = 'UTC';
  return new Date(v).toLocaleDateString(locale, opts);
}

/** The YYYY-MM-DD of an instant (Date, timestamp string or ms) in a time zone; the business zone by default. */
export function dayInZone(instant, timeZone = BUSINESS_TIME_ZONE) {
  const d = instant instanceof Date ? instant : new Date(instant);
  // en-CA formats as YYYY-MM-DD.
  return new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
}

/** Today's date in the business time zone, as YYYY-MM-DD. Use it for date-input defaults and deadline checks. */
export function todayInBusinessZone(now = new Date()) {
  return dayInZone(now, BUSINESS_TIME_ZONE);
}

/** Whole days from `fromDay` to `toDay` (both YYYY-MM-DD); negative when `toDay` is earlier. No time zone involved. */
export function daysBetween(fromDay, toDay) {
  const ms = (s) => { const [y, m, d] = s.split('-').map(Number); return Date.UTC(y, m - 1, d); };
  return Math.round((ms(toDay) - ms(fromDay)) / 86400000);
}

/** Days until a due day, counted from today in the business zone. 0 = due today, negative = overdue. */
export function daysUntil(dueDay, today = todayInBusinessZone()) {
  return daysBetween(today, String(dueDay).slice(0, 10));
}

/** True once the due day has passed in the business zone. A deadline is not overdue on its own day. */
export function isPastDue(dueDay, today = todayInBusinessZone()) {
  return daysUntil(dueDay, today) < 0;
}

/** The YYYY-MM-DD of a Date in the viewer's own calendar (not UTC). Kept for code that means "the viewer's today". */
export function localYmd(date) {
  const p = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${p(date.getMonth() + 1)}-${p(date.getDate())}`;
}
