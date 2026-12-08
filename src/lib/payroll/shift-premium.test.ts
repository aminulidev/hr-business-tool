import { describe, expect, it } from 'vitest';
import { federalHazardPay, gsNightHours, minutesInWindow, parseClock, premiumWeek, wageGradeShift } from './shift-premium';

const at = (h: number, m = 0) => h * 60 + m;

describe('premiumWeek', () => {
  it('matches the examples printed in 29 CFR 778.110', () => {
    // (a) $12 an hour, 46 hours: $588
    expect(premiumWeek({ baseRate: 12, rows: [{ hours: 46, premium: 0, kind: 'hourly' }] }).total).toBeCloseTo(588, 2);
    // (b) the same week with a $46 bonus: regular rate $13, total $637
    const b = premiumWeek({ baseRate: 12, rows: [{ hours: 46, premium: 0, kind: 'hourly' }], lumpSum: 46 });
    expect(b.regularRate).toBeCloseTo(13, 6);
    expect(b.total).toBeCloseTo(637, 2);
  });

  it('weights two rates in a week with overtime', () => {
    // 40 h × $20 + 10 h × $23 = $1,030; ÷ 50 = $20.60; + 10 × $10.30 = $1,133
    const r = premiumWeek({ baseRate: 20, rows: [{ hours: 40, premium: 0, kind: 'hourly' }, { hours: 10, premium: 3, kind: 'hourly' }] });
    expect(r.premiumPay).toBeCloseTo(30, 6);
    expect(r.regularRate).toBeCloseTo(20.6, 6);
    expect(r.overtimePremium).toBeCloseTo(103, 6);
    expect(r.total).toBeCloseTo(1133, 6);
    // Without the premium: 40 × $20 + 10 × $30
    expect(r.withoutPremium).toBeCloseTo(1100, 6);
  });

  it('takes percent premiums on the base rate and stacks a weekend premium without adding hours', () => {
    // 24 h × $30 + 12 h × $33 = $1,116; weekend 12 h × $2 = $24
    const r = premiumWeek({ baseRate: 30, rows: [{ hours: 24, premium: 0, kind: 'percent' }, { hours: 12, premium: 10, kind: 'percent' }, { hours: 12, premium: 2, kind: 'hourly', stacked: true }] });
    expect(r.totalHours).toBe(36);
    expect(r.rowPremiums).toEqual([0, 36, 24]);
    expect(r.total).toBeCloseTo(1140, 6);
    expect(r.overtimeHours).toBe(0);
  });

  it('leaves overtime out for an exempt employee and survives an empty week', () => {
    expect(premiumWeek({ baseRate: 20, rows: [{ hours: 50, premium: 10, kind: 'percent' }], overtime: false }).total).toBeCloseTo(1100, 6);
    expect(premiumWeek({ baseRate: 20, rows: [] })).toMatchObject({ total: 0, regularRate: 0, effectiveRate: 0 });
  });
});

describe('night hours', () => {
  it('reads clock times', () => {
    expect(parseClock('19:30')).toBe(1170);
    expect(parseClock('24:00')).toBeNull();
    expect(parseClock('')).toBeNull();
  });

  it('counts the part of a shift inside a window that crosses midnight', () => {
    expect(minutesInWindow(at(19), at(7), at(18), at(6))).toBe(660); // 7 PM–6 AM
    expect(minutesInWindow(at(4), at(12), at(18), at(6))).toBe(120); // 4–6 AM
    expect(minutesInWindow(at(8), at(17), at(18), at(6))).toBe(0);
    expect(minutesInWindow(at(14), at(14), at(18), at(6))).toBe(720); // a 24-hour shift holds the whole window
    expect(minutesInWindow(at(5), at(19), at(18), at(6))).toBe(120); // an hour at each end
  });

  it('counts General Schedule night hours less a meal', () => {
    expect(gsNightHours(at(15), at(23))).toBe(5);
    expect(gsNightHours(at(23), at(7, 30), 30)).toBe(6.5);
  });

  it('picks the wage grade shift by the majority of hours', () => {
    expect(wageGradeShift(at(11, 30), at(20))?.pct).toBe(7.5); // OPM's own example, meal included
    expect(wageGradeShift(at(15), at(23))?.pct).toBe(7.5);
    expect(wageGradeShift(at(23), at(7))?.pct).toBe(10);
    expect(wageGradeShift(at(19), at(7))?.pct).toBe(10); // 8 of 12 hours after 11 PM
    expect(wageGradeShift(at(11), at(19))).toBeNull(); // 4 of 8 hours is not a majority
    expect(wageGradeShift(at(7), at(15))).toBeNull();
  });
});

it('pays federal hazard pay for every hour of the day', () => {
  // 3 days × 8 h × $30 = $720; 25% = $180
  expect(federalHazardPay(30, 3, 8, 25)).toEqual({ hours: 24, basePay: 720, differential: 180, perHour: 7.5 });
});
