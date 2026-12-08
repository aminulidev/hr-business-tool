import type { CalculatorSeoData } from './types';
import { SRC } from './sources';
import { CLIO_2016, CLIO_2025, billEntries, billableTarget, computeUtilization, roundUpMinutes } from '@/lib/time/billable';

// Charts and worked figures are computed by the functions the calculator runs.

const usd = (n: number, d = 0) => n.toLocaleString('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: d, maximumFractionDigits: d });
const hrs = (n: number, d = 1) => n.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });

const day = billEntries('4\n17\n70\n35\n8', 6, 250);
const quarter = billEntries('4\n17\n70\n35\n8', 15, 250);
const consultant = computeUtilization({ totalHours: 40, nonBillableHours: 11, rate: 225, period: 'week', weeks: 48 });
const freelancer = computeUtilization({ totalHours: 40, nonBillableHours: 14, rate: 135, period: 'week', weeks: 46, collectedPct: 95 });
const associate = billableTarget({ target: 1800, vacationDays: 15, holidays: 10, utilizationPct: 75 });

const TARGETS = [1200, 1400, 1500, 1600, 1700, 1800, 1850, 1900, 1950, 2000, 2100, 2200];
const tenth = (m: number) => (roundUpMinutes(m, 6) / 60).toFixed(1);

const seoData = {
  howToSteps: [
    'Time entries: type or paste your log, one task per line, starting with the time. 12 means 12 minutes; 1:10, 1h 10m and 1.2 mean hours.',
    'Choose the billing increment in your agreement. Six minutes, a tenth of an hour, is the usual one for lawyers; 15 minutes is a quarter of an hour.',
    'Enter your hourly rate and read the billable hours, the fee for each entry and how much the rounding adds.',
    'Utilization rate: enter the hours you worked and the non-billable hours among them to see what share of your time earns money.',
    'Yearly target: enter the billable hours you have to reach and your days off to see what that means per day and week.',
  ],
  formula:
    'Billed Time per Entry = Minutes Rounded Up to the Next Increment ÷ 60\n' +
    'Fee = Billed Hours × Hourly Rate\n' +
    'Billable Hours = Hours Worked − Non-Billable Hours\n' +
    'Utilization Rate = Billable Hours ÷ Hours Worked × 100\n' +
    'Daily Target = Yearly Billable Hours ÷ (260 − Vacation − Holidays)',
  formulaDescription:
    'A billable hour is time you can charge to a client. Most firms bill in fixed steps and round each task up to the next one, so a 7-minute call in 6-minute steps is 12 minutes, or 0.2 hours. Utilization shows how much of the working day becomes billable time. ' +
    'What you finally earn also depends on realization, the share of that time you put on an invoice, and collection, the share of invoices that are paid.',
  workedExamples: [
    { title: 'A Morning of Five Tasks in 6-Minute Increments', description: `4, 17, 70, 35 and 8 minutes at $250 an hour. Rounded up to tenths: ${day.lines.map((l) => l.billedHours.toFixed(1)).join(' + ')} = ${hrs(day.billedHours)} hours, or ${usd(day.fee)}. The time worked was ${day.actualMinutes} minutes, ${hrs(day.actualMinutes / 60, 2)} hours.` },
    { title: 'The Same Tasks in 15-Minute Increments', description: `Rounded up to quarter hours: ${quarter.lines.map((l) => l.billedHours.toFixed(2)).join(' + ')} = ${hrs(quarter.billedHours, 2)} hours, or ${usd(quarter.fee, 2)}. The client pays ${usd(quarter.fee - day.fee, 2)} more than with 6-minute steps for the same work, which is why many clients ask for tenths.` },
    { title: 'Consultant with 11 Non-Billable Hours a Week', description: `40 hours worked, 11 of them on proposals and meetings. ${consultant.billable} ÷ 40 = ${hrs(consultant.utilization)}% utilization. At $225 an hour the week is worth ${usd(consultant.value)}, and a year of 48 weeks ${usd(consultant.yearCollected)}. Each hour worked earns ${usd(consultant.effectiveRate, 2)}.` },
    { title: 'Freelancer Who Collects 95%', description: `26 billable hours of 40 is ${hrs(freelancer.utilization, 0)}% utilization. At $135 an hour with 95% collected, a week brings ${usd(freelancer.collected, 2)} and 46 weeks bring ${usd(freelancer.yearCollected)}. Per hour worked that is ${usd(freelancer.effectiveRate, 2)}, not $135.` },
    { title: 'Associate with an 1,800-Hour Requirement', description: `15 days of vacation and 10 holidays leave ${associate.days} working days. 1,800 ÷ ${associate.days} = ${hrs(associate.perDay)} billable hours a day, or ${hrs(associate.perWeek)} a week. If three quarters of the day is billable, that takes ${hrs(associate.atWorkPerDay)} hours at work every day.` },
  ],
  benchmarkTables: [
    {
      title: 'Billable Hours Chart: 6-Minute Increments',
      subtitle: 'Minutes worked, the tenth of an hour to bill and the fee at common rates',
      headers: ['Minutes worked', 'Billable hours', 'Fee at $150/hr', 'Fee at $250/hr', 'Fee at $400/hr'],
      rows: Array.from({ length: 10 }, (_, i) => {
        const hours = (i + 1) / 10;
        return [`${i * 6 + 1} to ${i * 6 + 6}`, tenth(i * 6 + 6), usd(hours * 150), usd(hours * 250), usd(hours * 400)];
      }),
      note: 'For longer tasks, add the whole hours: 2 hours 20 minutes is 2.4.',
    },
    {
      title: 'Billable Hours Chart: 15-Minute Increments',
      subtitle: 'Minutes worked and the quarter hour to bill, next to the same task in tenths',
      headers: ['Minutes worked', 'Quarter hours', 'Fee at $150/hr', 'Fee at $250/hr', 'In 6-minute increments'],
      rows: [0, 15, 30, 45].map((m) => {
        const hours = (m + 15) / 60;
        return [`${m + 1} to ${m + 15}`, hours.toFixed(2), usd(hours * 150, 2), usd(hours * 250, 2), `${tenth(m + 1)} to ${tenth(m + 15)}`];
      }),
    },
    {
      title: 'Yearly Billable Hour Targets per Day and Week',
      subtitle: 'With 15 vacation days and 10 holidays (235 working days)',
      headers: ['Yearly target', 'Per month', 'Per week', 'Per day', 'Hours at work a day if 75% is billable'],
      rows: TARGETS.map((target) => {
        const t = billableTarget({ target, vacationDays: 15, holidays: 10, utilizationPct: 75 });
        return [`${target.toLocaleString('en-US')} hours`, hrs(t.perMonth, 0), hrs(t.perWeek), hrs(t.perDay), hrs(t.atWorkPerDay)];
      }),
    },
    {
      title: 'How Much of a Lawyer\'s Day Gets Paid',
      subtitle: 'Averages in Clio\'s 2025 Legal Trends Report, for an eight-hour day',
      headers: ['Measure', '2016', '2025 report', 'Hours of the day, 2025 report'],
      rows: [
        ['Utilization: share of the day that is billable work', `${CLIO_2016.utilizationPct}%`, `${CLIO_2025.utilizationPct}%`, hrs((8 * CLIO_2025.utilizationPct) / 100)],
        ['Realization: share of that work that is invoiced', `${CLIO_2016.realizationPct}%`, `${CLIO_2025.realizationPct}%`, hrs(CLIO_2025.invoicedHours)],
        ['Collection: share of invoices that are paid', `${CLIO_2016.collectionPct}%`, `${CLIO_2025.collectionPct}%`, hrs(CLIO_2025.collectedHours)],
      ],
      note: `On these averages a lawyer is paid for ${hrs(CLIO_2025.collectedHours)} hours of an eight-hour day, up from ${hrs(CLIO_2016.collectedHours)} in 2016. The hours are those printed in the report, which works from unrounded rates. The data comes from firms that use Clio's software.`,
    },
  ],
  deepDiveSections: [
    {
      title: 'Utilization, Realization and Collection',
      paragraphs: [
        'These three rates turn hours into money. Utilization is billable hours divided by hours worked. Realization is the share of billable time that reaches an invoice, after write-downs. Collection is the share of invoices that clients pay.',
        'Multiply them to see what a day earns. With 75% utilization, 90% realization and 95% collection, 0.75 × 0.90 × 0.95 = 64% of the working day is paid for. At $200 an hour that is about $128 for each hour worked.',
        'The weakest rate is the one to work on. Low utilization means too much time goes to unpaid work. Low realization means estimates are too low or time is written down. Low collection means invoices go out late or are not followed up.',
      ],
    },
    {
      title: 'Setting an Hourly Rate from Billable Hours',
      paragraphs: [
        'Do not divide the income you want by 2,080. An independent consultant does not bill every working hour. Start with the weeks you will work, multiply by the hours a week, then by your utilization rate.',
        'For 46 weeks of 40 hours at 65%, that is 1,196 billable hours. To bring in $160,000 for pay, expenses and taxes, the rate has to be $160,000 ÷ 1,196 = $134 an hour.',
      ],
    },
    {
      title: 'Keeping Time Entries That Hold Up',
      paragraphs: ['Clients question vague entries and short tasks that were never written down cannot be billed. A few habits prevent both.'],
      bullets: [
        'Record each task when it ends, not at the end of the week.',
        'Write what was done and for whom: "Call with J. Lee about lease renewal terms", not "Call".',
        'Keep separate tasks on separate lines, so each one can be checked.',
        'Use the increment in your agreement for every entry, and state it on the invoice.',
      ],
    },
  ],
  faqs: [
    { question: 'How do you calculate billable hours?', answer: 'Write down the time of each task, round it up to your billing increment and add the results. In 6-minute increments, 17 minutes becomes 0.3 hours and 35 minutes becomes 0.6, so together they are 0.9 billable hours. Multiply by your hourly rate for the fee: 0.9 × $250 = $225.' },
    { question: 'How do 6-minute billing increments work?', answer: 'The hour is split into ten parts of 6 minutes, each 0.1 hour. A task is rounded up to the next tenth: 1 to 6 minutes is 0.1, 7 to 12 is 0.2, 13 to 18 is 0.3, and so on to 55 to 60 minutes, which is 1.0.' },
    { question: 'What is 15 minutes in billable hours?', answer: 'In quarter-hour billing it is 0.25 hours. In 6-minute increments it is 0.3, because 15 minutes is more than two steps (12 minutes) and rounds up to three.' },
    { question: 'How many billable hours are in a year?', answer: 'A full-time year has 2,080 hours, and about 1,880 after 15 vacation days and 10 holidays. At 75% utilization that leaves 1,410 billable hours. A requirement of 1,800 takes 7.7 billable hours on each of those 235 working days.' },
    { question: 'What is a good utilization rate?', answer: `It depends on the work and on how much selling and administration you do yourself, so compare with your own past months first. One published average: lawyers in Clio's 2025 report spent ${CLIO_2025.utilizationPct}% of an eight-hour day on billable work. Employees who only do client work can reach far more than owners, who also run the business.` },
    { question: 'What counts as non-billable time?', answer: 'Work that no client pays for: invoicing, internal meetings, proposals, marketing, training and fixing your own mistakes. It still has to be covered, so it belongs in your hourly rate.' },
    { question: 'Is travel time billable?', answer: 'Only if your agreement says so. Some bill it in full, some at a reduced rate and some not at all. Put the rule in writing before the trip. Work done for the client while traveling is normally billed as work.' },
    { question: 'What is the difference between billable hours and hours worked?', answer: 'Hours worked is all your working time. Billable hours is the part you can charge to clients. If you work 40 hours and 12 go to administration, 28 are billable and your utilization is 70%.' },
  ],
  relatedTools: [
    { slug: 'invoice-generator', title: 'Invoice Generator', description: 'Put the hours on a PDF invoice', icon: 'FileText' },
    { slug: 'freelance-hourly-rate-calculator', title: 'Freelance Rate Calculator', description: 'An hourly rate that covers costs and time off', icon: 'DollarSign' },
    { slug: 'time-to-decimal-calculator', title: 'Time to Decimal Calculator', description: 'Hours and minutes as decimal hours', icon: 'Clock' },
    { slug: 'time-card-calculator', title: 'Time Card Calculator', description: 'Add up clock-in and clock-out times', icon: 'Clock' },
    { slug: 'freelance-pricing-calculator', title: 'Freelance Pricing Calculator', description: 'Project quotes, retainers and client profit', icon: 'Briefcase' },
  ],
  sources: [SRC.clioLegalTrends2025],
} satisfies CalculatorSeoData;

export default seoData;
