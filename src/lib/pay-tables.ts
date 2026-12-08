// ---------------------------------------------------------------------------
// Rate and schedule tables for the articles
// ---------------------------------------------------------------------------
// People search for one exact case ("time and a half for 27 an hour", "8 to 5
// with a 30 minute lunch"). These tables answer them in the page text. They are
// computed here, not typed, and pay-tables.test.ts checks them by hand.

import type { SeoBenchmarkTable } from './seo-data/types';

/** $27.00 → "$27", $15.50 → "$15.50" */
export const rate = (n: number) => (Number.isInteger(n) ? `$${n}` : `$${n.toFixed(2)}`);
export const money = (n: number) => n.toLocaleString('en-US', { style: 'currency', currency: 'USD' });

export const PREMIUM_RATES = [10, 11, 12, 13, 14, 15, 15.5, 16, 16.5, 17, 17.5, 18, 18.5, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 32, 34, 35, 38, 40, 45, 50];
export const HOLIDAY_RATES = [12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 28, 30, 32, 35, 40, 45, 50];

/** Gross pay for a week with every hour over 40 at 1.5× */
export const weekWithOvertime = (hourly: number, hours: number) => Math.min(hours, 40) * hourly + Math.max(0, hours - 40) * hourly * 1.5;

export function timeAndAHalfTable(): SeoBenchmarkTable {
  return {
    title: 'Time and a Half Chart by Hourly Rate',
    subtitle: 'Overtime rate (1.5×), double time (2×) and gross pay for a 45-hour and a 50-hour week',
    headers: ['Regular rate', 'Time and a half', 'Double time', '45-hour week', '50-hour week'],
    rows: PREMIUM_RATES.map((r) => [`${rate(r)}/hr`, money(r * 1.5), money(r * 2), money(weekWithOvertime(r, 45)), money(weekWithOvertime(r, 50))]),
    note: 'Weekly amounts are gross pay before taxes, with hours over 40 at 1.5×. For a rate that is not listed, multiply it by 1.5.',
  };
}

export function holidayPayTable(): SeoBenchmarkTable {
  return {
    title: 'Holiday Pay Chart by Hourly Rate',
    subtitle: 'What one 8-hour or 12-hour holiday shift pays at time and a half and at double time',
    headers: ['Regular rate', '1.5× rate', '8 hours at 1.5×', '2× rate', '8 hours at 2×', '12 hours at 2×'],
    rows: HOLIDAY_RATES.map((r) => [`${rate(r)}/hr`, money(r * 1.5), money(r * 1.5 * 8), money(r * 2), money(r * 2 * 8), money(r * 2 * 12)]),
    note: 'Gross pay for the holiday shift only, before taxes. Your employer\'s policy or union contract decides which multiplier applies.',
  };
}

// ── Time cards with a lunch break ──────────────────────────────────────────

/** Minutes after midnight → "8:30 AM" */
export function clock(minutes: number): string {
  const m = ((minutes % 1440) + 1440) % 1440;
  const h = Math.floor(m / 60);
  return `${h % 12 === 0 ? 12 : h % 12}:${String(m % 60).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
}
const at = (h: number, m = 0) => h * 60 + m;

/** Paid hours of a shift in decimal, lunch taken out; an end before the start is the next day */
export const paidHours = (start: number, end: number, lunchMinutes: number) => ((end <= start ? end + 1440 : end) - start - lunchMinutes) / 60;

const SHIFTS: [number, number][] = [
  [at(6), at(14, 30)], [at(7), at(15)], [at(7), at(15, 30)], [at(7), at(16)], [at(7, 30), at(16)], [at(8), at(16)], [at(8), at(16, 30)], [at(8), at(17)],
  [at(8, 30), at(17)], [at(8, 30), at(17, 30)], [at(9), at(17)], [at(9), at(17, 30)], [at(9), at(18)], [at(10), at(18)], [at(10), at(19)],
  [at(15), at(23)], [at(7), at(19)], [at(19), at(7)], [at(23), at(7)],
];

export function lunchScheduleTable(): SeoBenchmarkTable {
  const h = (n: number) => n.toFixed(2);
  return {
    title: 'Paid Hours for Common Shifts with a Lunch Break',
    subtitle: 'Decimal hours per day after a 30-minute, 45-minute or 1-hour unpaid lunch, and the five-day total',
    headers: ['Shift', 'No lunch', '30-min lunch', '45-min lunch', '1-hour lunch', '5 days, 30-min lunch', '5 days, 1-hour lunch'],
    rows: SHIFTS.map(([s, e]) => [
      `${clock(s)} – ${clock(e)}`,
      h(paidHours(s, e, 0)),
      h(paidHours(s, e, 30)),
      h(paidHours(s, e, 45)),
      h(paidHours(s, e, 60)),
      h(paidHours(s, e, 30) * 5),
      h(paidHours(s, e, 60) * 5),
    ]),
    note: 'Any five-day total above 40.00 includes overtime under federal law for non-exempt employees.',
  };
}

export function leaveTimeTable(): SeoBenchmarkTable {
  const starts = [at(6), at(6, 30), at(7), at(7, 30), at(8), at(8, 30), at(9), at(9, 30), at(10)];
  return {
    title: 'What Time You Leave to Work a Full 8 Hours',
    subtitle: 'Clock-out time for 8.00 paid hours, by start time and lunch length',
    headers: ['Clock in', '30-min lunch', '45-min lunch', '1-hour lunch'],
    rows: starts.map((s) => [clock(s), clock(s + 510), clock(s + 525), clock(s + 540)]),
  };
}

// ── Minutes to decimal hours ───────────────────────────────────────────────

/** 20 → "0.33", the two decimals payroll systems use */
export const minutesToDecimal = (minutes: number) => (minutes / 60).toFixed(2);

export function minutesToDecimalTable(): SeoBenchmarkTable {
  const columns = [0, 15, 30, 45];
  return {
    title: 'Minutes to Decimal Hours Chart',
    subtitle: 'Every minute from 1 to 60 as a decimal part of an hour, rounded to two places',
    headers: columns.flatMap(() => ['Minutes', 'Decimal']),
    rows: Array.from({ length: 15 }, (_, i) => columns.flatMap((c) => [String(c + i + 1), minutesToDecimal(c + i + 1)])),
    note: 'Add the decimal to the whole hours: 7 hours 20 minutes is 7.33.',
  };
}
