import type { CalculatorSeoData } from './types';
import { SRC } from './sources';
import { BLS_WAGES_PER_HOUR, BLS_WC_PER_HOUR, WC_INDEX_YEAR, WC_MEDIAN_INDEX, WC_STATE_INDEX, computeWorkersComp } from '@/lib/payroll/workers-comp';

// Premiums are computed by the function the calculator runs. Class rates in the
// examples are made up and say so: real ones depend on the state and insurer.

const usd = (n: number, d = 0) => n.toLocaleString('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: d, maximumFractionDigits: d });

const simple = computeWorkersComp({ classes: [{ payroll: 500000, rate: 1.5 }], employees: 10 });
const crew = computeWorkersComp({ classes: [{ payroll: 180000, rate: 0.2 }, { payroll: 620000, rate: 6.5 }], mod: 1.15, employees: 14 });
const oneClass = computeWorkersComp({ classes: [{ payroll: 800000, rate: 6.5 }], mod: 1.15 });
const ot = computeWorkersComp({ classes: [{ payroll: 400000, rate: 5 }], overtimePay: 60000 });
const otAll = computeWorkersComp({ classes: [{ payroll: 400000, rate: 5 }] });
const audit = [1000000, 1150000].map((payroll) => computeWorkersComp({ classes: [{ payroll, rate: 4 }], mod: 0.95 }).total);

const PAYROLLS = [50000, 100000, 250000, 500000, 1000000];
const RATES = [0.25, 0.5, 1, 1.5, 2.5, 5, 7.5, 10, 15];
const MODS = [0.7, 0.8, 0.9, 1, 1.1, 1.25, 1.5];
const premium = (payroll: number, rate: number, mod = 1) => usd(computeWorkersComp({ classes: [{ payroll, rate }], mod }).total);

const top = WC_STATE_INDEX[0];
const bottom = WC_STATE_INDEX[WC_STATE_INDEX.length - 1];

const seoData = {
  howToSteps: [
    'Enter the annual payroll of each job class on its own line. A company with an office and a field crew has at least two.',
    'Enter the rate per $100 of payroll for each class. It is on your quote, or on the information page of your current policy.',
    'Enter your experience mod. Use 1.00 if you do not have one.',
    'Enter the overtime pay that is inside the payroll. Only the straight-time part is rated, so the extra half is taken out.',
    'Add the insurer\'s credit or debit and any fees from the quote if you have them.',
    'Read the premium per year, month, employee and hour. Choose a state to see how its rates compare with others.',
  ],
  formula:
    'Manual Premium = Sum over Job Classes of (Payroll ÷ 100 × Rate)\n' +
    'Modified Premium = Manual Premium × Experience Mod\n' +
    'Annual Premium = Modified Premium ± Insurer Credit or Debit + Fees\n' +
    'Rated Payroll = Gross Payroll − Extra Pay for Overtime',
  formulaDescription:
    'Workers\' compensation insurance is priced per $100 of payroll. Each kind of work has its own class code and rate, because the risk of injury differs. The experience mod then raises or lowers the result according to your own past claims. ' +
    `For example, $500,000 of payroll at $1.50 per $100 is 5,000 × $1.50 = ${usd(simple.total)} a year, or ${usd(simple.perEmployee!)} for each of 10 employees.`,
  workedExamples: [
    { title: 'One Job Class, No Experience Mod', description: `$500,000 of payroll, 10 employees and an example rate of $1.50. $500,000 ÷ 100 = 5,000, and 5,000 × $1.50 = ${usd(simple.total)} a year. That is ${usd(simple.perMonth)} a month, ${usd(simple.perEmployee!)} per employee and ${usd(simple.perHour!, 2)} per hour worked.` },
    { title: 'Contractor with an Office and a Field Crew', description: `Example rates: $0.20 for $180,000 of office pay and $6.50 for $620,000 of crew pay. ${usd(crew.lines[0].premium)} + ${usd(crew.lines[1].premium)} = ${usd(crew.manualPremium)}. A mod of 1.15 adds ${usd(crew.modEffect)}, for a total of ${usd(crew.total)}. Rating the office staff in the crew class by mistake would cost ${usd(oneClass.total)}, or ${usd(oneClass.total - crew.total)} more.` },
    { title: 'Payroll with Overtime', description: `$400,000 of payroll at an example rate of $5.00, including $60,000 of overtime paid at time and a half. One third of the overtime pay, ${usd(ot.excluded)}, is the extra half and is not rated. The premium is ${usd(ot.total)} instead of ${usd(otAll.total)}. Your records have to show overtime separately for this.` },
    { title: 'Year-End Audit', description: `A policy was priced on $1,000,000 of payroll at an example rate of $4.00 and a mod of 0.95: ${usd(audit[0])}. The actual payroll was $1,150,000, which makes ${usd(audit[1])}. The insurer bills the difference of ${usd(audit[1] - audit[0])}. With a lower payroll than estimated, the insurer returns the difference.` },
  ],
  benchmarkTables: [
    {
      title: 'Workers Comp Premium by Rate and Payroll',
      subtitle: 'Annual premium for an experience mod of 1.00 and no fees',
      headers: ['Rate per $100', ...PAYROLLS.map((p) => `${usd(p)} payroll`)],
      rows: RATES.map((r) => [usd(r, 2), ...PAYROLLS.map((p) => premium(p, r))]),
      note: 'Find the rate on your quote. Multiply by your experience mod if you have one.',
    },
    {
      title: 'What the Experience Mod Does to the Premium',
      subtitle: 'The same policy at different mods',
      headers: ['Experience mod', '$5,000 manual premium', '$25,000 manual premium', '$100,000 manual premium', 'Change'],
      rows: MODS.map((m) => [m.toFixed(2), ...[5000, 25000, 100000].map((p) => usd(p * m)), m === 1 ? 'None' : `${m > 1 ? '+' : '−'}${Math.round(Math.abs(m - 1) * 100)}%`]),
    },
    {
      title: `Workers Comp Rates by State (${WC_INDEX_YEAR} Index)`,
      subtitle: 'Index rate per $100 of payroll for the same mix of 50 job classes in every state, highest first',
      headers: ['Rank', 'State', 'Index rate per $100', 'Compared with the middle state', 'Per $100,000 of payroll'],
      rows: WC_STATE_INDEX.map((s, i) => [String(i + 1), s.state, usd(s.index, 2), `${Math.round((s.index / WC_MEDIAN_INDEX) * 100)}%`, usd(s.index * 1000)]),
      note: 'Source: Oregon Department of Consumer and Business Services, which publishes this study every two years. It compares states and is not the average rate paid in a state. Your own rate depends on your job classes and insurer. The percentages are worked out from the rounded rates.',
    },
  ],
  faqs: [
    { question: 'How do you calculate workers comp premium?', answer: 'Divide the annual payroll of each job class by 100 and multiply by its rate. Add the classes together, multiply by your experience mod, then apply the insurer\'s credit or debit and fees. Example: $300,000 ÷ 100 × $2.00 = $6,000, and with a mod of 0.90 it is $5,400.' },
    { question: 'How much does workers comp cost per employee?', answer: `Private employers paid an average of ${usd(BLS_WC_PER_HOUR, 2)} per hour worked in June 2026, according to the Bureau of Labor Statistics. That is about ${usd(BLS_WC_PER_HOUR * 2080)} a year for a full-time employee, or ${((BLS_WC_PER_HOUR / BLS_WAGES_PER_HOUR) * 100).toFixed(1)}% of wages. The average hides a wide range: office work costs a small fraction of it and roofing many times more.` },
    { question: 'Which state has the highest workers comp rates?', answer: `${top.state}, with an index rate of ${usd(top.index, 2)} per $100 of payroll in the ${WC_INDEX_YEAR} Oregon study, followed by ${WC_STATE_INDEX[1].state} (${usd(WC_STATE_INDEX[1].index, 2)}) and ${WC_STATE_INDEX[2].state} (${usd(WC_STATE_INDEX[2].index, 2)}). ${bottom.state} is the lowest at ${usd(bottom.index, 2)}. The study compares the same job classes in every state.` },
    { question: 'What is an experience mod?', answer: 'A number that compares your past claims with those expected of a business like yours. 1.00 is average, 0.85 lowers the premium by 15% and 1.20 raises it by 20%. It normally looks at three years of claims and leaves out the current policy year, so a bad year follows you for several renewals. Small businesses often do not have a mod, and then the factor is 1.00.' },
    { question: 'What payroll counts for workers comp?', answer: 'Wages, salaries, commissions, bonuses, holiday, vacation and sick pay, and the straight-time part of overtime. The extra pay for overtime, tips and severance pay are generally left out. Some states differ, so check the rules your insurer sends with the audit.' },
    { question: 'Where do I find my class code and rate?', answer: 'On the information page of your policy, which lists every class code with its payroll and rate. Without a policy, ask an agent for a quote that shows them. Codes usually have four digits, for example 8810 for clerical office employees. In states that do not use the national system, the state\'s own bureau sets them.' },
    { question: 'Is workers comp required in every state?', answer: 'Nearly every state requires it, with different rules for very small employers and some kinds of work. Texas is the main exception: it does not require most private employers to have coverage, but an employer without it loses protection from most injury lawsuits. In North Dakota, Ohio, Washington and Wyoming, coverage comes from the state fund and not from private insurers.' },
    { question: 'How can I lower my workers comp premium?', answer: 'Check that every employee is in the right class, since one misplaced job can change the premium more than any discount. Keep overtime separate in your records so the extra half is not rated. Prevent injuries and bring people back on light duty, because claims raise the mod for years. Compare quotes before renewal: rates and credits differ between insurers.' },
    { question: 'What happens at the workers comp audit?', answer: 'The premium starts from an estimate of your payroll. After the policy year the insurer checks the actual payroll by class and charges or returns the difference. Have payroll records by employee and class, overtime totals and certificates of insurance for subcontractors ready.' },
  ],
  relatedTools: [
    { slug: 'labor-cost-calculator', title: 'Labor Cost Calculator', description: 'Wages plus taxes, insurance and benefits per hour', icon: 'Wallet' },
    { slug: 'payroll-calculator', title: 'Payroll Calculator', description: 'Gross to net pay and the employer\'s share of taxes', icon: 'CreditCard' },
    { slug: 'employee-turnover-calculator', title: 'Employee Turnover Calculator', description: 'Turnover rate and what it costs', icon: 'Users' },
    { slug: 'hazard-pay-calculator', title: 'Hazard Pay Calculator', description: 'Extra pay for dangerous work', icon: 'Shield' },
    { slug: 'overtime-calculator', title: 'Overtime Calculator', description: 'Overtime pay after 40 hours', icon: 'Timer' },
  ],
  sources: [SRC.oregonWcRanking, SRC.blsEcecJune2026, SRC.beaconPremiumAudit, SRC.tdiWorkersComp, SRC.ncci],
} satisfies CalculatorSeoData;

export default seoData;
