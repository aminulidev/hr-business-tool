import { describe, expect, it } from 'vitest';
import { federalHolidays, formatHoliday } from './federal-holidays';

const list = (year: number, key: 'actual' | 'observed') => federalHolidays(year).map((h) => formatHoliday(h[key]));

// Checked against a calendar and the rules in 5 U.S.C. § 6103, not read back from the code.
describe('federal holidays', () => {
  it('2026: July 4 is a Saturday, so it is observed on Friday', () => {
    expect(list(2026, 'observed')).toEqual([
      'Thursday, January 1', 'Monday, January 19', 'Monday, February 16', 'Monday, May 25', 'Friday, June 19', 'Friday, July 3',
      'Monday, September 7', 'Monday, October 12', 'Wednesday, November 11', 'Thursday, November 26', 'Friday, December 25',
    ]);
    expect(list(2026, 'actual')[5]).toBe('Saturday, July 4');
  });

  it('2027: Juneteenth and Christmas fall on Saturday, July 4 on Sunday', () => {
    expect(list(2027, 'observed')).toEqual([
      'Friday, January 1', 'Monday, January 18', 'Monday, February 15', 'Monday, May 31', 'Friday, June 18', 'Monday, July 5',
      'Monday, September 6', 'Monday, October 11', 'Thursday, November 11', 'Thursday, November 25', 'Friday, December 24',
    ]);
    expect([4, 5, 10].map((i) => list(2027, 'actual')[i])).toEqual(['Saturday, June 19', 'Sunday, July 4', 'Saturday, December 25']);
  });

  it('a Saturday New Year\'s Day is observed in the year before', () => {
    const [ny] = federalHolidays(2028);
    expect(ny.actual.getFullYear()).toBe(2028);
    expect([ny.observed.getFullYear(), formatHoliday(ny.observed)]).toEqual([2027, 'Friday, December 31']);
  });
});
