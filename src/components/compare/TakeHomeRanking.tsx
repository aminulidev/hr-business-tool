'use client';

import { useMemo, useRef, useState, type KeyboardEvent } from 'react';
import Link from 'next/link';
import { Check, Link2 } from 'lucide-react';
import { Field, num, pct, usd } from '@/components/calculators/suite-ui';
import { Label } from '@/components/ui/label';
import { useInitialQuery } from '@/hooks/useSearchParam';
import { track } from '@/lib/analytics';
import { copyText } from '@/lib/copy-text';
import { hasPaycheckPage, statePaycheckPath, type StateTaxCode } from '@/lib/payroll/state-tax';
import { annualFromHourly, perWeek, RANKING_STATUSES, rankTakeHome, type RankingStatus, type TakeHomeRow } from '@/lib/payroll/take-home-ranking';

type PayUnit = 'hour' | 'year';
/** Order and color by take-home pay, or by what it buys at average U.S. prices */
type View = 'net' | 'real';

interface Defaults {
  pay: string;
  per: PayUnit;
  status: RankingStatus;
  view: View;
}

const MAX_ANNUAL = 10_000_000;

// One square per state, roughly where it lies: [column, row]
const TILES: Record<StateTaxCode, [number, number]> = {
  AK: [0, 0], ME: [10, 0],
  VT: [9, 1], NH: [10, 1],
  WA: [0, 2], ID: [1, 2], MT: [2, 2], ND: [3, 2], MN: [4, 2], WI: [5, 2], MI: [6, 2], NY: [8, 2], MA: [9, 2], RI: [10, 2],
  OR: [0, 3], NV: [1, 3], WY: [2, 3], SD: [3, 3], IA: [4, 3], IL: [5, 3], IN: [6, 3], OH: [7, 3], PA: [8, 3], NJ: [9, 3], CT: [10, 3],
  CA: [0, 4], UT: [1, 4], CO: [2, 4], NE: [3, 4], MO: [4, 4], KY: [5, 4], WV: [6, 4], VA: [7, 4], MD: [8, 4], DE: [9, 4], DC: [10, 4],
  AZ: [1, 5], NM: [2, 5], KS: [3, 5], AR: [4, 5], TN: [5, 5], NC: [6, 5], SC: [7, 5],
  OK: [3, 6], LA: [4, 6], MS: [5, 6], AL: [6, 6], GA: [7, 6],
  HI: [0, 7], TX: [3, 7], FL: [8, 7],
};

// One hue, light to dark in the light theme and dark to light in the dark one; each step is paired with
// the ink that stays readable on it
const STEPS = [
  'bg-[#62bd97] text-[#04140e] dark:bg-[#0f6a4b] dark:text-white',
  'bg-[#3aa47b] text-[#04140e] dark:bg-[#19845e] dark:text-white',
  'bg-[#16845c] text-white dark:bg-[#3aa97f] dark:text-[#04140e]',
  'bg-[#0a6a49] text-white dark:bg-[#6cc7a3] dark:text-[#04140e]',
  'bg-[#064a33] text-white dark:bg-[#a9e2ca] dark:text-[#04140e]',
];

const KEY_MOVES: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };

/** The nearest tile in the direction of an arrow key */
function neighbor(from: StateTaxCode, [dx, dy]: [number, number], codes: StateTaxCode[]): StateTaxCode | null {
  const [x, y] = TILES[from];
  let best: StateTaxCode | null = null;
  let bestDistance = Infinity;
  for (const code of codes) {
    const [cx, cy] = TILES[code];
    const along = (cx - x) * dx + (cy - y) * dy;
    if (along <= 0) continue;
    const aside = Math.abs((cx - x) * dy) + Math.abs((cy - y) * dx);
    const distance = along + aside * 3;
    if (distance < bestDistance) [best, bestDistance] = [code, distance];
  }
  return best;
}

function Choice<T extends string>({ label, value, options, onChange, className = '' }: { label: string; value: T; options: { value: T; label: string }[]; onChange: (v: T) => void; className?: string }) {
  return (
    <div className={`space-y-1.5 ${className}`}>
      <p className="text-xs font-medium text-muted-foreground">{label}</p>
      <div role="group" aria-label={label} className="flex flex-wrap gap-1 rounded-xl border border-border/60 bg-muted/40 p-1">
        {options.map((o) => (
          <button
            key={o.value}
            type="button"
            aria-pressed={value === o.value}
            onClick={() => onChange(o.value)}
            className={`flex-1 whitespace-nowrap rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${value === o.value ? 'bg-background text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'}`}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}

function Readout({ row, count }: { row: TakeHomeRow | undefined; count: number }) {
  if (!row) return <p className="text-sm text-muted-foreground">Point at a state on the map or choose one here to see its figures.</p>;
  const items: [string, string][] = [
    ['Take-home pay', `${usd(row.net)} a year, ${usd(perWeek(row.net))} a week`],
    ['Rank', `${row.rank} of ${count}`],
    ['State takes', usd(row.stateTax)],
    ['At average U.S. prices', `worth ${usd(row.realNet)}, rank ${row.realRank}`],
  ];
  return (
    <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
      {items.map(([k, v]) => (
        <div key={k} className="contents">
          <dt className="text-muted-foreground">{k}</dt>
          <dd className="font-medium text-foreground tabular-nums">{v}</dd>
        </div>
      ))}
    </dl>
  );
}

function RankingForm({ defaults }: { defaults: Defaults }) {
  const [pay, setPay] = useState(defaults.pay);
  const [per, setPer] = useState<PayUnit>(defaults.per);
  const [status, setStatus] = useState<RankingStatus>(defaults.status);
  const [view, setView] = useState<View>(defaults.view);
  const [picked, setPicked] = useState<StateTaxCode | ''>('');
  const [hovered, setHovered] = useState<StateTaxCode | null>(null);
  const [copied, setCopied] = useState(false);
  const tiles = useRef<Partial<Record<StateTaxCode, HTMLButtonElement | null>>>({});

  const amount = num(pay);
  const gross = per === 'hour' ? annualFromHourly(amount) : amount;
  const valid = gross > 0 && gross <= MAX_ANNUAL;

  const { ranking, sorted, classOf, bounds } = useMemo(() => {
    const ranking = rankTakeHome(valid ? gross : 0, status);
    const value = (r: TakeHomeRow) => (view === 'net' ? r.net : r.realNet);
    const sorted = [...ranking.rows].sort((a, b) => value(b) - value(a) || a.name.localeCompare(b.name));
    // Five classes of equal width between the lowest and the highest amount
    const low = value(sorted[sorted.length - 1]);
    const width = (value(sorted[0]) - low) / STEPS.length;
    const classOf = (r: TakeHomeRow) => (width > 0 ? Math.min(STEPS.length - 1, Math.floor((value(r) - low) / width)) : STEPS.length - 1);
    const bounds = STEPS.map((_, i) => [low + i * width, low + (i + 1) * width] as const);
    return { ranking, sorted, classOf, bounds };
  }, [gross, valid, status, view]);

  const codes = sorted.map((r) => r.code);
  const active = sorted.find((r) => r.code === (hovered ?? picked));
  const focusable: StateTaxCode = picked || 'WA';
  const payLabel = per === 'hour' ? `${usd(amount, amount % 1 ? 2 : 0)} an hour` : `${usd(amount)} a year`;

  const onTileKey = (e: KeyboardEvent, code: StateTaxCode) => {
    const move = KEY_MOVES[e.key];
    if (!move) return;
    e.preventDefault();
    const next = neighbor(code, move, codes);
    if (next) {
      setPicked(next);
      tiles.current[next]?.focus();
    }
  };

  const copyLink = async () => {
    const q = new URLSearchParams({ pay, per, status, view });
    const ok = await copyText(`${window.location.origin}${window.location.pathname}?${q}`);
    setCopied(ok);
    if (ok) track('share', { method: 'take-home-ranking' });
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-[minmax(9rem,1fr)_auto_auto_auto] lg:items-end">
        <Field id="th-pay" label="Pay before tax" prefix="$" value={pay} onChange={setPay} />
        <Choice label="Per" value={per} options={[{ value: 'hour', label: 'Hour' }, { value: 'year', label: 'Year' }]} onChange={(next) => {
          if (next === per) return;
          // keep the same yearly pay when the unit changes
          if (amount > 0) setPay(String(next === 'year' ? Math.round(annualFromHourly(amount)) : Math.round((amount / annualFromHourly(1)) * 100) / 100));
          setPer(next);
        }} />
        <Choice className="col-span-2 sm:col-span-1" label="Filing status" value={status} options={RANKING_STATUSES} onChange={setStatus} />
        <Choice className="col-span-2 sm:col-span-1" label="Rank by" value={view} options={[{ value: 'net', label: 'Dollars' }, { value: 'real', label: 'What it buys' }]} onChange={(v) => { setView(v); track('mode_change', { mode: `take-home-${v}` }); }} />
      </div>

      {!valid ? (
        <p role="status" className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-foreground">
          Enter your pay before tax, up to {usd(MAX_ANNUAL)} a year.
        </p>
      ) : (
        <div data-ranking className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
            <figure className="space-y-3">
              <figcaption className="text-sm font-semibold text-foreground">
                {view === 'net' ? 'Take-home pay a year' : 'Take-home pay a year at average U.S. prices'} on {payLabel}
              </figcaption>
              <div role="group" aria-label="Map of states. Use the arrow keys to move between states." className="grid grid-cols-11 gap-0.5" onMouseLeave={() => setHovered(null)}>
                {sorted.map((r) => (
                  <button
                    key={r.code}
                    ref={(el) => { tiles.current[r.code] = el; }}
                    type="button"
                    tabIndex={r.code === focusable ? 0 : -1}
                    aria-label={`${r.name}: ${usd(view === 'net' ? r.net : r.realNet)}, rank ${view === 'net' ? r.rank : r.realRank}`}
                    aria-pressed={picked === r.code}
                    style={{ gridColumn: TILES[r.code][0] + 1, gridRow: TILES[r.code][1] + 1 }}
                    onMouseEnter={() => setHovered(r.code)}
                    onFocus={() => setHovered(null)}
                    onClick={() => { setPicked(r.code); setHovered(null); }}
                    onKeyDown={(e) => onTileKey(e, r.code)}
                    className={`flex aspect-square items-center justify-center rounded-[4px] text-[11px] font-semibold sm:text-xs ${STEPS[classOf(r)]} ${active?.code === r.code ? 'ring-2 ring-foreground ring-offset-1 ring-offset-background' : ''}`}
                  >
                    {r.code}
                  </button>
                ))}
                <span title="District of Columbia: not ranked" style={{ gridColumn: TILES.DC[0] + 1, gridRow: TILES.DC[1] + 1 }} className="flex aspect-square items-center justify-center rounded-[4px] border border-dashed border-border text-[11px] text-muted-foreground sm:text-xs">
                  DC
                </span>
              </div>
              <ul aria-label="Colors" className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                {bounds.map(([from, to], i) => (
                  <li key={i} className="inline-flex items-center gap-1.5 tabular-nums">
                    <span aria-hidden className={`inline-block h-3 w-3 rounded-[3px] ${STEPS[i]}`} />
                    {usd(from)} to {usd(to)}
                  </li>
                ))}
              </ul>
            </figure>

            <div className="space-y-4">
              <div className="rounded-2xl border border-border/60 bg-background p-4 space-y-3 lg:min-h-[12.5rem]">
                <div className="space-y-1.5">
                  <Label htmlFor="th-state" className="text-xs text-muted-foreground">State</Label>
                  <select
                    id="th-state"
                    value={active?.code ?? ''}
                    onChange={(e) => { setPicked(e.target.value as StateTaxCode | ''); setHovered(null); }}
                    className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                  >
                    <option value="">Choose a state</option>
                    {[...sorted].sort((a, b) => a.name.localeCompare(b.name)).map((r) => (
                      <option key={r.code} value={r.code}>{r.name}</option>
                    ))}
                  </select>
                </div>
                <Readout row={active} count={sorted.length} />
              </div>
              <div className="rounded-2xl border border-border/60 bg-background p-4 text-sm text-muted-foreground space-y-1">
                <p>The same in every state on {payLabel}:</p>
                <p className="tabular-nums"><span className="font-medium text-foreground">{usd(ranking.federalTax)}</span> federal income tax</p>
                <p className="tabular-nums"><span className="font-medium text-foreground">{usd(ranking.fica)}</span> Social Security and Medicare</p>
              </div>
              <button type="button" onClick={copyLink} className="inline-flex items-center gap-2 rounded-xl border border-border px-3 py-2 text-sm font-medium hover:bg-muted">
                {copied ? <Check className="h-4 w-4 text-emerald-600" /> : <Link2 className="h-4 w-4" />}
                {copied ? 'Link copied' : 'Copy link to this ranking'}
              </button>
            </div>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-border/60">
            <table className="w-full text-left border-collapse text-sm tabular-nums">
              <caption className="sr-only">
                All states ranked by {view === 'net' ? 'take-home pay' : 'take-home pay at average U.S. prices'} on {payLabel}
              </caption>
              <thead>
                <tr className="border-b border-border bg-muted/50 text-xs font-semibold text-muted-foreground">
                  <th scope="col" className="py-3 pl-3 pr-1 sm:pl-4">Rank</th>
                  <th scope="col" className="py-3 px-2">State</th>
                  <th scope="col" className="py-3 px-2 text-right">Take-home a year</th>
                  <th scope="col" className="hidden py-3 px-2 text-right sm:table-cell">A week</th>
                  <th scope="col" className={`py-3 px-2 text-right ${view === 'real' ? 'hidden sm:table-cell' : ''}`}>State takes</th>
                  <th scope="col" className="hidden py-3 px-2 text-right md:table-cell">All taxes</th>
                  <th scope="col" className="py-3 pl-2 pr-3 text-right sm:pr-4">At average prices</th>
                </tr>
              </thead>
              <tbody>
                {sorted.map((r) => (
                  <tr key={r.code} className={`border-b border-border/40 last:border-0 ${active?.code === r.code ? 'bg-emerald-500/10' : ''}`}>
                    <td className="py-2 pl-3 pr-1 text-muted-foreground sm:pl-4">{view === 'net' ? r.rank : r.realRank}</td>
                    <th scope="row" className="py-2 px-2 font-medium text-foreground">
                      {hasPaycheckPage(r.code) ? (
                        <Link href={statePaycheckPath(r.code)} prefetch={false} className="underline decoration-border underline-offset-2 hover:text-emerald-700 dark:hover:text-emerald-300">{r.name}</Link>
                      ) : r.name}
                    </th>
                    <td className={`py-2 px-2 text-right ${view === 'net' ? 'font-semibold text-foreground' : ''}`}>{usd(r.net)}</td>
                    <td className="hidden py-2 px-2 text-right sm:table-cell">{usd(perWeek(r.net))}</td>
                    <td className={`py-2 px-2 text-right ${view === 'real' ? 'hidden sm:table-cell' : ''}`}>{usd(r.stateTax)}</td>
                    <td className="hidden py-2 px-2 text-right md:table-cell">{pct(r.effectiveRate * 100)}</td>
                    <td className={`py-2 pl-2 pr-3 text-right sm:pr-4 ${view === 'real' ? 'font-semibold text-foreground' : ''}`}>{usd(r.realNet)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-xs text-muted-foreground">
            States with the same amount share a rank. &quot;State takes&quot; is state income tax plus what employees pay into state programs, and the average county tax in Maryland. Linked states have their own paycheck calculator.
          </p>
        </div>
      )}
    </div>
  );
}

const pick = <T extends string>(value: string | null | undefined, allowed: readonly T[], fallback: T): T => (allowed.includes(value as T) ? (value as T) : fallback);

/** The server renders the default wage, so all 50 rows are in the HTML; a shared link mounts the form again with its values */
export default function TakeHomeRanking({ defaultWage }: { defaultWage: number }) {
  const query = useInitialQuery();
  const pay = query?.get('pay');
  const defaults: Defaults = {
    pay: pay && num(pay) > 0 ? String(num(pay)) : String(defaultWage),
    per: pick(query?.get('per'), ['hour', 'year'] as const, 'hour'),
    status: pick(query?.get('status'), ['single', 'mfj'] as const, 'single'),
    view: pick(query?.get('view'), ['net', 'real'] as const, 'net'),
  };
  return <RankingForm key={JSON.stringify(defaults)} defaults={defaults} />;
}
