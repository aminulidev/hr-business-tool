import { describe, expect, it } from 'vitest';
import { __test } from './2026';
import {
  calculatePaycheck,
  FEDERAL_STANDARD_DEDUCTION,
  PERIODS_PER_YEAR,
  SOCIAL_SECURITY_WAGE_BASE,
  TAX_YEAR,
  W4_CHILD_CREDIT,
  W4_OTHER_DEPENDENT_CREDIT,
  type FilingStatus,
  type PaycheckInput,
  type StateCode,
} from './index';
import { STATE_CODES } from '../state-pages';

// ---------------------------------------------------------------------------
// Golden values below are computed BY HAND from the published 2026 tables
// (IRS Rev. Proc. 2025-32 brackets, SSA 2026 wage base, state publications
// cited at the top of 2026.ts). They deliberately do not reuse the
// engine's schedule helpers, so a wrong constant or a broken bracket walk
// fails here instead of on the live site.
// ---------------------------------------------------------------------------

const base = (over: Partial<PaycheckInput> = {}): PaycheckInput => ({
  state: 'TX',
  hourlyRate: 25,
  regularHoursPerWeek: 40,
  overtimeHoursPerWeek: 0,
  overtimeMultiplier: 1.5,
  payFrequency: 'bi-weekly',
  filingStatus: 'single',
  stateAllowances: 0,
  ...over,
});

const line = (r: ReturnType<typeof calculatePaycheck>, key: string) =>
  r.deductions.find((d) => d.key === key);

describe(`federal income tax (${TAX_YEAR} percentage method, standard W-4)`, () => {
  it('uses the 2026 standard deductions', () => {
    expect(FEDERAL_STANDARD_DEDUCTION).toEqual({ single: 16100, married: 32200, hoh: 24150 });
  });

  it.each<[number, FilingStatus, number]>([
    // $52,000 single: taxable 35,900 → 1,240 + (35,900 − 12,400) × 12% = 4,060
    [52000, 'single', 4060],
    // $31,200 single ($15/hr): taxable 15,100 → 1,240 + 2,700 × 12% = 1,564
    [31200, 'single', 1564],
    // $120,000 single: taxable 103,900 → 5,800 + (103,900 − 50,400) × 22% = 17,570
    [120000, 'single', 17570],
    // $100,000 married: taxable 67,800 → 2,480 + (67,800 − 24,800) × 12% = 7,640
    [100000, 'married', 7640],
    // $60,000 head of household: taxable 35,850 → 1,770 + (35,850 − 17,700) × 12% = 3,948
    [60000, 'hoh', 3948],
  ])('withholds the hand-computed amount for $%i (%s)', (wages, status, expected) => {
    expect(__test.federalIncomeTax(wages, status)).toBeCloseTo(expected, 2);
  });

  it('withholds nothing at or below the standard deduction', () => {
    expect(__test.federalIncomeTax(16100, 'single')).toBe(0);
    expect(__test.federalIncomeTax(15000, 'single')).toBe(0);
    expect(__test.federalIncomeTax(0, 'married')).toBe(0);
  });

  it('is monotonic in wages for every filing status', () => {
    for (const status of ['single', 'married', 'hoh'] as FilingStatus[]) {
      let prev = -1;
      for (let w = 0; w <= 800000; w += 2500) {
        const t = __test.federalIncomeTax(w, status);
        expect(t).toBeGreaterThanOrEqual(prev);
        prev = t;
      }
    }
  });
});

describe(`W-4 Steps 2–4 (${TAX_YEAR} Pub. 15-T Worksheet 1A)`, () => {
  it('Step 2 checkbox uses the half-width schedule: $52,000 single → $7,025 (table: 2,900 + 22% over 33,250)', () => {
    expect(__test.federalIncomeTax(52000, 'single', { multipleJobs: true })).toBeCloseTo(7025, 2);
    // $100,000 married, box checked → 5,800 + (100,000 − 66,500) × 22% = 13,170
    expect(__test.federalIncomeTax(100000, 'married', { multipleJobs: true })).toBeCloseTo(13170, 2);
    // the checkbox 0% band is half the standard deduction: $8,050 single, $16,100 married
    expect(__test.federalIncomeTax(8050, 'single', { multipleJobs: true })).toBe(0);
    expect(__test.federalIncomeTax(8060, 'single', { multipleJobs: true })).toBeCloseTo(1, 2);
    expect(__test.federalIncomeTax(16100, 'married', { multipleJobs: true })).toBe(0);
  });

  it('Step 3 credits reduce annual withholding but never below zero', () => {
    expect(W4_CHILD_CREDIT).toBe(2200);
    expect(W4_OTHER_DEPENDENT_CREDIT).toBe(500);
    expect(__test.federalIncomeTax(52000, 'single', { dependentsCredit: 2200 })).toBeCloseTo(1860, 2); // 4,060 − 2,200
    expect(__test.federalIncomeTax(52000, 'single', { dependentsCredit: 4400 })).toBe(0);
  });

  it('Step 4(a) other income and 4(b) deductions move the taxable amount', () => {
    // 52,000 + 10,000 − 16,100 = 45,900 → 1,240 + 33,500 × 12% = 5,260
    expect(__test.federalIncomeTax(52000, 'single', { otherIncome: 10000 })).toBeCloseTo(5260, 2);
    // 52,000 − 5,000 − 16,100 = 30,900 → 1,240 + 18,500 × 12% = 3,460
    expect(__test.federalIncomeTax(52000, 'single', { deductions: 5000 })).toBeCloseTo(3460, 2);
  });

  it('Step 4(c) adds the flat amount every paycheck and flows through calculatePaycheck', () => {
    expect(__test.federalIncomeTax(52000, 'single', { extraWithholdingPerPeriod: 50 }, 26)).toBeCloseTo(4060 + 1300, 2);
    const plain = calculatePaycheck(base());
    const withW4 = calculatePaycheck(base({ w4: { multipleJobs: true, dependentsCredit: 2200, extraWithholdingPerPeriod: 50 } }));
    expect(line(plain, 'federal')?.annual).toBe(4060);
    expect(line(withW4, 'federal')?.annual).toBe(7025 - 2200 + 1300);
    expect(line(withW4, 'federal')?.label).toContain('W-4 Steps 2–4');
    expect(line(withW4, 'social-security')?.annual).toBe(line(plain, 'social-security')?.annual);
  });
});

describe('FICA', () => {
  it('caps Social Security at the 2026 wage base and adds 0.9% Medicare above $200k', () => {
    // $100/hr × 40 × 52 = $208,000
    const r = calculatePaycheck(base({ hourlyRate: 100 }));
    expect(SOCIAL_SECURITY_WAGE_BASE).toBe(184500);
    expect(line(r, 'social-security')!.annual).toBeCloseTo(184500 * 0.062, 2); // 11,439.00
    // 208,000 × 1.45% + (208,000 − 200,000) × 0.9% = 3,016 + 72
    expect(line(r, 'medicare')!.annual).toBeCloseTo(3088, 2);
  });

  it('applies the full 6.2% + 1.45% below the caps', () => {
    const r = calculatePaycheck(base());
    expect(line(r, 'social-security')!.annual).toBeCloseTo(3224, 2);
    expect(line(r, 'medicare')!.annual).toBeCloseTo(754, 2);
  });
});

describe('calculatePaycheck — full paycheck, Texas $25/hr bi-weekly single', () => {
  const r = calculatePaycheck(base());

  it('has only federal + FICA lines in a no-income-tax state', () => {
    expect(r.deductions.map((d) => d.key)).toEqual(['federal', 'social-security', 'medicare']);
  });

  it('matches hand-computed gross, deductions and net', () => {
    expect(r.grossAnnual).toBe(52000);
    expect(r.grossPerPeriod).toBe(2000);
    expect(line(r, 'federal')!.annual).toBeCloseTo(4060, 2);
    expect(r.totalDeductionsAnnual).toBeCloseTo(8038, 2);
    expect(r.netAnnual).toBeCloseTo(43962, 2);
    expect(r.netPerPeriod).toBeCloseTo(1690.85, 2);
    expect(r.netPerHour).toBeCloseTo(43962 / 2080, 2);
    expect(r.effectiveRate).toBeCloseTo(8038 / 52000, 6);
  });
});

describe('pre-tax deductions', () => {
  it('401(k) lowers income tax but not FICA', () => {
    const r = calculatePaycheck(base({ preTaxRetirementAnnual: 5200 }));
    // federal on 46,800: taxable 30,700 → 1,240 + 18,300 × 12% = 3,436
    expect(line(r, 'federal')!.annual).toBeCloseTo(3436, 2);
    expect(line(r, 'social-security')!.annual).toBeCloseTo(3224, 2);
    expect(line(r, 'retirement')!.annual).toBe(5200);
  });

  it('Section 125 benefits lower both income tax and FICA', () => {
    const r = calculatePaycheck(base({ preTaxBenefitsAnnual: 2600 }));
    // federal on 49,400: taxable 33,300 → 1,240 + 20,900 × 12% = 3,748
    expect(line(r, 'federal')!.annual).toBeCloseTo(3748, 2);
    expect(line(r, 'social-security')!.annual).toBeCloseTo(49400 * 0.062, 2);
    expect(line(r, 'medicare')!.annual).toBeCloseTo(49400 * 0.0145, 2);
  });

  it('never lets pre-tax amounts exceed gross', () => {
    const r = calculatePaycheck(base({ preTaxRetirementAnnual: 1e9, preTaxBenefitsAnnual: 1e9 }));
    expect(line(r, 'federal')!.annual).toBe(0);
    expect(line(r, 'social-security')!.annual).toBe(0);
    expect(r.netAnnual).toBeGreaterThanOrEqual(0);
  });
});

describe('overtime and pay frequency', () => {
  it('pays overtime at the multiplier on top of regular hours', () => {
    const r = calculatePaycheck(base({ hourlyRate: 32, overtimeHoursPerWeek: 5, payFrequency: 'weekly' }));
    // (32 × 40) + (32 × 1.5 × 5) = 1,280 + 240 = 1,520 / week
    expect(r.grossPerPeriod).toBe(1520);
    expect(r.grossAnnual).toBe(1520 * 52);
  });

  it('annual totals do not depend on pay frequency', () => {
    const annuals = (Object.keys(PERIODS_PER_YEAR) as PaycheckInput['payFrequency'][]).map(
      (payFrequency) => calculatePaycheck(base({ payFrequency })).netAnnual,
    );
    expect(new Set(annuals).size).toBe(1);
  });
});

describe('state engines — hand-computed flat-tax checks on $52,000', () => {
  it('Illinois: 4.95% after $2,925 per allowance', () => {
    expect(__test.illinoisIncomeTax(52000, 1)).toBeCloseTo((52000 - 2925) * 0.0495, 2); // 2,429.21
    expect(__test.illinoisIncomeTax(52000, 0)).toBeCloseTo(2574, 2);
  });
  it('Michigan: 4.25% after $5,900 per exemption', () => {
    expect(__test.michiganIncomeTax(52000, 1)).toBeCloseTo(1959.25, 2);
  });
  it('Indiana: 2.95% after $1,000 per exemption', () => {
    expect(__test.indianaIncomeTax(52000, 1)).toBeCloseTo(1504.5, 2);
  });
  it('Colorado: 4.40% after the $5,500 that applies without a Form DR 0004', () => {
    expect(__test.coloradoIncomeTax(52000, 'single')).toBeCloseTo(2046, 2);
    expect(__test.coloradoIncomeTax(52000, 'married')).toBeCloseTo(1804, 2);
  });
  it('Pennsylvania: 3.07% flat + 0.07% UC employee tax', () => {
    const r = calculatePaycheck(base({ state: 'PA' }));
    expect(line(r, 'state')!.annual).toBeCloseTo(1596.4, 2);
    expect(line(r, 'sdi')!.annual).toBeCloseTo(36.4, 2);
  });
  it('Colorado FAMLI is 0.44% of FICA wages (2026 premium 0.88%, half employee)', () => {
    const r = calculatePaycheck(base({ state: 'CO' }));
    expect(line(r, 'pfl')!.annual).toBeCloseTo(228.8, 2);
  });
  it('Kentucky: 3.50% after the $3,360 standard deduction (H.B. 1)', () => {
    expect(__test.kentuckyIncomeTax(52000)).toBeCloseTo(1702.4, 2);
  });
  it('North Carolina: withholds at 4.09% (3.99% tax + 0.10) after $12,750, also for a married employee', () => {
    expect(__test.northCarolinaIncomeTax(52000, 'single', 0)).toBeCloseTo(1605.33, 2);
    expect(__test.northCarolinaIncomeTax(52000, 'married', 0)).toBeCloseTo(1605.33, 2);
    expect(__test.northCarolinaIncomeTax(52000, 'married', 5)).toBeCloseTo(1094.08, 2); // 26,750 × 4.09%
    expect(__test.northCarolinaIncomeTax(52000, 'hoh', 0)).toBeCloseTo(1344.59, 2); // 32,875 × 4.09%
  });
  it('Georgia: 4.99% after $15,000, $30,000 married, and $5,000 per dependent (H.B. 463)', () => {
    expect(__test.georgiaIncomeTax(52000, 'single', 0)).toBeCloseTo(1846.3, 2);
    expect(__test.georgiaIncomeTax(52000, 'married', 1)).toBeCloseTo(848.3, 2); // 17,000 × 4.99%
  });
  it('Idaho: 5.30% over $16,100, $32,200 married', () => {
    expect(__test.idahoIncomeTax(52000, 'single')).toBeCloseTo(1902.7, 2);
    expect(__test.idahoIncomeTax(52000, 'married')).toBeCloseTo(1049.4, 2);
  });
  it('Ohio: the percentage method in force since August 1, 2026', () => {
    expect(__test.ohioIncomeTax(52000, 1)).toBeCloseTo(1173.27, 2); // 416.80 + (51,350 − 26,050) × 2.99%
    expect(__test.ohioIncomeTax(20000, 0)).toBeCloseTo(320, 2);
    expect(__test.ohioIncomeTax(120000, 0)).toBeCloseTo(3307.91, 2); // 2,627.91 + 20,000 × 3.4%
  });
  it('Utah: 4.45% less the Publication 14 allowance, which is gone at this wage', () => {
    expect(__test.utahIncomeTax(52000, 'single')).toBeCloseTo(2314, 2);
    expect(__test.utahIncomeTax(20000, 'single')).toBeCloseTo(543.48, 2); // 890 − (485 − 10,652 × 1.3%)
    expect(__test.utahIncomeTax(52000, 'married')).toBeCloseTo(1776.95, 2); // 2,314 − (970 − 33,304 × 1.3%)
  });
  it('Louisiana: withholds 3.09% over $12,875, $25,750 married', () => {
    expect(__test.louisianaIncomeTax(52000, 'single')).toBeCloseTo(1208.96, 2);
    expect(__test.louisianaIncomeTax(52000, 'married')).toBeCloseTo(811.13, 2);
  });
  it('Arizona: 2.5% after the $15,750 deduction, $100 per dependent', () => {
    expect(__test.arizonaIncomeTax(52000, 'single', 0)).toBeCloseTo(906.25, 2);
    expect(__test.arizonaIncomeTax(52000, 'married', 1)).toBeCloseTo(412.5, 2);
  });
  it('New Jersey: rate tables A and B, and the worker contributions', () => {
    // single: 300 + 300 + 195 + (51,000 − 40,000) × 6.1%
    expect(__test.newJerseyIncomeTax(52000, 'single', 1)).toBeCloseTo(1466, 2);
    // married: 300 + 30,000 × 2.0%
    expect(__test.newJerseyIncomeTax(52000, 'married', 2)).toBeCloseTo(900, 2);
    const r = calculatePaycheck(base({ state: 'NJ' }));
    expect(line(r, 'sdi')!.annual).toBeCloseTo(190.4 + 98.8, 2); // 44,800 × 0.425% + 52,000 × 0.19%
    expect(line(r, 'pfl')!.annual).toBeCloseTo(119.6, 2); // 52,000 × 0.23%
    const high = calculatePaycheck(base({ state: 'NJ', hourlyRate: 100 }));
    expect(line(high, 'pfl')!.annual).toBeCloseTo(393.53, 2); // stops at $171,100
  });
  it('Massachusetts: Circular M after $2,000 of FICA and the M-4 exemptions', () => {
    expect(__test.massachusettsIncomeTax(52000, 52000, 'single', 1)).toBeCloseTo(2280, 2); // 45,600 × 5%
    expect(__test.massachusettsIncomeTax(52000, 52000, 'married', 5)).toBeCloseTo(2080, 2); // 41,600 × 5%
    expect(__test.massachusettsIncomeTax(52000, 52000, 'hoh', 1)).toBeCloseTo(2160, 2);
    expect(__test.massachusettsIncomeTax(20000, 20000, 'single', 0)).toBeCloseTo(923.5, 2); // FICA 1,530
    // 1,107,750 × 5% + 92,250 × 9% on 1,200,000 of taxable wages
    expect(__test.massachusettsIncomeTax(1202000, 1202000, 'single', 0)).toBeCloseTo(63690, 2);
  });
  it('Maryland: 4.75% after $3,400 and $3,200 per exemption', () => {
    expect(__test.marylandStateIncomeTax(52000, 'single', 1)).toBeCloseTo(2156.5, 2); // 45,400 × 4.75%
    expect(__test.marylandStateIncomeTax(116600, 'single', 1)).toBeCloseTo(5250, 2); // 4,750 + 10,000 × 5%
  });
  it('Minnesota: $5,300 per allowance, then the annual chart', () => {
    expect(__test.minnesotaIncomeTax(52000, 'single', 2)).toBeCloseTo(2012.61, 2); // 1,782.09 + 3,390 × 6.8%
    expect(__test.minnesotaIncomeTax(52000, 'married', 3)).toBeCloseTo(1144.9, 2); // 21,400 × 5.35%
  });
  it('Missouri: eight bands after the federal standard deduction', () => {
    expect(__test.missouriIncomeTax(52000, 'single')).toBeCloseTo(1506.81, 2); // 263 + (35,900 − 9,436) × 4.7%
  });
  it('Washington: PFML employee share is 0.8072% of wages up to the SS cap, WA Cares 0.58%', () => {
    const r = calculatePaycheck(base({ state: 'WA' }));
    expect(line(r, 'pfl')!.annual).toBeCloseTo(52000 * 0.008072, 2); // 419.74
    expect(line(r, 'sdi')!.annual).toBeCloseTo(52000 * 0.0058, 2); // 301.60
  });
  it("'other' state applies the custom flat rate to taxable wages", () => {
    const r = calculatePaycheck(base({ state: 'other', customStateRate: 0.05 }));
    expect(line(r, 'state')!.annual).toBeCloseTo(2600, 2);
  });
  it("'none' and the four no-income-tax states withhold no state tax", () => {
    for (const state of ['none', 'TX', 'FL', 'TN', 'NV'] as PaycheckInput['state'][]) {
      const r = calculatePaycheck(base({ state }));
      expect(r.deductions.map((d) => d.key)).toEqual(['federal', 'social-security', 'medicare']);
    }
  });
});

describe('state engines — worked examples printed in the publications', () => {
  it('South Carolina WH-1603F: $750 a week, three allowances → $549.90 a year', () => {
    expect(__test.southCarolinaIncomeTax(39000, 3)).toBeCloseTo(549.9, 2);
  });
  it('Virginia employer guide: $2,649 semi-monthly, five exemptions → $109.50', () => {
    expect(Math.abs(__test.virginiaIncomeTax(2649 * 24, 5) / 24 - 109.5)).toBeLessThan(0.05);
  });
  it('Wisconsin W-166: $350 and $500 a week', () => {
    expect(__test.wisconsinIncomeTax(350 * 52, 'single', 1)).toBeCloseTo(394.65, 1);
    expect(__test.wisconsinIncomeTax(500 * 52, 'single', 3)).toBeCloseTo(745.78, 1);
    // married, by hand: 26,000 − 9,406.40 − 1,200 = 15,393.60 → 451.70 + 2,633.60 × 4.65%
    expect(__test.wisconsinIncomeTax(500 * 52, 'married', 3)).toBeCloseTo(574.16, 2);
    expect(__test.wisconsinIncomeTax(80000, 'single', 0)).toBeCloseTo(3932.48, 2); // no deduction left: 1,045.04 + 54,480 × 5.3%
  });
  it('Iowa formula: $2,100 bi-weekly and $5,000 monthly', () => {
    expect(Math.abs(__test.iowaIncomeTax(2100 * 26, 'single', 1) / 26 - 59.26)).toBeLessThan(0.02);
    expect(Math.abs(__test.iowaIncomeTax(2100 * 26, 'married', 2) / 26 - 38.72)).toBeLessThan(0.02);
    expect(Math.abs(__test.iowaIncomeTax(2100 * 26, 'hoh', 4) / 26 - 45.15)).toBeLessThan(0.02);
    expect(Math.abs(__test.iowaIncomeTax(5000 * 12, 'single', 1) / 12 - 145.5)).toBeLessThan(0.02);
  });
  it('Oregon formulas: $25,000, $1,000 of federal tax, no allowance → $1,789', () => {
    expect(__test.oregonIncomeTax(25000, 'single', 0, 1000)).toBeCloseTo(1789, 0);
    // $52,000: 4,060 federal, 45,030 base: 678 + 33,630 × 8.75% − 263
    expect(__test.oregonIncomeTax(52000, 'single', 1)).toBeCloseTo(3357.63, 1);
  });
});

describe('every state × filing status × frequency — internal consistency', () => {
  const statuses: FilingStatus[] = ['single', 'married', 'hoh'];
  const freqs = Object.keys(PERIODS_PER_YEAR) as PaycheckInput['payFrequency'][];
  const rates = [7.25, 18, 25, 60, 150];

  it.each(STATE_CODES)('%s produces a coherent paycheck for all inputs', (state: StateCode) => {
    for (const filingStatus of statuses) {
      for (const payFrequency of freqs) {
        for (const hourlyRate of rates) {
          const r = calculatePaycheck(base({ state, filingStatus, payFrequency, hourlyRate, stateAllowances: 1 }));
          const periods = PERIODS_PER_YEAR[payFrequency];
          expect(r.periodsPerYear).toBe(periods);
          expect(r.grossAnnual).toBeCloseTo(hourlyRate * 40 * 52, 2);
          const sum = r.deductions.reduce((s, d) => s + d.annual, 0);
          expect(r.totalDeductionsAnnual).toBeCloseTo(sum, 1);
          expect(r.netAnnual).toBeCloseTo(r.grossAnnual - r.totalDeductionsAnnual, 1);
          expect(r.netPerPeriod).toBeCloseTo(r.netAnnual / periods, 1);
          for (const d of r.deductions) {
            expect(d.annual).toBeGreaterThanOrEqual(0);
            expect(d.perPeriod).toBeCloseTo(d.annual / periods, 1);
          }
          expect(r.effectiveRate).toBeGreaterThanOrEqual(0);
          expect(r.effectiveRate).toBeLessThan(0.6);
          // No state should withhold more state tax than federal at these wages
          const st = line(r, 'state');
          if (st) expect(st.annual).toBeLessThanOrEqual(line(r, 'federal')!.annual + r.grossAnnual * 0.05);
        }
      }
    }
  });

  it('allowances never increase state tax', () => {
    for (const state of STATE_CODES) {
      const a0 = line(calculatePaycheck(base({ state, stateAllowances: 0 })), 'state')?.annual ?? 0;
      const a3 = line(calculatePaycheck(base({ state, stateAllowances: 3 })), 'state')?.annual ?? 0;
      expect(a3).toBeLessThanOrEqual(a0 + 0.005);
    }
  });
});
