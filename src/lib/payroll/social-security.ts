// ---------------------------------------------------------------------------
// Social Security retirement benefit estimate
// ---------------------------------------------------------------------------
// Pure math for the Social Security estimator and its article. Every figure that
// changes with the year is in SSA_FIGURES, copied from the notice the Social
// Security Administration publishes in the Federal Register each autumn:
// - 2026: 90 FR 49047, document 2025-19763
// - 2027: document 2026-21796, October 26, 2026
// The wage base is not repeated here; it comes from the payroll engine year.
//
// What the estimate does: it treats today's pay as the wage-indexed average of
// every covered year, which is how SSA expresses a career average, so the answer
// is in today's dollars. What it cannot do: use a real earnings record. The page
// says so and points to the visitor's own Social Security statement.

import { getTaxYear, TAX_YEAR } from './withholding';

export interface SsaYearFigures {
  /** Cost-of-living adjustment paid from January of the year, as a decimal */
  cola: number;
  /** PIA formula bend points for workers who turn 62 in the year (monthly AIME) */
  bendPoints: readonly [number, number];
  /** Earnings that buy one Social Security credit; at most four a year */
  creditEarnings: number;
  /** Retirement earnings test, yearly exempt amounts */
  earningsTest: {
    /** Below full retirement age for the whole year: $1 withheld per $2 above this */
    underFullAge: number;
    /** Months before full retirement age in the year it is reached: $1 per $3 above this */
    yearOfFullAge: number;
  };
}

export const SSA_FIGURES = {
  2026: {
    cola: 0.028,
    bendPoints: [1286, 7749],
    creditEarnings: 1890,
    earningsTest: { underFullAge: 24480, yearOfFullAge: 65160 },
  },
  2027: {
    cola: 0.036,
    bendPoints: [1340, 8077],
    creditEarnings: 1970,
    earningsTest: { underFullAge: 25560, yearOfFullAge: 67920 },
  },
} as const satisfies Record<number, SsaYearFigures>;

export type SsaYear = keyof typeof SSA_FIGURES;
export const SSA_YEARS: readonly SsaYear[] = [2026, 2027];

export const ssaWageBase = (year: number) => getTaxYear(year).federal.socialSecurityWageBase;

/** The three PIA rates are set by law and do not change with the year */
export const PIA_RATES = [0.9, 0.32, 0.15] as const;
export const CREDITS_REQUIRED = 40;
export const YEARS_COUNTED = 35;
/** Full retirement age for everyone born in 1960 or later */
export const FULL_RETIREMENT_AGE = 67;
export const EARLIEST_AGE = 62;
export const LATEST_AGE = 70;
export const CLAIMING_AGES: readonly number[] = [62, 63, 64, 65, 66, 67, 68, 69, 70];

/** 1e-6 guards against 1234.4999999 from binary fractions before rounding down */
const floorTo = (value: number, unit: number) => Math.floor(value / unit + 1e-6) * unit;
const cents = (n: number) => Math.round(n * 100) / 100;

/** Average indexed monthly earnings, rounded down to the dollar as SSA does */
export function averageMonthlyEarnings(annualEarnings: number, yearsWorked: number, year: number = TAX_YEAR): number {
  const counted = Math.min(Math.max(0, yearsWorked), YEARS_COUNTED);
  return floorTo((Math.min(Math.max(0, annualEarnings), ssaWageBase(year)) * counted) / (YEARS_COUNTED * 12), 1);
}

export interface PiaBand {
  from: number;
  to: number;
  rate: number;
  amount: number;
}

/** The primary insurance amount and the three slices it is made of */
export function primaryInsuranceAmount(aime: number, year: SsaYear = TAX_YEAR): { pia: number; bands: PiaBand[] } {
  const [b1, b2] = SSA_FIGURES[year].bendPoints;
  const edges = [0, b1, b2, Infinity];
  const bands = PIA_RATES.map((rate, i) => {
    const from = edges[i];
    const to = Math.max(from, Math.min(aime, edges[i + 1]));
    return { from, to, rate, amount: cents((to - from) * rate) };
  });
  const exact = bands.reduce((sum, b) => sum + (b.to - b.from) * b.rate, 0);
  return { pia: cents(floorTo(exact, 0.1)), bands };
}

/**
 * Share of the PIA paid when claiming at a given age, for a full retirement age
 * of 67. Early: 5/9 of 1% a month for the first 36 months and 5/12 of 1% beyond.
 * Late: 2/3 of 1% a month, up to age 70.
 */
export function claimingFactor(age: number): number {
  const months = Math.round((Math.min(Math.max(age, EARLIEST_AGE), LATEST_AGE) - FULL_RETIREMENT_AGE) * 12);
  if (months >= 0) return 1 + (months * 2) / 300;
  const early = -months;
  return 1 - (Math.min(early, 36) * 5) / 900 - (Math.max(0, early - 36) * 5) / 1200;
}

/** Monthly benefit at a claiming age, rounded down to the dollar like the payment itself */
export const benefitAtAge = (pia: number, age: number) => floorTo(pia * claimingFactor(age), 1);

/** Age at which the total received from the later claim passes the total from the earlier one */
export function breakEvenAge(earlier: number, later: number): number {
  const a = claimingFactor(earlier);
  const b = claimingFactor(later);
  return (b * later - a * earlier) / (b - a);
}

export interface SocialSecurityInput {
  /** Typical yearly pay in today's dollars */
  annualEarnings: number;
  currentAge: number;
  /** Covered years already worked */
  yearsWorked: number;
  /** Age at which the person stops working; no later year is counted */
  stopWorkingAge: number;
  claimingAge: number;
  /** Totals are added up to this age */
  lifeAge?: number;
  year?: SsaYear;
}

export interface ClaimingRow {
  age: number;
  factor: number;
  monthly: number;
  /** Total received from the claiming age to lifeAge, in today's dollars */
  total: number;
}

export interface SocialSecurityResult {
  year: SsaYear;
  countedEarnings: number;
  capped: boolean;
  futureYears: number;
  totalYears: number;
  /** Zero years averaged in when the career is shorter than 35 years */
  zeroYears: number;
  /** Four credits a year; 40 are needed */
  credits: number;
  eligible: boolean;
  aime: number;
  pia: number;
  bands: PiaBand[];
  /** Monthly benefit at the chosen claiming age */
  monthly: number;
  annual: number;
  /** Benefit at the chosen age as a share of the pay that counts */
  replacementRate: number;
  rows: ClaimingRow[];
  /** Extra monthly benefit at full retirement age from one more year of work, 0 at 35 years */
  oneMoreYear: number;
}

const clamp = (n: number, lo: number, hi: number) => Math.min(Math.max(n, lo), hi);

/** Returns null for input that has no meaningful answer (no pay, no years, an impossible age) */
export function estimateSocialSecurity(input: SocialSecurityInput): SocialSecurityResult | null {
  const year = input.year ?? TAX_YEAR;
  const { annualEarnings, currentAge, yearsWorked } = input;
  if (![annualEarnings, currentAge, yearsWorked, input.stopWorkingAge, input.claimingAge].every(Number.isFinite)) return null;
  if (annualEarnings <= 0 || currentAge <= 0 || yearsWorked < 0) return null;

  const wageBase = ssaWageBase(year);
  const worked = Math.floor(yearsWorked);
  const futureYears = Math.max(0, Math.floor(input.stopWorkingAge) - Math.floor(currentAge));
  const totalYears = worked + futureYears;
  if (totalYears === 0) return null;

  const creditsPerYear = Math.min(4, Math.floor(annualEarnings / SSA_FIGURES[year].creditEarnings));
  const credits = creditsPerYear * totalYears;
  const aime = averageMonthlyEarnings(annualEarnings, totalYears, year);
  const { pia, bands } = primaryInsuranceAmount(aime, year);
  const eligible = credits >= CREDITS_REQUIRED;
  const payable = eligible ? pia : 0;
  const lifeAge = input.lifeAge ?? 85;
  const claimingAge = clamp(Math.round(input.claimingAge), EARLIEST_AGE, LATEST_AGE);
  const monthly = benefitAtAge(payable, claimingAge);
  const countedEarnings = Math.min(annualEarnings, wageBase);

  return {
    year,
    countedEarnings,
    capped: annualEarnings > wageBase,
    futureYears,
    totalYears,
    zeroYears: Math.max(0, YEARS_COUNTED - totalYears),
    credits,
    eligible,
    aime,
    pia,
    bands,
    monthly,
    annual: monthly * 12,
    replacementRate: (monthly * 12) / annualEarnings,
    rows: CLAIMING_AGES.map((age) => {
      const m = benefitAtAge(payable, age);
      return { age, factor: claimingFactor(age), monthly: m, total: m * 12 * Math.max(0, lifeAge - age) };
    }),
    oneMoreYear: totalYears >= YEARS_COUNTED ? 0 : cents(primaryInsuranceAmount(averageMonthlyEarnings(annualEarnings, totalYears + 1, year), year).pia - pia),
  };
}

/** Yearly benefits withheld by the retirement earnings test */
export function earningsTestWithheld(earnings: number, year: SsaYear, inYearOfFullAge = false): number {
  const { underFullAge, yearOfFullAge } = SSA_FIGURES[year].earningsTest;
  return inYearOfFullAge ? Math.max(0, earnings - yearOfFullAge) / 3 : Math.max(0, earnings - underFullAge) / 2;
}
