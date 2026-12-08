// ---------------------------------------------------------------------------
// Shared primary sources (Roadmap v2, Phase 13.2).
//
// Each SEO file picks the entries its numbers actually come from:
//   import { SRC } from './sources';
//   sources: [SRC.irsPub15T, SRC.ssaCola],
// Keep links to the specific publication, not an agency home page. When a
// figure changes (new tax year), update the label here once.
// ---------------------------------------------------------------------------
import type { SeoSource } from './types';

const IRS = 'Internal Revenue Service';
const SSA = 'Social Security Administration';
const DOL = 'U.S. Department of Labor, Wage and Hour Division';
const ECFR = 'Electronic Code of Federal Regulations';
const OPM = 'U.S. Office of Personnel Management';
const BLS = 'U.S. Bureau of Labor Statistics';

export const SRC = {
  // ---- Federal income tax & withholding ----
  irsPub15T: {
    label: 'IRS Publication 15-T, Federal Income Tax Withholding Methods',
    url: 'https://www.irs.gov/publications/p15t',
    publisher: IRS,
    note: 'Percentage-method withholding tables used for federal income tax per paycheck',
  },
  irsPub15: {
    label: "IRS Publication 15 (Circular E), Employer's Tax Guide",
    url: 'https://www.irs.gov/publications/p15',
    publisher: IRS,
    note: 'FICA rates, supplemental-wage (bonus) withholding and employer deposit rules',
  },
  irsNotice2026_66: {
    label: 'IRS Notice 2026-66, 2027 retirement plan limits',
    url: 'https://www.irs.gov/pub/irs-drop/n-26-66.pdf',
    publisher: IRS,
    note: '2026 and 2027 limits for 401(k) and other retirement plan contributions',
  },
  irsRevProc2025_32: {
    label: 'IRS Rev. Proc. 2025-32, 2026 inflation adjustments',
    url: 'https://www.irs.gov/pub/irs-drop/rp-25-32.pdf',
    publisher: IRS,
    note: '2026 federal tax brackets and standard deduction amounts',
  },
  irsBrackets: {
    label: 'IRS, Federal income tax rates and brackets',
    url: 'https://www.irs.gov/filing/federal-income-tax-rates-and-brackets',
    publisher: IRS,
    note: 'Marginal rates by filing status',
  },
  irsTopic751: {
    label: 'IRS Tax Topic 751, Social Security and Medicare withholding rates',
    url: 'https://www.irs.gov/taxtopics/tc751',
    publisher: IRS,
    note: '6.2% Social Security and 1.45% Medicare employee rates',
  },
  irsTopic560: {
    label: 'IRS Tax Topic 560, Additional Medicare Tax',
    url: 'https://www.irs.gov/taxtopics/tc560',
    publisher: IRS,
    note: '0.9% Additional Medicare Tax above the $200,000 / $250,000 thresholds',
  },
  irsTopic503: {
    label: 'IRS Tax Topic 503, Deductible taxes',
    url: 'https://www.irs.gov/taxtopics/tc503',
    publisher: IRS,
    note: 'Federal deductibility of state and local property taxes (SALT cap)',
  },
  irsTopic759: {
    label: 'IRS Tax Topic 759, Form 940 - Federal Unemployment Tax (FUTA)',
    url: 'https://www.irs.gov/taxtopics/tc759',
    publisher: IRS,
    note: '6.0% FUTA rate on the first $7,000 of wages and the 5.4% state credit',
  },
  dolFutaCreditReduction: {
    label: 'U.S. Department of Labor ETA, FUTA Credit Reductions',
    url: 'https://oui.doleta.gov/unemploy/futa_credit.asp',
    publisher: 'U.S. Department of Labor, Employment and Training Administration',
    note: 'States with outstanding federal UI loans whose employers lose part of the 5.4% FUTA credit',
  },
  dolStateUiLaws: {
    label: 'U.S. Department of Labor ETA, Significant Provisions of State Unemployment Insurance Laws',
    url: 'https://oui.doleta.gov/unemploy/statelaws.asp',
    publisher: 'U.S. Department of Labor, Employment and Training Administration',
    note: 'Taxable wage base and new-employer tax rate for every state',
  },
  irsW2Instructions: {
    label: 'IRS General Instructions for Forms W-2 and W-3',
    url: 'https://www.irs.gov/instructions/iw2w3',
    publisher: IRS,
    note: 'What each W-2 box reports',
  },
  // ---- Self-employment / contractors ----
  irsSelfEmploymentTax: {
    label: 'IRS, Self-Employment Tax (Social Security and Medicare Taxes)',
    url: 'https://www.irs.gov/businesses/small-businesses-self-employed/self-employment-tax-social-security-and-medicare-taxes',
    publisher: IRS,
    note: '15.3% combined rate, 92.35% net-earnings factor and the deductible half',
  },
  irsScheduleSE: {
    label: 'IRS Instructions for Schedule SE (Form 1040)',
    url: 'https://www.irs.gov/instructions/i1040sse',
    publisher: IRS,
    note: 'Line-by-line self-employment tax computation',
  },
  irsContractorVsEmployee: {
    label: 'IRS, Independent Contractor (Self-Employed) or Employee?',
    url: 'https://www.irs.gov/businesses/small-businesses-self-employed/independent-contractor-self-employed-or-employee',
    publisher: IRS,
    note: 'Common-law tests for worker classification',
  },
  irsForm1099Nec: {
    label: 'IRS, About Form 1099-NEC, Nonemployee Compensation',
    url: 'https://www.irs.gov/forms-pubs/about-form-1099-nec',
    publisher: IRS,
    note: 'Reporting threshold and filing requirements for contractor payments',
  },
  irsAleFte: {
    label: 'IRS, Determining if an Employer is an Applicable Large Employer',
    url: 'https://www.irs.gov/affordable-care-act/employers/determining-if-an-employer-is-an-applicable-large-employer',
    publisher: IRS,
    note: 'Full-time equivalent (FTE) definition: 30 hours/week, 130 hours/month',
  },
  // ---- Business / accounting ----
  irsPub946: {
    label: 'IRS Publication 946, How To Depreciate Property',
    url: 'https://www.irs.gov/publications/p946',
    publisher: IRS,
    note: 'MACRS recovery periods, Section 179 limits and bonus depreciation',
  },
  irsPub583: {
    label: 'IRS Publication 583, Starting a Business and Keeping Records',
    url: 'https://www.irs.gov/publications/p583',
    publisher: IRS,
    note: 'Invoices as supporting documents for gross receipts, and how long to keep business records',
  },
  irsPub334: {
    label: 'IRS Publication 334, Tax Guide for Small Business - Chapter 6, Cost of Goods Sold',
    url: 'https://www.irs.gov/publications/p334',
    publisher: IRS,
    note: 'Beginning inventory + purchases - ending inventory',
  },
  irsPub538: {
    label: 'IRS Publication 538, Accounting Periods and Methods',
    url: 'https://www.irs.gov/publications/p538',
    publisher: IRS,
    note: 'Permitted inventory valuation methods (FIFO, LIFO, specific identification)',
  },
  secNonGaap: {
    label: 'SEC Compliance & Disclosure Interpretations, Non-GAAP Financial Measures',
    url: 'https://www.sec.gov/rules-regulations/staff-guidance/compliance-disclosure-interpretations/non-gaap-financial-measures',
    publisher: 'U.S. Securities and Exchange Commission',
    note: 'EBITDA is a non-GAAP measure and must be reconciled to net income',
  },
  // ---- Social Security ----
  ssaCola: {
    label: 'SSA, Cost-of-Living Adjustment (COLA) Information for 2026',
    url: 'https://www.ssa.gov/cola/',
    publisher: SSA,
    note: '2026 Social Security taxable maximum (wage base)',
  },
  ssaWageBase: {
    label: 'SSA, Contribution and Benefit Base',
    url: 'https://www.ssa.gov/oact/cola/cbb.html',
    publisher: SSA,
    note: 'Historical and current taxable-maximum table',
  },
  ssaBendPoints: {
    label: 'SSA, Primary Insurance Amount bend points',
    url: 'https://www.ssa.gov/oact/cola/bendpoints.html',
    publisher: SSA,
    note: '90% / 32% / 15% PIA formula bend points by year',
  },
  ssaNotice2026: {
    label: 'Social Security Administration, Cost-of-Living Increase and Other Determinations for 2026 (90 FR 49047)',
    url: 'https://www.federalregister.gov/d/2025-19763',
    publisher: SSA,
    note: '2026 COLA, wage base, bend points, credit amount and earnings-test limits',
  },
  ssaNotice2027: {
    label: 'Social Security Administration, Cost-of-Living Increase and Other Determinations for 2027',
    url: 'https://www.federalregister.gov/d/2026-21796',
    publisher: SSA,
    note: '2027 COLA, wage base, bend points, credit amount and earnings-test limits',
  },
  ssaRetirementPlanner: {
    label: 'SSA, Retirement Benefits Planner',
    url: 'https://www.ssa.gov/benefits/retirement/planner/',
    publisher: SSA,
    note: 'Full retirement age, early-claiming reductions and delayed-retirement credits',
  },
  // ---- Department of Labor / FLSA ----
  dolOvertime: {
    label: 'DOL, Overtime Pay (Fair Labor Standards Act)',
    url: 'https://www.dol.gov/agencies/whd/overtime',
    publisher: DOL,
    note: 'Time-and-a-half after 40 hours in a workweek for non-exempt employees',
  },
  dolFactSheet23: {
    label: 'DOL Fact Sheet #23, Overtime Pay Requirements of the FLSA',
    url: 'https://www.dol.gov/agencies/whd/fact-sheets/23-flsa-overtime',
    publisher: DOL,
    note: 'Regular-rate computation and what counts toward it',
  },
  dolFactSheet21: {
    label: 'DOL Fact Sheet #21, Recordkeeping Requirements under the FLSA',
    url: 'https://www.dol.gov/agencies/whd/fact-sheets/21-flsa-recordkeeping',
    publisher: DOL,
    note: 'Hours-worked records employers must keep',
  },
  dolFactSheet8: {
    label: 'DOL Fact Sheet #8, Law Enforcement and Fire Protection Employees Under the FLSA (Section 7(k))',
    url: 'https://www.dol.gov/agencies/whd/fact-sheets/8-flsa-police-firefighters',
    publisher: DOL,
    note: '28-day work periods: overtime after 171 hours for police and 212 for firefighters',
  },
  dolFactSheet20: {
    label: 'DOL Fact Sheet #20, Employees Paid Commissions by Retail Establishments',
    url: 'https://www.dol.gov/agencies/whd/fact-sheets/20-flsa-commissions',
    publisher: DOL,
    note: 'Section 7(i) overtime exemption for commissioned retail employees',
  },
  dolStateMinWage: {
    label: 'DOL, State Minimum Wage Laws',
    url: 'https://www.dol.gov/agencies/whd/minimum-wage/state',
    publisher: DOL,
    note: 'Current minimum wage in every state and the federal $7.25 floor',
  },
  dolMinWage: {
    label: 'DOL, Minimum Wage',
    url: 'https://www.dol.gov/agencies/whd/minimum-wage',
    publisher: DOL,
    note: 'Federal minimum wage of $7.25 per hour',
  },
  dolHolidays: {
    label: 'DOL, Holidays (Work Hours)',
    url: 'https://www.dol.gov/general/topic/workhours/holidays',
    publisher: DOL,
    note: 'The FLSA does not require premium pay for holidays; it is an employer policy',
  },
  dolNightWork: {
    label: 'DOL, Night Work and Shift Work',
    url: 'https://www.dol.gov/general/topic/workhours/nightwork',
    publisher: DOL,
    note: 'Shift differentials are a matter of agreement, not federal law',
  },
  dolHazardPay: {
    label: 'DOL, Hazard Pay',
    url: 'https://www.dol.gov/general/topic/wages/hazardpay',
    publisher: DOL,
    note: 'Hazard pay is not required by the FLSA but counts toward the regular rate',
  },
  dolSeverance: {
    label: 'DOL, Severance Pay',
    url: 'https://www.dol.gov/general/topic/wages/severancepay',
    publisher: DOL,
    note: 'Severance is not required by the FLSA; it depends on agreement or policy',
  },
  dolWarn: {
    label: 'DOL, Worker Adjustment and Retraining Notification (WARN) Act',
    url: 'https://www.dol.gov/agencies/eta/layoffs/warn',
    publisher: 'U.S. Department of Labor, Employment and Training Administration',
    note: '60-day notice rule for mass layoffs at employers with 100+ employees',
  },
  dolBreaks: {
    label: 'DOL, Breaks and Meal Periods',
    url: 'https://www.dol.gov/general/topic/workhours/breaks',
    publisher: DOL,
    note: 'Short rest breaks (5-20 minutes) are paid; bona fide meal periods (30+ minutes) are not',
  },
  dolStateMealBreaks: {
    label: 'DOL, Minimum Length of Meal Period Required under State Law',
    url: 'https://www.dol.gov/agencies/whd/state/meal-breaks',
    publisher: DOL,
    note: 'State-by-state meal period requirements',
  },
  dolVacation: {
    label: 'DOL, Vacation Leave',
    url: 'https://www.dol.gov/general/topic/workhours/vacation_leave',
    publisher: DOL,
    note: 'Paid vacation is not required by the FLSA',
  },
  dolSickLeave: {
    label: 'DOL, Sick Leave',
    url: 'https://www.dol.gov/general/topic/workhours/sickleave',
    publisher: DOL,
    note: 'Paid sick leave is governed by state and local law, not the FLSA',
  },
  dolMisclassification: {
    label: 'DOL, Misclassification of Employees as Independent Contractors',
    url: 'https://www.dol.gov/agencies/whd/flsa/misclassification',
    publisher: DOL,
    note: 'Economic-reality test under the FLSA',
  },
  dolOwcp: {
    label: "DOL, Office of Workers' Compensation Programs",
    url: 'https://www.dol.gov/agencies/owcp',
    publisher: 'U.S. Department of Labor',
    note: "Federal workers' compensation programs; state programs set private-sector rates",
  },
  cfr778: {
    label: '29 CFR Part 778, Overtime Compensation',
    url: 'https://www.ecfr.gov/current/title-29/subtitle-B/chapter-V/subchapter-A/part-778',
    publisher: ECFR,
    note: 'Regular rate of pay, including bonuses, commissions and shift differentials',
  },
  cfr778_207: {
    label: '29 CFR 778.207, Other types of contract premium pay distinguished',
    url: 'https://www.ecfr.gov/current/title-29/section-778.207',
    publisher: ECFR,
    note: 'Night shift differentials and premiums for hazardous work must be included in the regular rate',
  },
  cfr778_115: {
    label: '29 CFR 778.115, Employees working at two or more rates',
    url: 'https://www.ecfr.gov/current/title-29/section-778.115',
    publisher: ECFR,
    note: 'With several rates in a week, the regular rate is the weighted average',
  },
  cfr550SubpartI: {
    label: '5 CFR Part 550, Subpart I, Pay for Duty Involving Physical Hardship or Hazard',
    url: 'https://www.ecfr.gov/current/title-5/chapter-I/subchapter-B/part-550/subpart-I',
    publisher: ECFR,
    note: 'Federal hazard pay rules and the schedule of duties and rates (Appendix A)',
  },
  opmGsNightPay: {
    label: 'OPM Fact Sheet, Night Pay for General Schedule Employees',
    url: 'https://www.opm.gov/policy-data-oversight/pay-leave/pay-administration/fact-sheets/night-pay-for-general-schedule-employees/',
    publisher: OPM,
    note: '10% of basic pay for regularly scheduled work between 6 p.m. and 6 a.m.',
  },
  opmWageGradeNight: {
    label: 'OPM Fact Sheet, Night Shift Differential for Federal Wage System Employees',
    url: 'https://www.opm.gov/policy-data-oversight/pay-leave/pay-administration/fact-sheets/night-shift-differential-for-federal-wage-system-employees/',
    publisher: OPM,
    note: '7.5% for the second shift and 10% for the third, paid for the whole shift',
  },
  blsEcecJune2026: {
    label: 'BLS, Employer Costs for Employee Compensation, June 2026 (USDL-26-1494)',
    url: 'https://www.bls.gov/news.release/pdf/ecec.pdf',
    publisher: BLS,
    note: 'Average employer cost per hour worked of each part of compensation, workers\u2019 compensation included',
  },
  oregonWcRanking: {
    label: 'Oregon DCBS, 2024 Workers\u2019 Compensation Premium Rate Ranking',
    url: 'https://www.oregon.gov/dcbs/reports/cost/Pages/oregon-vs-nation.aspx',
    publisher: 'Oregon Department of Consumer and Business Services',
    note: 'Index rate per $100 of payroll for the same 50 job classes in every state',
  },
  beaconPremiumAudit: {
    label: 'Beacon Mutual, Premium Audit: Payroll Inclusions and Exclusions',
    url: 'https://www.beaconmutual.com/assets/PremiumAudit-Payroll-Inclusions-Exclusions.pdf',
    publisher: 'Beacon Mutual',
    note: 'Which pay counts in the premium: straight-time overtime yes, the extra half no',
  },
  tdiWorkersComp: {
    label: 'Texas Department of Insurance, Workers\u2019 Compensation Insurance Guide',
    url: 'https://www.tdi.texas.gov/pubs/consumer/cb030.html',
    publisher: 'Texas Department of Insurance',
    note: 'Texas does not require most private employers to have coverage',
  },
  clioLegalTrends2025: {
    label: 'Clio, 2025 Legal Trends Report',
    url: 'https://alaskabar.org/wp-content/uploads/2025-Legal-Trends-Report.pdf',
    publisher: 'Clio',
    note: 'Average utilization, realization and collection rates at law firms (copy hosted by the Alaska Bar Association)',
  },
  cfr778_117: {
    label: '29 CFR 778.117, Commission payments - general',
    url: 'https://www.ecfr.gov/current/title-29/section-778.117',
    publisher: ECFR,
    note: 'Commissions must be included in the regular rate for overtime',
  },
  cfr785_48: {
    label: '29 CFR 785.48, Use of time clocks',
    url: 'https://www.ecfr.gov/current/title-29/section-785.48',
    publisher: ECFR,
    note: 'Rounding to the nearest 5, 6 or 15 minutes is permitted if neutral over time',
  },
  cfr785_18: {
    label: '29 CFR 785.18, Rest periods',
    url: 'https://www.ecfr.gov/current/title-29/section-785.18',
    publisher: ECFR,
    note: 'Rest periods of 5 to 20 minutes are compensable hours worked',
  },
  // ---- Other federal ----
  massBlueLaws: {
    label: 'Massachusetts, Working on Sundays and Holidays (Blue Laws)',
    url: 'https://www.mass.gov/guides/working-on-sundays-and-holidays-blue-laws',
    publisher: 'Commonwealth of Massachusetts',
    note: 'Retail premium pay on Sundays and holidays ended on January 1, 2023',
  },
  opmFederalHolidays: {
    label: 'OPM, Federal Holidays',
    url: 'https://www.opm.gov/policy-data-oversight/pay-leave/federal-holidays/',
    publisher: OPM,
    note: 'Official list of the 11 federal holidays by year',
  },
  opm2087: {
    label: 'OPM, Computing Hourly Rates of Pay Using the 2,087-Hour Divisor',
    url: 'https://www.opm.gov/policy-data-oversight/pay-leave/pay-administration/fact-sheets/computing-hourly-rates-of-pay-using-the-2087-hour-divisor/',
    publisher: OPM,
    note: 'Why 2,080 (52 x 40) and 2,087 are both used to annualize an hourly wage',
  },
  blsEci: {
    label: 'BLS, Employment Cost Index',
    url: 'https://www.bls.gov/eci/',
    publisher: BLS,
    note: 'Quarterly wage and salary growth used for "average raise" benchmarks',
  },
  blsJolts: {
    label: 'BLS, Job Openings and Labor Turnover Survey (JOLTS)',
    url: 'https://www.bls.gov/jlt/',
    publisher: BLS,
    note: 'Monthly hires, quits and separations rates by industry',
  },
  blsAbsences: {
    label: 'BLS, Current Population Survey — Absences from work of employed full-time wage and salary workers',
    url: 'https://www.bls.gov/cps/cpsaat46.htm',
    publisher: BLS,
    note: 'National absence rate (hours absent as a share of usual hours) used as the reference point for absenteeism',
  },
  blsOews: {
    label: 'BLS, Occupational Employment and Wage Statistics (OEWS), May 2025 state estimates',
    url: 'https://www.bls.gov/oes/tables.htm',
    publisher: BLS,
    note: 'All-occupations median wage by state used for the worked examples and the neighboring-state comparison',
  },
  blsEcec: {
    label: 'BLS, Employer Costs for Employee Compensation',
    url: 'https://www.bls.gov/ecec/',
    publisher: BLS,
    note: 'Benefits as a share of total compensation by industry',
  },
  // ---- Non-government reference data ----
  ycSafe: {
    label: 'Y Combinator, Safe Financing Documents (post-money SAFE and user guide)',
    url: 'https://www.ycombinator.com/documents',
    publisher: 'Y Combinator',
    note: 'Post-money valuation cap and discount conversion mechanics',
  },
  nyuSternData: {
    label: 'NYU Stern School of Business (Aswath Damodaran), Current Data: Ratios by Industry (US)',
    url: 'https://pages.stern.nyu.edu/~adamodar/New_Home_Page/datacurrent.html',
    publisher: 'NYU Stern School of Business',
    note: 'Return on equity, return on capital, debt ratios, margins and turnover by industry, updated each January from public filings',
  },
  nyuSternMargins: {
    label: 'NYU Stern School of Business (Aswath Damodaran), Margins by Sector (US)',
    url: 'https://pages.stern.nyu.edu/~adamodar/New_Home_Page/datafile/margin.html',
    publisher: 'NYU Stern School of Business',
    note: 'Gross, operating and net margins by industry, updated each January from public-company filings',
  },
  taxFoundationStateIncome: {
    label: 'Tax Foundation, State Individual Income Tax Rates and Brackets',
    url: 'https://taxfoundation.org/data/all/state/state-income-tax-rates/',
    publisher: 'Tax Foundation',
    note: 'Side-by-side state income tax rates for the current year',
  },
  taxFoundationVat: {
    label: 'Tax Foundation, VAT Rates in Europe, as of January 2026',
    url: 'https://taxfoundation.org/data/all/eu/value-added-tax-vat-rates-europe/',
    publisher: 'Tax Foundation',
    note: 'Standard, reduced and super-reduced VAT rates for EU members, the UK, Norway, Switzerland, Iceland and Turkey',
  },
  hmrcVatRates: {
    label: 'GOV.UK, VAT rates',
    url: 'https://www.gov.uk/vat-rates',
    publisher: 'HM Revenue & Customs',
    note: 'UK standard (20%), reduced (5%) and zero rates and what they apply to',
  },
  craGstHst: {
    label: 'Canada Revenue Agency, Charge and collect the GST/HST',
    url: 'https://www.canada.ca/en/revenue-agency/services/tax/businesses/topics/gst-hst-businesses/charge-collect-which-rate.html',
    publisher: 'Canada Revenue Agency',
    note: 'GST/HST rate by province, including the Nova Scotia HST of 14% from April 1, 2025',
  },
  taxFoundationSalesTax: {
    label: 'Tax Foundation, State and Local Sales Tax Rates',
    url: 'https://taxfoundation.org/data/all/state/sales-tax-rates/',
    publisher: 'Tax Foundation',
    note: 'Combined state and average local sales tax rates',
  },
  taxFoundationPropertyTax: {
    label: 'Tax Foundation, Property Taxes by State and County',
    url: 'https://taxfoundation.org/data/all/state/property-taxes-by-state-county/',
    publisher: 'Tax Foundation',
    note: 'Median effective property tax rates by state',
  },
  beaPriceParities: {
    label: 'BEA, Regional Price Parities by State and Metro Area',
    url: 'https://www.bea.gov/data/prices-inflation/regional-price-parities-state-and-metro-area',
    publisher: 'U.S. Bureau of Economic Analysis',
    note: 'How prices in each state, including rent, compare with the national average (2024 data, released February 2026)',
  },
  nfcStateTaxes: {
    label: 'USDA National Finance Center, State Income Tax Withholding',
    url: 'https://help.nfc.usda.gov/systems/taxes/',
    publisher: 'U.S. Department of Agriculture',
    note: 'State withholding formulas as the federal payroll office applies them, used to check each state',
  },
  ftaStateAgencies: {
    label: 'Federation of Tax Administrators, State Tax Agencies',
    url: 'https://taxadmin.org/state-tax-agencies/',
    publisher: 'Federation of Tax Administrators',
    note: 'Directory of every state revenue department',
  },
  ncci: {
    label: 'NCCI, National Council on Compensation Insurance',
    url: 'https://www.ncci.com/',
    publisher: 'NCCI',
    note: "Workers' compensation class codes and rating methodology used in most states",
  },
  upworkFees: {
    label: 'Upwork Help Center, Learn about the Freelancer Service Fee',
    url: 'https://support.upwork.com/hc/en-us/articles/211062538-Learn-about-the-Freelancer-Service-Fee',
    publisher: 'Upwork',
    note: 'Freelancer service fee of 0%–15% set per contract and locked when the proposal or offer is sent',
  },
  fiverrFees: {
    label: 'Fiverr Help Center, Paying for orders, extras, or custom offers',
    url: 'https://help.fiverr.com/hc/en-us/articles/37332672658193-Paying-for-orders-extras-or-custom-offers',
    publisher: 'Fiverr',
    note: 'Buyer service fee and small-order fee; applied to every payment',
  },
} satisfies Record<string, SeoSource>;

export type SourceKey = keyof typeof SRC;

/** The federal set every paycheck calculator relies on */
export const FEDERAL_PAYCHECK_SOURCES: SeoSource[] = [
  SRC.irsPub15T,
  SRC.irsRevProc2025_32,
  SRC.irsTopic751,
  SRC.ssaCola,
  SRC.dolOvertime,
];
