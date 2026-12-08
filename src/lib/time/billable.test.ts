import { describe, expect, it } from 'vitest';
import { billEntries, billableTarget, computeUtilization, parseEntry, roundUpMinutes } from './billable';

describe('time entries', () => {
  it('rounds up to the increment', () => {
    expect([1, 6, 7, 12, 13, 55, 60, 61].map((m) => roundUpMinutes(m, 6))).toEqual([6, 6, 12, 12, 18, 60, 60, 66]);
    expect([1, 15, 16, 46].map((m) => roundUpMinutes(m, 15))).toEqual([15, 15, 30, 60]);
    expect(roundUpMinutes(0, 6)).toBe(0);
    expect(roundUpMinutes(0.4 * 60, 6)).toBe(24); // no extra step from 24.000000000000004
  });

  it('reads the ways people write a time entry', () => {
    expect(parseEntry('12 call with client')).toEqual({ minutes: 12, note: 'call with client' });
    expect(parseEntry('1:25 - draft motion')).toEqual({ minutes: 85, note: 'draft motion' });
    expect(parseEntry('1h 5m')).toEqual({ minutes: 65, note: '' });
    expect(parseEntry('2h review')).toEqual({ minutes: 120, note: 'review' });
    expect(parseEntry('0.4, email')).toEqual({ minutes: 24, note: 'email' });
    expect(parseEntry('45min')).toEqual({ minutes: 45, note: '' });
    expect(parseEntry('1.5 hours')).toEqual({ minutes: 90, note: '' });
    expect(parseEntry('call 12')).toBeNull();
    expect(parseEntry('12x')).toBeNull();
  });

  it('bills each entry and shows what rounding adds', () => {
    // 4 → 0.1, 17 → 0.3, 50 → 0.9: 1.3 h at $250 = $325; worked 71 min = 1.1833 h
    const r = billEntries('4 email\n17 call\n\n50 draft\nlunch', 6, 250);
    expect(r.lines.map((l) => l.billedHours.toFixed(1))).toEqual(['0.1', '0.3', '0.9', '0.0']);
    expect(r.lines[3].minutes).toBeNull();
    expect(r.billedHours).toBeCloseTo(1.3, 9);
    expect(r.fee).toBeCloseTo(325, 9);
    expect(r.roundingHours).toBeCloseTo(1.3 - 71 / 60, 9);
  });
});

it('utilization, effective rate and the year', () => {
  // 30 of 40 hours; 30 × $200 = $6,000; 90% collected = $5,400; ÷ 40 = $135; × 48 weeks
  const r = computeUtilization({ totalHours: 40, nonBillableHours: 10, rate: 200, period: 'week', weeks: 48, collectedPct: 90 });
  expect(r).toMatchObject({ billable: 30, utilization: 75, value: 6000, collected: 5400, effectiveRate: 135, yearHours: 1440, yearCollected: 259200 });
  // A month is 48 ÷ 52 of a twelfth of the year
  expect(computeUtilization({ totalHours: 160, nonBillableHours: 40, rate: 100, period: 'month', weeks: 52 }).yearHours).toBe(1440);
  expect(computeUtilization({ totalHours: 0, nonBillableHours: 5, rate: 100, period: 'year', weeks: 50 }).utilization).toBe(0);
});

it('a yearly target per day and week', () => {
  // 260 − 15 − 10 = 235 days; 1,880 ÷ 235 = 8 a day, 40 a week; at 80% billable, 10 hours at work
  expect(billableTarget({ target: 1880, vacationDays: 15, holidays: 10, utilizationPct: 80, rate: 100 })).toMatchObject({ days: 235, perDay: 8, perWeek: 40, atWorkPerDay: 10, value: 188000 });
});
