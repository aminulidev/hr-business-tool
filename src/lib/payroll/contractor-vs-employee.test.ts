import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { compareContractorEmployee, contractForNet, contractorSide, employeeSide } from './contractor-vs-employee';
import { compute1099 } from './form-1099';

// Expected figures are worked out by hand from the 2026 federal tables.

describe('contractor vs. employee', () => {
  it('W-2 side on $100,000', () => {
    const r = employeeSide(100000);
    expect(r.payrollTax).toBeCloseTo(7650, 2);
    // 83,900 taxable: 1,240 + 38,000 × 12% = 4,560 + 33,500 × 22% = 7,370
    expect(r.federalTax).toBeCloseTo(13170, 2);
    expect(r.net).toBeCloseTo(79180, 2);
  });

  it('1099 side on $100,000 without the business income deduction', () => {
    const r = contractorSide(100000, 0, 0, false);
    expect(r.payrollTax).toBeCloseTo(14129.55, 2); // 92,350 × 15.3%
    // 100,000 − 7,064.78 − 16,100 = 76,835.23: 5,800 + 26,435.23 × 22%
    expect(r.federalTax).toBeCloseTo(11615.75, 1);
  });

  it('1099 side agrees with the 1099 calculator for the same income', () => {
    for (const [gross, expenses, state] of [[60000, 0, 0], [120000, 8000, 5], [180000, 20000, 9.3]]) {
      const a = contractorSide(gross, expenses, state);
      const b = compute1099({ grossIncome: gross, businessExpenses: expenses, filingStatus: 'single', state: 'other', customStateRatePct: state });
      expect(a.net).toBeCloseTo(b.afterTax, 6);
      expect(a.payrollTax).toBeCloseTo(b.secaTax, 6);
    }
  });

  it('adds the 0.9% Additional Medicare Tax above $200,000 on both sides', () => {
    expect(employeeSide(250000).payrollTax).toBeCloseTo(11439 + 3625 + 450, 2);
    // 230,875 net earnings: 22,878 + 6,695.375 + 30,875 × 0.9% = 277.875
    expect(contractorSide(250000).payrollTax).toBeCloseTo(29851.25, 2);
  });

  it('finds the 1099 income that matches a salary', () => {
    const r = compareContractorEmployee({ salary: 100000, contract: 100000, stateRatePct: 5, expenses: 5000 });
    expect(contractorSide(r.matchingContract, 5000, 5).net).toBeCloseTo(r.employee.net, 2);
    expect(r.matchingContract).toBeGreaterThan(100000);
    expect(contractForNet(0)).toBeLessThan(1);
  });

  it('the blog example prints these figures', () => {
    const text = fs.readFileSync(path.join(process.cwd(), 'src/content/blog/worked-example-1099-vs-w2-contractor.md'), 'utf8');
    const usd = (n: number, digits = 2) => n.toLocaleString('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: digits, maximumFractionDigits: digits });
    const { employee: w, contractor: c, difference, matchingContract } = compareContractorEmployee({ salary: 156000, contract: 180000, stateRatePct: 5 });
    const r = compute1099({ grossIncome: 180000, filingStatus: 'single', state: 'other', customStateRatePct: 5 });
    const withBenefits = contractForNet(w.net + 18180, 0, 5);
    for (const line of [
      `| Self-employment tax or FICA | ${usd(c.payrollTax)} | ${usd(w.payrollTax)} |`,
      `| Federal income tax | ${usd(c.federalTax)} | ${usd(w.federalTax)} |`,
      `| State income tax, 5% | ${usd(c.stateTax)} | ${usd(w.stateTax)} |`,
      `| **Total tax** | **${usd(c.totalTax)}** | **${usd(w.totalTax)}** |`,
      `| **Take-home** | **${usd(c.net)}** | **${usd(w.net)}** |`,
      `× 20% = ${usd(r.qbiDeduction)}`,
      `**The contract keeps ${usd(difference)} more a year**`,
      `**${usd(18180 - difference)} more** than the contract`,
      `| The take-home pay only | ${usd(matchingContract, 0)} | ${usd(matchingContract / 2000)} |`,
      `| The take-home pay and the benefits | ${usd(withBenefits, 0)} | ${usd(withBenefits / 2000)} |`,
      `payments of about ${usd(r.quarterly, 0)}`,
    ]) expect(text).toContain(line);
    const noQbi = contractorSide(180000, 0, 5, false);
    expect(noQbi.federalTax - c.federalTax).toBeGreaterThan(7000);
  });

  it('never deducts more expenses than there is income', () => {
    expect(contractorSide(10000, 25000)).toMatchObject({ expenses: 10000, totalTax: 0, net: 0 });
  });
});
