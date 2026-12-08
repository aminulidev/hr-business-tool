import { describe, expect, it } from 'vitest';
import { calculatePaycheck } from './withholding';
import { STATE_CODES } from './state-pages';
import { defaultStateAllowances, STATE_TAX_CODES } from './state-tax';
import { buildTakeHomeContent, buildTakeHomeCsv, LEAD_WAGE } from './take-home-content';
import { annualFromHourly, PRICE_LEVELS, RANKED_WAGES, rankTakeHome, type RankingStatus } from './take-home-ranking';

const row = (code: string, wage = 20, status: RankingStatus = 'single') => rankTakeHome(annualFromHourly(wage), status).rows.find((r) => r.code === code)!;

describe('rankTakeHome', () => {
  it('$20 an hour, single, by hand', () => {
    const r = rankTakeHome(41600);
    expect(r.federalTax).toBeCloseTo(2812, 2); // 1,240 + (25,500 − 12,400) × 12%
    expect(r.fica).toBeCloseTo(3182.4, 2); // 7.65%
    expect(row('TX').net).toBe(35606);
    expect(row('PA').net).toBe(34299); // less 3.14%: 3.07% income tax and 0.07% unemployment
    expect(row('GA').net).toBe(34278); // less (41,600 − 15,000) × 4.99%
    expect(row('IL').net).toBe(33691); // less (41,600 − 2,925) × 4.95%
  });

  it('agrees with the paycheck calculator of every state that has one', () => {
    for (const state of STATE_CODES) {
      for (const [status, filingStatus] of [['single', 'single'], ['mfj', 'married']] as const) {
        for (const hourlyRate of RANKED_WAGES) {
          const p = calculatePaycheck({ state, hourlyRate, regularHoursPerWeek: 40, overtimeHoursPerWeek: 0, overtimeMultiplier: 1.5, payFrequency: 'weekly', filingStatus, stateAllowances: defaultStateAllowances(state, filingStatus) });
          expect(Math.abs(row(state, hourlyRate, status).net - p.netAnnual), `${state} ${status} ${hourlyRate}`).toBeLessThan(0.52);
        }
      }
    }
  });

  it('covers all 50 states, best first, and equal amounts share a rank', () => {
    for (const wage of RANKED_WAGES) {
      const { rows } = rankTakeHome(annualFromHourly(wage));
      expect(rows).toHaveLength(50);
      expect(new Set(rows.map((r) => r.code)).size).toBe(50);
      rows.forEach((r, i) => {
        if (i === 0) return expect(r.rank).toBe(1);
        const before = rows[i - 1];
        expect(r.net).toBeLessThanOrEqual(before.net);
        expect(r.rank).toBe(r.net === before.net ? before.rank : i + 1);
      });
    }
    expect(STATE_TAX_CODES).toHaveLength(50);
  });

  it('price levels: 51 plausible values, and a lower price level makes the same pay worth more', () => {
    expect(Object.keys(PRICE_LEVELS)).toHaveLength(51);
    for (const v of Object.values(PRICE_LEVELS)) expect(v > 80 && v < 120).toBe(true);
    expect(row('SD').realNet).toBe(Math.round((35605.6 / 88.586) * 100));
    expect(row('SD').realRank).toBe(1);
  });

  it('survives no pay and very high pay', () => {
    for (const gross of [0, 10_000_000]) for (const r of rankTakeHome(gross).rows) expect(Number.isFinite(r.net) && Number.isFinite(r.realNet)).toBe(true);
  });
});

describe('the text of the page', () => {
  const c = buildTakeHomeContent();

  it('holds what its sentences assume', () => {
    // "at each of the four wages": one state is last in all of them
    const lastPlaces = RANKED_WAGES.map((w) => rankTakeHome(annualFromHourly(w)).rows.at(-1)!.code);
    expect(new Set(lastPlaces).size).toBe(1);
    // "an extra hour a week is worth more than that"
    const nets = c.lead.rows.map((r) => r.net);
    expect(nets[12] - nets[37]).toBeLessThan((LEAD_WAGE * 52) * 0.75);
    // "such as Texas and Florida", "Prices matter more", "California is not at the bottom"
    expect(c.top.map((r) => r.code)).toEqual(expect.arrayContaining(['TX', 'FL']));
    expect(row('TX').realNet - row('CA').realNet).toBeGreaterThan(row('TX').net - row('CA').net);
    for (const w of RANKED_WAGES) expect(row('CA', w).rank).toBeLessThan(40);
    // states named as giving some withholding back, and the programs named for Oregon, Maryland and Washington
    expect(c.lead.rows.slice(-2).map((r) => r.code).sort()).toEqual(['MD', 'OR']);
    expect(row('WA').stateTax).toBeGreaterThan(0);
  });

  it('has no broken values', () => {
    const text = JSON.stringify([c.answer, c.findings, c.method, c.faqs, c.wageTable]);
    expect(text).not.toMatch(/NaN|undefined|null|\$-|Infinity/);
    expect(c.wageTable).toHaveLength(50);
  });

  it('CSV: one line per state, wage and status, all with the same number of fields', () => {
    const lines = buildTakeHomeCsv().trim().split('\r\n');
    expect(lines).toHaveLength(1 + 50 * RANKED_WAGES.length * 2);
    expect(new Set(lines.map((l) => l.split(',').length)).size).toBe(1);
    expect(lines).toContain('Texas,TX,2026,single,20,41600,2812,3182,0,35606,1,97.057,36685,20');
  });
});
