import type { CalculatorSeoData } from './types';
import { SRC } from './sources';
import { money } from '@/lib/pay-tables';
import { premiumWeek, type PremiumHours } from '@/lib/payroll/shift-premium';
import { shiftDifferentialTable, twelveHourShiftTable } from '@/lib/shift-tables';

// Every worked figure is computed by the function the calculator runs.

const week = (baseRate: number, rows: PremiumHours[]) => premiumWeek({ baseRate, rows });
const nurse = week(36, [{ hours: 24, premium: 0, kind: 'hourly' }, { hours: 12, premium: 4.5, kind: 'hourly' }]);
const operator = week(22, [{ hours: 20, premium: 0, kind: 'percent' }, { hours: 12, premium: 10, kind: 'percent' }, { hours: 8, premium: 15, kind: 'percent' }]);
const warehouse = week(20, [{ hours: 40, premium: 0, kind: 'hourly' }, { hours: 10, premium: 3, kind: 'hourly' }]);
const fourNights = week(30, [{ hours: 48, premium: 10, kind: 'percent' }]);
const weekend = week(28, [{ hours: 36, premium: 8, kind: 'percent' }, { hours: 12, premium: 2, kind: 'hourly', stacked: true }]);

const seoData = {
  howToSteps: [
    'Enter your base hourly rate: what you earn on the day shift, before any premium.',
    'Enter the hours you worked on the first, second and third shift this week. Leave a shift at 0 if you did not work it.',
    'Enter the extra pay for each shift and choose % or $/hr. Your offer letter, handbook or union contract has the figure.',
    'If some of those hours also earn a weekend premium, enter them in the weekend row. They are not counted twice.',
    'Leave overtime ticked unless you are exempt. Hours over 40 are paid at 1.5 times your average rate for the week, premiums included.',
    'Read the total, the regular rate and the line-by-line table, and check them against your pay stub.',
  ],
  formula:
    'Shift Rate = Base Rate × (1 + Differential %)   or   Base Rate + Differential in $/hr\n' +
    'Straight-Time Pay = Sum of (Shift Rate × Hours) for every shift\n' +
    'Regular Rate = Straight-Time Pay ÷ Total Hours\n' +
    'Overtime Half = Hours over 40 × Regular Rate × 0.5\n' +
    'Gross Pay = Straight-Time Pay + Overtime Half',
  formulaDescription:
    'A shift differential is extra pay for hours that are harder to staff. Pay each shift at its own rate, then add overtime. When a week has more than one rate, federal rules use the weighted average: everything earned at straight time divided by all hours worked. ' +
    'Each overtime hour has already been paid once at that point, so only the extra half is added.',
  workedExamples: [
    { title: 'Nurse: Two Day Shifts and One Night Shift', description: `$36 an hour, 24 day hours and 12 night hours with $4.50 an hour extra. Days: 24 × $36 = $864. Nights: 12 × $40.50 = $486. The week pays ${money(nurse.total)}, of which ${money(nurse.premiumPay)} is the differential. Over 52 such weeks that is ${money(nurse.premiumPay * 52)} before taxes.` },
    { title: 'Machine Operator on Three Different Shifts', description: `$22 an hour with 10% for the second shift and 15% for the third: 20 day hours, 12 evening hours and 8 night hours. 20 × $22.00 + 12 × $24.20 + 8 × $25.30 = ${money(operator.total)}. All day shifts would pay ${money(operator.withoutPremium)}, so the premiums add ${money(operator.premiumPay)}.` },
    { title: 'Warehouse Week of 50 Hours', description: `$20 an hour: 40 day hours and 10 night hours at $3 extra. Straight time is $800 + $230 = ${money(warehouse.straightTime)}. Regular rate: ${money(warehouse.straightTime)} ÷ 50 = ${money(warehouse.regularRate)}. Overtime half: 10 × ${money(warehouse.regularRate / 2)} = ${money(warehouse.overtimePremium)}. Total: ${money(warehouse.total)}. Figuring the overtime half on the $20 base rate gives ${money(warehouse.straightTime + 100)}, which is ${money(warehouse.overtimePremium - 100)} too little.` },
    { title: 'Four 12-Hour Night Shifts', description: `$30 an hour with a 10% night differential is $33 an hour. 48 × $33 = ${money(fourNights.straightTime)}. The last 8 hours are overtime, so add 8 × $16.50 = ${money(fourNights.overtimePremium)}. Total: ${money(fourNights.total)}.` },
    { title: 'Evening Shift with a Weekend Premium', description: `$28 an hour, three 12-hour evening shifts at 8% extra, one of them on Saturday with $2 an hour more. 36 × $30.24 + 12 × $2 = ${money(weekend.total)}. The Saturday hours pay $32.24 each.` },
  ],
  benchmarkTables: [shiftDifferentialTable(), twelveHourShiftTable()],
  faqs: [
    { question: 'How do you calculate shift differential pay?', answer: 'For a percentage, multiply your base rate by it: 10% of $22 is $2.20, so the shift pays $24.20 an hour. For a dollar amount, add it to the base rate. Multiply by the hours worked on that shift, do the same for your other shifts and add them up. If you worked more than 40 hours, add overtime on the average rate.' },
    { question: 'What is a typical shift differential?', answer: 'There is no standard rate: each employer or union contract sets its own, as a percentage or as dollars per hour. One published reference point is the federal government, whose wage grade employees get 7.5% for the second shift and 10% for the third. Job postings for the same work in your area are the best guide to what is normal there.' },
    { question: 'Is an employer required to pay a shift differential?', answer: 'Not under federal law. The Fair Labor Standards Act does not require extra pay for evenings, nights or weekends; it requires overtime after 40 hours in a week. A differential comes from company policy, an employment contract or a union contract.' },
    { question: 'Does shift differential count toward overtime?', answer: 'Yes. Under 29 CFR 778.207, night and shift differentials must be included in the regular rate, whether they are a percentage or cents per hour. Overtime is 1.5 times that regular rate, not 1.5 times the base rate.' },
    { question: 'How much does a 12-hour shift pay?', answer: 'Multiply your hourly rate by the paid hours. At $20 an hour, 12 paid hours are $240; with a 30-minute unpaid meal break, 11.5 hours are $230. At $12 an hour it is $144, or $132.98 after the 7.65% for Social Security and Medicare and before income tax. The 12-hour chart has more rates.' },
    { question: 'What hours are 1st, 2nd and 3rd shift?', answer: 'Each employer sets them. A common pattern is 7 a.m. to 3 p.m. for the first shift, 3 p.m. to 11 p.m. for the second and 11 p.m. to 7 a.m. for the third. Second shift is also called swing or evening shift, and third shift is also called graveyard or overnight shift.' },
    { question: 'Is it better to get a percentage or a fixed amount?', answer: 'It depends on your base rate. A 10% differential is worth more than $2 an hour once you earn over $20. A percentage also grows with every raise, while a fixed amount stays the same until someone changes it.' },
    { question: 'Are shift differentials taxed?', answer: 'Yes, like the rest of your wages: federal income tax, state income tax where there is one, and 7.65% for Social Security and Medicare. They are part of the wages on your W-2.' },
  ],
  relatedTools: [
    { slug: 'night-shift-differential-calculator', title: 'Night Shift Differential Calculator', description: 'One night rate, or federal night pay for GS and wage grade', icon: 'Moon' },
    { slug: 'overtime-calculator', title: 'Overtime Calculator', description: 'Overtime pay after 40 hours', icon: 'Timer' },
    { slug: 'hourly-paycheck-calculator', title: 'Hourly Paycheck Calculator', description: 'What the week leaves after taxes', icon: 'Wallet' },
    { slug: 'holiday-pay-calculator', title: 'Holiday Pay Calculator', description: 'Holiday shifts at 1.5 or 2 times your rate', icon: 'CalendarClock' },
    { slug: 'hazard-pay-calculator', title: 'Hazard Pay Calculator', description: 'Extra pay for dangerous work', icon: 'Shield' },
  ],
  sources: [SRC.dolNightWork, SRC.cfr778_207, SRC.cfr778_115, SRC.opmWageGradeNight],
} satisfies CalculatorSeoData;

export default seoData;
