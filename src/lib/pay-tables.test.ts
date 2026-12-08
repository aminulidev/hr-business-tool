import { describe, expect, it } from 'vitest';
import { clock, holidayPayTable, leaveTimeTable, lunchScheduleTable, minutesToDecimalTable, paidHours, timeAndAHalfTable, weekWithOvertime } from './pay-tables';

const row = (t: { rows: string[][] }, first: string) => t.rows.find((r) => r[0] === first);

describe('pay tables', () => {
  it('time and a half for the rates people search for', () => {
    const t = timeAndAHalfTable();
    expect(row(t, '$27/hr')).toEqual(['$27/hr', '$40.50', '$54.00', '$1,282.50', '$1,485.00']); // 1,080 + 5 × 40.50; + 10 × 40.50
    expect(row(t, '$15.50/hr')!.slice(0, 3)).toEqual(['$15.50/hr', '$23.25', '$31.00']);
    expect(row(t, '$22/hr')![1]).toBe('$33.00');
    expect(weekWithOvertime(20, 38)).toBe(760);
  });

  it('holiday shifts', () => {
    expect(row(holidayPayTable(), '$18/hr')).toEqual(['$18/hr', '$27.00', '$216.00', '$36.00', '$288.00', '$432.00']);
    expect(row(holidayPayTable(), '$17/hr')!.slice(1, 3)).toEqual(['$25.50', '$204.00']);
  });

  it('shifts with a lunch break, including overnight', () => {
    const t = lunchScheduleTable();
    expect(row(t, '8:00 AM – 5:00 PM')).toEqual(['8:00 AM – 5:00 PM', '9.00', '8.50', '8.25', '8.00', '42.50', '40.00']);
    expect(row(t, '9:00 AM – 5:00 PM')![4]).toBe('7.00');
    expect(row(t, '11:00 PM – 7:00 AM')![2]).toBe('7.50');
    expect(row(t, '7:00 PM – 7:00 AM')![1]).toBe('12.00');
    expect(paidHours(22 * 60, 6 * 60 + 30, 30)).toBe(8);
  });

  it('minutes to decimal hours', () => {
    const cells = minutesToDecimalTable().rows.flatMap((r) => [0, 2, 4, 6].map((i) => [r[i], r[i + 1]]));
    const at = Object.fromEntries(cells);
    expect(Object.keys(at)).toHaveLength(60);
    expect([at['1'], at['6'], at['15'], at['20'], at['40'], at['45'], at['60']]).toEqual(['0.02', '0.10', '0.25', '0.33', '0.67', '0.75', '1.00']);
  });

  it('clock-out time for eight paid hours', () => {
    expect(row(leaveTimeTable(), '8:00 AM')).toEqual(['8:00 AM', '4:30 PM', '4:45 PM', '5:00 PM']);
    expect([clock(0), clock(720), clock(1441)]).toEqual(['12:00 AM', '12:00 PM', '12:01 AM']);
  });
});
