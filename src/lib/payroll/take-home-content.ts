// ---------------------------------------------------------------------------
// Text, tables and CSV for /compare/take-home-pay-by-state
// ---------------------------------------------------------------------------
// Server side only. Every figure comes from rankTakeHome(), the function the
// interactive ranking on the same page runs; the prose is built from the result,
// so a change in the engine changes the sentences with it. Statements the
// numbers cannot carry (why a state is cheap, whether someone should move) are
// left out.

import { STATE_META } from './state-meta';
import { hasPaycheckPage, listStateNames, STATE_TAX_CODES, STATE_TAX_STATES, stateTaxOnWages, UNMODELED_STATES, type StateTaxCode } from './state-tax';
import { annualFromHourly, HOURS_PER_YEAR, perWeek, PRICE_LEVEL_YEAR, RANKED_WAGES, rankTakeHome, type RankingStatus, type TakeHomeRow } from './take-home-ranking';
import { TAX_YEAR } from './withholding';

export const TAKE_HOME_PATH = '/compare/take-home-pay-by-state';
/** The day the state formulas and this page were last checked */
export const TAKE_HOME_REVIEWED = '2026-12-08';
/** The wage the page opens with and the findings are written for */
export const LEAD_WAGE = 20;

const usd = (n: number) => `$${Math.round(n).toLocaleString('en-US')}`;
const ordinal = (n: number) => `${n}${n % 100 >= 11 && n % 100 <= 13 ? 'th' : (['th', 'st', 'nd', 'rd'][n % 10] ?? 'th')}`;
const NUMBER_WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
const word = (n: number) => NUMBER_WORDS[n] ?? String(n);
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

const of = (rows: TakeHomeRow[], code: StateTaxCode) => rows.find((r) => r.code === code)!;

export function buildTakeHomeContent() {
  const byWage = RANKED_WAGES.map((wage) => ({ wage, ranking: rankTakeHome(annualFromHourly(wage)) }));
  const lead = byWage.find((w) => w.wage === LEAD_WAGE)!.ranking;
  const rows = lead.rows;
  const top = rows.filter((r) => r.rank === 1);
  const last = rows[rows.length - 1];
  const secondLast = rows[rows.length - 2];
  const gap = top[0].net - last.net;
  const marriedRows = rankTakeHome(lead.grossAnnual, 'mfj').rows;

  // The pack: everyone between the states that take nothing (or nearly) and the two or three at the bottom
  const middle = rows.slice(Math.floor(rows.length / 4), Math.ceil((rows.length * 3) / 4));
  const byPrices = [...rows].sort((a, b) => a.realRank - b.realRank || a.name.localeCompare(b.name));
  const dearest = byPrices[byPrices.length - 1];

  const wageWords = `$${LEAD_WAGE} an hour`;
  const ca = of(rows, 'CA');
  const tx = of(rows, 'TX');
  const wa = of(rows, 'WA');
  const belowCa = rows.filter((r) => r.rank > ca.rank);
  const ca30 = of(byWage[byWage.length - 1].ranking.rows, 'CA');
  const tx30 = of(byWage[byWage.length - 1].ranking.rows, 'TX');

  const answer = `A full-time worker on ${wageWords} earns ${usd(lead.grossAnnual)} a year before tax. A single worker keeps the most in ${listStateNames(top.map((r) => r.name))}: ${usd(top[0].net)}, or ${usd(perWeek(top[0].net))} a week. The least is left in ${last.name}: ${usd(last.net)}. The difference is ${usd(gap)} a year, about ${usd(perWeek(gap))} a week.`;

  const findings: { title: string; text: string }[] = [
    {
      title: `${cap(word(top.length))} states share first place`,
      text: `At ${wageWords} no state tax comes out of a paycheck in ${listStateNames(top.map((r) => r.name))}. What is left after federal income tax (${usd(lead.federalTax)}) and Social Security and Medicare (${usd(lead.fica)}) is the same in all of them.${top.some((r) => r.code === 'ND') ? ' North Dakota has an income tax, but at this wage nothing is withheld for it.' : ''}`,
    },
    {
      title: `The middle of the table is close together`,
      text: `The ${middle.length} states in the middle half are within ${usd(middle[0].net - middle[middle.length - 1].net)} a year of each other, about ${usd(perWeek(middle[0].net - middle[middle.length - 1].net))} a week. One extra hour of work a week, ${usd(LEAD_WAGE * 52)} a year before tax, is worth more than that.`,
    },
    {
      title: `${last.name} and ${secondLast.name} are at the bottom`,
      text: `${last.name} takes ${usd(last.stateTax)} from this wage and ${secondLast.name} ${usd(secondLast.stateTax)}. ${[last, secondLast].some((r) => r.code === 'MD') ? "Maryland's figure includes the county income tax that everyone there pays, at the average county rate. " : ''}${[last, secondLast].some((r) => r.code === 'OR') ? "Oregon's includes the contribution to Paid Leave Oregon and the statewide transit tax. Oregon has no general sales tax, which a paycheck does not show." : ''}`,
    },
    {
      title: `California is not at the bottom on these wages`,
      text: `California has the highest top income tax rate in the country, but its brackets start low. At ${wageWords} it ranks ${ordinal(ca.rank)} with ${usd(ca.net)}, ahead of ${belowCa.length} states. At $15 it ranks ${ordinal(of(byWage[0].ranking.rows, 'CA').rank)} and at $30 ${ordinal(ca30.rank)}.`,
    },
    {
      title: `Prices change the order`,
      text: `Adjusted for what things cost in each state, ${byPrices[0].name} comes first: ${usd(byPrices[0].net)} there buys what ${usd(byPrices[0].realNet)} buys at average U.S. prices. ${dearest.name} comes last, where ${usd(dearest.net)} buys what ${usd(dearest.realNet)} buys on average. That gap of ${usd(byPrices[0].realNet - dearest.realNet)} is ${((byPrices[0].realNet - dearest.realNet) / gap).toFixed(1)} times the gap that taxes make.`,
    },
  ];

  // Only where the site has the state's minimum wage
  const aboveFifteen = STATE_TAX_CODES.filter((c) => hasPaycheckPage(c) && STATE_META[c].minimumWage > RANKED_WAGES[0]).map((c) => STATE_TAX_STATES[c].name);
  const upTo = STATE_TAX_CODES.filter((c) => stateTaxOnWages({ state: c, taxableWages: lead.grossAnnual, filingStatus: 'single' }).lines.some((l) => l.label.includes('up to'))).map((c) => STATE_TAX_STATES[c].name);

  const method: { title: string; text: string }[] = [
    { title: 'The worker', text: `One full-time job of 40 hours in each of 52 weeks (${HOURS_PER_YEAR.toLocaleString('en-US')} hours), no overtime, no dependents, a standard federal Form W-4 and no deductions for retirement or health insurance. "Married" means filing jointly with one income.` },
    { title: 'Federal tax', text: `${TAX_YEAR} federal income tax withholding, Social Security (6.2%) and Medicare (1.45%). They are the same in every state.` },
    { title: 'State tax', text: `Each state's own ${TAX_YEAR} withholding formula, with the allowances a worker without dependents claims on the state's form, plus what employees pay into state programs such as disability insurance and paid leave. Where a state changed its tables during ${TAX_YEAR}, the new ones are used for the whole year.` },
    { title: 'A paycheck, not a tax return', text: 'Withholding is what the employer takes out. The final tax can be lower or higher. In Colorado, Ohio, South Carolina and Wisconsin, for example, many workers on these wages get some state tax back after filing. Arizona has no withholding formula, because workers choose a percentage, so its figure is the tax itself.' },
    { title: 'Local taxes', text: `Only Maryland's county income tax is included, at the average county rate, because it applies everywhere in the state. City, county and school district income taxes in other states are not. They exist in Ohio, Pennsylvania, Indiana, Kentucky, Michigan, New York City and elsewhere, and can take up to about 4% of pay.` },
    ...(upTo.length ? [{ title: 'Highest possible deductions', text: `In ${listStateNames(upTo)} employers may charge workers up to a set share of wages for a state program. The table uses the maximum.` }] : []),
    { title: 'Prices', text: `The price-adjusted column divides take-home pay by the state's regional price parity for ${PRICE_LEVEL_YEAR}, the latest published by the U.S. Bureau of Economic Analysis. It covers goods, services and housing for a whole state. Cities can be far above their state's average.` },
    { title: 'What is missing', text: `${cap(listStateNames(UNMODELED_STATES).replace(/^District/, 'the District'))} is not ranked, because we could not confirm its current withholding formula. Sales, property and gasoline taxes are not part of a paycheck and are not counted.` },
    { title: 'Minimum wage', text: `$${RANKED_WAGES[0]} an hour is below the ${TAX_YEAR} minimum wage in some states, including ${listStateNames(aboveFifteen)}. The figure is shown for them to make the comparison complete.` },
  ];

  const marriedTop = marriedRows.filter((r) => r.rank === 1);
  const marriedLast = marriedRows[marriedRows.length - 1];
  const faqs: { question: string; answer: string }[] = [
    {
      question: 'Which states have the highest take-home pay?',
      answer: `On the same wage, ${listStateNames(top.map((r) => r.name))}. At ${wageWords} a single full-time worker takes home ${usd(top[0].net)} a year there in ${TAX_YEAR}. At $${RANKED_WAGES[RANKED_WAGES.length - 1]} an hour ${listStateNames(byWage[byWage.length - 1].ranking.rows.filter((r) => r.rank === 1).map((r) => r.name))} share first place.`,
    },
    {
      question: 'Which state takes the most out of a paycheck?',
      answer: `${last.name}, at each of the four wages in the table. At ${wageWords} the state takes ${usd(last.stateTax)} a year, ${((last.stateTax / lead.grossAnnual) * 100).toFixed(1)}% of pay. For a married worker with one income, the lowest take-home pay at that wage is in ${marriedLast.name}.`,
    },
    {
      question: `How much is ${wageWords} after taxes?`,
      answer: `Between ${usd(last.net)} (${last.name}) and ${usd(top[0].net)} (${top.length} states) a year for a single full-time worker, or ${usd(perWeek(last.net))} to ${usd(perWeek(top[0].net))} a week. Federal income tax is ${usd(lead.federalTax)} and Social Security and Medicare are ${usd(lead.fica)} in every state.`,
    },
    {
      question: 'How much more do you take home in Texas than in California?',
      answer: `At ${wageWords}, ${usd(tx.net - ca.net)} a year more (${usd(tx.net)} against ${usd(ca.net)}). At $30 an hour the difference is ${usd(tx30.net - ca30.net)}. Prices matter more: they are lower in Texas, so the Texas pay buys what ${usd(tx.realNet)} buys at average U.S. prices and the California pay what ${usd(ca.realNet)} buys.`,
    },
    {
      question: 'Why is Washington below the other states without an income tax?',
      answer: `Washington does not tax wages, but workers pay into two state programs: Paid Family and Medical Leave and WA Cares. Together they take ${usd(wa.stateTax)} a year at ${wageWords}.`,
    },
    {
      question: 'Is the ranking different for a married worker?',
      answer: `The order changes in the middle, because states treat a one-income couple differently. At ${wageWords} the best figure is ${usd(marriedTop[0].net)} a year (${marriedTop.length} states) and the lowest is ${usd(marriedLast.net)} in ${marriedLast.name}. Choose "Married" above the table to see all states.`,
    },
    {
      question: 'Should I move to a state where take-home pay is higher?',
      answer: `This page cannot answer that. The same job rarely pays the same in two states, and rent alone can outweigh the tax difference of ${usd(gap)} a year between the first and the last state. Compare real offers, with the rent you would pay in each place.`,
    },
    {
      question: 'Why is my own paycheck different?',
      answer: 'Health insurance, a 401(k), dependents, a second job, overtime and local income tax all change it. The paycheck calculator for your state takes your own hours, pay schedule and allowances.',
    },
  ];

  /** One row per state, best first at LEAD_WAGE, with take-home pay and rank at each wage */
  const wageTable = rows.map((r) => ({
    code: r.code,
    name: r.name,
    cells: byWage.map(({ ranking }) => {
      const cell = of(ranking.rows, r.code);
      return { net: cell.net, rank: cell.rank };
    }),
  }));

  return { lead, top, last, gap, byPrices, answer, findings, method, faqs, wageTable };
}

/** The file offered for download: every state at each wage, single and married */
export function buildTakeHomeCsv(): string {
  const header = ['state', 'abbreviation', 'tax_year', 'filing_status', 'hourly_wage', 'gross_pay_year', 'federal_income_tax', 'social_security_medicare', 'state_taxes', 'take_home_pay_year', 'take_home_rank', `price_level_${PRICE_LEVEL_YEAR}_us_100`, 'take_home_at_us_prices', 'price_adjusted_rank'];
  const lines = [header.join(',')];
  for (const [status, label] of [['single', 'single'], ['mfj', 'married_one_income']] as [RankingStatus, string][]) {
    for (const wage of RANKED_WAGES) {
      const { rows, grossAnnual, federalTax, fica } = rankTakeHome(annualFromHourly(wage), status);
      for (const r of rows) {
        lines.push([r.name, r.code, TAX_YEAR, label, wage, grossAnnual, Math.round(federalTax), Math.round(fica), Math.round(r.stateTax), r.net, r.rank, r.priceLevel, r.realNet, r.realRank].join(','));
      }
    }
  }
  return `${lines.join('\r\n')}\r\n`;
}
