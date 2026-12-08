import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { federalBrackets, federalStandardDeduction } from './federal-tax';
import { SSA_FIGURES, ssaWageBase } from './social-security';
import { calculatePaycheck, getTaxYear } from './withholding';

// The 2027 payroll changes article is Markdown, so its figures are typed. This
// test reads it and fails if one of them stops matching the engine.

const text = fs.readFileSync(path.join(process.cwd(), 'src/content/blog/2027-payroll-changes.md'), 'utf8');
const usd = (n: number) => `$${n.toLocaleString('en-US')}`;
const usd2 = (n: number) => n.toLocaleString('en-US', { style: 'currency', currency: 'USD' });
const percent = (n: number) => `${(n * 100).toFixed(1)}%`;

describe('2027 payroll changes article', () => {
  it('prints the standard deductions, wage bases and child credit of both years', () => {
    const [a, b] = [federalStandardDeduction(2026), federalStandardDeduction(2027)];
    expect(text).toContain(`| Standard deduction, single | ${usd(a.single)} | ${usd(b.single)} |`);
    expect(text).toContain(`| Standard deduction, married filing jointly | ${usd(a.mfj)} | ${usd(b.mfj)} |`);
    expect(text).toContain(`| Standard deduction, head of household | ${usd(a.hoh)} | ${usd(b.hoh)} |`);
    expect(text).toContain(`| Social Security wage base | ${usd(ssaWageBase(2026))} | ${usd(ssaWageBase(2027))} |`);
    expect(text).toContain(`| Child tax credit, per child | ${usd(getTaxYear(2026).federal.w4ChildCredit)} | ${usd(getTaxYear(2027).federal.w4ChildCredit)} |`);
    expect(text).toContain(`${usd2(ssaWageBase(2027) * 0.062)} in 2027, up from ${usd2(ssaWageBase(2026) * 0.062)}`);
  });

  it('prints every 2027 bracket', () => {
    const b = federalBrackets(2027);
    b.single.forEach((row, i) => {
      expect(text).toContain(`| ${Math.round(row.rate * 100)}% | ${usd(row.min)} | ${usd(b.mfj[i].min)} | ${usd(b.hoh[i].min)} |`);
    });
  });

  it('prints the take-home table the engine computes', () => {
    const run = (salary: number, taxYear: number) =>
      calculatePaycheck({
        taxYear,
        state: 'none',
        hourlyRate: salary / 2080,
        regularHoursPerWeek: 40,
        overtimeHoursPerWeek: 0,
        overtimeMultiplier: 1.5,
        payFrequency: 'bi-weekly',
        filingStatus: 'single',
        stateAllowances: 0,
      });
    for (const salary of [40000, 60000, 80000, 100000, 150000, 200000]) {
      const [x, y] = [run(salary, 2026), run(salary, 2027)];
      const diff = Math.round(y.netAnnual - x.netAnnual + 1e-6);
      const change = `${diff < 0 ? '−' : '+'}${usd(Math.abs(diff))}`;
      expect(text).toContain(`| ${usd(salary)} | ${usd2(x.netPerPeriod)} | ${usd2(y.netPerPeriod)} | ${change} |`);
    }
  });

  it('prints the Social Security figures of the 2027 notice', () => {
    expect(text).toContain(`| Social Security benefit increase (COLA) | ${percent(SSA_FIGURES[2026].cola)} | ${percent(SSA_FIGURES[2027].cola)} |`);
    expect(text).toContain(
      `${usd(SSA_FIGURES[2027].earningsTest.underFullAge)} in 2027 before benefits are withheld, up from ${usd(SSA_FIGURES[2026].earningsTest.underFullAge)}`,
    );
  });
});
