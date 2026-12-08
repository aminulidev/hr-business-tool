import type { CalculatorSeoData } from './types';
import { SRC } from './sources';
import { money } from '@/lib/pay-tables';
import { federalHazardPay, premiumWeek, type PremiumHours } from '@/lib/payroll/shift-premium';
import { federalHazardTable, hazardPayTable } from '@/lib/shift-tables';

// Every worked figure is computed by the functions the calculator runs.

const week = (baseRate: number, rows: PremiumHours[], lumpSum = 0) => premiumWeek({ baseRate, rows, lumpSum });
const percent = week(26, [{ hours: 24, premium: 15, kind: 'percent' }, { hours: 16, premium: 0, kind: 'percent' }]);
const overtime = week(25, [{ hours: 30, premium: 4, kind: 'hourly' }, { hours: 18, premium: 0, kind: 'hourly' }]);
const stipend = week(30, [{ hours: 45, premium: 0, kind: 'hourly' }], 270);
const fire = federalHazardPay(24, 14, 16, 25);
const oneHour = federalHazardPay(32, 1, 8, 25);

const seoData = {
  howToSteps: [
    'Choose who you work for. Private employers set their own hazard pay; federal General Schedule employees have a fixed schedule of duties and rates.',
    'Private employer: enter your base hourly rate and how hazard pay is set, as a percentage, dollars per hour or a flat amount per week.',
    'Enter the hazardous hours and the other hours you worked in the week. Hours over 40 get overtime on the average rate, with the hazard pay included.',
    'Federal employee: choose the duty, then enter your hourly rate, the days you did it and the paid hours on those days. The differential covers the whole day.',
    'Read the hazard pay, what it adds to each hour and the gross pay, and compare them with your pay stub.',
  ],
  formula:
    'Hazard Pay = Base Rate × Hazard % × Hazardous Hours   or   $/hr × Hazardous Hours   or   Flat Amount\n' +
    'Straight-Time Pay = Base Rate × All Hours + Hazard Pay\n' +
    'Regular Rate = Straight-Time Pay ÷ All Hours\n' +
    'Gross Pay = Straight-Time Pay + Hours over 40 × Regular Rate × 0.5\n\n' +
    'Federal (GS): Hazard Pay = Basic Rate × 25%, 8% or 4% × All Paid Hours on the Days the Duty Is Performed',
  formulaDescription:
    'Hazard pay is extra pay for work that is dangerous or physically hard. Private employers are not required to offer it, but when they do it counts in the regular rate, so it also raises overtime. Federal hazard pay works differently: one hour of the duty earns the differential for every paid hour of that day.',
  workedExamples: [
    { title: '15% Hazard Pay for Part of the Week', description: `$26 an hour, 24 hazardous hours and 16 ordinary ones. 15% is $3.90, so hazardous hours pay $29.90. Hazard pay is 24 × $3.90 = ${money(percent.premiumPay)} and the week pays ${money(percent.total)}.` },
    { title: '$4 an Hour Extra in a 48-Hour Week', description: `A chemical plant operator at $25 works 30 hazardous hours and 18 others. Straight time: 48 × $25 + 30 × $4 = ${money(overtime.straightTime)}. Regular rate: ${money(overtime.straightTime)} ÷ 48 = ${money(overtime.regularRate)}. The 8 overtime hours add ${money(overtime.overtimePremium)}. Total: ${money(overtime.total)}.` },
    { title: 'A Flat $270 a Week', description: `$30 an hour for 45 hours plus a $270 stipend. The stipend counts in the regular rate: (45 × $30 + $270) ÷ 45 = ${money(stipend.regularRate)}. The 5 overtime hours add ${money(stipend.overtimePremium)}, so the week pays ${money(stipend.total)}. Leaving the stipend out of overtime would underpay by ${money(stipend.overtimePremium - 75)}.` },
    { title: 'Federal Wildland Fire Crew, 14-Day Assignment', description: `A GS crew member at $24 an hour spends 14 days on the fireline with 16 paid hours a day. The 25% differential is $6 an hour for all ${fire.hours} hours: ${money(fire.differential)}. Overtime and other premiums are separate.` },
    { title: 'Federal Engineer, One Hour at Height', description: `A GS engineer at $32 an hour inspects an unguarded structure 60 feet up for one hour of an 8-hour day. The 25% applies to the whole day: 8 × $8 = ${money(oneHour.differential)}.` },
  ],
  benchmarkTables: [hazardPayTable(), federalHazardTable()],
  faqs: [
    { question: 'How much is hazard pay per hour?', answer: 'There is no set amount for private employers; it is whatever the policy or contract says. For federal General Schedule employees it is 25%, 8% or 4% of basic pay, depending on the duty. At $20 an hour, 25% is $5 more per hour and 10% is $2 more.' },
    { question: 'How do you calculate hazard pay?', answer: 'Multiply your base rate by the hazard percentage, then by the hazardous hours. For example, $26 × 15% = $3.90, and 24 hours × $3.90 = $93.60. Add it to your normal pay. If the week is over 40 hours, work out overtime on the average rate with the hazard pay included.' },
    { question: 'Is hazard pay required by law?', answer: 'Not for private employers. The Fair Labor Standards Act does not address hazard pay, except to require that it be included in the regular rate for overtime. It comes from company policy, an employment contract or a union contract. Federal employees are covered by 5 U.S.C. 5545(d) and 5 CFR Part 550, Subpart I.' },
    { question: 'Does hazard pay count toward overtime?', answer: 'Yes. Under 29 CFR 778.207, premiums for hazardous, arduous or dirty work must be included in the regular rate, whether they are paid per hour or as a lump sum. Overtime is then 1.5 times that higher rate.' },
    { question: 'Which jobs get hazard pay?', answer: 'The federal schedule lists duties one by one: wildland firefighting, unstable explosives, toxic chemicals, virulent biologicals, diving, tunneling, deep trenches, work at height and others. Private employers choose for themselves, so check whether your job description or contract names the conditions.' },
    { question: 'Do federal employees always get hazard pay for dangerous work?', answer: 'No. The duty has to be in the schedule, and the differential is normally not paid when the hazard was already taken into account in setting the grade of the position. An agency also stops it when safety measures bring the risk down to an insignificant level.' },
    { question: 'Is hazard pay taxable?', answer: 'Yes. It is wages: income tax, plus 7.65% for Social Security and Medicare. Military pay for service in a combat zone is a separate case with its own exclusion.' },
    { question: 'Can an employer stop paying hazard pay?', answer: 'For future work, usually yes, unless a union or employment contract guarantees it. It still has to be paid for hours already worked while the promise was in place.' },
  ],
  relatedTools: [
    { slug: 'shift-pay-calculator', title: 'Shift Pay Calculator', description: 'A week across day, evening, night and weekend shifts', icon: 'CalendarClock' },
    { slug: 'night-shift-differential-calculator', title: 'Night Shift Differential Calculator', description: 'Night pay, private or federal', icon: 'Moon' },
    { slug: 'overtime-calculator', title: 'Overtime Calculator', description: 'Overtime pay after 40 hours', icon: 'Timer' },
    { slug: 'workers-comp-calculator', title: 'Workers Comp Calculator', description: 'What insurance costs the employer of risky jobs', icon: 'Shield' },
    { slug: 'hourly-paycheck-calculator', title: 'Hourly Paycheck Calculator', description: 'What the week leaves after taxes', icon: 'Wallet' },
  ],
  sources: [SRC.cfr550SubpartI, SRC.dolHazardPay, SRC.cfr778_207],
} satisfies CalculatorSeoData;

export default seoData;
