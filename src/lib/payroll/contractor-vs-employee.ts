// ---------------------------------------------------------------------------
// 1099 contractor vs. W-2 employee, after tax
// ---------------------------------------------------------------------------
// The 1099 side is compute1099(), the function behind the 1099 calculator, so
// the two pages give the same answer for the same income. Until December 2026
// this comparison charged self-employment tax on 100% of income instead of
// 92.35%, left out the 20% business income deduction, and disagreed with it.
//
// Single filer, standard deduction, one flat state rate for both sides. The
// 0.9% Additional Medicare Tax above $200,000 is added to both sides here
// (compute1099 leaves it out). Employer-paid benefits are not valued.

import {
  ADDITIONAL_MEDICARE_RATE,
  ADDITIONAL_MEDICARE_THRESHOLDS,
  FEDERAL_STANDARD_DEDUCTIONS,
  federalIncomeTaxOn,
  MEDICARE_RATE,
  SOCIAL_SECURITY_RATE,
  SOCIAL_SECURITY_WAGE_BASE,
} from './federal-tax';
import { compute1099 } from './form-1099';

export interface ComparisonInput {
  /** Yearly salary on the W-2 side */
  salary: number;
  /** Yearly receipts on the 1099 side */
  contract: number;
  /** Business expenses the contractor pays from the receipts */
  expenses?: number;
  /** Flat state income tax rate in percent (5 = 5%) */
  stateRatePct?: number;
  /** Take the 20% qualified business income deduction (default true) */
  qbi?: boolean;
}

export interface TaxSide {
  gross: number;
  expenses: number;
  /** FICA on the W-2 side, self-employment tax on the 1099 side */
  payrollTax: number;
  federalTax: number;
  stateTax: number;
  totalTax: number;
  net: number;
  /** Total tax as a share of gross less expenses */
  effectiveRate: number;
}

const ADDITIONAL_THRESHOLD = ADDITIONAL_MEDICARE_THRESHOLDS.single;
const additionalMedicare = (earnings: number) => Math.max(0, earnings - ADDITIONAL_THRESHOLD) * ADDITIONAL_MEDICARE_RATE;

const side = (gross: number, expenses: number, payrollTax: number, federalTax: number, stateTax: number): TaxSide => {
  const totalTax = payrollTax + federalTax + stateTax;
  const income = gross - expenses;
  return { gross, expenses, payrollTax, federalTax, stateTax, totalTax, net: income - totalTax, effectiveRate: income > 0 ? totalTax / income : 0 };
};

export function employeeSide(salary: number, stateRatePct = 0): TaxSide {
  const gross = Math.max(0, salary);
  const fica = Math.min(gross, SOCIAL_SECURITY_WAGE_BASE) * SOCIAL_SECURITY_RATE + gross * MEDICARE_RATE + additionalMedicare(gross);
  return side(gross, 0, fica, federalIncomeTaxOn(Math.max(0, gross - FEDERAL_STANDARD_DEDUCTIONS.single), 'single'), (gross * stateRatePct) / 100);
}

export function contractorSide(contract: number, expenses = 0, stateRatePct = 0, qbi = true): TaxSide {
  const gross = Math.max(0, contract);
  const cost = Math.min(Math.max(0, expenses), gross);
  const r = compute1099({ grossIncome: gross, businessExpenses: cost, filingStatus: 'single', state: 'other', customStateRatePct: stateRatePct, qbi });
  return side(gross, cost, r.secaTax + additionalMedicare(r.secaTaxable), r.federalTax, r.stateTax);
}

export interface Comparison {
  employee: TaxSide;
  contractor: TaxSide;
  /** Positive when the contractor keeps more */
  difference: number;
  /** 1099 receipts that leave the same after-tax pay as the salary */
  matchingContract: number;
}

/** 1099 receipts at which the contractor's after-tax pay equals `targetNet` */
export function contractForNet(targetNet: number, expenses = 0, stateRatePct = 0, qbi = true): number {
  let lo = 0;
  let hi = Math.max(1000, (targetNet + expenses) * 4);
  for (let i = 0; i < 60; i++) {
    const mid = (lo + hi) / 2;
    if (contractorSide(mid, expenses, stateRatePct, qbi).net < targetNet) lo = mid;
    else hi = mid;
  }
  return hi;
}

export function compareContractorEmployee(input: ComparisonInput): Comparison {
  const { expenses = 0, stateRatePct = 0, qbi = true } = input;
  const employee = employeeSide(input.salary, stateRatePct);
  const contractor = contractorSide(input.contract, expenses, stateRatePct, qbi);
  return { employee, contractor, difference: contractor.net - employee.net, matchingContract: contractForNet(employee.net, expenses, stateRatePct, qbi) };
}
