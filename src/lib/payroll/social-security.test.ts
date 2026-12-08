import { describe, expect, it } from 'vitest';
import {
  averageMonthlyEarnings,
  benefitAtAge,
  breakEvenAge,
  claimingFactor,
  earningsTestWithheld,
  estimateSocialSecurity,
  primaryInsuranceAmount,
  SSA_FIGURES,
  ssaWageBase,
} from './social-security';

// Every expected number below was worked out by hand from the Federal Register
// notices named in social-security.ts, not read back from the code.

const base = { annualEarnings: 60000, currentAge: 45, yearsWorked: 20, stopWorkingAge: 67, claimingAge: 67 };

describe('SSA figures', () => {
  it('carries the published 2026 and 2027 amounts', () => {
    expect(SSA_FIGURES[2026].bendPoints).toEqual([1286, 7749]);
    expect(SSA_FIGURES[2027].bendPoints).toEqual([1340, 8077]);
    expect(ssaWageBase(2026)).toBe(184500);
    expect(ssaWageBase(2027)).toBe(192300);
    // The monthly exempt amounts in the notices are one twelfth of the yearly ones
    expect(SSA_FIGURES[2026].earningsTest.underFullAge / 12).toBe(2040);
    expect(SSA_FIGURES[2026].earningsTest.yearOfFullAge / 12).toBe(5430);
    expect(SSA_FIGURES[2027].earningsTest.underFullAge / 12).toBe(2130);
    expect(SSA_FIGURES[2027].earningsTest.yearOfFullAge / 12).toBe(5660);
  });
});

describe('primary insurance amount', () => {
  it('2026: AIME of $5,000', () => {
    // 1,286 × 90% = 1,157.40; (5,000 − 1,286) × 32% = 1,188.48; total 2,345.88, down to the dime
    expect(primaryInsuranceAmount(5000, 2026).pia).toBe(2345.8);
  });

  it('2026: AIME above the second bend point', () => {
    // 1,157.40 + 6,463 × 32% = 2,068.16 + (10,000 − 7,749) × 15% = 337.65 → 3,563.21
    const { pia, bands } = primaryInsuranceAmount(10000, 2026);
    expect(pia).toBe(3563.2);
    expect(bands.map((b) => b.amount)).toEqual([1157.4, 2068.16, 337.65]);
  });

  it('2027: AIME of $5,000', () => {
    // 1,340 × 90% = 1,206.00; 3,660 × 32% = 1,171.20; total 2,377.20
    expect(primaryInsuranceAmount(5000, 2027).pia).toBe(2377.2);
  });

  it('below the first bend point only the 90% slice counts', () => {
    expect(primaryInsuranceAmount(1000, 2026)).toMatchObject({ pia: 900, bands: [{ amount: 900 }, { amount: 0 }, { amount: 0 }] });
  });
});

describe('average indexed monthly earnings', () => {
  it('divides by 420 months, rounds down, and counts at most 35 years up to the wage base', () => {
    expect(averageMonthlyEarnings(60000, 35, 2026)).toBe(5000);
    expect(averageMonthlyEarnings(60000, 50, 2026)).toBe(5000);
    expect(averageMonthlyEarnings(75000, 20, 2026)).toBe(3571); // 3,571.43
    expect(averageMonthlyEarnings(500000, 35, 2026)).toBe(15375); // 184,500 ÷ 12
  });
});

describe('claiming age', () => {
  it('matches the statutory reductions and credits for a full retirement age of 67', () => {
    expect([62, 63, 64, 65, 66, 67, 68, 69, 70].map((a) => Math.round(claimingFactor(a) * 10000) / 100)).toEqual([70, 75, 80, 86.67, 93.33, 100, 108, 116, 124]);
    expect(claimingFactor(60)).toBeCloseTo(0.7, 10);
    expect(claimingFactor(75)).toBeCloseTo(1.24, 10);
  });

  it('pays whole dollars', () => {
    expect(benefitAtAge(2345.8, 62)).toBe(1642); // 1,642.06
    expect(benefitAtAge(2345.8, 67)).toBe(2345);
    expect(benefitAtAge(2345.8, 70)).toBe(2908); // 2,908.79
  });

  it('finds the break-even ages', () => {
    expect(breakEvenAge(62, 67)).toBeCloseTo(78.667, 2); // (67 − 43.4) ÷ 0.3
    expect(breakEvenAge(62, 70)).toBeCloseTo(80.37, 2); // (86.8 − 43.4) ÷ 0.54
    expect(breakEvenAge(67, 70)).toBeCloseTo(82.5, 5); // (86.8 − 67) ÷ 0.24
  });
});

describe('estimateSocialSecurity', () => {
  it('counts the years still to be worked, not only the years already behind', () => {
    const r = estimateSocialSecurity(base)!; // 20 + 22 = 42 years, 35 count
    expect(r).toMatchObject({ futureYears: 22, totalYears: 42, zeroYears: 0, aime: 5000, pia: 2345.8, monthly: 2345, annual: 28140, oneMoreYear: 0, eligible: true });
  });

  it('averages in zero years when the career is short', () => {
    const r = estimateSocialSecurity({ ...base, stopWorkingAge: 45 })!; // 60,000 × 20 ÷ 420 = 2,857.14
    expect(r).toMatchObject({ futureYears: 0, totalYears: 20, zeroYears: 15, aime: 2857 });
    expect(r.pia).toBe(1660.1); // 1,157.40 + 1,571 × 32% = 502.72 → 1,660.12
    expect(r.oneMoreYear).toBe(45.7); // AIME 3,000: 1,157.40 + 1,714 × 32% = 548.48 → 1,705.80, less 1,660.10
  });

  it('pays the chosen age and totals each age from its own start', () => {
    const r = estimateSocialSecurity({ ...base, claimingAge: 62, lifeAge: 85 })!;
    expect(r.monthly).toBe(1642);
    expect(r.rows.find((x) => x.age === 62)!.total).toBe(1642 * 12 * 23);
    expect(r.rows.find((x) => x.age === 70)!.total).toBe(2908 * 12 * 15);
  });

  it('needs 40 credits', () => {
    const nine = estimateSocialSecurity({ ...base, yearsWorked: 9, stopWorkingAge: 45 })!;
    expect(nine).toMatchObject({ credits: 36, eligible: false, monthly: 0 });
    expect(estimateSocialSecurity({ ...base, yearsWorked: 10, stopWorkingAge: 45 })!.eligible).toBe(true);
    // $3,780 a year buys two 2026 credits, so 10 years give 20
    expect(estimateSocialSecurity({ ...base, annualEarnings: 3780, yearsWorked: 10, stopWorkingAge: 45 })!.credits).toBe(20);
  });

  it('caps pay at the wage base', () => {
    const r = estimateSocialSecurity({ ...base, annualEarnings: 300000 })!;
    expect(r).toMatchObject({ capped: true, countedEarnings: 184500, aime: 15375 });
    expect(r.pia).toBe(4369.4); // 1,157.40 + 2,068.16 + 7,626 × 15% = 1,143.90 → 4,369.46
  });

  it('returns null when there is nothing to estimate', () => {
    expect(estimateSocialSecurity({ ...base, annualEarnings: 0 })).toBeNull();
    expect(estimateSocialSecurity({ ...base, annualEarnings: NaN })).toBeNull();
    expect(estimateSocialSecurity({ ...base, yearsWorked: 0, stopWorkingAge: 45 })).toBeNull();
  });
});

describe('retirement earnings test', () => {
  it('withholds $1 per $2, or $1 per $3 in the year of full retirement age', () => {
    expect(earningsTestWithheld(40000, 2026)).toBe(7760); // (40,000 − 24,480) ÷ 2
    expect(earningsTestWithheld(40000, 2027)).toBe(7220); // (40,000 − 25,560) ÷ 2
    expect(earningsTestWithheld(80000, 2026, true)).toBeCloseTo(4946.67, 2); // (80,000 − 65,160) ÷ 3
    expect(earningsTestWithheld(20000, 2026)).toBe(0);
  });
});
