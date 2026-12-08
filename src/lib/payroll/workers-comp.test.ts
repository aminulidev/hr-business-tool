import { describe, expect, it } from 'vitest';
import { WC_MEDIAN_INDEX, WC_STATE_FUND_ONLY, WC_STATE_INDEX, computeWorkersComp } from './workers-comp';

describe('computeWorkersComp', () => {
  it('multiplies payroll per $100, rate and mod', () => {
    // 1,000,000 ÷ 100 × $5 = $50,000; × 1.2 = $60,000
    const r = computeWorkersComp({ classes: [{ payroll: 1_000_000, rate: 5 }], mod: 1.2, employees: 20 });
    expect(r.manualPremium).toBeCloseTo(50_000, 6);
    expect(r.modEffect).toBeCloseTo(10_000, 6);
    expect(r.total).toBeCloseTo(60_000, 6);
    expect(r.perMonth).toBeCloseTo(5_000, 6);
    expect(r.perEmployee).toBeCloseTo(3_000, 6);
    expect(r.perHour).toBeCloseTo(60_000 / 41_600, 6);
    expect(r.pctOfPayroll).toBeCloseTo(6, 6);
  });

  it('rates each class on its own payroll, then applies mod, credit and fees in order', () => {
    // 200,000 at $0.20 = $400; 300,000 at $6 = $18,000; sum $18,400; × 0.9 = $16,560; − 5% = $15,732; + $250
    const r = computeWorkersComp({ classes: [{ payroll: 200_000, rate: 0.2 }, { payroll: 300_000, rate: 6 }], mod: 0.9, adjustmentPct: -5, fees: 250 });
    expect(r.lines.map((l) => Math.round(l.premium))).toEqual([400, 18_000]);
    expect(r.total).toBeCloseTo(15_982, 6);
    expect(r.perEmployee).toBeNull();
  });

  it('leaves the extra half of overtime out of the rated payroll', () => {
    // $30,000 of overtime at time and a half holds $10,000 of extra pay
    const r = computeWorkersComp({ classes: [{ payroll: 500_000, rate: 4 }], overtimePay: 30_000 });
    expect(r.excluded).toBeCloseTo(10_000, 6);
    expect(r.total).toBeCloseTo(19_600, 6); // 490,000 ÷ 100 × 4
  });

  it('survives empty input', () => {
    expect(computeWorkersComp({ classes: [] })).toMatchObject({ total: 0, pctOfPayroll: 0, perHour: null });
  });
});

describe('state index', () => {
  it('holds the 50 states and DC in ranking order', () => {
    expect(new Set(WC_STATE_INDEX.map((s) => s.state)).size).toBe(51);
    expect(WC_STATE_INDEX.every((s, i) => i === 0 || s.index <= WC_STATE_INDEX[i - 1].index)).toBe(true);
    // Georgia is 100% of the study median
    expect(WC_MEDIAN_INDEX).toBe(1.09);
    expect(WC_STATE_FUND_ONLY.every((n) => WC_STATE_INDEX.some((s) => s.state === n))).toBe(true);
  });
});
