import type { CalculatorSeoData } from './types';
import { SRC } from './sources';
import { compareContractorEmployee, contractorSide, employeeSide, type ComparisonInput } from '@/lib/payroll/contractor-vs-employee';
import { SOCIAL_SECURITY_WAGE_BASE } from '@/lib/payroll/federal-tax';
import { TAX_YEAR } from '@/lib/payroll/withholding';

// Every dollar figure is computed by the functions the calculator runs.

const usd = (n: number) => n.toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
const pct = (n: number) => `${(n * 100).toFixed(1)}%`;

function example(title: string, input: ComparisonInput, where: string, after = '') {
  const r = compareContractorEmployee(input);
  const gap = Math.abs(r.difference);
  return {
    title,
    description:
      `${where} W-2: ${usd(r.employee.payrollTax)} of Social Security and Medicare, ${usd(r.employee.federalTax)} of federal income tax${r.employee.stateTax ? ` and ${usd(r.employee.stateTax)} of state tax` : ''} leave ${usd(r.employee.net)}. ` +
      `1099: ${r.contractor.expenses ? `after ${usd(r.contractor.expenses)} of expenses, ` : ''}${usd(r.contractor.payrollTax)} of self-employment tax, ${usd(r.contractor.federalTax)} of federal income tax${r.contractor.stateTax ? ` and ${usd(r.contractor.stateTax)} of state tax` : ''} leave ${usd(r.contractor.net)}. ` +
      `${r.difference > 0 ? 'The contract' : 'The job'} keeps ${usd(gap)} more before benefits.${after}`,
  };
}

const SALARIES = [40000, 50000, 60000, 75000, 85000, 100000, 120000, 150000, 180000];
const hundred = { w2: employeeSide(100000), c: contractorSide(100000) };

const seoData = {
  howToSteps: [
    'Enter the W-2 salary and the 1099 income you are comparing. They can be different amounts; contracts usually pay more.',
    'Enter the business expenses you would pay yourself as a contractor, such as equipment, software, mileage and insurance. They are taken off before tax.',
    'Enter your state income tax rate, or 0 in a state without one.',
    'Leave the 20% business income deduction ticked unless you know you cannot take it. It is limited for high earners in service fields.',
    'Compare what you keep on each side, then look at "1099 income to match": the contract amount that leaves the same after-tax pay as the salary.',
    'Add the value of employer benefits to the W-2 side. The calculator compares tax only.',
  ],
  formula:
    'W-2 Take-Home = Salary − FICA (7.65%) − Federal Tax − State Tax\n' +
    'Self-Employment Tax = (1099 Income − Expenses) × 92.35% × 15.3%\n' +
    '1099 Take-Home = 1099 Income − Expenses − Self-Employment Tax − Federal Tax − State Tax',
  formulaDescription:
    `An employee pays 7.65% of wages for Social Security and Medicare, and the employer pays the same again. A contractor pays both halves, 15.3%, but on 92.35% of profit, and deducts half of that tax before income tax. ` +
    `The 12.4% Social Security part stops at ${usd(SOCIAL_SECURITY_WAGE_BASE)} of earnings in ${TAX_YEAR}. Most contractors can also deduct up to 20% of their business income, which an employee cannot. On the same $100,000 with no expenses and no state tax, the employee keeps ${usd(hundred.w2.net)} and the contractor ${usd(hundred.c.net)}.`,
  workedExamples: [
    example('$75,000 Either Way, No State Tax', { salary: 75000, contract: 75000 }, 'Same amount on both sides, no expenses.'),
    example('$85,000 Salary or a $110,000 Contract', { salary: 85000, contract: 110000, expenses: 8000, stateRatePct: 4 }, 'State tax of 4%, and $8,000 of expenses as a contractor.', ' Health insurance, a retirement match and paid leave would come out of that difference.'),
    example('$150,000 Either Way, 6% State Tax', { salary: 150000, contract: 150000, stateRatePct: 6 }, 'Same amount on both sides, no expenses.'),
    example('$250,000 Without the Business Income Deduction', { salary: 250000, contract: 250000, qbi: false }, 'A high earner in a service field that cannot take the 20% deduction, no state tax.', ' Above $200,000 both sides also pay the 0.9% Additional Medicare Tax, which is included.'),
  ],
  benchmarkTables: [
    {
      title: `1099 Income That Matches a W-2 Salary (${TAX_YEAR})`,
      subtitle: 'Contract income that leaves the same after-tax pay, single filer, no state income tax',
      headers: ['W-2 salary', 'W-2 after tax', 'Matching 1099, no expenses', 'Matching 1099, $10,000 expenses', 'Matching 1099, no 20% deduction'],
      rows: SALARIES.map((s) => {
        const m = (o: Partial<ComparisonInput> = {}) => usd(compareContractorEmployee({ salary: s, contract: s, ...o }).matchingContract);
        return [usd(s), usd(employeeSide(s).net), m(), m({ expenses: 10000 }), m({ qbi: false })];
      }),
      note: 'Tax only. To replace employer benefits as well, add what you would pay yourself for health insurance, retirement and time off.',
    },
    {
      title: 'Taxes at the Same Income: Employee and Contractor',
      subtitle: 'Single filer, no expenses, no state income tax, with the 20% business income deduction',
      headers: ['Income', 'W-2 payroll tax', '1099 self-employment tax', 'W-2 federal tax', '1099 federal tax', 'W-2 keeps', '1099 keeps'],
      rows: SALARIES.map((s) => {
        const [w, c] = [employeeSide(s), contractorSide(s)];
        return [usd(s), usd(w.payrollTax), usd(c.payrollTax), usd(w.federalTax), usd(c.federalTax), `${usd(w.net)} (${pct(w.net / s)})`, `${usd(c.net)} (${pct(c.net / s)})`];
      }),
    },
  ],
  faqs: [
    { question: 'Is it better to be a 1099 contractor or a W-2 employee?', answer: `On tax alone the gap is smaller than most people expect. At $100,000 with no expenses and no state tax, an employee keeps ${usd(hundred.w2.net)} and a contractor who takes the 20% business income deduction keeps ${usd(hundred.c.net)}. Benefits usually decide it: an employee may have health insurance, a retirement match, paid leave, unemployment insurance and overtime protection, and a contractor pays for or goes without all of them.` },
    { question: 'How much more should I charge as a 1099 contractor?', answer: `Start with the tax-only figure: ${usd(compareContractorEmployee({ salary: 100000, contract: 100000 }).matchingContract)} of contract income matches a $100,000 salary with no expenses and no state tax. Then add your business expenses, the cost of health insurance and retirement savings, and the weeks you will not bill. Divide by the hours you expect to bill, not by 2,080.` },
    { question: 'What is self-employment (SECA) tax?', answer: `It is how self-employed people pay Social Security and Medicare: 12.4% plus 2.9%, or 15.3%, on 92.35% of net profit. The Social Security part stops at ${usd(SOCIAL_SECURITY_WAGE_BASE)} of earnings in ${TAX_YEAR}. You calculate it on Schedule SE, and half of it is deductible before income tax.` },
    { question: 'Why is self-employment tax charged on 92.35% of income?', answer: 'An employer\'s half of FICA is not counted as the employee\'s wages. To treat a self-employed person the same way, the law removes 7.65% from net profit before the tax is worked out: 100% − 7.65% = 92.35%.' },
    { question: 'What is the 20% business income deduction?', answer: 'Section 199A lets many sole proprietors deduct up to 20% of their qualified business income from taxable income. Business income is profit less half of self-employment tax, and the deduction cannot be more than 20% of taxable income. It lowers income tax but not self-employment tax. For a single filer in 2026 it shrinks above $201,750 of taxable income and is gone by $276,750 for a contractor without employees. Service businesses such as law, health, accounting and consulting lose it faster. The calculator applies the general limit. Untick the box in the calculator to see the result without it.' },
    { question: 'Can I be both 1099 and W-2 at the same time?', answer: `Yes. Your employer withholds FICA from the wages, and you pay self-employment tax on the 1099 profit. The Social Security limit applies to both together: wages count first, so once they reach ${usd(SOCIAL_SECURITY_WAGE_BASE)} only the Medicare part is due on the 1099 income.` },
    { question: 'What can a 1099 contractor deduct?', answer: 'Ordinary and necessary costs of the business: equipment and software, a home office used only for work, business mileage at the IRS rate for the year, business insurance, professional fees, training and 50% of business meals. Self-employed health insurance, retirement contributions and half of self-employment tax are deducted separately on the return.' },
    { question: 'Can I choose to be a contractor?', answer: 'Not by agreement alone. Whether someone is an employee depends on the facts: who controls how the work is done, who supplies the tools, whether the worker can make a profit or loss, and how permanent the arrangement is. Some states, including California, use a stricter ABC test that presumes the worker is an employee. If the facts point to employment, a 1099 does not change it.' },
  ],
  relatedTools: [
    { slug: '1099-calculator', title: '1099 Calculator', description: 'Tax and quarterly payments on contract income', icon: 'FileText' },
    { slug: 'payroll-calculator', title: 'Payroll Calculator', description: 'Take-home pay from a W-2 salary in your state', icon: 'Wallet' },
    { slug: 'self-employment-tax-calculator', title: 'Self-Employment Tax Calculator', description: 'Schedule SE step by step', icon: 'Landmark' },
    { slug: 'freelance-hourly-rate-calculator', title: 'Freelance Rate Calculator', description: 'An hourly rate that covers costs and time off', icon: 'DollarSign' },
    { slug: 'fica-tax-calculator', title: 'FICA Tax Calculator', description: 'Social Security and Medicare on wages', icon: 'Landmark' },
  ],
  sources: [SRC.irsContractorVsEmployee, SRC.irsSelfEmploymentTax, SRC.dolMisclassification, SRC.irsTopic751],
} satisfies CalculatorSeoData;

export default seoData;
