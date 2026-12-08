// ---------------------------------------------------------------------------
// 1099 calculator math (self-employment income → taxes and take-home)
// ---------------------------------------------------------------------------
// Pure, so the calculator and the worked examples in its article run the same
// code. What it models, and what it leaves out, is stated here once:
//
// - Self-employment tax: 12.4% Social Security up to the wage base plus 2.9%
//   Medicare, on 92.35% of net profit. The 0.9% Additional Medicare Tax is NOT
//   included.
// - Federal income tax: brackets after the standard deduction, half of the
//   self-employment tax, and the 20% qualified business income deduction
//   as Form 8995 works it out (qbiDeductionFor below), for a contractor without
//   employees. A service business with income in the phase-in range gets less.
// - State income tax: the state's wage withholding formula applied to net
//   profit after the self-employment tax deduction (an estimate; state returns
//   have their own rules for business income), or a flat rate for another
//   state. Employee payroll programs are left out: they come from wages.

import {
  FEDERAL_BRACKETS,
  FEDERAL_STANDARD_DEDUCTIONS,
  federalIncomeTaxOn,
  SECA_MEDICARE_RATE,
  SECA_NET_EARNINGS_FACTOR,
  SECA_SOCIAL_SECURITY_RATE,
  SOCIAL_SECURITY_WAGE_BASE,
  toWithholdingStatus,
  type ReturnFilingStatus,
} from './federal-tax';
import { stateTaxOnWages, type StateTaxChoice } from './state-tax';

export const QBI_DEDUCTION_RATE = 0.2;

/**
 * 2026 taxable income at which the deduction starts to shrink and at which it
 * is gone for a business without employees (Rev. Proc. 2025-32, section 4.26).
 */
export const QBI_LIMITS: Record<ReturnFilingStatus, { start: number; end: number }> = {
  single: { start: 201750, end: 276750 },
  mfj: { start: 403500, end: 553500 },
  mfs: { start: 201775, end: 276775 },
  hoh: { start: 201750, end: 276750 },
};

/** Section 199A(i), from 2026: at least $400 for $1,000 or more of business income */
const QBI_MINIMUM = { income: 1000, deduction: 400 };

/**
 * The smaller of 20% of business income and 20% of taxable income before the
 * deduction (Form 8995, lines 5, 14 and 15). Business income is profit less the
 * deductible half of self-employment tax (Form 8995 instructions). Above the
 * threshold the first amount is limited by wages paid to employees, here none.
 */
export function qbiDeductionFor(businessIncome: number, taxableBefore: number, filingStatus: ReturnFilingStatus): number {
  const { start, end } = QBI_LIMITS[filingStatus];
  const kept = 1 - Math.min(1, Math.max(0, (taxableBefore - start) / (end - start)));
  const deduction = Math.min(businessIncome * kept, Math.max(0, taxableBefore)) * QBI_DEDUCTION_RATE;
  return businessIncome >= QBI_MINIMUM.income ? Math.max(deduction, QBI_MINIMUM.deduction) : deduction;
}

export interface Form1099Input {
  grossIncome: number;
  businessExpenses?: number;
  filingStatus: ReturnFilingStatus;
  state: StateTaxChoice;
  /** 'other' state only: flat rate in percent (5 = 5%) */
  customStateRatePct?: number;
  /** Take the 20% qualified business income deduction (default true) */
  qbi?: boolean;
}

export interface Form1099Result {
  /** Gross receipts minus expenses: Schedule C profit */
  netSE: number;
  secaTaxable: number;
  ssPortion: number;
  medicarePortion: number;
  secaTax: number;
  secaDeduction: number;
  qbiDeduction: number;
  standardDeduction: number;
  taxableIncome: number;
  federalTax: number;
  stateTax: number;
  totalTax: number;
  afterTax: number;
  /** Federal marginal rate as a decimal */
  marginalRate: number;
  /** Total tax as a share of net profit */
  effectiveRate: number;
  /** One of four equal estimated payments */
  quarterly: number;
}

export function compute1099(input: Form1099Input): Form1099Result {
  const netSE = Math.max(0, Math.max(0, input.grossIncome) - Math.max(0, input.businessExpenses ?? 0));

  const secaTaxable = netSE * SECA_NET_EARNINGS_FACTOR;
  const ssPortion = Math.min(secaTaxable, SOCIAL_SECURITY_WAGE_BASE) * SECA_SOCIAL_SECURITY_RATE;
  const medicarePortion = secaTaxable * SECA_MEDICARE_RATE;
  const secaTax = ssPortion + medicarePortion;
  const secaDeduction = secaTax / 2;

  const standardDeduction = FEDERAL_STANDARD_DEDUCTIONS[input.filingStatus];
  const taxableBefore = Math.max(0, netSE - secaDeduction - standardDeduction);
  const qbiDeduction = input.qbi === false ? 0 : Math.min(taxableBefore, qbiDeductionFor(netSE - secaDeduction, taxableBefore, input.filingStatus));
  const taxableIncome = taxableBefore - qbiDeduction;
  const federalTax = federalIncomeTaxOn(taxableIncome, input.filingStatus);

  const state = stateTaxOnWages({
    state: input.state,
    taxableWages: Math.max(0, netSE - secaDeduction),
    filingStatus: toWithholdingStatus(input.filingStatus),
    customRate: (input.customStateRatePct ?? 0) / 100,
  });
  const stateTax = state.incomeTax + state.localTax;

  const totalTax = secaTax + federalTax + stateTax;
  return {
    netSE,
    secaTaxable,
    ssPortion,
    medicarePortion,
    secaTax,
    secaDeduction,
    qbiDeduction,
    standardDeduction,
    taxableIncome,
    federalTax,
    stateTax,
    totalTax,
    afterTax: netSE - totalTax,
    marginalRate: FEDERAL_BRACKETS[input.filingStatus].find((b) => taxableIncome > b.min && taxableIncome <= b.max)?.rate ?? 0,
    effectiveRate: netSE > 0 ? totalTax / netSE : 0,
    quarterly: totalTax / 4,
  };
}
