import type { CalculatorSeoData } from './types';
import { SRC } from './sources';
import { money } from '@/lib/pay-tables';
import { gsNightHours, premiumWeek, type PremiumHours } from '@/lib/payroll/shift-premium';
import { federalNightTable } from '@/lib/shift-tables';

// Every worked figure is computed by the functions the calculator runs.

const week = (baseRate: number, rows: PremiumHours[]) => premiumWeek({ baseRate, rows });
const nurse = week(38, [{ hours: 36, premium: 5, kind: 'hourly' }]);
const plant = week(24, [{ hours: 40, premium: 15, kind: 'percent' }]);
const mixed = week(20, [{ hours: 36, premium: 10, kind: 'percent' }, { hours: 10, premium: 0, kind: 'percent' }]);
const gsHours = gsNightHours(19 * 60, 7 * 60 + 30, 30);

const EXTRA = [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8];

const seoData = {
  howToSteps: [
    'Choose who you work for. Private employers set their own night differential; federal employees have one fixed by law.',
    'Private employer: enter your base hourly rate and the night differential, as a percentage or as dollars per hour.',
    'Enter the night hours your employer pays the differential for, and any other hours you worked in the same week.',
    'Federal employee: choose General Schedule or wage grade, enter your hourly rate and the times your shift starts and ends. The calculator finds the hours that qualify.',
    'Read the night pay, the total for the week or pay period, and the regular rate that overtime is paid on.',
  ],
  formula:
    'Night Rate = Base Rate × (1 + Differential %)   or   Base Rate + Differential in $/hr\n' +
    'Night Differential = (Night Rate − Base Rate) × Night Hours\n' +
    'Regular Rate = All Straight-Time Pay ÷ All Hours\n' +
    'Gross Pay = Straight-Time Pay + Hours over 40 × Regular Rate × 0.5\n\n' +
    'Federal, General Schedule: Night Pay = Basic Rate × 10% × Hours between 6 p.m. and 6 a.m.\n' +
    'Federal, wage grade: Differential = Basic Rate × 7.5% or 10% × All Hours of the Shift',
  formulaDescription:
    'A night shift differential is extra pay for working nights. In a private company the employer decides the amount and which hours count. Because it is part of your pay for hours worked, it goes into the regular rate that overtime is based on.',
  workedExamples: [
    { title: 'Hospital Nurse with $5 an Hour Extra', description: `$38 an hour and three 12-hour night shifts. Nights pay $43, so the week is 36 × $43 = ${money(nurse.total)}. The differential is ${money(nurse.premiumPay)} a week, or ${money(nurse.premiumPay * 52)} over 52 such weeks before taxes.` },
    { title: 'Plant Worker with a 15% Differential', description: `$24 an hour on the overnight shift. 15% is $3.60, so nights pay $27.60. A 40-hour week pays ${money(plant.total)} instead of ${money(plant.withoutPremium)}: ${money(plant.premiumPay)} more.` },
    { title: 'Nights Plus an Extra Day Shift, 46 Hours', description: `$20 an hour, 36 night hours at 10% extra and 10 day hours. Straight time: 36 × $22 + 10 × $20 = ${money(mixed.straightTime)}. Regular rate: ${money(mixed.straightTime)} ÷ 46 = ${money(mixed.regularRate)}. The 6 overtime hours add half of that each, ${money(mixed.overtimePremium)} in all. Total: ${money(mixed.total)}.` },
    { title: 'Federal GS Employee, 7 p.m. to 7:30 a.m.', description: `$30 an hour with locality pay and a 30-minute unpaid meal during the night. The hours between 7 p.m. and 6 a.m. count, less the meal: ${gsHours} hours. Night pay is ${gsHours} × $3.00 = ${money(gsHours * 3)} a shift.` },
    { title: 'Federal Wage Grade Employee, 3 p.m. to 11 p.m.', description: `$28 an hour. All 8 hours fall between 3 p.m. and midnight, so the whole shift earns 7.5%: 8 × $2.10 = ${money(8 * 28 * 0.075)}. A GS employee on the same shift and rate would be paid only for 6 p.m. to 11 p.m.: 5 × $2.80 = ${money(5 * 2.8)}.` },
  ],
  benchmarkTables: [
    federalNightTable(),
    {
      title: 'What a Dollar Differential Adds',
      subtitle: 'Extra gross pay per shift, week and year for amounts per hour',
      headers: ['Extra per hour', '8-hour shift', '12-hour shift', '36-hour week', '40-hour week', 'Year of 36-hour weeks', 'Year of 40-hour weeks'],
      rows: EXTRA.map((x) => [money(x), money(x * 8), money(x * 12), money(x * 36), money(x * 40), money(x * 36 * 52), money(x * 40 * 52)]),
      note: 'Before taxes, with every hour at night and no weeks off. For percentages by hourly rate, see the chart on the shift pay calculator.',
    },
  ],
  faqs: [
    { question: 'How is night shift differential calculated?', answer: 'Multiply the differential by the night hours and add it to your normal pay. At $25 an hour with 10% extra, each night hour adds $2.50, so a 12-hour night adds $30. With overtime in the week, the differential also raises the rate that overtime is paid on.' },
    { question: 'What hours count as night shift?', answer: 'For private employers, whatever the policy or contract says; 11 p.m. to 7 a.m. and 7 p.m. to 7 a.m. are common shifts. For federal General Schedule employees the law sets it: regularly scheduled work between 6 p.m. and 6 a.m.' },
    { question: 'How much is federal night differential pay?', answer: 'General Schedule employees get 10% of basic pay, locality pay included, for regularly scheduled hours between 6 p.m. and 6 a.m. Wage grade employees get 7.5% when most of the shift falls between 3 p.m. and midnight and 10% when most of it falls between 11 p.m. and 8 a.m., paid for the whole shift.' },
    { question: 'Is night shift differential required by law?', answer: 'Federal law does not require it from private employers. The Fair Labor Standards Act sets minimum wage and overtime after 40 hours, not extra pay for nights. Policies, employment contracts and union contracts create the right to it.' },
    { question: 'Does night differential count in overtime?', answer: 'Yes. Under 29 CFR 778.207 a night differential must be included in the regular rate. Divide all straight-time pay for the week, differential included, by all hours worked; each hour over 40 is paid at 1.5 times that. For federal GS employees, night pay is paid in addition to overtime pay.' },
    { question: 'Do you get night differential on paid time off?', answer: 'In a private company it depends on the policy, so check the handbook. Federal wage grade employees who are regularly on a night shift keep the differential during paid leave.' },
    { question: 'Is night shift pay taxed more?', answer: 'No. It is taxed as ordinary wages: income tax plus 7.65% for Social Security and Medicare. A bigger paycheck can have more withheld from it, but withholding is settled on your tax return.' },
    { question: 'Do salaried employees get a night differential?', answer: 'Only if the employer offers one. An exempt employee is paid a salary for the job, so there is no overtime and no automatic premium for the hour of the day.' },
  ],
  relatedTools: [
    { slug: 'shift-pay-calculator', title: 'Shift Pay Calculator', description: 'A week across day, evening, night and weekend shifts', icon: 'CalendarClock' },
    { slug: 'overtime-calculator', title: 'Overtime Calculator', description: 'Overtime pay after 40 hours', icon: 'Timer' },
    { slug: 'hazard-pay-calculator', title: 'Hazard Pay Calculator', description: 'Extra pay for dangerous work, private or federal', icon: 'Shield' },
    { slug: 'time-card-calculator-with-lunch', title: 'Time Card Calculator', description: 'Add up the hours of overnight shifts', icon: 'Clock' },
    { slug: 'hourly-paycheck-calculator', title: 'Hourly Paycheck Calculator', description: 'What the week leaves after taxes', icon: 'Wallet' },
  ],
  sources: [SRC.opmGsNightPay, SRC.opmWageGradeNight, SRC.dolNightWork, SRC.cfr778_207],
} satisfies CalculatorSeoData;

export default seoData;
