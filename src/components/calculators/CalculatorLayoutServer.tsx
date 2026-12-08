import React from 'react';
import Link from 'next/link';
import { SITE_URL } from '@/lib/calculator-meta';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  ChevronRight,
  Home,
  BookOpen,
  HelpCircle,
  Calculator,
  ArrowRight,
  ExternalLink,
} from 'lucide-react';
import ResultActions from './ResultActions';
import CalcStartTracker from '@/components/analytics/CalcStartTracker';
import FeedbackWidget from './FeedbackWidget';
import { iconMap, type IconName } from '@/lib/registry/icons';
import Byline from '@/components/seo/Byline';
import { authorJsonLd, publisherJsonLd, type Author } from '@/lib/authors';
import type { SeoSource } from '@/lib/seo-data/types';
import MobileResultSheet from './MobileResultSheet';
import {
  DollarSign,
  Percent,
  CalendarClock,
  TrendingUp,
  CreditCard,
  Clock,
  Gift,
  BarChart3,
  ArrowLeftRight,
  Timer,
  Tag,
  FileText,
  Wallet,
  CalendarDays,
  Building2,
  PieChart,
  Package,
  Receipt,
  Hash,
  Banknote,
  FileMinus,
  Shield,
  Coffee,
  BadgeDollarSign,
  UserMinus,
  ShieldCheck,
  Landmark,
  AlarmClock,
  Users,
  Briefcase,
  Hourglass,
  Activity,
  Target,
  Moon,
  PartyPopper,
  Zap,
  AlertTriangle,
  FileCheck,
  FileSpreadsheet,
  UserCog,
  Map as MapIcon,
  CalendarCheck,
  CalendarRange,
  HeartPulse,
  LogIn,
  LogOut,
  Clock3,
  Gauge,
  RefreshCw,
  GitCompareArrows,
  PauseCircle,
  Utensils,
  GraduationCap,
  TrendingDown,
  Building,
  Boxes,
  PiggyBank,
  LineChart,
  Scale,
  Warehouse,
  MapPin,
  SunMedium,
  Flame,
  Layers,
  ShoppingBag,
} from 'lucide-react';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface BreadcrumbItem {
  label: string;
  href?: string; // URL path, e.g. '/' or '/calculators/salary-increase-calculator'
}

interface RelatedTool {
  slug: string; // calculator slug, e.g. 'salary-increase'
  title: string;
  description: string;
  icon: string;
}

interface FAQItem {
  question: string;
  answer: string;
}

interface WorkedExample {
  title: string;
  description: string;
}

interface CommissionStructure {
  type: string;
  description: string;
  formula: string;
  example: string;
}

interface CalculatorLayoutProps {
  title: string;
  description: string;
  icon: React.ReactNode;
  children: React.ReactNode;
  breadcrumbs?: BreadcrumbItem[];
  tableOfContents?: { id: string; label: string }[];
  howToSteps?: string[];
  formula?: string;
  formulaDescription?: string;
  workedExamples?: WorkedExample[];
  commissionStructures?: CommissionStructure[];
  benchmarkTables?: { title: string; subtitle?: string; headers: string[]; rows: string[][]; note?: string }[];
  deepDiveSections?: { title: string; paragraphs: string[]; bullets?: string[] }[];
  faqs?: FAQItem[];
  relatedTools?: RelatedTool[];
  adContent?: React.ReactNode;
  /** Primary sources the page's numbers come from; the Sources section is hidden when empty */
  sources?: SeoSource[];
  author: Author;
  /** YYYY-MM-DD the math was last verified against the sources (registry lastReviewed) */
  lastReviewed?: string;
  reviewNotes?: string;
  /** Rendered as "Tax year 2026" in the byline for tax-dependent pages */
  taxYear?: number;
}

// ---------------------------------------------------------------------------
// Icon mapping – resolves a string name to a lucide component
// ---------------------------------------------------------------------------


function RelatedToolIcon({
  name,
  className,
}: {
  name: string;
  className?: string;
}) {
  const Icon = iconMap[name as IconName] ?? Calculator;
  return <Icon className={className} />;
}

// ---------------------------------------------------------------------------
// JSON-LD Structured Data Generator
// ---------------------------------------------------------------------------

function FAQJsonLd({ faqs, title }: { faqs: FAQItem[]; title: string }) {
  if (!faqs || faqs.length === 0) return null;

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((faq) => ({
      '@type': 'Question',
      name: faq.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: faq.answer,
      },
    })),
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
    />
  );
}

function WebAppJsonLd({
  title,
  description,
  url,
  author,
  lastReviewed,
  sources,
}: {
  title: string;
  description: string;
  url: string;
  author: Author;
  lastReviewed?: string;
  sources?: SeoSource[];
}) {
  const person = authorJsonLd(author);
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: title,
    description: description,
    applicationCategory: 'FinanceApplication',
    operatingSystem: 'All',
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'USD',
    },
    url,
    isAccessibleForFree: true,
    author: person,
    publisher: publisherJsonLd(),
    ...(lastReviewed ? { dateModified: lastReviewed, reviewedBy: person } : {}),
    ...(sources && sources.length > 0
      ? {
          citation: sources.map((s) => ({
            '@type': 'CreativeWork',
            name: s.label,
            url: s.url,
            ...(s.publisher ? { publisher: { '@type': 'Organization', name: s.publisher } } : {}),
          })),
        }
      : {}),
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
    />
  );
}

function HowToJsonLd({
  title,
  steps,
}: {
  title: string;
  steps: string[];
}) {
  if (!steps || steps.length === 0) return null;

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'HowTo',
    name: `How to use ${title}`,
    step: steps.map((step, idx) => ({
      '@type': 'HowToStep',
      position: idx + 1,
      text: step,
    })),
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
    />
  );
}

function BreadcrumbJsonLd({
  items,
}: {
  items: { label: string; href?: string }[];
}) {
  if (!items || items.length === 0) return null;
  const filtered = items.filter((i) => i.label !== 'Calculators');

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: 'Home',
        item: SITE_URL,
      },
      ...filtered
        .filter((i) => i.href)
        .map((item, idx) => ({
          '@type': 'ListItem',
          position: idx + 2,
          name: item.label,
          item: `${SITE_URL}${item.href}`,
        })),
    ],
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
    />
  );
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export default function CalculatorLayoutServer({
  title,
  description,
  icon,
  children,
  breadcrumbs,
  tableOfContents,
  howToSteps,
  formula,
  formulaDescription,
  workedExamples,
  commissionStructures,
  benchmarkTables,
  deepDiveSections,
  faqs,
  relatedTools,
  adContent,
  sources,
  author,
  lastReviewed,
  reviewNotes,
  taxYear,
}: CalculatorLayoutProps) {
  // ---- Determine which SEO sections are present ----
  const hasHowTo = howToSteps && howToSteps.length > 0;
  const hasFormula = !!formula;
  const hasWorkedExamples = workedExamples && workedExamples.length > 0;
  const hasCommissionStructures =
    commissionStructures && commissionStructures.length > 0;
  const hasFaqs = faqs && faqs.length > 0;
  const hasBenchmarkTables = benchmarkTables && benchmarkTables.length > 0;
  const hasDeepDiveSections = deepDiveSections && deepDiveSections.length > 0;
  const hasRelatedTools = relatedTools && relatedTools.length > 0;
  const hasSources = !!sources && sources.length > 0;
  // "IRS, SSA, DOL" — distinct publishers, shortened, for the hero pill
  const sourcePublishers = hasSources
    ? Array.from(
        new Set(
          sources!.map((s) => {
            const p = s.publisher ?? s.label;
            if (/Internal Revenue Service/i.test(p)) return 'IRS';
            if (/Social Security Administration/i.test(p)) return 'SSA';
            if (/Department of Labor/i.test(p)) return 'DOL';
            if (/Code of Federal Regulations/i.test(p)) return 'CFR';
            if (/Office of Personnel Management/i.test(p)) return 'OPM';
            if (/^Oregon Department of Consumer/i.test(p)) return 'Oregon DCBS';
            if (/^Texas Department of Insurance/i.test(p)) return 'Texas TDI';
            if (/Bureau of Labor Statistics/i.test(p)) return 'BLS';
            return p.split(',')[0];
          }),
        ),
      ).slice(0, 4)
    : [];

  // Derive current URL from breadcrumbs (last item's href) or use title slug
  const lastCrumb = breadcrumbs?.[breadcrumbs.length - 1];
  const currentPath = lastCrumb?.href ?? '';

  return (
    <>
      {/* ===== Structured Data (JSON-LD) ===== */}
      <FAQJsonLd faqs={faqs ?? []} title={title} />
      <WebAppJsonLd
        title={title}
        description={description}
        url={`${SITE_URL}${currentPath}`}
        author={author}
        lastReviewed={lastReviewed}
        sources={sources}
      />
      <HowToJsonLd title={title} steps={howToSteps ?? []} />
      <BreadcrumbJsonLd items={breadcrumbs ?? []} />

      <div className="py-4 sm:py-8">
        {/* ================================================================= */}
        {/* Breadcrumbs                                                       */}
        {/* ================================================================= */}
        {breadcrumbs && breadcrumbs.length > 0 && (
          <nav
            aria-label="Breadcrumb"
            className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-4 sm:mb-6"
          >
            <ol className="flex items-center flex-wrap gap-1" itemScope itemType="https://schema.org/BreadcrumbList">
              {/* Home crumb (replaces first breadcrumb if it maps to /) */}
              <li className="flex items-center" itemProp="itemListElement" itemScope itemType="https://schema.org/ListItem">
                <Link
                  href="/"
                  prefetch={false}
                  className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  itemProp="item"
                >
                  <Home className="size-3.5" />
                  <span itemProp="name">Home</span>
                </Link>
                <meta itemProp="position" content="1" />
                <ChevronRight className="size-3.5 text-muted-foreground/50 mx-1" />
              </li>

              {/* Skip first breadcrumb if it is 'Calculators' (redundant with Home) */}
              {breadcrumbs
                .filter((crumb) => crumb.label !== 'Calculators')
                .map((crumb, idx, arr) => {
                  const isLast = idx === arr.length - 1;
                  const crumbHref = crumb.href || undefined;
                  return (
                    <li
                      key={crumb.label}
                      className="flex items-center"
                      itemProp="itemListElement"
                      itemScope
                      itemType="https://schema.org/ListItem"
                    >
                      {isLast || !crumbHref ? (
                        <span
                          className="text-sm text-foreground font-medium truncate max-w-[200px] sm:max-w-none"
                          aria-current={isLast ? 'page' : undefined}
                          itemProp="name"
                        >
                          {crumb.label}
                        </span>
                      ) : (
                        <Link
                          href={crumbHref}
                          className="text-sm text-muted-foreground hover:text-foreground transition-colors truncate max-w-[200px] sm:max-w-none rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                          itemProp="item"
                        >
                          <span itemProp="name">{crumb.label}</span>
                        </Link>
                      )}

                      <meta itemProp="position" content={String(idx + 2)} />

                      {!isLast && (
                        <ChevronRight className="size-3.5 text-muted-foreground/50 mx-1" />
                      )}
                    </li>
                  );
                })}
            </ol>
          </nav>
        )}

        {/* ================================================================= */}
        {/* Hero                                                              */}
        {/* ================================================================= */}
        <div
          className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-6 sm:mb-8"
        >
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-4">
            <div className="flex items-start gap-3 sm:gap-4 min-w-0">
              <div className="flex items-center justify-center size-10 sm:size-14 rounded-2xl bg-primary/10 text-primary shrink-0 p-1 mt-1">
                {icon}
              </div>
              <div className="min-w-0">
                <h1 className="text-xl sm:text-3xl lg:text-4xl font-bold tracking-tight">
                  {title}
                </h1>
                <p className="text-muted-foreground text-sm sm:text-base mt-1 sm:mt-1.5 max-w-3xl">
                  {description}
                </p>
                
                {/* Byline + source attribution (Phase 13.1 / 13.2) */}
                <div className="flex items-center gap-2 sm:gap-3 mt-3 flex-wrap">
                  <Byline author={author} lastReviewed={lastReviewed} taxYear={taxYear} />
                  {hasSources && (
                    <a
                      href="#statutory-sources"
                      className="flex items-center gap-1.5 bg-muted/60 rounded-full px-2.5 py-1 border border-border/50 text-xs sm:text-sm text-muted-foreground hover:text-foreground transition-colors"
                    >
                      <Shield className="size-3.5 text-emerald-600" />
                      <span>Sources: {sourcePublishers.join(', ')}</span>
                    </a>
                  )}
                </div>
              </div>
            </div>
            <div className="shrink-0 w-full sm:w-auto">
              <ResultActions />
              <CalcStartTracker />
            </div>
          </div>
        </div>

        {/* ================================================================= */}
        {/* Main content + sidebar                                            */}
        {/* ================================================================= */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col lg:flex-row gap-6">
          {/* ---------- Left column: calculator + SEO ---------- */}
          <div className="flex-1 min-w-0 space-y-8">
            {/* Calculator card */}
            <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
              <MobileResultSheet title={title}>
                <Card className="glass-strong overflow-hidden calculator-form">{children}</Card>
              </MobileResultSheet>
            </div>

            {/* ============================================================= */}
            {/* How-to section                                                 */}
            {/* ============================================================= */}
            {hasHowTo && (
              <section
                id="how-to-calculate"
                className="scroll-mt-24"
              >
                <h2
                  className="text-xl sm:text-2xl font-bold mb-4"
                >
                  <BookOpen className="inline-block size-5 mr-2 text-primary" />
                  How to Calculate
                </h2>
                <ol className="space-y-3">
                  {howToSteps!.map((step, idx) => (
                    <li
                      key={idx}
                      className="flex gap-3 items-start"
                    >
                      <span className="flex items-center justify-center size-7 rounded-full bg-primary/10 text-primary text-xs font-bold shrink-0 mt-0.5">
                        {idx + 1}
                      </span>
                      <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
                        {step}
                      </p>
                    </li>
                  ))}
                </ol>
              </section>
            )}

            {/* ============================================================= */}
            {/* Formula section                                                */}
            {/* ============================================================= */}
            {hasFormula && (
              <section
                id="formula"
                className="scroll-mt-24"
              >
                <h2 className="text-xl sm:text-2xl font-bold mb-4">Formula</h2>
                <div className="glass rounded-2xl p-6 space-y-3">
                  <div className="font-mono text-lg sm:text-xl font-semibold text-primary bg-primary/5 rounded-xl px-4 py-3 text-center whitespace-pre-line">
                    {formula}
                  </div>
                  {formulaDescription && (
                    <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
                      {formulaDescription}
                    </p>
                  )}
                </div>
              </section>
            )}

            {/* ============================================================= */}
            {/* Commission Structures section                                  */}
            {/* ============================================================= */}
            {hasCommissionStructures && (
              <section
                id="commission-structures"
                className="scroll-mt-24"
              >
                <h2
                  className="text-xl sm:text-2xl font-bold mb-4"
                >
                  Common Commission Structures
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {commissionStructures!.map((cs, idx) => (
                    <div
                      key={idx}
                      className="glass rounded-2xl p-5 space-y-3"
                    >
                      <Badge variant="secondary" className="text-xs">
                        {cs.type}
                      </Badge>
                      <p className="text-sm text-muted-foreground leading-relaxed">
                        {cs.description}
                      </p>
                      <div className="bg-muted/60 rounded-lg px-3 py-2 font-mono text-sm">
                        {cs.formula}
                      </div>
                      <div className="bg-emerald-500/5 border border-emerald-500/15 rounded-lg px-3 py-2 text-sm text-muted-foreground">
                        {cs.example}
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* ============================================================= */}
            {/* Worked Examples section                                        */}
            {/* ============================================================= */}
            {hasWorkedExamples && (
              <section
                id="worked-examples"
                className="scroll-mt-24"
              >
                <h2
                  className="text-xl sm:text-2xl font-bold mb-4"
                >
                  Worked Examples
                </h2>
                <div className="space-y-4">
                  {workedExamples!.map((ex, idx) => (
                    <div
                      key={idx}
                      className={`glass rounded-2xl p-5 border-l-4 ${idx % 2 === 0
                        ? 'border-l-emerald-500'
                        : 'border-l-gold-500'
                        }`}
                    >
                      <h3 className="font-semibold text-sm sm:text-base mb-1">
                        {ex.title}
                      </h3>
                      <p className="text-sm text-muted-foreground leading-relaxed">
                        {ex.description}
                      </p>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* ============================================================= */}
            {/* FAQ section                                                    */}
            {/* ============================================================= */}
            {hasBenchmarkTables && (
              <section id="benchmarks-reference" className="scroll-mt-24 space-y-6">
                {benchmarkTables!.map((tbl, idx) => (
                  <div key={idx} className="glass rounded-2xl p-5 sm:p-6 space-y-3">
                    <div>
                      <h2 className="text-lg sm:text-xl font-bold">{tbl.title}</h2>
                      {tbl.subtitle && (
                        <p className="text-xs sm:text-sm text-muted-foreground mt-1">
                          {tbl.subtitle}
                        </p>
                      )}
                    </div>
                    <div className="overflow-x-auto rounded-xl border border-border/50 bg-background">
                      <table className="w-full text-xs sm:text-sm">
                        <thead>
                          <tr className="border-b border-border/50 bg-muted/40">
                            {tbl.headers.map((h, hIdx) => (
                              <th
                                key={hIdx}
                                className="px-3.5 py-2.5 text-left font-semibold text-foreground whitespace-nowrap"
                              >
                                {h}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border/30">
                          {tbl.rows.map((row, rIdx) => (
                            <tr key={rIdx} className="hover:bg-muted/20 transition-colors">
                              {row.map((cell, cIdx) => (
                                <td
                                  key={cIdx}
                                  className={`px-3.5 py-2.5 ${
                                    cIdx === 0 ? 'font-medium text-foreground' : 'text-muted-foreground'
                                  }`}
                                >
                                  {cell}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    {tbl.note && (
                      <p className="text-xs text-muted-foreground leading-relaxed">{tbl.note}</p>
                    )}
                  </div>
                ))}
              </section>
            )}

            {hasDeepDiveSections && (
              <section id="in-depth-guide" className="scroll-mt-24 space-y-6">
                {deepDiveSections!.map((sec, idx) => (
                  <div key={idx} className="glass rounded-2xl p-5 sm:p-6 space-y-3">
                    <h2 className="text-lg sm:text-xl font-bold">{sec.title}</h2>
                    {sec.paragraphs.map((p, pIdx) => (
                      <p key={pIdx} className="text-sm sm:text-base text-muted-foreground leading-relaxed">
                        {p}
                      </p>
                    ))}
                    {sec.bullets && sec.bullets.length > 0 && (
                      <ul className="list-disc pl-5 space-y-1.5 text-sm sm:text-base text-muted-foreground leading-relaxed">
                        {sec.bullets.map((b, bIdx) => (
                          <li key={bIdx}>{b}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                ))}
              </section>
            )}

            {hasFaqs && (
              <section
                id="frequently-asked-questions"
                className="scroll-mt-24"
              >
                <h2 className="text-xl sm:text-2xl font-bold mb-2 flex items-center gap-2">
                  <HelpCircle className="size-5 text-primary" />
                  Frequently Asked Questions
                </h2>
                <p className="text-sm text-muted-foreground mb-4">
                  Find answers to the most common questions about {title.toLowerCase()}.
                </p>
                <Card className="overflow-hidden">
                  <CardContent className="p-0">
                    <div className="w-full divide-y divide-border">
                      {faqs!.map((faq, idx) => (
                        <details key={idx} className="group px-5 py-4">
                          <summary className="flex items-center justify-between cursor-pointer list-none text-left text-sm sm:text-base font-medium [&::-webkit-details-marker]:hidden">
                            {faq.question}
                            <span className="transition group-open:rotate-180">
                              <svg fill="none" height="24" shapeRendering="geometricPrecision" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" viewBox="0 0 24 24" width="24"><path d="M6 9l6 6 6-6"></path></svg>
                            </span>
                          </summary>
                          <p className="text-sm text-muted-foreground leading-relaxed mt-3">
                            {faq.answer}
                          </p>
                        </details>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </section>
            )}

            {/* ============================================================= */}
            {/* Sources & References — only when the page cites something       */}
            {/* ============================================================= */}
            {hasSources && (
              <section
                id="statutory-sources"
                className="scroll-mt-24 rounded-2xl border border-emerald-500/20 bg-emerald-500/5 p-5 sm:p-6"
              >
                <div className="flex items-center gap-2 mb-3">
                  <Shield className="size-5 text-emerald-600 shrink-0" />
                  <h2 className="text-base sm:text-lg font-bold text-foreground">
                    Sources &amp; References
                  </h2>
                </div>
                <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed mb-4">
                  The figures and rules behind this calculator come from the publications below. Each link goes to the
                  issuing agency, so you can check the current rate yourself.
                  {lastReviewed && reviewNotes ? <> Last review: {reviewNotes}</> : null}
                </p>
                <ol className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs list-none p-0 m-0">
                  {sources!.map((src) => (
                    <li key={src.url} className="p-3 rounded-xl bg-card border border-border/50 space-y-1">
                      <a
                        href={src.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-semibold text-foreground inline-flex items-start gap-1.5 hover:text-emerald-700 hover:underline"
                      >
                        <FileText className="size-3.5 text-emerald-600 shrink-0 mt-0.5" />
                        <span>
                          {src.label}
                          <ExternalLink className="size-3 inline ml-1 align-text-top text-muted-foreground" aria-hidden />
                        </span>
                      </a>
                      {(src.publisher || src.note) && (
                        <p className="text-muted-foreground">
                          {src.publisher}
                          {src.publisher && src.note ? ' — ' : ''}
                          {src.note}
                        </p>
                      )}
                    </li>
                  ))}
                </ol>
                <p className="text-[11px] sm:text-xs text-muted-foreground leading-relaxed mt-4">
                  Results are estimates for planning and double-checking, not tax, legal or payroll advice. How we choose
                  sources, how often rates are updated and how to report an error:{' '}
                  <Link href="/editorial-policy" className="text-emerald-600 hover:underline">
                    editorial policy
                  </Link>
                  .
                </p>
              </section>
            )}

            {/* ============================================================= */}
            {/* Related Tools section                                          */}
            {/* ============================================================= */}
            {hasRelatedTools && (
              <section
                id="related-calculators"
                className="scroll-mt-24"
              >
                <h2
                  className="text-xl sm:text-2xl font-bold mb-4"
                >
                  Related Calculators
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {relatedTools!.map((tool) => (
                    <div key={tool.slug}>
                      <Link
                        href={`/calculators/${tool.slug}`}
                        className="group block w-full text-left glass rounded-2xl p-5 border border-transparent hover:border-emerald-500/30 hover:shadow-lg hover:shadow-emerald-500/5 transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        <div className="flex items-start gap-3">
                          <div className="flex items-center justify-center size-10 rounded-xl bg-primary/10 text-primary shrink-0 group-hover:bg-primary/15 transition-colors">
                            <RelatedToolIcon
                              name={tool.icon}
                              className="size-5"
                            />
                          </div>
                          <div className="min-w-0 flex-1">
                            <h3 className="font-semibold text-sm sm:text-base group-hover:text-primary transition-colors truncate">
                              {tool.title}
                            </h3>
                            <p className="text-xs sm:text-sm text-muted-foreground mt-1 line-clamp-2">
                              {tool.description}
                            </p>
                          </div>
                          <ArrowRight className="size-4 text-muted-foreground/0 group-hover:text-primary shrink-0 mt-1 transition-all duration-200 -translate-x-1 group-hover:translate-x-0" />
                        </div>
                      </Link>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Feedback widget — "Was this helpful?" */}
            <section className="scroll-mt-24 mt-2">
              <div className="glass rounded-2xl p-5 sm:p-6 border border-border/60">
                <FeedbackWidget />
              </div>
            </section>
          </div>

          {/* ---------- Right sidebar: ads + TOC ---------- */}
          {/* ---------- Right sidebar: widgets + TOC ---------- */}
          <aside className="hidden lg:block w-72 shrink-0">
            <div className="sticky top-24 space-y-6">
              {/* Top slot: AdContent if provided, otherwise helpful Calculation Tip */}
              {adContent ? (
                adContent
              ) : (
                <div className="glass rounded-2xl p-5 border border-emerald-500/20 bg-emerald-500/5 space-y-3">
                  <div className="flex items-center gap-2 text-emerald-600 font-semibold text-sm">
                    <span className="flex h-6 w-6 rounded-full bg-emerald-500/20 items-center justify-center text-xs">💡</span>
                    Pro Tip
                  </div>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Results are estimates for planning and double-checking. For payroll you actually run, confirm rates against the current IRS Publication 15-T and your state agency before paying anyone.
                  </p>
                  <Link
                    href="/guides"
                    className="inline-flex items-center gap-1 text-xs font-medium text-emerald-600 hover:text-emerald-700 transition-colors"
                  >
                    Browse HR & Business Guides <ArrowRight className="h-3 w-3" />
                  </Link>
                </div>
              )}

              {/* Table of Contents */}
              {tableOfContents && tableOfContents.length > 0 && (
                <div className="glass rounded-2xl p-5">
                  <h3 className="text-sm font-semibold mb-3 flex items-center gap-2">
                    <BookOpen className="size-4 text-primary" />
                    Table of Contents
                  </h3>
                  <ul className="space-y-1">
                    {tableOfContents.map((item) => (
                      <li key={item.id}>
                        <a
                          href={`#${item.id}`}
                          className="block w-full text-left text-xs leading-relaxed py-1.5 px-2.5 rounded-lg border-l-2 transition-all duration-150 hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring border-l-transparent text-muted-foreground hover:text-foreground"
                        >
                          {item.label}
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Bottom slot: Trust & Methodology Card */}
              <div className="glass rounded-2xl p-5 border border-border/60 space-y-3">
                <div className="flex items-center gap-2 font-semibold text-sm text-foreground">
                  <Shield className="h-4 w-4 text-emerald-600" />
                  Trust & Accuracy
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  {hasSources
                    ? 'Where a rate or rule is set by law, this page links to the IRS, Department of Labor or state agency publication it comes from, so you can verify every number.'
                    : 'This calculator applies standard business formulas rather than a statute, so there is no regulatory source to cite. The formula and a worked example are shown above.'}
                </p>
                <div className="pt-2 border-t border-border/40 flex items-center justify-between text-xs text-muted-foreground">
                  <Link href="/editorial-policy" className="text-emerald-600 hover:underline">
                    Editorial Policy
                  </Link>
                  <span>•</span>
                  <Link href="/glossary" className="text-emerald-600 hover:underline">
                    Glossary
                  </Link>
                </div>
              </div>
            </div>
          </aside>
        </div>

        {/* ================================================================= */}
        {/* Mobile Ad / Slot (only rendered when real ad is provided)        */}
        {/* ================================================================= */}
        {adContent && (
          <div className="lg:hidden mt-8 max-w-7xl mx-auto px-4 sm:px-6">
            {adContent}
          </div>
        )}
      </div>
    </>
  );
}
