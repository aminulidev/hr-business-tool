// The figures in these blog posts are typed. This keeps them equal to what the
// calculators compute.
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { BLS_WC_PER_HOUR, WC_MEDIAN_INDEX, WC_STATE_INDEX, computeWorkersComp } from './payroll/workers-comp';
import { STATE_EMPLOYER_TAXES } from './payroll/employer-cost-2026';
import { calculatePaycheck } from './payroll/withholding';
import { CLIO_2025, billEntries, billableTarget, computeUtilization } from './time/billable';

const read = (slug: string) => fs.readFileSync(path.join(process.cwd(), 'src/content/blog', `${slug}.md`), 'utf8');
const usd = (n: number, d = 0) => n.toLocaleString('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: d, maximumFractionDigits: d });

describe('workers comp posts', () => {
  it('the contractor example', () => {
    const md = read('worked-example-workers-comp-premium');
    const run = (crew: number, mod = 1.25, overtimePay = 0) => {
      // The overtime is all in the crew class, so the crew is computed on its own
      const c = computeWorkersComp({ classes: [{ payroll: crew, rate: 7.2 }], overtimePay });
      const o = computeWorkersComp({ classes: [{ payroll: 200_000, rate: 0.2 }] });
      return (c.total + o.total) * mod;
    };
    for (const value of [run(1e6, 1), run(1e6), run(1e6, 0.9), run(1e6, 1.1), run(1e6) / 12, run(1e6) / 20, run(1e6, 1.25, 90_000), run(1e6) - run(1e6, 1.25, 90_000), run(1.15e6), run(1.15e6) - run(1e6), run(1e6) - run(1e6, 1.1), run(1e6) - run(1e6, 0.9)]) {
      expect(md).toContain(usd(value));
    }
    expect(md).toContain(`${((run(1e6) / 1.2e6) * 100).toFixed(2)}%`);
    expect(md).toContain(usd(Math.round((50_000 * 0.0754) / 10) * 10)); // $3,770
  });

  it('the state comparison and the average cost', () => {
    const md = read('workers-compensation-cost-calculation');
    for (const s of [...WC_STATE_INDEX.slice(0, 5), ...WC_STATE_INDEX.slice(-5)]) expect(md).toContain(`${s.state} | ${usd(s.index, 2)}`);
    expect(md).toContain(usd(WC_MEDIAN_INDEX, 2));
    expect(md).toContain(usd(BLS_WC_PER_HOUR * 2080));
    expect(md).toContain(usd(computeWorkersComp({ classes: [{ payroll: 300_000, rate: 2 }], mod: 0.9 }).total));
  });
});

it('payroll taxes post: the Georgia paycheck', () => {
  const md = read('how-to-calculate-payroll-taxes');
  const r = calculatePaycheck({ state: 'GA', hourlyRate: 65000 / 2080, regularHoursPerWeek: 40, overtimeHoursPerWeek: 0, overtimeMultiplier: 1.5, payFrequency: 'semi-monthly', filingStatus: 'single', stateAllowances: 0 });
  for (const d of r.deductions) expect(md, d.label).toContain(`−${usd(d.perPeriod, 2)}`);
  for (const [name, code] of [['California', 'CA'], ['Texas', 'TX'], ['New York', 'NY'], ['Florida', 'FL'], ['Illinois', 'IL']] as const) {
    const { rate, wageBase } = STATE_EMPLOYER_TAXES[code].sui;
    expect(md).toContain(`| ${name} | ${+(rate! * 100).toFixed(3)}% | ${usd(wageBase)} |`);
  }
  // the table subtracts the rounded lines, as a reader would
  const net = r.deductions.reduce((left, d) => left - d.perPeriod, r.grossPerPeriod);
  expect(md).toContain(`**${usd(net, 2)}**`);
});

it('billable hours post', () => {
  const md = read('how-to-calculate-billable-hours-utilization');
  const log = '4\n17\n70\n35\n8';
  const [tenths, quarters] = [billEntries(log, 6, 250), billEntries(log, 15, 250)];
  [4, 17, 70, 35, 8].forEach((m, i) => expect(md).toContain(`| ${m} | ${tenths.lines[i].billedHours.toFixed(1)} | ${quarters.lines[i].billedHours.toFixed(2)} |`));
  expect(md).toContain(`**${tenths.actualMinutes}** | **${tenths.billedHours.toFixed(1)}** | **${quarters.billedHours.toFixed(2)}**`);
  expect(md).toContain(`${usd(tenths.fee)} in tenths and ${usd(quarters.fee)} in quarter hours`);
  expect(computeUtilization({ totalHours: 40, nonBillableHours: 11, rate: 0, period: 'week', weeks: 48 }).utilization).toBe(72.5);
  for (const target of [1400, 1600, 1800, 2000]) {
    const t = billableTarget({ target, vacationDays: 15, holidays: 10, utilizationPct: 75 });
    expect(md).toContain(`| ${target.toLocaleString('en-US')} | ${t.perDay.toFixed(1)} | ${t.perWeek.toFixed(1)} |`);
  }
  expect(md).toContain(`${CLIO_2025.utilizationPct}% of an eight-hour day on billable work, firms invoiced ${CLIO_2025.realizationPct}% of it, and clients paid ${CLIO_2025.collectionPct}%`);
  expect(md).toContain(`${CLIO_2025.collectedHours} paid hours a day`);
});
