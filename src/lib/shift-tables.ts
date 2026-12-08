// Charts for the shift pay, night differential and hazard pay articles,
// computed by the functions the calculators run. Tests: shift-tables.test.ts.

import { clock, money, rate, weekWithOvertime } from './pay-tables';
import { MEDICARE_RATE, SOCIAL_SECURITY_RATE } from './payroll/federal-tax';
import { FEDERAL_HAZARDS, gsNightHours, shiftMinutes, wageGradeShift } from './payroll/shift-premium';
import type { SeoBenchmarkTable } from './seo-data/types';

const RATES = [12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 28, 30, 32, 35, 38, 40, 45, 50];
const FICA_RATE = SOCIAL_SECURITY_RATE + MEDICARE_RATE;
const plus = (base: number, pct: number) => money(base * (1 + pct / 100));

export function shiftDifferentialTable(): SeoBenchmarkTable {
  return {
    title: 'Shift Differential Chart by Hourly Rate',
    subtitle: 'What an hour pays with a 5%, 10%, 15% and 20% differential, and what 10% adds to a 40-hour week',
    headers: ['Base rate', '+5%', '+10%', '+15%', '+20%', '10% adds per week', '10% adds per year'],
    rows: RATES.map((r) => [`${rate(r)}/hr`, plus(r, 5), plus(r, 10), plus(r, 15), plus(r, 20), money(r * 0.1 * 40), money(r * 0.1 * 2080)]),
    note: 'Gross pay before taxes; a year is 2,080 hours. For a differential in dollars, add it to the base rate: $22 plus $1.50 is $23.50 an hour.',
  };
}

export function twelveHourShiftTable(): SeoBenchmarkTable {
  return {
    title: '12-Hour Shift Pay Chart',
    subtitle: 'Gross pay for one 12-hour shift, for three shifts (36 hours) and for four shifts (48 hours, the last 8 as overtime)',
    headers: ['Hourly rate', 'One 12-hour shift', 'After 7.65% FICA', 'Three shifts', 'Four shifts with overtime', 'One shift with a 10% differential'],
    rows: RATES.map((r) => [`${rate(r)}/hr`, money(r * 12), money(r * 12 * (1 - FICA_RATE)), money(r * 36), money(weekWithOvertime(r, 48)), money(r * 12 * 1.1)]),
    note: 'For 12 paid hours; take out an unpaid meal break if you have one. The FICA column is before income tax. Federal overtime starts after 40 hours in a week, but some states, including California, also require it after 8 hours in a day.',
  };
}

export function hazardPayTable(): SeoBenchmarkTable {
  return {
    title: 'Hazard Pay per Hour by Base Rate',
    subtitle: 'What a hazardous hour pays with a 5%, 10%, 15% and 25% premium',
    headers: ['Base rate', '+5%', '+10%', '+15%', '+25%', '25% adds per hour', '25% adds per 8-hour day'],
    rows: RATES.map((r) => [`${rate(r)}/hr`, plus(r, 5), plus(r, 10), plus(r, 15), plus(r, 25), money(r * 0.25), money(r * 0.25 * 8)]),
    note: '25% is the top rate in the federal schedule for General Schedule employees. Private employers set their own.',
  };
}

export function federalHazardTable(): SeoBenchmarkTable {
  return {
    title: 'Federal Hazard Pay Rates (General Schedule)',
    subtitle: 'Main duties in Appendix A to 5 CFR Part 550, Subpart I, and what each adds at $30 an hour',
    headers: ['Duty', 'Differential', 'Added to an 8-hour day at $30'],
    rows: FEDERAL_HAZARDS.map((h) => [h.duty, `${h.pct}%`, money((30 * 8 * h.pct) / 100)]),
    note: 'Shortened descriptions. The appendix has the full conditions and more duties, such as test flights, missile work, sea duty and work under hovering helicopters.',
  };
}

const at = (h: number, m = 0) => h * 60 + m;
const NIGHT_SHIFTS: [number, number][] = [
  [at(7), at(15)], [at(11), at(19)], [at(14), at(22)], [at(15), at(23)], [at(16), at(0)], [at(18), at(2)],
  [at(19), at(7)], [at(20), at(4)], [at(22), at(6)], [at(23), at(7)], [at(0), at(8)], [at(4), at(12)],
];

export function federalNightTable(): SeoBenchmarkTable {
  return {
    title: 'Federal Night Pay by Shift',
    subtitle: 'Hours that earn the 10% General Schedule night pay, the wage grade rate for the same shift, and what each adds at $25 an hour',
    headers: ['Shift', 'GS night hours', 'GS night pay', 'Wage grade rate', 'Wage grade pay'],
    rows: NIGHT_SHIFTS.map(([s, e]) => {
      const gs = gsNightHours(s, e);
      const wg = wageGradeShift(s, e);
      const hours = shiftMinutes(s, e) / 60;
      return [`${clock(s)} – ${clock(e)}`, `${gs} of ${hours}`, money(gs * 2.5), wg ? `${wg.pct}%` : 'None', money((hours * 25 * (wg?.pct ?? 0)) / 100)];
    }),
    note: 'For shifts without an unpaid meal break. General Schedule employees are paid only for the hours between 6 p.m. and 6 a.m.; wage grade employees are paid one rate for the whole shift.',
  };
}
