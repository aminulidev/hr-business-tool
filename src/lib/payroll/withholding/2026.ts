// ---------------------------------------------------------------------------
// 2026 paycheck withholding figures and state rules
// ---------------------------------------------------------------------------
// Every figure below comes from an official 2026 publication:
// - Federal brackets & standard deduction: IRS Rev. Proc. 2025-32
// - Social Security wage base: SSA, 2026 ($184,500)
// - California: EDD 2026 Withholding Schedules, Method B; SDI 1.3%, no wage cap
// - New York State: NYS-50-T-NYS (1/26), Method II exact calculation
// - New York City: NYS-50-T-NYC (1/26), Method II exact calculation
// - New York PFL: 0.432% up to $411.91/yr; NY DBL (SDI): 0.5% up to $0.60/week
// - Illinois: 4.95% flat, $2,925 per IL-W-4 allowance (IL Comptroller bulletin 1-26)
// - The other states: the publication is cited above each rule
// - Texas, Florida, Tennessee, Nevada: 0% state income tax, no employee payroll tax
//
// This file holds only what belongs to 2026. The gross-to-net walk and the
// federal percentage method are in engine.ts; index.ts chooses the year.

import {
  federalIncomeTax as federalIncomeTaxFor,
  scheduleFromBrackets,
  taxFromSchedule,
  type FederalTables,
  type FilingStatus,
  type ScheduleRow,
  type StateCode,
  type StateRule,
  type TaxYearDefinition,
  type W4Adjustments,
  type WithholdingOnlyState,
} from './engine';
import { buildMoreStateRules2026 } from './2026-more-states';

// ---------------------------------------------------------------------------
// Federal — IRS Rev. Proc. 2025-32 brackets and standard deductions, SSA 2026 wage base
// ---------------------------------------------------------------------------

const FEDERAL_RATES = [0.1, 0.12, 0.22, 0.24, 0.32, 0.35, 0.37];

export const FEDERAL_2026: FederalTables = {
  schedules: {
    single: scheduleFromBrackets([12400, 50400, 105700, 201775, 256225, 640600], FEDERAL_RATES),
    married: scheduleFromBrackets([24800, 100800, 211400, 403550, 512450, 768700], FEDERAL_RATES),
    hoh: scheduleFromBrackets([17700, 67450, 105700, 201775, 256225, 640600], FEDERAL_RATES),
  },
  standardDeduction: { single: 16100, married: 32200, hoh: 24150 },
  socialSecurityRate: 0.062,
  socialSecurityWageBase: 184500,
  medicareRate: 0.0145,
  additionalMedicareRate: 0.009,
  additionalMedicareThreshold: 200000,
  // 2026 Form W-4 Step 3: $2,200 per qualifying child under 17 (OBBBA), $500 per other dependent
  w4ChildCredit: 2200,
  w4OtherDependentCredit: 500,
};

// The 2026 state rules below lean on 2026 federal figures (several states start
// from the federal standard deduction, Oregon subtracts federal tax, and the
// paid-leave programs stop at the Social Security wage base). They are bound to
// this year's values here, so a later year that carries these rules over gets
// exactly the 2026 state lines.
const FEDERAL_STANDARD_DEDUCTION = FEDERAL_2026.standardDeduction;
const SOCIAL_SECURITY_WAGE_BASE = FEDERAL_2026.socialSecurityWageBase;
const federalIncomeTax = (annualWages: number, status: FilingStatus, w4?: W4Adjustments, periodsPerYear = 1) =>
  federalIncomeTaxFor(FEDERAL_2026, annualWages, status, w4, periodsPerYear);

// ---------------------------------------------------------------------------
// California — EDD Method B, annual payroll period
// ---------------------------------------------------------------------------

const CA_SCHEDULES: Record<FilingStatus, ScheduleRow[]> = {
  single: [
    { over: 0, base: 0, rate: 0.011 },
    { over: 11079, base: 121.87, rate: 0.022 },
    { over: 26264, base: 455.94, rate: 0.044 },
    { over: 41452, base: 1124.21, rate: 0.066 },
    { over: 57542, base: 2186.15, rate: 0.088 },
    { over: 72724, base: 3522.17, rate: 0.1023 },
    { over: 371479, base: 34084.81, rate: 0.1133 },
    { over: 445771, base: 42502.09, rate: 0.1243 },
    { over: 742953, base: 79441.81, rate: 0.1353 },
    { over: 1000000, base: 114220.27, rate: 0.1463 },
  ],
  married: [
    { over: 0, base: 0, rate: 0.011 },
    { over: 22158, base: 243.74, rate: 0.022 },
    { over: 52528, base: 911.88, rate: 0.044 },
    { over: 82904, base: 2248.42, rate: 0.066 },
    { over: 115084, base: 4372.3, rate: 0.088 },
    { over: 145448, base: 7044.33, rate: 0.1023 },
    { over: 742958, base: 68169.6, rate: 0.1133 },
    { over: 891542, base: 85004.17, rate: 0.1243 },
    { over: 1000000, base: 98485.5, rate: 0.1353 },
    { over: 1485906, base: 164228.58, rate: 0.1463 },
  ],
  hoh: [
    { over: 0, base: 0, rate: 0.011 },
    { over: 22173, base: 243.9, rate: 0.022 },
    { over: 52530, base: 911.75, rate: 0.044 },
    { over: 67716, base: 1579.93, rate: 0.066 },
    { over: 83805, base: 2641.8, rate: 0.088 },
    { over: 98990, base: 3978.08, rate: 0.1023 },
    { over: 505208, base: 45534.18, rate: 0.1133 },
    { over: 606251, base: 56982.35, rate: 0.1243 },
    { over: 1000000, base: 105925.35, rate: 0.1353 },
    { over: 1010417, base: 107334.77, rate: 0.1463 },
  ],
};

const CA_EXEMPTION_CREDIT_PER_ALLOWANCE = 168.3;
export const CA_SDI_RATE = 0.013;

function caUsesDoubleAmounts(status: FilingStatus, allowances: number): boolean {
  return status === 'hoh' || (status === 'married' && allowances >= 2);
}

function californiaIncomeTax(annualWages: number, status: FilingStatus, allowances: number): number {
  const double = caUsesDoubleAmounts(status, allowances);
  const lowIncomeExemption = double ? 37791 : 18896;
  if (annualWages <= lowIncomeExemption) return 0;
  const standardDeduction = double ? 11412 : 5706;
  const tax = taxFromSchedule(annualWages - standardDeduction, CA_SCHEDULES[status]);
  return Math.max(0, tax - allowances * CA_EXEMPTION_CREDIT_PER_ALLOWANCE);
}

// ---------------------------------------------------------------------------
// New York State and New York City — Method II exact calculation, annual
// ---------------------------------------------------------------------------

const NY_SCHEDULES: Record<'single' | 'married', ScheduleRow[]> = {
  single: [
    { over: 0, base: 0, rate: 0.039 },
    { over: 8500, base: 332, rate: 0.044 },
    { over: 11700, base: 472, rate: 0.0515 },
    { over: 13900, base: 586, rate: 0.054 },
    { over: 80650, base: 4190, rate: 0.059 },
    { over: 96800, base: 5143, rate: 0.0703 },
    { over: 107650, base: 5906, rate: 0.0753 },
    { over: 157650, base: 9673, rate: 0.064 },
    { over: 215400, base: 13369, rate: 0.1144 },
    { over: 265400, base: 19091, rate: 0.0735 },
  ],
  married: [
    { over: 0, base: 0, rate: 0.039 },
    { over: 8500, base: 332, rate: 0.044 },
    { over: 11700, base: 472, rate: 0.0515 },
    { over: 13900, base: 586, rate: 0.054 },
    { over: 80650, base: 4190, rate: 0.059 },
    { over: 96800, base: 5143, rate: 0.0657 },
    { over: 107650, base: 5855, rate: 0.0707 },
    { over: 157650, base: 9388, rate: 0.0801 },
    { over: 211550, base: 13708, rate: 0.064 },
    { over: 323200, base: 20854, rate: 0.1349 },
    { over: 373200, base: 27600, rate: 0.0735 },
    { over: 1077550, base: 79369, rate: 0.0765 },
  ],
};

const NYC_SCHEDULE: ScheduleRow[] = [
  { over: 0, base: 0, rate: 0.0205 },
  { over: 8000, base: 164, rate: 0.028 },
  { over: 8700, base: 184, rate: 0.0325 },
  { over: 15000, base: 388, rate: 0.0395 },
  { over: 25000, base: 783, rate: 0.0415 },
  { over: 60000, base: 2236, rate: 0.0425 },
];

const NY_EXEMPTION_AMOUNT = 1000;
export const NY_PFL_RATE = 0.00432;
export const NY_PFL_ANNUAL_CAP = 411.91;
export const NY_SDI_RATE = 0.005;
export const NY_SDI_WEEKLY_CAP = 0.6;

function nyStatus(status: FilingStatus): 'single' | 'married' {
  return status === 'married' ? 'married' : 'single';
}

function newYorkStateIncomeTax(annualWages: number, status: FilingStatus, exemptions: number): number {
  const s = nyStatus(status);
  const deduction = (s === 'married' ? 7950 : 7400) + exemptions * NY_EXEMPTION_AMOUNT;
  return taxFromSchedule(annualWages - deduction, NY_SCHEDULES[s]);
}

function newYorkCityIncomeTax(annualWages: number, status: FilingStatus, exemptions: number): number {
  const deduction = (nyStatus(status) === 'married' ? 5500 : 5000) + exemptions * NY_EXEMPTION_AMOUNT;
  return taxFromSchedule(annualWages - deduction, NYC_SCHEDULE);
}

// ---------------------------------------------------------------------------
// Illinois — flat rate after IL-W-4 allowances
// ---------------------------------------------------------------------------

export const IL_RATE = 0.0495;
export const IL_ALLOWANCE = 2925;

function illinoisIncomeTax(annualWages: number, allowances: number): number {
  return Math.max(0, annualWages - allowances * IL_ALLOWANCE) * IL_RATE;
}

// ---------------------------------------------------------------------------
// The other page states
// ---------------------------------------------------------------------------
// Every rule below was rewritten on Dec 8 2026 from the state's own 2026
// withholding publication, or, where the state's site refuses automated
// requests, from the bulletin in which the USDA National Finance Center (NFC),
// the federal payroll office, restates the state's formula
// (help.nfc.usda.gov/systems/taxes). When a state revised its tables during 2026
// the revised ones are used. The formulas are annual; rounding per paycheck to
// whole dollars is not applied. A state whose formula knows only single and
// married treats a head of household as its form says, or as single.

// Washington: 0% income tax. WA PFML 2026 total premium 1.13% (ESD), employee share 71.43% → 0.8072% up to the SS cap; WA Cares 0.58%
export const WA_PFML_EMPLOYEE_RATE = 0.008072;
export const WA_CARES_RATE = 0.0058;

// Pennsylvania: 3.07% flat income tax + 0.07% PA UC employee withholding
export const PA_INCOME_TAX_RATE = 0.0307;
export const PA_UC_EMPLOYEE_RATE = 0.0007;

// North Carolina (2026 NC-30; NFC-26-1767633224; Form NC-4 for 2026): the tax rate is 3.99%, withholding adds 0.10 → 4.09%.
// The withholding deduction is $12,750 for every married employee too; a couple with one income makes up the
// difference to its $25,500 deduction with five allowances on the NC-4 worksheet (line 14a).
export const NC_TAX_RATE = 0.0399;
export const NC_RATE = 0.0409;
export const NC_WITHHOLDING_DEDUCTION: Record<FilingStatus, number> = { single: 12750, married: 12750, hoh: 19125 };
export const NC_ALLOWANCE = 2500;

function northCarolinaIncomeTax(annualWages: number, status: FilingStatus, allowances: number): number {
  return Math.max(0, annualWages - NC_WITHHOLDING_DEDUCTION[status] - allowances * NC_ALLOWANCE) * NC_RATE;
}

// Georgia (H.B. 463 of 2026, applicable to tax years from January 1, 2026; Employer's Tax Guide rev. June 2026; NFC-26-1784643404):
// 4.99% after a $15,000 deduction ($30,000 married with one spouse working) and $5,000 per dependent
export const GA_RATE = 0.0499;
export const GA_STD_DEDUCTION: Record<FilingStatus, number> = { single: 15000, married: 30000, hoh: 15000 };
export const GA_ALLOWANCE = 5000;

function georgiaIncomeTax(annualWages: number, status: FilingStatus, allowances: number): number {
  return Math.max(0, annualWages - GA_STD_DEDUCTION[status] - allowances * GA_ALLOWANCE) * GA_RATE;
}

// Michigan (2026 withholding guide; NFC-26-1781704387): 4.25% after $5,900 per MI-W4 exemption
export const MI_RATE = 0.0425;
export const MI_EXEMPTION = 5900;

function michiganIncomeTax(annualWages: number, allowances: number): number {
  return Math.max(0, annualWages - allowances * MI_EXEMPTION) * MI_RATE;
}

// Indiana (Departmental Notice #1, R47 / 10-26): 2.95% after $1,000 per WH-4 exemption; county tax is separate
export const IN_RATE = 0.0295;
export const IN_EXEMPTION = 1000;

function indianaIncomeTax(annualWages: number, allowances: number): number {
  return Math.max(0, annualWages - allowances * IN_EXEMPTION) * IN_RATE;
}

// Arizona has no withholding formula: the employee picks a percentage of gross wages on Form A-4 (2.0% if none is
// picked). The rule is therefore the tax itself: 2.5% after the standard deduction enacted in 2026 (H.B. 4168,
// retroactive to 2025: $15,750 / $31,500 / $23,625) less $100 per dependent. Arizona adjusts the deduction for
// inflation; the 2026 amount was not published when this was written, which is worth a few dollars a year.
export const AZ_RATE = 0.025;
export const AZ_STD_DEDUCTION: Record<FilingStatus, number> = { single: 15750, married: 31500, hoh: 23625 };
export const AZ_DEPENDENT_CREDIT = 100;

function arizonaIncomeTax(annualWages: number, status: FilingStatus, dependents: number): number {
  return Math.max(0, Math.max(0, annualWages - AZ_STD_DEDUCTION[status]) * AZ_RATE - dependents * AZ_DEPENDENT_CREDIT);
}

// Colorado (DR 1098 for 2026; NFC-26-1772551649): 4.40% after the annual withholding amount that applies without a
// Form DR 0004, $5,500 ($11,000 married filing jointly). FAMLI 2026 premium 0.88%, employee share 0.44% up to the SS cap
export const CO_RATE = 0.044;
export const CO_WITHHOLDING_AMOUNT: Record<FilingStatus, number> = { single: 5500, married: 11000, hoh: 5500 };
export const CO_FAMLI_RATE = 0.0044;

function coloradoIncomeTax(annualWages: number, status: FilingStatus): number {
  return Math.max(0, annualWages - CO_WITHHOLDING_AMOUNT[status]) * CO_RATE;
}

// Utah (Publication 14 rev. June 2026, S.B. 60; NFC-26-1782763921): 4.45% less an allowance of $485 ($970 married)
// that shrinks by 1.3% of wages over $9,348 ($18,696 married)
export const UT_RATE = 0.0445;
function utahIncomeTax(annualWages: number, status: FilingStatus): number {
  const [allowance, over] = status === 'married' ? [970, 18696] : [485, 9348];
  const credit = Math.max(0, allowance - Math.max(0, annualWages - over) * 0.013);
  return Math.max(0, annualWages * UT_RATE - credit);
}

// Kentucky (2026 withholding formula; NFC-26-1770145550): 3.50% (H.B. 1 of 2025) after the $3,360 standard deduction
export const KY_RATE = 0.035;
export const KY_STD_DEDUCTION = 3360;
function kentuckyIncomeTax(annualWages: number): number {
  return Math.max(0, annualWages - KY_STD_DEDUCTION) * KY_RATE;
}

// Louisiana (2026 withholding formula; NFC-26-1767639939): the tax rate is 3.00%, withholding is 3.09% of wages over
// $12,875, or $25,750 for a married employee with one income and for a head of household
export const LA_RATE = 0.03;
export const LA_WITHHOLDING_RATE = 0.0309;
export const LA_STD_DEDUCTION: Record<FilingStatus, number> = { single: 12875, married: 25750, hoh: 25750 };
function louisianaIncomeTax(annualWages: number, status: FilingStatus): number {
  return Math.max(0, annualWages - LA_STD_DEDUCTION[status]) * LA_WITHHOLDING_RATE;
}

// Iowa (Withholding Formula effective January 1, 2026): 3.80% after $13,000 / $26,000 (spouse without earned income) /
// $19,500, less $40 per IA W-4 allowance. The deduction is lower than the federal one on purpose.
export const IA_RATE = 0.038;
export const IA_DEDUCTION: Record<FilingStatus, number> = { single: 13000, married: 26000, hoh: 19500 };
export const IA_ALLOWANCE_CREDIT = 40;
function iowaIncomeTax(annualWages: number, status: FilingStatus, allowances: number): number {
  return Math.max(0, Math.max(0, annualWages - IA_DEDUCTION[status]) * IA_RATE - allowances * IA_ALLOWANCE_CREDIT);
}

// Idaho (2026 tables, revised during the year; NFC-26-1786997961): 5.30% over $16,100 ($32,200 married). Form ID W-4
// allowances no longer reduce the wages.
export const ID_RATE = 0.053;
function idahoIncomeTax(annualWages: number, status: FilingStatus): number {
  return Math.max(0, annualWages - (status === 'married' ? 32200 : 16100)) * ID_RATE;
}

// Ohio (Employer Withholding Taxes, Percentage Method, effective August 1, 2026; annual amounts in NFC-26-1786990318):
// $650 per IT 4 exemption, then 1.6% / 2.99% / 3.4%. The withholding table starts at the first dollar, although a
// return owes nothing on income up to $26,050, so low earners get a refund.
const OH_SCHEDULE: ScheduleRow[] = [
  { over: 0, base: 0, rate: 0.016 },
  { over: 26050, base: 416.8, rate: 0.0299 },
  { over: 100000, base: 2627.91, rate: 0.034 },
];
export const OH_EXEMPTION = 650;
function ohioIncomeTax(annualWages: number, exemptions: number): number {
  return taxFromSchedule(annualWages - exemptions * OH_EXEMPTION, OH_SCHEDULE);
}

// Virginia (Income Tax Withholding Guide for Employers, rev. 10/26): one formula for every status, $8,750 and $930 per
// VA-4 exemption, then 2% / 3% / 5% / 5.75%
const VA_SCHEDULE = scheduleFromBrackets([3000, 5000, 17000], [0.02, 0.03, 0.05, 0.0575]);
export const VA_DEDUCTION = 8750;
function virginiaIncomeTax(annualWages: number, exemptions: number): number {
  return taxFromSchedule(annualWages - VA_DEDUCTION - exemptions * 930, VA_SCHEDULE);
}

// New Jersey: NJ-WT percentage method, rate tables A (single) and B (married filing jointly, head of household), $1,000
// per NJ-W4 allowance (annual tables in NFC-21-1615324548, still current). The withholding rates are a little above the
// tax rates of 1.4% to 10.75%.
const NJ_SCHEDULES: Record<'single' | 'married', ScheduleRow[]> = {
  single: scheduleFromBrackets([20000, 35000, 40000, 75000, 500000, 1000000], [0.015, 0.02, 0.039, 0.061, 0.07, 0.099, 0.118]),
  married: scheduleFromBrackets([20000, 50000, 70000, 80000, 150000, 500000, 1000000], [0.015, 0.02, 0.027, 0.039, 0.061, 0.07, 0.099, 0.118]),
};
// Worker contributions for calendar 2026 (NJ Department of Labor, rate information): unemployment 0.3825% and workforce
// funds 0.0425% on the first $44,800; disability 0.19% and family leave 0.23% on the first $171,100
export const NJ_UI_WF_RATE = 0.00425;
export const NJ_UI_WAGE_BASE = 44800;
export const NJ_TDI_RATE = 0.0019;
export const NJ_FLI_RATE = 0.0023;
export const NJ_TDI_FLI_WAGE_BASE = 171100;
function newJerseyIncomeTax(annualWages: number, status: FilingStatus, allowances: number): number {
  return taxFromSchedule(annualWages - allowances * 1000, NJ_SCHEDULES[status === 'single' ? 'single' : 'married']);
}

// Massachusetts (Circular M effective January 1, 2026; NFC-26-1769797447): wages less up to $2,000 of Social Security and
// Medicare tax, less $4,400 for one M-4 exemption or $1,000 each plus $3,400 for more; 5%, and 9% over $1,107,750; $120 less
// for a head of household. Form M-4 counts a spouse who is not employed as four exemptions. PFML employee share 0.46%.
export const MA_RATE = 0.05;
export const MA_PFML_EMPLOYEE_RATE = 0.0046;
export const MA_FICA_DEDUCTION_MAX = 2000;
export const MA_SURTAX_OVER = 1107750;
const MA_SCHEDULE = scheduleFromBrackets([MA_SURTAX_OVER], [MA_RATE, 0.09]);
function massachusettsIncomeTax(annualWages: number, ficaWages: number, status: FilingStatus, exemptions: number): number {
  if (exemptions >= 1 && annualWages < 8000) return 0;
  const fica = Math.min(MA_FICA_DEDUCTION_MAX, ficaWages * (FEDERAL_2026.socialSecurityRate + FEDERAL_2026.medicareRate));
  const exemption = exemptions <= 0 ? 0 : 3400 + exemptions * 1000;
  return Math.max(0, taxFromSchedule(annualWages - fica - exemption, MA_SCHEDULE) - (status === 'hoh' ? 120 : 0));
}

// Maryland (2026 withholding formula; NFC-26-1783003892): wages less $3,400 and $3,200 per MW507 exemption. Withholding
// starts at 4.75% and rises from $100,000 ($150,000 married or head of household). County tax uses the same base; 3.05% is
// the average of the 22 counties and Baltimore City that have a single rate in the bulletin (2.25% to 3.30%).
const MD_SCHEDULES: Record<'single' | 'married', ScheduleRow[]> = {
  single: scheduleFromBrackets([100000, 125000, 150000, 250000, 500000, 1000000], [0.0475, 0.05, 0.0525, 0.055, 0.0575, 0.0625, 0.065]),
  married: scheduleFromBrackets([150000, 175000, 225000, 300000, 600000, 1200000], [0.0475, 0.05, 0.0525, 0.055, 0.0575, 0.0625, 0.065]),
};
export const MD_STD_DEDUCTION = 3400;
export const MD_AVG_LOCAL_RATE = 0.0305;
function marylandTaxableIncome(annualWages: number, exemptions: number): number {
  return annualWages < 5000 ? 0 : Math.max(0, annualWages - MD_STD_DEDUCTION - exemptions * 3200);
}
function marylandStateIncomeTax(annualWages: number, status: FilingStatus, exemptions: number): number {
  return taxFromSchedule(marylandTaxableIncome(annualWages, exemptions), MD_SCHEDULES[status === 'single' ? 'single' : 'married']);
}
function marylandLocalIncomeTax(annualWages: number, exemptions: number): number {
  return marylandTaxableIncome(annualWages, exemptions) * MD_AVG_LOCAL_RATE;
}

// Minnesota (2026 Withholding Tax Instructions and Tables, Computer Formula): $5,300 per W-4MN allowance, then the annual
// chart. There is no separate standard deduction: the form gives a single filer with one job two allowances and a married
// one-earner filer three, which together with the 0% band make up the state's standard deduction. Paid Leave 0.44%.
const MN_SCHEDULES: Record<'single' | 'married', ScheduleRow[]> = {
  single: [
    { over: 0, base: 0, rate: 0 },
    { over: 4700, base: 0, rate: 0.0535 },
    { over: 38010, base: 1782.09, rate: 0.068 },
    { over: 114130, base: 6958.25, rate: 0.0785 },
    { over: 207850, base: 14315.27, rate: 0.0985 },
  ],
  married: [
    { over: 0, base: 0, rate: 0 },
    { over: 14700, base: 0, rate: 0.0535 },
    { over: 63400, base: 2605.45, rate: 0.068 },
    { over: 208180, base: 12450.49, rate: 0.0785 },
    { over: 352630, base: 23789.82, rate: 0.0985 },
  ],
};
export const MN_ALLOWANCE = 5300;
export const MN_PAID_LEAVE_RATE = 0.0044;
function minnesotaIncomeTax(annualWages: number, status: FilingStatus, allowances: number): number {
  return taxFromSchedule(annualWages - allowances * MN_ALLOWANCE, MN_SCHEDULES[status === 'married' ? 'married' : 'single']);
}

// Missouri (2026 Withholding Formula; NFC-26-1773783048): the federal standard deduction (one income for a married
// employee), then eight bands up to 4.70%, with the base amounts as printed
const MO_SCHEDULE: ScheduleRow[] = [
  { over: 0, base: 0, rate: 0 },
  { over: 1348, base: 0, rate: 0.02 },
  { over: 2696, base: 27, rate: 0.025 },
  { over: 4044, base: 61, rate: 0.03 },
  { over: 5392, base: 101, rate: 0.035 },
  { over: 6740, base: 148, rate: 0.04 },
  { over: 8088, base: 202, rate: 0.045 },
  { over: 9436, base: 263, rate: 0.047 },
];
function missouriIncomeTax(annualWages: number, status: FilingStatus): number {
  return taxFromSchedule(annualWages - FEDERAL_STANDARD_DEDUCTION[status], MO_SCHEDULE);
}

// Wisconsin (Publication W-166, 1/26, alternate method; tables effective since January 1, 2022): a deduction of $6,702 that
// shrinks by 12% of earnings over $17,780 ($9,461 and 20% over $25,727 married), $400 per WT-4 exemption, then 3.54% to 7.65%
const WI_SCHEDULE: ScheduleRow[] = [
  { over: 0, base: 0, rate: 0.0354 },
  { over: 12760, base: 451.7, rate: 0.0465 },
  { over: 25520, base: 1045.04, rate: 0.053 },
  { over: 280950, base: 14582.83, rate: 0.0765 },
];
function wisconsinIncomeTax(annualWages: number, status: FilingStatus, exemptions: number): number {
  const deduction =
    status === 'married'
      ? annualWages >= 73032 ? 0 : 9461 - 0.2 * Math.max(0, annualWages - 25727)
      : annualWages >= 73630 ? 0 : 6702 - 0.12 * Math.max(0, annualWages - 17780);
  return taxFromSchedule(annualWages - Math.max(0, deduction) - exemptions * 400, WI_SCHEDULE);
}

// Oregon (Withholding Tax Formulas, 150-206-436, effective January 1, 2026): wages less federal tax withheld (up to $8,750,
// phased out from $125,000 single and $250,000 married) and $2,910 ($5,820 married, or single with three or more allowances);
// separate tables below and from $50,000; $263 per allowance, none above $100,000 ($200,000 married). Paid Leave Oregon 0.60%,
// statewide transit tax 0.10%.
const OR_TABLES: Record<'single' | 'married', { under50k: ScheduleRow[]; from50k: ScheduleRow[] }> = {
  single: {
    under50k: [
      { over: 0, base: 263, rate: 0.0475 },
      { over: 4550, base: 479, rate: 0.0675 },
      { over: 11400, base: 941, rate: 0.0875 },
    ],
    from50k: [
      { over: 11400, base: 678, rate: 0.0875 },
      { over: 125000, base: 10618, rate: 0.099 },
    ],
  },
  married: {
    under50k: [
      { over: 0, base: 263, rate: 0.0475 },
      { over: 9100, base: 695, rate: 0.0675 },
      { over: 22800, base: 1620, rate: 0.0875 },
    ],
    from50k: [
      { over: 22800, base: 1357, rate: 0.0875 },
      { over: 250000, base: 21237, rate: 0.099 },
    ],
  },
};
export const OR_FEDERAL_SUBTRACTION_MAX = 8750;
export const OR_ALLOWANCE_CREDIT = 263;
export const OR_PAID_LEAVE_RATE = 0.006;
export const OR_TRANSIT_TAX_RATE = 0.001;
function oregonFederalSubtraction(annualWages: number, status: FilingStatus): number {
  // five equal steps down to zero: $5,000 wide from $125,000 (single), $10,000 wide from $250,000 (married)
  const [from, width] = status === 'married' ? [250000, 10000] : [125000, 5000];
  const steps = annualWages < from ? 0 : Math.min(5, Math.floor((annualWages - from) / width) + 1);
  return OR_FEDERAL_SUBTRACTION_MAX * (1 - steps / 5);
}
function oregonIncomeTax(annualWages: number, status: FilingStatus, allowances: number, federalWithheld = federalIncomeTax(annualWages, status)): number {
  const married = status === 'married';
  const wide = married || allowances >= 3;
  const base = annualWages - Math.min(oregonFederalSubtraction(annualWages, status), federalWithheld) - (wide ? 5820 : 2910);
  const tables = OR_TABLES[wide ? 'married' : 'single'];
  const credits = annualWages > (married ? 200000 : 100000) ? 0 : allowances;
  return Math.max(0, taxFromSchedule(base, annualWages < 50000 ? tables.under50k : tables.from50k) - credits * OR_ALLOWANCE_CREDIT);
}

// South Carolina (WH-1603F, 2026 withholding formula, rev. 11/4/25): with one or more SC W-4 allowances, 10% of wages up to
// $7,500 and $5,000 per allowance, then 0% / 3% / 6%. Act H. 4216 cut the 2026 tax to 1.99% and 5.21% in March 2026, but the
// Department of Revenue kept the 2026 withholding tables; the lower rates reach paychecks with the 2027 formula. The SC W-4
// worksheet gives a single filer with one job two allowances and a married one-earner filer three.
const SC_SCHEDULE: ScheduleRow[] = [
  { over: 0, base: 0, rate: 0 },
  { over: 3640, base: 0, rate: 0.03 },
  { over: 18230, base: 437.7, rate: 0.06 },
];
export const SC_ALLOWANCE = 5000;
function southCarolinaIncomeTax(annualWages: number, allowances: number): number {
  const standard = allowances > 0 ? Math.min(7500, annualWages * 0.1) : 0;
  return taxFromSchedule(annualWages - standard - allowances * SC_ALLOWANCE, SC_SCHEDULE);
}

// ---------------------------------------------------------------------------
// Employee-side lines per state
// ---------------------------------------------------------------------------

/** Texas, Florida, Tennessee, Nevada: no state income tax and no employee-paid state payroll taxes */
const noStateLines: StateRule = () => [];

export const STATE_RULES_2026: Record<StateCode, StateRule> = {
  CA: (c) => [
    { key: 'state', label: 'California income tax', annual: californiaIncomeTax(c.taxableWages, c.filingStatus, c.allowances) },
    { key: 'sdi', label: 'CA SDI (1.3%)', annual: c.ficaWages * CA_SDI_RATE },
  ],
  TX: noStateLines,
  FL: noStateLines,
  NY: (c) => [
    { key: 'state', label: 'New York State income tax', annual: newYorkStateIncomeTax(c.taxableWages, c.filingStatus, c.allowances) },
    ...(c.nycResident
      ? [{ key: 'local', label: 'New York City income tax', annual: newYorkCityIncomeTax(c.taxableWages, c.filingStatus, c.allowances) }]
      : []),
    { key: 'pfl', label: 'NY Paid Family Leave (0.432%)', annual: Math.min(c.ficaWages * NY_PFL_RATE, NY_PFL_ANNUAL_CAP) },
    { key: 'sdi', label: 'NY Disability (SDI)', annual: Math.min(c.ficaWages * NY_SDI_RATE, NY_SDI_WEEKLY_CAP * 52) },
  ],
  IL: (c) => [{ key: 'state', label: 'Illinois income tax (4.95%)', annual: illinoisIncomeTax(c.taxableWages, c.allowances) }],
  WA: (c) => [
    { key: 'pfl', label: 'WA Paid Family & Medical Leave (0.81%)', annual: Math.min(c.ficaWages, SOCIAL_SECURITY_WAGE_BASE) * WA_PFML_EMPLOYEE_RATE },
    { key: 'sdi', label: 'WA Cares Fund (0.58%)', annual: c.ficaWages * WA_CARES_RATE },
  ],
  TN: noStateLines,
  NV: noStateLines,
  PA: (c) => [
    { key: 'state', label: 'Pennsylvania income tax (3.07%)', annual: c.taxableWages * PA_INCOME_TAX_RATE },
    { key: 'sdi', label: 'PA Unemployment Employee Tax (0.07%)', annual: c.ficaWages * PA_UC_EMPLOYEE_RATE },
  ],
  NC: (c) => [
    { key: 'state', label: 'North Carolina income tax (4.09% withholding)', annual: northCarolinaIncomeTax(c.taxableWages, c.filingStatus, c.allowances) },
  ],
  GA: (c) => [{ key: 'state', label: 'Georgia income tax (4.99%)', annual: georgiaIncomeTax(c.taxableWages, c.filingStatus, c.allowances) }],
  MI: (c) => [{ key: 'state', label: 'Michigan income tax (4.25%)', annual: michiganIncomeTax(c.taxableWages, c.allowances) }],
  IN: (c) => [{ key: 'state', label: 'Indiana state income tax (2.95%)', annual: indianaIncomeTax(c.taxableWages, c.allowances) }],
  AZ: (c) => [{ key: 'state', label: 'Arizona income tax (2.50%)', annual: arizonaIncomeTax(c.taxableWages, c.filingStatus, c.allowances) }],
  CO: (c) => [
    { key: 'state', label: 'Colorado income tax (4.40%)', annual: coloradoIncomeTax(c.taxableWages, c.filingStatus) },
    { key: 'pfl', label: 'CO FAMLI Paid Leave (0.44%)', annual: Math.min(c.ficaWages, SOCIAL_SECURITY_WAGE_BASE) * CO_FAMLI_RATE },
  ],
  UT: (c) => [{ key: 'state', label: 'Utah income tax (4.45%)', annual: utahIncomeTax(c.taxableWages, c.filingStatus) }],
  KY: (c) => [{ key: 'state', label: 'Kentucky income tax (3.50%)', annual: kentuckyIncomeTax(c.taxableWages) }],
  LA: (c) => [{ key: 'state', label: 'Louisiana income tax (3.09% withholding)', annual: louisianaIncomeTax(c.taxableWages, c.filingStatus) }],
  IA: (c) => [{ key: 'state', label: 'Iowa income tax (3.80%)', annual: iowaIncomeTax(c.taxableWages, c.filingStatus, c.allowances) }],
  ID: (c) => [{ key: 'state', label: 'Idaho income tax (5.30%)', annual: idahoIncomeTax(c.taxableWages, c.filingStatus) }],
  OH: (c) => [{ key: 'state', label: 'Ohio state income tax', annual: ohioIncomeTax(c.taxableWages, c.allowances) }],
  VA: (c) => [{ key: 'state', label: 'Virginia income tax', annual: virginiaIncomeTax(c.taxableWages, c.allowances) }],
  NJ: (c) => [
    { key: 'state', label: 'New Jersey income tax', annual: newJerseyIncomeTax(c.taxableWages, c.filingStatus, c.allowances) },
    { key: 'sdi', label: 'NJ Unemployment, Workforce & Disability (0.425% + 0.19%)', annual: Math.min(c.ficaWages, NJ_UI_WAGE_BASE) * NJ_UI_WF_RATE + Math.min(c.ficaWages, NJ_TDI_FLI_WAGE_BASE) * NJ_TDI_RATE },
    { key: 'pfl', label: 'NJ Family Leave Insurance (0.23%)', annual: Math.min(c.ficaWages, NJ_TDI_FLI_WAGE_BASE) * NJ_FLI_RATE },
  ],
  MA: (c) => [
    { key: 'state', label: 'Massachusetts income tax (5.00%)', annual: massachusettsIncomeTax(c.taxableWages, c.ficaWages, c.filingStatus, c.allowances) },
    { key: 'pfl', label: 'MA Paid Family & Medical Leave (0.46%)', annual: Math.min(c.ficaWages, SOCIAL_SECURITY_WAGE_BASE) * MA_PFML_EMPLOYEE_RATE },
  ],
  MD: (c) => [
    { key: 'state', label: 'Maryland state income tax', annual: marylandStateIncomeTax(c.taxableWages, c.filingStatus, c.allowances) },
    { key: 'local', label: 'MD Avg County Local Tax (3.05%)', annual: marylandLocalIncomeTax(c.taxableWages, c.allowances) },
  ],
  MN: (c) => [
    { key: 'state', label: 'Minnesota income tax', annual: minnesotaIncomeTax(c.taxableWages, c.filingStatus, c.allowances) },
    { key: 'pfl', label: 'MN Paid Leave (0.44%)', annual: Math.min(c.ficaWages, SOCIAL_SECURITY_WAGE_BASE) * MN_PAID_LEAVE_RATE },
  ],
  MO: (c) => [{ key: 'state', label: 'Missouri income tax', annual: missouriIncomeTax(c.taxableWages, c.filingStatus) }],
  WI: (c) => [{ key: 'state', label: 'Wisconsin income tax', annual: wisconsinIncomeTax(c.taxableWages, c.filingStatus, c.allowances) }],
  OR: (c) => [
    { key: 'state', label: 'Oregon income tax', annual: oregonIncomeTax(c.taxableWages, c.filingStatus, c.allowances) },
    { key: 'pfl', label: 'Paid Leave Oregon (0.60%)', annual: Math.min(c.ficaWages, SOCIAL_SECURITY_WAGE_BASE) * OR_PAID_LEAVE_RATE },
    { key: 'local', label: 'OR Statewide Transit Tax (0.10%)', annual: c.ficaWages * OR_TRANSIT_TAX_RATE },
  ],
  SC: (c) => [{ key: 'state', label: 'South Carolina income tax', annual: southCarolinaIncomeTax(c.taxableWages, c.allowances) }],
};

/** Withholding rules for the jurisdictions without a paycheck page, bound to the 2026 federal figures */
export const MORE_STATE_RULES_2026 = buildMoreStateRules2026(FEDERAL_2026);

export const YEAR_2026: TaxYearDefinition = {
  year: 2026,
  federal: FEDERAL_2026,
  stateRules: STATE_RULES_2026,
  statesPublished: Object.keys(STATE_RULES_2026) as StateCode[],
  moreStateRules: MORE_STATE_RULES_2026,
  moreStatesPublished: Object.keys(MORE_STATE_RULES_2026) as WithholdingOnlyState[],
  stateRulesFrom: 2026,
  federalBasis: 'IRS Rev. Proc. 2025-32, the 2026 Publication 15-T and the SSA 2026 wage base',
  federalSources: [
    { label: 'IRS Rev. Proc. 2025-32', url: 'https://www.irs.gov/pub/irs-drop/rp-25-32.pdf' },
    { label: 'IRS Publication 15-T', url: 'https://www.irs.gov/publications/p15t' },
    { label: 'SSA 2026 wage base', url: 'https://www.ssa.gov/cola/' },
  ],
  federalPending: [],
  asOf: '2026-12-08',
};

export const __test = {
  federalIncomeTax,
  californiaIncomeTax,
  newYorkStateIncomeTax,
  newYorkCityIncomeTax,
  illinoisIncomeTax,
  northCarolinaIncomeTax,
  georgiaIncomeTax,
  michiganIncomeTax,
  indianaIncomeTax,
  arizonaIncomeTax,
  coloradoIncomeTax,
  utahIncomeTax,
  kentuckyIncomeTax,
  louisianaIncomeTax,
  iowaIncomeTax,
  idahoIncomeTax,
  ohioIncomeTax,
  virginiaIncomeTax,
  newJerseyIncomeTax,
  massachusettsIncomeTax,
  marylandStateIncomeTax,
  minnesotaIncomeTax,
  missouriIncomeTax,
  wisconsinIncomeTax,
  oregonIncomeTax,
  southCarolinaIncomeTax,
};
