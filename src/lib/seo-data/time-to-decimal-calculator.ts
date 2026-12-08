import type { CalculatorSeoData } from './types';
import { SRC } from './sources';
import { minutesToDecimal, minutesToDecimalTable } from '@/lib/pay-tables';
import { clockDuration, decimalHours, parseBatch, toSeconds } from '@/lib/time/decimal-hours';

// Figures come from the functions the calculator runs (src/lib/time/decimal-hours.ts).

const WEEK = ['8:12', '7:48', '8:30', '7:53', '5:57'];
const week = parseBatch(WEEK.join('\n'));
const weekDecimal = decimalHours(week.totalSeconds);
const usd = (n: number) => n.toLocaleString('en-US', { style: 'currency', currency: 'USD' });

const COMMON: [number, number][] = [[7, 15], [7, 30], [7, 45], [8, 0], [8, 10], [8, 15], [8, 20], [8, 30], [8, 45], [37, 30], [38, 20], [40, 0], [42, 15]];

const seoData = {
  howToSteps: [
    'Choose what you need: "Time to decimal" turns hours and minutes into decimal hours, "Decimal to time" goes the other way, and "Add up a list" totals a week of times.',
    'Enter the hours and minutes, the decimal, or one time per line. The list accepts 7:45, 7h 45m and 7.75.',
    'Pick a rounding rule if your employer uses one. Most time clocks round to the nearest 5, 6 or 15 minutes, or not at all.',
    'Add your hourly rate if you want the gross pay for those hours.',
    'Copy the two-decimal figure into your time sheet or payroll system.',
  ],
  formula: 'Decimal Hours = Hours + (Minutes ÷ 60) + (Seconds ÷ 3,600)\nMinutes = Decimal Part × 60\nGross Pay = Decimal Hours × Hourly Rate',
  formulaDescription:
    'An hour has 60 minutes, not 100, so 7 hours 45 minutes is not 7.45 hours. Divide the minutes by 60 and add the result to the whole hours: 45 ÷ 60 = 0.75, so 7:45 is 7.75 hours. To go back, multiply the decimal part by 60: 0.75 × 60 = 45 minutes. Payroll uses decimal hours because they can be multiplied by a pay rate directly.',
  workedExamples: [
    {
      title: '7 Hours 45 Minutes to Decimal',
      description: `45 ÷ 60 = 0.75, so 7:45 is ${decimalHours(toSeconds(7, 45))} hours. At $20 an hour that is 7.75 × $20 = ${usd(155)}. Entering 7.45 by mistake would pay ${usd(149)}, ${usd(6)} too little.`,
    },
    {
      title: '20 Minutes in Decimal',
      description: `20 ÷ 60 = 0.3333…, which payroll rounds to ${minutesToDecimal(20)}. So 8 hours 20 minutes is ${decimalHours(toSeconds(8, 20))} hours.`,
    },
    {
      title: '6.4 Decimal Hours to Hours and Minutes',
      description: `The whole number is 6 hours. 0.4 × 60 = 24 minutes. So 6.4 hours is ${clockDuration(6.4 * 3600)}, not 6 hours 40 minutes.`,
    },
    {
      title: 'A Week of Times Added Up',
      description: `${WEEK.join(', ')} add up to ${clockDuration(week.totalSeconds)}, which is ${weekDecimal} hours. At $21.50 an hour the week pays ${usd(Number(weekDecimal) * 21.5)}. Add the times first and convert once: rounding each day separately can move the total by a hundredth or two.`,
    },
    {
      title: 'Rounding to the Quarter Hour',
      description: 'A clock that rounds to 15 minutes turns 7:52 into 7:45 (7.75 hours) and 7:53 into 8:00 (8.00 hours). This is the "7-minute rule": up to 7 minutes past the quarter rounds down, 8 minutes or more rounds up.',
    },
  ],
  benchmarkTables: [
    minutesToDecimalTable(),
    {
      title: 'Common Work Times in Decimal Hours',
      subtitle: 'Shift and weekly totals people enter most often',
      headers: ['Hours and minutes', 'Decimal hours', 'Pay at $15/hr', 'Pay at $20/hr', 'Pay at $25/hr'],
      rows: COMMON.map(([h, m]) => {
        const d = decimalHours(toSeconds(h, m));
        return [`${h}:${String(m).padStart(2, '0')}`, d, usd(Number(d) * 15), usd(Number(d) * 20), usd(Number(d) * 25)];
      }),
      note: 'Gross pay at the regular rate. Weekly hours over 40 earn overtime for non-exempt employees, which this table does not add.',
    },
  ],
  faqs: [
    { question: 'What is 20 minutes in decimal?', answer: `${minutesToDecimal(20)} of an hour (20 ÷ 60 = 0.3333). 10 minutes is ${minutesToDecimal(10)}, 30 minutes is ${minutesToDecimal(30)}, 40 minutes is ${minutesToDecimal(40)} and 50 minutes is ${minutesToDecimal(50)}.` },
    { question: 'How do I convert time to decimal hours?', answer: 'Keep the whole hours and divide the minutes by 60. For 8 hours 15 minutes: 15 ÷ 60 = 0.25, so the answer is 8.25. If there are seconds, divide them by 3,600 and add that too.' },
    { question: 'How do I convert decimal hours back to minutes?', answer: 'Multiply the part after the decimal point by 60. For 7.6 hours: 0.6 × 60 = 36, so it is 7 hours 36 minutes. A two-decimal figure is already rounded, so the result can be off by a few seconds: 7.33 hours is 7:19:48, which came from 7:20.' },
    { question: 'Why is 7:30 equal to 7.5 and not 7.3?', answer: 'Because the minutes are parts of 60 and the decimal is parts of 100. Thirty minutes is half of an hour, and half is 0.5. 7.3 hours is 7 hours 18 minutes.' },
    { question: 'How do I do this in Excel or Google Sheets?', answer: 'If a cell holds a time such as 7:45, multiply it by 24 and format the result as a number: =A1*24 gives 7.75. Spreadsheets store a time as a fraction of a day, which is why the factor is 24. To go back, divide by 24 and format the cell as [h]:mm.' },
    { question: 'Can my employer round my time?', answer: 'Yes, within limits. Federal rules (29 CFR 785.48) accept rounding to the nearest 5 minutes, tenth of an hour or quarter of an hour, as long as it does not favor the employer over time. Some states and court decisions are stricter, so check the rule where you work.' },
    { question: 'What is a tenth of an hour?', answer: 'Six minutes. Law firms and other businesses that bill in tenths record 0.1 for each 6 minutes, so 18 minutes is 0.3 and 45 minutes is 0.75, billed as 0.8 when rounded up.' },
  ],
  relatedTools: [
    { slug: 'time-card-calculator', title: 'Time Card Calculator', description: 'Clock-in and clock-out times to weekly hours with overtime', icon: 'Clock' },
    { slug: 'time-card-calculator-with-lunch', title: 'Time Card Calculator with Lunch', description: 'Take lunch breaks out of each day', icon: 'Clock' },
    { slug: 'hourly-paycheck-calculator', title: 'Hourly Paycheck Calculator', description: 'Take-home pay for the hours you worked', icon: 'DollarSign' },
    { slug: 'billable-hours-calculator', title: 'Billable Hours Calculator', description: 'Billing increments and utilization', icon: 'Timer' },
    { slug: 'overtime-calculator', title: 'Overtime Calculator', description: 'Pay for hours over 40', icon: 'Timer' },
  ],
  sources: [SRC.cfr785_48],
} satisfies CalculatorSeoData;

export default seoData;
