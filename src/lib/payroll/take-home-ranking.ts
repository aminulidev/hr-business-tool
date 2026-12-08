// ---------------------------------------------------------------------------
// Take-home pay on the same wage in every modeled state, ranked
// ---------------------------------------------------------------------------
// Serves /compare/take-home-pay-by-state: the interactive ranking, the static
// tables, the generated findings and the CSV download all call these functions,
// so they cannot disagree. The tax math is computeW2 (w2.ts), which runs each
// state's own rule from the paycheck engine. No tax figure is typed here.

import { STATE_TAX_CODES, STATE_TAX_STATES, type StateTaxCode } from './state-tax';
import { computeW2 } from './w2';

/** Full time, 40 hours in each of 52 weeks */
export const WEEKS_PER_YEAR = 52;
export const HOURS_PER_YEAR = 40 * WEEKS_PER_YEAR;

export type RankingStatus = 'single' | 'mfj';

export const RANKING_STATUSES: { value: RankingStatus; label: string }[] = [
  { value: 'single', label: 'Single' },
  { value: 'mfj', label: 'Married, one income' },
];

/** The wages of the static tables and the CSV file */
export const RANKED_WAGES = [15, 20, 25, 30] as const;

/**
 * Regional price parities, all items, 2024 (United States = 100): how the prices
 * people pay in a state, rent included, compare with the national average.
 * U.S. Bureau of Economic Analysis, table SARPP, released February 19, 2026
 * (apps.bea.gov/regional/zip/SARPP.zip). BEA releases a new year about once a
 * year: replace the whole table and PRICE_LEVEL_YEAR together.
 */
export const PRICE_LEVEL_YEAR = 2024;
export const PRICE_LEVELS: Record<StateTaxCode, number> = {
  AL: 88.823, AK: 102.359, AZ: 100.677, AR: 86.937, CA: 110.72, CO: 103.052, CT: 103.61, DE: 99.808, DC: 109.901,
  FL: 103.414, GA: 96.293, HI: 109.951, ID: 95.494, IL: 99.958, IN: 93.329, IA: 87.762, KS: 90.068, KY: 90.159,
  LA: 88.207, ME: 97.05, MD: 104.959, MA: 105.757, MI: 96.217, MN: 98.621, MS: 86.953, MO: 90.817, MT: 94.645,
  NE: 90.103, NV: 99.979, NH: 104.165, NJ: 108.805, NM: 92.212, NY: 107.921, NC: 94.326, ND: 88.959, OH: 92.774,
  OK: 87.843, OR: 103.361, PA: 97.572, RI: 102.28, SC: 93.749, SD: 88.586, TN: 91.87, TX: 97.057, UT: 98.864,
  VT: 97.958, VA: 101.104, WA: 107.013, WV: 89.497, WI: 94.095, WY: 92.691,
};

export interface TakeHomeRow {
  code: StateTaxCode;
  name: string;
  /** 1 = highest take-home pay; states with the same whole-dollar amount share a rank */
  rank: number;
  /** Take-home pay for the year, in whole dollars */
  net: number;
  /** State income tax, Maryland's county tax and employee-paid state programs */
  stateTax: number;
  /** All taxes as a share of gross pay */
  effectiveRate: number;
  priceLevel: number;
  /** What the take-home pay is worth at national average prices, in whole dollars */
  realNet: number;
  realRank: number;
}

export interface TakeHomeRanking {
  grossAnnual: number;
  /** The same in every state */
  federalTax: number;
  fica: number;
  /** Highest take-home pay first; equal amounts in order of name */
  rows: TakeHomeRow[];
}

/** 1, 2, 2, 4: equal values share the better rank */
function ranks(values: number[]): number[] {
  return values.map((v) => 1 + values.filter((o) => o > v).length);
}

export function rankTakeHome(grossAnnual: number, status: RankingStatus = 'single'): TakeHomeRanking {
  const results = STATE_TAX_CODES.map((code) => ({ code, r: computeW2({ grossAnnual, filingStatus: status, state: code }) }));
  const nets = results.map(({ r }) => Math.round(r.netAnnual));
  const real = results.map(({ code, r }) => Math.round((r.netAnnual / PRICE_LEVELS[code]) * 100));
  const netRanks = ranks(nets);
  const realRanks = ranks(real);
  const rows = results
    .map(({ code, r }, i) => ({
      code,
      name: STATE_TAX_STATES[code].name,
      rank: netRanks[i],
      net: nets[i],
      stateTax: r.stateTax,
      effectiveRate: r.effectiveRate,
      priceLevel: PRICE_LEVELS[code],
      realNet: real[i],
      realRank: realRanks[i],
    }))
    .sort((a, b) => a.rank - b.rank || a.name.localeCompare(b.name));
  const { federalTax, totalFica } = results[0].r;
  return { grossAnnual: Math.max(0, grossAnnual), federalTax, fica: totalFica, rows };
}

export const annualFromHourly = (rate: number) => rate * HOURS_PER_YEAR;
export const perWeek = (annual: number) => annual / WEEKS_PER_YEAR;
