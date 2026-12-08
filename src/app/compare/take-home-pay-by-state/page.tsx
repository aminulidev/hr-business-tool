import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, Download } from 'lucide-react';
import AppShell from '@/components/layout/AppShell';
import CopyCitation from '@/components/compare/CopyCitation';
import TakeHomeRanking from '@/components/compare/TakeHomeRanking';
import Byline from '@/components/seo/Byline';
import { authorJsonLd, getAuthor, publisherJsonLd } from '@/lib/authors';
import { SITE_NAME, SITE_URL } from '@/lib/calculator-meta';
import { buildTakeHomeContent, LEAD_WAGE, TAKE_HOME_PATH, TAKE_HOME_REVIEWED } from '@/lib/payroll/take-home-content';
import { perWeek, RANKED_WAGES } from '@/lib/payroll/take-home-ranking';
import { TAX_YEAR } from '@/lib/payroll/withholding';
import { SRC } from '@/lib/seo-data/sources';
import { stateSources } from '@/lib/seo-data/state-tax-calculator';

const URL_ = `${SITE_URL}${TAKE_HOME_PATH}`;
const CSV_PATH = `${TAKE_HOME_PATH}/data.csv`;
const H1 = `Take-Home Pay by State, Ranked (${TAX_YEAR})`;
const TITLE = `Take-Home Pay by State ${TAX_YEAR}: $15–$30 an Hour, Ranked`;
const DESCRIPTION = `What is left of $15, $20, $25 and $30 an hour after tax in all 50 states in ${TAX_YEAR}, ranked. Enter your own pay and see which state leaves you the most.`;
const OG_IMAGE = `/api/og?title=${encodeURIComponent(H1)}&category=${encodeURIComponent('All 50 states')}&subtitle=${encodeURIComponent(DESCRIPTION)}`;

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: { canonical: URL_ },
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    url: URL_,
    siteName: SITE_NAME,
    type: 'article',
    images: [{ url: OG_IMAGE, width: 1200, height: 630, alt: H1 }],
  },
  twitter: { card: 'summary_large_image', title: TITLE, description: DESCRIPTION, images: [OG_IMAGE] },
};

const usd = (n: number) => `$${Math.round(n).toLocaleString('en-US')}`;
const CARD = 'rounded-3xl border border-border/70 bg-card p-5 sm:p-8 shadow-xs';
const H2 = 'text-xl sm:text-2xl font-bold text-foreground';
const THEAD = 'border-b border-border bg-muted/50 text-xs font-semibold text-muted-foreground';
const CITATION = `Source: QuickBizCalc, "Take-Home Pay by State, Ranked (${TAX_YEAR})", ${URL_}`;

export default function TakeHomePayByStatePage() {
  const { lead, top, last, gap, byPrices, answer, findings, method, faqs, wageTable } = buildTakeHomeContent();
  const author = getAuthor();
  const federalSources = [SRC.irsPub15T, SRC.irsRevProc2025_32, SRC.ssaCola, SRC.beaPriceParities, SRC.nfcStateTaxes];

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebPage',
        '@id': URL_,
        url: URL_,
        name: H1,
        description: DESCRIPTION,
        author: authorJsonLd(author),
        publisher: publisherJsonLd(),
        dateModified: TAKE_HOME_REVIEWED,
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL },
          { '@type': 'ListItem', position: 2, name: 'Wage & Salary Guides', item: `${SITE_URL}/salary` },
          { '@type': 'ListItem', position: 3, name: 'Take-Home Pay by State', item: URL_ },
        ],
      },
      {
        '@type': 'Dataset',
        name: `Take-home pay by U.S. state, ${TAX_YEAR}`,
        description: `Yearly take-home pay of a full-time worker on $15, $20, $25 and $30 an hour in each of the 50 U.S. states under ${TAX_YEAR} federal and state withholding rules, for single workers and one-income couples, with ranks and price-adjusted amounts.`,
        url: URL_,
        creator: publisherJsonLd(),
        temporalCoverage: String(TAX_YEAR),
        spatialCoverage: 'United States',
        isAccessibleForFree: true,
        dateModified: TAKE_HOME_REVIEWED,
        variableMeasured: ['Take-home pay per year', 'State taxes withheld per year', 'Take-home pay at average U.S. prices'],
        distribution: [{ '@type': 'DataDownload', encodingFormat: 'text/csv', contentUrl: `${SITE_URL}${CSV_PATH}` }],
      },
      {
        '@type': 'FAQPage',
        mainEntity: faqs.map((f) => ({ '@type': 'Question', name: f.question, acceptedAnswer: { '@type': 'Answer', text: f.answer } })),
      },
    ],
  };

  const facts = [
    { label: 'Most take-home pay', value: usd(top[0].net), sub: `${top.length} states, such as Texas and Florida` },
    { label: 'Least take-home pay', value: usd(last.net), sub: last.name },
    { label: 'Difference', value: usd(gap), sub: `${usd(perWeek(gap))} a week` },
    { label: 'Goes furthest', value: byPrices[0].name, sub: `after adjusting for prices` },
  ];

  return (
    <AppShell>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-10">
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-xs font-medium text-muted-foreground">
          <Link href="/" prefetch={false} className="hover:text-foreground transition-colors">Home</Link>
          <span>/</span>
          <Link href="/salary" className="hover:text-foreground transition-colors">Wage &amp; Salary Guides</Link>
          <span>/</span>
          <span className="text-foreground font-semibold">Take-Home Pay by State</span>
        </nav>

        <header className="rounded-3xl border border-border/70 bg-gradient-to-br from-emerald-500/[0.07] via-background to-teal-500/[0.05] p-5 sm:p-8 shadow-sm">
          <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-foreground mb-3">{H1}</h1>
          <Byline author={author} lastReviewed={TAKE_HOME_REVIEWED} taxYear={TAX_YEAR} className="mb-4" />
          <p className="text-sm sm:text-base text-muted-foreground max-w-3xl leading-relaxed mb-6">{answer}</p>
          <p className="mb-2 text-xs font-medium text-muted-foreground">Single worker, full time at ${LEAD_WAGE} an hour</p>
          <dl className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            {facts.map((f) => (
              <div key={f.label} className="rounded-2xl border border-border/70 bg-background/90 p-4 shadow-xs">
                <dt className="text-xs font-semibold text-muted-foreground">{f.label}</dt>
                <dd className="mt-1 text-lg sm:text-2xl font-extrabold text-foreground">{f.value}</dd>
                <dd className="mt-1 text-xs text-muted-foreground">{f.sub}</dd>
              </div>
            ))}
          </dl>
        </header>

        <section aria-labelledby="ranking" className={`${CARD} space-y-5`}>
          <div>
            <h2 id="ranking" className={H2}>Rank the States for Your Pay</h2>
            <p className="text-sm text-muted-foreground mt-1">Enter an hourly wage or a salary. The map and the table update as you type.</p>
          </div>
          <TakeHomeRanking defaultWage={LEAD_WAGE} />
        </section>

        <section className={`${CARD} space-y-5`}>
          <h2 className={H2}>What the Ranking Shows</h2>
          <div className="grid gap-5 md:grid-cols-2">
            {findings.map((f) => (
              <div key={f.title} className="space-y-1.5">
                <h3 className="text-base font-semibold text-foreground">{f.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{f.text}</p>
              </div>
            ))}
          </div>
        </section>

        <section className={`${CARD} space-y-4`}>
          <div>
            <h2 className={H2}>$15, $20, $25 and $30 an Hour After Taxes in Every State</h2>
            <p className="text-sm text-muted-foreground mt-1">
              Yearly take-home pay of a single full-time worker, with the state&apos;s rank in brackets. Ordered by the ${LEAD_WAGE} column.
            </p>
          </div>
          <div className="overflow-x-auto rounded-2xl border border-border/60">
            <table className="w-full text-left border-collapse text-sm tabular-nums">
              <thead>
                <tr className={THEAD}>
                  <th scope="col" className="sticky left-0 bg-muted py-3 px-3 sm:px-4">State</th>
                  {RANKED_WAGES.map((w) => <th key={w} scope="col" className="py-3 px-3 text-right whitespace-nowrap">${w} an hour</th>)}
                </tr>
              </thead>
              <tbody>
                {wageTable.map((row) => (
                  <tr key={row.code} className="border-b border-border/40 last:border-0">
                    <th scope="row" className="sticky left-0 bg-card py-2 px-3 sm:px-4 font-medium text-foreground">{row.name}</th>
                    {row.cells.map((c, i) => (
                      <td key={RANKED_WAGES[i]} className="py-2 px-3 text-right whitespace-nowrap">
                        {usd(c.net)} <span className="text-xs text-muted-foreground">({c.rank})</span>
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-xs text-muted-foreground">
            Before tax, these wages are {RANKED_WAGES.map((w) => usd(w * 2080)).join(', ').replace(/, ([^,]*,[^,]*)$/, ' and $1')} a year. For one wage in detail, see the <Link href="/salary" className="underline underline-offset-2 hover:text-foreground">wage and salary guides</Link>.
          </p>
        </section>

        <section className={`${CARD} space-y-4`}>
          <div>
            <h2 className={H2}>Where ${LEAD_WAGE} an Hour Buys the Most</h2>
            <p className="text-sm text-muted-foreground mt-1">
              Take-home pay on {usd(lead.grossAnnual)} a year, adjusted for the price level of each state. 100 is the U.S. average.
            </p>
          </div>
          <div className="grid gap-5 md:grid-cols-2">
            {[{ title: 'First ten', rows: byPrices.slice(0, 10) }, { title: 'Last ten', rows: byPrices.slice(-10) }].map((t) => (
              <div key={t.title} className="overflow-x-auto rounded-2xl border border-border/60">
                <table className="w-full text-left border-collapse text-sm tabular-nums">
                  <caption className="px-3 py-2.5 text-left text-sm font-semibold text-foreground sm:px-4">{t.title}</caption>
                  <thead>
                    <tr className={THEAD}>
                      <th scope="col" className="py-2.5 px-3 sm:px-4">State</th>
                      <th scope="col" className="py-2.5 px-2 text-right">Take-home</th>
                      <th scope="col" className="py-2.5 px-2 text-right">Prices</th>
                      <th scope="col" className="py-2.5 px-3 text-right sm:px-4">Worth</th>
                    </tr>
                  </thead>
                  <tbody>
                    {t.rows.map((r) => (
                      <tr key={r.code} className="border-b border-border/40 last:border-0">
                        <th scope="row" className="py-2 px-3 font-medium text-foreground sm:px-4"><span className="text-muted-foreground font-normal">{r.realRank}.</span> {r.name}</th>
                        <td className="py-2 px-2 text-right">{usd(r.net)}</td>
                        <td className="py-2 px-2 text-right">{r.priceLevel.toFixed(1)}</td>
                        <td className="py-2 px-3 text-right font-semibold text-foreground sm:px-4">{usd(r.realNet)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ))}
          </div>
        </section>

        <section className={`${CARD} space-y-5`}>
          <h2 className={H2}>How the Figures Are Worked Out</h2>
          <dl className="grid gap-x-8 gap-y-4 md:grid-cols-2">
            {method.map((m) => (
              <div key={m.title}>
                <dt className="text-sm font-semibold text-foreground">{m.title}</dt>
                <dd className="mt-1 text-sm text-muted-foreground leading-relaxed">{m.text}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section id="data" className={`${CARD} space-y-4`}>
          <h2 className={H2}>Use These Figures</h2>
          <p className="text-sm text-muted-foreground max-w-3xl leading-relaxed">
            You may quote the figures and publish your own table or chart from them, free of charge, if you link to this page as the source. The file has all 50 states at the four wages, for single workers and one-income couples. Found a mistake? <Link href="/contact" className="underline underline-offset-2 hover:text-foreground">Tell us</Link> and we will check it.
          </p>
          <p className="rounded-xl border border-border/60 bg-muted/40 p-3 text-sm text-foreground break-words">{CITATION}</p>
          <div className="flex flex-wrap gap-3">
            <a href={CSV_PATH} download className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800">
              <Download className="h-4 w-4" /> Download the data (CSV)
            </a>
            <CopyCitation text={CITATION} />
          </div>
        </section>

        <section className={`${CARD} space-y-5`}>
          <h2 className={H2}>Questions and Answers</h2>
          <div className="space-y-5">
            {faqs.map((f) => (
              <div key={f.question}>
                <h3 className="text-base font-semibold text-foreground">{f.question}</h3>
                <p className="mt-1 text-sm text-muted-foreground leading-relaxed">{f.answer}</p>
              </div>
            ))}
          </div>
        </section>

        <section className={`${CARD} space-y-4`}>
          <h2 className={H2}>Work Out Your Own Paycheck</h2>
          <ul className="grid gap-3 sm:grid-cols-2">
            {[
              ['/calculators/hourly-paycheck-calculator', 'Hourly paycheck calculator', 'Your hours, overtime, W-4 and state'],
              ['/calculators/payroll-calculator', 'Salary paycheck calculator', 'From a yearly salary to each paycheck'],
              ['/calculators/state-tax-calculator', 'State tax calculator', 'Two states side by side at any income'],
              ['/compare/jobs', 'Job offer comparison', 'Two offers with benefits and commuting'],
            ].map(([href, title, text]) => (
              <li key={href}>
                <Link href={href} className="flex h-full items-center justify-between gap-3 rounded-2xl border border-border/60 p-4 hover:border-emerald-500/50 hover:bg-emerald-500/5">
                  <span>
                    <span className="block text-sm font-semibold text-foreground">{title}</span>
                    <span className="block text-xs text-muted-foreground">{text}</span>
                  </span>
                  <ArrowRight className="h-4 w-4 shrink-0 text-emerald-600" />
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section className={`${CARD} space-y-4`}>
          <h2 className={H2}>Sources</h2>
          <ul className="space-y-2 text-sm">
            {federalSources.map((s) => (
              <li key={s.url}>
                <a href={s.url} target="_blank" rel="noopener noreferrer" className="font-medium text-foreground underline underline-offset-2">{s.label}</a>
                <span className="text-muted-foreground"> — {s.note}</span>
              </li>
            ))}
          </ul>
          <details className="text-sm">
            <summary className="cursor-pointer font-medium text-foreground">Withholding publications of the {stateSources.length} states with an income tax</summary>
            <ul className="mt-3 grid gap-2 md:grid-cols-2">
              {stateSources.map((s) => (
                <li key={s.label}>
                  <a href={s.url} target="_blank" rel="noopener noreferrer" className="text-muted-foreground underline underline-offset-2 hover:text-foreground">{s.label}</a>
                </li>
              ))}
            </ul>
          </details>
        </section>
      </div>
    </AppShell>
  );
}
