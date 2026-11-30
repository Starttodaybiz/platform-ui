export declare const BUSINESS_TIME_ZONE: 'America/Chicago';
export declare const DATE_ONLY: RegExp;
export declare const MONTH_ONLY: RegExp;

/** toLocaleDateString, with a bare 'YYYY-MM-DD' or 'YYYY-MM' shown as written in every time zone. */
export declare function localeDay(
  value: string | number | Date,
  locale?: string | string[],
  options?: Intl.DateTimeFormatOptions,
): string;

/** The YYYY-MM-DD of an instant in a time zone (the business zone by default). */
export declare function dayInZone(instant: string | number | Date, timeZone?: string): string;

/** Today's date in the business time zone (America/Chicago), as YYYY-MM-DD. */
export declare function todayInBusinessZone(now?: Date): string;

/** Whole days between two YYYY-MM-DD days. */
export declare function daysBetween(fromDay: string, toDay: string): number;

/** Days until a due day from today in the business zone: 0 = due today, negative = overdue. */
export declare function daysUntil(dueDay: string, today?: string): number;

/** True once the due day has passed in the business zone. */
export declare function isPastDue(dueDay: string, today?: string): boolean;

/** The YYYY-MM-DD of a Date in the viewer's own calendar. */
export declare function localYmd(date: Date): string;
