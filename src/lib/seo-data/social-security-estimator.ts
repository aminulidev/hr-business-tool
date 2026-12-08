import type { CalculatorSeoData } from './types';
import { SRC } from './sources';
import {
  benefitAtAge,
  breakEvenAge,
  CLAIMING_AGES,
  claimingFactor,
  earningsTestWithheld,
  estimateSocialSecurity,
  primaryInsuranceAmount,
  averageMonthlyEarnings,
  SSA_FIGURES,
  ssaWageBase,
  YEARS_COUNTED,
  type SsaYear,
} from '@/lib/payroll/social-security';
import { TAX_YEAR } from '@/lib/payroll/withholding';

// Every number in this article is computed by the module the calculator runs
// (src/lib/payroll/social-security.ts), so the text cannot drift from the tool.

const YEAR: SsaYear = TAX_YEAR;
const NEXT: SsaYear = 2027;
const usd0 = (n: number) => n.toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
const usd = (n: number) => n.toLocaleString('en-US', { style: 'currency', currency: 'USD' });
const pct = (n: number, d = 1) => `${(n * 100).toFixed(d)}%`;

const [B1, B2] = SSA_FIGURES[YEAR].bendPoints;
const [N1, N2] = SSA_FIGURES[NEXT].bendPoints;
const now = SSA_FIGURES[YEAR];
const next = SSA_FIGURES[NEXT];

const full = (salary: number, years = YEARS_COUNTED) => {
  const aime = averageMonthlyEarnings(salary, years, YEAR);
  return { aime, ...primaryInsuranceAmount(aime, YEAR) };
};

const SALARIES = [25000, 35000, 45000, 50000, 60000, 75000, 90000, 100000, 125000, 150000, ssaWageBase(YEAR)];
const COLA_BENEFITS = [1000, 1250, 1500, 1750, 2000, 2250, 2500, 3000];

const s50 = full(50000);
const s150 = full(150000);
const s25 = full(25000);
const short = full(75000, 20);
const longer = full(75000, 35);
const midCareer = estimateSocialSecurity({ annualEarnings: 75000, currentAge: 45, yearsWorked: 20, stopWorkingAge: 62, claimingAge: 67, year: YEAR })!;
const s60 = full(60000);

const seoData = {
  howToSteps: [
    `Enter your typical yearly pay in today's dollars. Pay above the Social Security wage base (${usd0(ssaWageBase(YEAR))} in ${YEAR}) is not taxed and does not count toward the benefit.`,
    'Enter your age and the number of years you have already worked with Social Security tax withheld.',
    'Enter the age you plan to stop working. The years between now and then are added to your record, because the benefit uses your 35 highest-paid years.',
    'Choose the age you plan to claim, from 62 to 70. Stopping work and claiming are separate decisions and do not have to happen in the same year.',
    'Read the monthly benefit for that age, then use the table to compare every claiming age and the total you would collect by the age you entered.',
    'Check the result against your own statement in a my Social Security account at ssa.gov, which uses your real earnings record.',
  ],
  formula:
    `AIME = total of the 35 highest wage-indexed years ÷ 420 months, rounded down to the dollar\n` +
    `PIA (${YEAR}) = 90% of AIME up to ${usd0(B1)} + 32% from ${usd0(B1)} to ${usd0(B2)} + 15% above ${usd0(B2)}\n` +
    `Monthly benefit = PIA × claiming-age factor (62: ${pct(claimingFactor(62), 0)}, 67: 100%, 70: ${pct(claimingFactor(70), 0)})`,
  formulaDescription:
    `Social Security works in three steps. It adjusts each year of your pay for national wage growth, takes the 35 highest years and averages them into a monthly figure, the average indexed monthly earnings (AIME). ` +
    `It then applies two "bend points" to get the primary insurance amount (PIA), the benefit at full retirement age: for people who turn 62 in ${YEAR} the bend points are ${usd0(B1)} and ${usd0(B2)}. ` +
    `Last, it lowers the PIA if you claim early or raises it if you wait. Because the first slice is replaced at 90% and the last at 15%, lower earners get back a larger share of their pay.`,
  workedExamples: [
    {
      title: '$50,000 a Year for 35 Years',
      description:
        `AIME = $50,000 × 35 ÷ 420 = ${usd0(s50.aime)} a month. PIA = 90% × ${usd0(B1)} + 32% × (${usd0(s50.aime)} − ${usd0(B1)}) = ${usd(s50.bands[0].amount)} + ${usd(s50.bands[1].amount)} = ${usd(s50.pia)} a month at 67. ` +
        `Claimed at 62 it is ${usd0(benefitAtAge(s50.pia, 62))}; at 70 it is ${usd0(benefitAtAge(s50.pia, 70))}.`,
    },
    {
      title: '$150,000 a Year for 35 Years',
      description:
        `All of it counts, because $150,000 is below the ${usd0(ssaWageBase(YEAR))} wage base. AIME = ${usd0(s150.aime)}. The three slices are ${usd(s150.bands[0].amount)}, ${usd(s150.bands[1].amount)} and ${usd(s150.bands[2].amount)}, so the PIA is ${usd(s150.pia)} at 67 and ${usd0(benefitAtAge(s150.pia, 70))} at 70. ` +
        `Pay is three times the $50,000 example, but the benefit is only ${(s150.pia / s50.pia).toFixed(1)} times as large.`,
    },
    {
      title: '$25,000 a Year for 35 Years',
      description:
        `AIME = ${usd0(s25.aime)}. PIA = ${usd(s25.bands[0].amount)} + ${usd(s25.bands[1].amount)} = ${usd(s25.pia)} a month at 67, or ${usd0(benefitAtAge(s25.pia, 67) * 12)} a year. That replaces ${pct(s25.pia / s25.aime, 0)} of average pay, compared with ${pct(s150.pia / s150.aime, 0)} for the $150,000 earner.`,
    },
    {
      title: '$75,000 a Year, but Only 20 Years of Work',
      description:
        `Fifteen zero years go into the average. AIME = $75,000 × 20 ÷ 420 = ${usd0(short.aime)}, and the PIA is ${usd(short.pia)}. The same pay for 35 years gives an AIME of ${usd0(longer.aime)} and a PIA of ${usd(longer.pia)}, ${usd(longer.pia - short.pia)} a month more.`,
    },
    {
      title: 'Age 45 with 20 Years Behind Them, Stopping at 62 and Claiming at 67',
      description:
        `At $75,000 a year, 17 more years of work bring the record to ${midCareer.totalYears} years, so ${midCareer.zeroYears === 0 ? 'no zero years are averaged in' : `${midCareer.zeroYears} zero years are averaged in`}. AIME = ${usd0(midCareer.aime)} and the benefit at 67 is ${usd0(midCareer.monthly)} a month. Stopping work five years before claiming costs this person nothing in the formula, because 35 full years are already on the record.`,
    },
    {
      title: 'Claiming at 62, 67 or 70 on $60,000 a Year',
      description:
        `The PIA is ${usd(s60.pia)}. Claiming at 62 pays ${usd0(benefitAtAge(s60.pia, 62))} a month for longer; 67 pays ${usd0(benefitAtAge(s60.pia, 67))}; 70 pays ${usd0(benefitAtAge(s60.pia, 70))}. ` +
        `Waiting from 62 to 67 comes out ahead if you live past about ${breakEvenAge(62, 67).toFixed(1)}. Waiting from 67 to 70 comes out ahead past about ${breakEvenAge(67, 70).toFixed(1)}. These ages are the same at every salary, because they depend only on the percentages.`,
    },
  ],
  benchmarkTables: [
    {
      title: `Estimated Social Security Benefit by Salary (${YEAR} Formula)`,
      subtitle: 'Monthly benefit in today\'s dollars after 35 years at the same wage-adjusted pay',
      headers: ['Yearly pay', 'Claim at 62', 'Claim at 67', 'Claim at 70', 'Share of pay at 67'],
      rows: SALARIES.map((s) => {
        const { pia } = full(s);
        return [`${usd0(s)}${s === ssaWageBase(YEAR) ? ' (wage base)' : ''}`, usd0(benefitAtAge(pia, 62)), usd0(benefitAtAge(pia, 67)), usd0(benefitAtAge(pia, 70)), pct((benefitAtAge(pia, 67) * 12) / s, 0)];
      }),
      note: `Born in 1960 or later (full retirement age 67). Computed with the ${YEAR} bend points, ${usd0(B1)} and ${usd0(B2)}. Before Medicare premiums and any income tax.`,
    },
    {
      title: `${NEXT} Social Security Increase: the ${pct(next.cola)} COLA in Dollars`,
      subtitle: `What a monthly benefit becomes from January ${NEXT}`,
      headers: [`Monthly benefit in ${YEAR}`, `About this much in ${NEXT}`, 'Increase a month', 'Increase a year'],
      rows: COLA_BENEFITS.map((b) => [usd0(b), usd0(b * (1 + next.cola)), usd(b * next.cola), usd0(b * next.cola * 12)]),
      note: 'Social Security applies the adjustment to the benefit before deductions and rounds down, so a payment can differ by a dollar. The Medicare Part B premium also changes in January and is taken out of most payments.',
    },
    {
      title: `Social Security Numbers for ${YEAR} and ${NEXT}`,
      headers: ['Figure', String(YEAR), String(NEXT)],
      rows: [
        ['Cost-of-living adjustment', pct(now.cola), pct(next.cola)],
        ['Wage base (most pay that is taxed and counted)', usd0(ssaWageBase(YEAR)), usd0(ssaWageBase(NEXT))],
        ['First and second bend points', `${usd0(B1)} and ${usd0(B2)}`, `${usd0(N1)} and ${usd0(N2)}`],
        ['Pay that earns one credit', usd0(now.creditEarnings), usd0(next.creditEarnings)],
        ['Pay that earns the yearly maximum of 4 credits', usd0(now.creditEarnings * 4), usd0(next.creditEarnings * 4)],
        ['Earnings limit, under full retirement age all year', usd0(now.earningsTest.underFullAge), usd0(next.earningsTest.underFullAge)],
        ['Earnings limit, year you reach full retirement age', usd0(now.earningsTest.yearOfFullAge), usd0(next.earningsTest.yearOfFullAge)],
      ],
      note: 'From the Social Security Administration\'s yearly notices in the Federal Register.',
    },
    {
      title: 'Share of the Full Benefit by Claiming Age',
      subtitle: 'For a full retirement age of 67 (born in 1960 or later)',
      headers: ['Claiming age', 'Share of PIA', 'On a $2,000 PIA'],
      rows: CLAIMING_AGES.map((a) => [String(a), pct(claimingFactor(a)), usd0(benefitAtAge(2000, a))]),
    },
  ],
  deepDiveSections: [
    {
      title: 'Working While You Collect: the Earnings Limit',
      paragraphs: [
        `If you claim before full retirement age and keep working, Social Security holds back part of the benefit. Below full retirement age for the whole year, it withholds $1 for every $2 you earn above ${usd0(now.earningsTest.underFullAge)} in ${YEAR} (${usd0(next.earningsTest.underFullAge)} in ${NEXT}). Someone who earns $40,000 loses ${usd0(earningsTestWithheld(40000, YEAR))} of benefits in ${YEAR} and would lose ${usd0(earningsTestWithheld(40000, NEXT))} in ${NEXT}.`,
        `In the year you reach full retirement age the limit is ${usd0(now.earningsTest.yearOfFullAge)} (${usd0(next.earningsTest.yearOfFullAge)} in ${NEXT}), only pay from the months before your birthday month counts, and the rate is $1 for every $3. From the month you reach it, there is no limit. Months in which benefits were withheld are credited back at full retirement age, which raises the monthly amount from then on.`,
      ],
    },
    {
      title: 'What This Estimate Assumes',
      paragraphs: [
        'The calculator treats the pay you enter as the average of all your working years after adjusting for national wage growth. That fits a career in which pay kept pace with average wages. If your early years were much lower, the real benefit will be lower; if pay was higher in the past, it will be higher.',
      ],
      bullets: [
        `The formula is fixed in the year you turn 62. The ${YEAR} bend points are exact for people who turn 62 in ${YEAR}; for younger people they give the benefit in today's wage terms.`,
        'Full retirement age is 67 for everyone born in 1960 or later. People born earlier have a lower one.',
        'Spousal, survivor and disability benefits, pensions from work not covered by Social Security, taxes and Medicare premiums are not included.',
      ],
    },
  ],
  faqs: [
    {
      question: 'How much Social Security will I get if I make $60,000 a year?',
      answer: `About ${usd0(benefitAtAge(s60.pia, 67))} a month at 67 after 35 years at that pay, in today's dollars, using the ${YEAR} formula. Claiming at 62 would pay about ${usd0(benefitAtAge(s60.pia, 62))} and waiting until 70 about ${usd0(benefitAtAge(s60.pia, 70))}. Fewer than 35 years of work lowers all three.`,
    },
    {
      question: `What is the Social Security COLA for ${NEXT}?`,
      answer: `${pct(next.cola)}. It applies to benefits payable from January ${NEXT}. A ${usd0(2000)} monthly benefit rises by about ${usd(2000 * next.cola)}, to about ${usd0(2000 * (1 + next.cola))}, before Medicare premiums. The ${YEAR} adjustment was ${pct(now.cola)}.`,
    },
    {
      question: 'How is the Social Security benefit calculated?',
      answer: `Social Security averages your 35 highest wage-indexed years into a monthly amount (AIME). For people who turn 62 in ${YEAR} it pays 90% of the first ${usd0(B1)}, 32% of the part between ${usd0(B1)} and ${usd0(B2)}, and 15% of anything above. The total is the benefit at full retirement age. It is then reduced for claiming early or increased for claiming late.`,
    },
    {
      question: 'What is the full retirement age?',
      answer: '67 for anyone born in 1960 or later. It was 66 for people born from 1943 to 1954 and rises by two months for each birth year from 1955 to 1959. It is the age at which you receive 100% of your primary insurance amount and after which the earnings limit no longer applies.',
    },
    {
      question: 'How much is the benefit reduced if I claim at 62?',
      answer: `By ${pct(1 - claimingFactor(62), 0)} if you were born in 1960 or later. The reduction is 5/9 of 1% for each of the first 36 months before full retirement age and 5/12 of 1% for each month beyond that. It is permanent, although yearly cost-of-living adjustments still apply.`,
    },
    {
      question: 'Is it better to claim at 62, 67 or 70?',
      answer: `It depends mostly on how long you live, whether you need the income and whether a spouse would depend on your benefit. Counting only the payments, 67 overtakes 62 at about age ${breakEvenAge(62, 67).toFixed(1)}, 70 overtakes 62 at about ${breakEvenAge(62, 70).toFixed(1)}, and 70 overtakes 67 at about ${breakEvenAge(67, 70).toFixed(1)}. A higher earner who waits also leaves a larger survivor benefit. There is no gain from waiting past 70.`,
    },
    {
      question: 'How many years do I have to work to get Social Security?',
      answer: `Ten years for most people. You need 40 credits and can earn four a year. One credit takes ${usd0(now.creditEarnings)} of pay in ${YEAR} (${usd0(next.creditEarnings)} in ${NEXT}), so ${usd0(now.creditEarnings * 4)} earns all four. Ten years only makes you eligible: the benefit is still averaged over 35 years, with zeros for the missing ones.`,
    },
    {
      question: 'What is the Social Security wage base?',
      answer: `The most pay that Social Security taxes and counts in a year: ${usd0(ssaWageBase(YEAR))} in ${YEAR} and ${usd0(ssaWageBase(NEXT))} in ${NEXT}. Pay above it is not subject to the 6.2% tax and does not raise the benefit. Medicare tax has no limit.`,
    },
    {
      question: 'Can I work and collect Social Security at the same time?',
      answer: `Yes. Before full retirement age, $1 of benefits is withheld for every $2 earned above ${usd0(now.earningsTest.underFullAge)} in ${YEAR} or ${usd0(next.earningsTest.underFullAge)} in ${NEXT}. In the year you reach full retirement age the limits are ${usd0(now.earningsTest.yearOfFullAge)} and ${usd0(next.earningsTest.yearOfFullAge)}, at $1 for every $3. After that there is no limit.`,
    },
    {
      question: 'Are Social Security benefits taxed?',
      answer: 'They can be. The test is combined income: adjusted gross income plus tax-exempt interest plus half of your benefits. Up to 50% of benefits can be taxable above $25,000 for a single filer or $32,000 for a joint return, and up to 85% above $34,000 or $44,000. Those thresholds are set by law and are not adjusted for inflation. State rules differ.',
    },
  ],
  relatedTools: [
    { slug: 'fica-tax-calculator', title: 'FICA Tax Calculator', description: 'Social Security and Medicare tax on your pay', icon: 'Landmark' },
    { slug: 'payroll-calculator', title: 'Payroll Calculator', description: 'Take-home pay after taxes and deductions', icon: 'Wallet' },
    { slug: 'self-employment-tax-calculator', title: 'Self-Employment Tax Calculator', description: 'Both halves of Social Security and Medicare', icon: 'FileText' },
    { slug: 'tax-bracket-calculator', title: 'Tax Bracket Calculator', description: 'Your federal marginal rate', icon: 'FileText' },
    { slug: 'tax-refund-estimator', title: 'Tax Refund Estimator', description: 'Federal refund or balance due', icon: 'FileText' },
  ],
  sources: [SRC.ssaNotice2026, SRC.ssaNotice2027, SRC.ssaBendPoints, SRC.ssaRetirementPlanner],
} satisfies CalculatorSeoData;

export default seoData;
