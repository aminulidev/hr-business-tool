// ---------------------------------------------------------------------------
// US federal holidays, computed from the rules in 5 U.S.C. § 6103
// ---------------------------------------------------------------------------
// Used by the business day calculator and the holiday pay article. A holiday
// that falls on a Saturday is observed the Friday before, and one that falls on
// a Sunday the Monday after, which is the rule for federal offices; a private
// employer can choose another day.

export interface FederalHoliday {
  /** Short name used in the calculators */
  name: string;
  /** Calendar date of the holiday itself */
  actual: Date;
  /** Day federal offices close; differs from `actual` only on weekends */
  observed: Date;
}

/** The nth given weekday of a month (month 0–11, weekday 0 = Sunday) */
function nthWeekday(year: number, month: number, weekday: number, n: number): Date {
  const first = new Date(year, month, 1).getDay();
  return new Date(year, month, 1 + ((weekday - first + 7) % 7) + (n - 1) * 7);
}

function lastWeekday(year: number, month: number, weekday: number): Date {
  const last = new Date(year, month + 1, 0);
  return new Date(year, month, last.getDate() - ((last.getDay() - weekday + 7) % 7));
}

function fixed(name: string, year: number, month: number, day: number): FederalHoliday {
  const actual = new Date(year, month, day);
  const dow = actual.getDay();
  return { name, actual, observed: dow === 6 ? new Date(year, month, day - 1) : dow === 0 ? new Date(year, month, day + 1) : actual };
}

const floating = (name: string, date: Date): FederalHoliday => ({ name, actual: date, observed: date });

/** The 11 federal holidays of a calendar year, in date order */
export function federalHolidays(year: number): FederalHoliday[] {
  return [
    fixed("New Year's Day", year, 0, 1),
    floating('MLK Jr. Day', nthWeekday(year, 0, 1, 3)),
    floating("Presidents' Day", nthWeekday(year, 1, 1, 3)),
    floating('Memorial Day', lastWeekday(year, 4, 1)),
    fixed('Juneteenth', year, 5, 19),
    fixed('Independence Day', year, 6, 4),
    floating('Labor Day', nthWeekday(year, 8, 1, 1)),
    floating('Columbus Day', nthWeekday(year, 9, 1, 2)),
    fixed('Veterans Day', year, 10, 11),
    floating('Thanksgiving', nthWeekday(year, 10, 4, 4)),
    fixed('Christmas Day', year, 11, 25),
  ];
}

/** "Friday, December 25" */
export const formatHoliday = (d: Date) => d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
