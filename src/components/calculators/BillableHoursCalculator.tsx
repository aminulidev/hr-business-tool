'use client';

/** Billable hours: time entries in billing increments, utilization, and a yearly target. The math is in src/lib/time/billable.ts. */

import { useMemo, useState } from 'react';
import { Gauge, ListPlus, Target } from 'lucide-react';
import CalcHistoryPanel from './CalcHistoryPanel';
import { Actions, Field, Headline, Kpi, ModeTabs, Note, Result, Th, int, pct, usd } from './suite-ui';
import { SelectField, hoursText, pos } from './premium-ui';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useCalcHistory } from '@/hooks/useCalcHistory';
import { useSearchParam } from '@/hooks/useSearchParam';
import { CLIO_2025, INCREMENTS, billEntries, billableTarget, computeUtilization, type Period } from '@/lib/time/billable';

type Mode = 'entries' | 'utilization' | 'target';
const MODES: { value: Mode; label: string; short: string }[] = [
  { value: 'entries', label: 'Time entries', short: 'Entries' },
  { value: 'utilization', label: 'Utilization rate', short: 'Utilization' },
  { value: 'target', label: 'Yearly target', short: 'Target' },
];
const ICONS = { entries: ListPlus, utilization: Gauge, target: Target };
const isMode = (m: string | null | undefined): m is Mode => MODES.some((x) => x.value === m);

const INCREMENT_OPTIONS = INCREMENTS.map((i) => ({ value: String(i), label: i === 1 ? 'Exact minutes' : `${i} minutes (${hoursText(i / 60)} hour)` }));
const PERIODS = [{ value: 'week', label: 'Week' }, { value: 'month', label: 'Month' }, { value: 'year', label: 'Year' }];
const toPeriod = (p: string): Period => (p === 'month' || p === 'year' ? p : 'week');

// totalHours, nonBillableHours, billingRate and period are the names of the older calculator, so saved entries still load
const DEFAULTS = {
  mode: 'entries', billingRate: '250',
  log: '4 email to client\n17 phone call\n1:10 draft agreement\n35 research\n8 review changes', increment: '6',
  totalHours: '40', nonBillableHours: '12', period: 'week', weeks: '48', collected: '100',
  target: '1800', vacation: '15', holidays: '10', utilization: '75',
};
const EXAMPLE: Partial<typeof DEFAULTS> = {
  billingRate: '180', log: '9 kickoff call\n2h 20m site audit\n22 status email\n1:35 report\n3 reply to question', increment: '15',
  totalHours: '45', nonBillableHours: '16', weeks: '46', collected: '92', target: '1500', vacation: '20', holidays: '10', utilization: '70',
};
type Inputs = typeof DEFAULTS;

export default function BillableHoursCalculator() {
  const [v, setV] = useState<Inputs>(DEFAULTS);
  const [picked, setPicked] = useState<Mode | null>(null);
  const urlMode = useSearchParam('mode');
  const mode: Mode = picked ?? (isMode(urlMode) ? urlMode : 'entries');
  const set = (key: keyof Inputs) => (value: string) => setV((prev) => ({ ...prev, [key]: value }));
  const { history, saveEntry, clearHistory, deleteEntry } = useCalcHistory<Partial<Inputs>>('billable-hours-calculator');

  const rate = pos(v.billingRate);
  const increment = INCREMENTS.find((i) => String(i) === v.increment) ?? 6;
  const bill = useMemo(() => billEntries(v.log, INCREMENTS.find((i) => String(i) === v.increment) ?? 6, pos(v.billingRate)), [v.log, v.increment, v.billingRate]);
  const period = toPeriod(v.period);
  const use = computeUtilization({ totalHours: pos(v.totalHours), nonBillableHours: pos(v.nonBillableHours), rate, period, weeks: pos(v.weeks), collectedPct: pos(v.collected) });
  const goal = billableTarget({ target: pos(v.target), vacationDays: pos(v.vacation), holidays: pos(v.holidays), utilizationPct: pos(v.utilization), rate });

  const ready = mode === 'entries' ? bill.billedHours > 0 : mode === 'utilization' ? pos(v.totalHours) > 0 : pos(v.target) > 0 && goal.days > 0;
  const summary = mode === 'entries'
    ? `${hoursText(bill.billedHours)} billable h · ${usd(bill.fee, 2)} at ${usd(rate, 2)}/hr`
    : mode === 'utilization'
      ? `${hoursText(use.billable)} of ${hoursText(pos(v.totalHours))} h · ${pct(use.utilization)} utilization`
      : `${int(pos(v.target))} h a year · ${goal.perDay.toFixed(1)} a day, ${goal.perWeek.toFixed(1)} a week`;

  return (
    <div className="w-full">
      <div className="p-4 sm:p-6 space-y-6">
        <ModeTabs modes={MODES} mode={mode} onChange={setPicked} label="What to calculate" icons={ICONS} />

        {mode === 'entries' && (
          <>
            <div className="space-y-1.5">
              <Label htmlFor="bh-log" className="text-xs text-muted-foreground">Time entries, one per line</Label>
              <Textarea id="bh-log" rows={6} value={v.log} onChange={(e) => set('log')(e.target.value)} className="font-mono text-sm" />
              <p className="text-xs text-muted-foreground">Start with the time: 12 (minutes), 1:10, 1h 10m or 1.2 (hours). Anything after it is a note.</p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <SelectField id="bh-increment" label="Round each entry up to" value={String(increment)} onChange={set('increment')} options={INCREMENT_OPTIONS} />
              <Field id="bh-rate" label="Hourly rate" prefix="$" value={v.billingRate} onChange={set('billingRate')} />
            </div>
          </>
        )}

        {mode === 'utilization' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <SelectField id="bh-period" label="Hours are for a" value={period} onChange={set('period')} options={PERIODS} />
            <Field id="bh-total" label="Hours worked" value={v.totalHours} onChange={set('totalHours')} suffix="hours" />
            <Field id="bh-nonbillable" label="Non-billable hours" value={v.nonBillableHours} onChange={set('nonBillableHours')} suffix="hours" help="Admin, meetings, training, sales" />
            <Field id="bh-rate" label="Hourly rate" prefix="$" value={v.billingRate} onChange={set('billingRate')} />
            <Field id="bh-collected" label="Share you invoice and collect" suffix="%" value={v.collected} onChange={set('collected')} help="100 if nothing is written off or left unpaid" />
            {period !== 'year' && <Field id="bh-weeks" label="Weeks worked a year" value={v.weeks} onChange={set('weeks')} suffix="weeks" help="52 less vacation and holidays" />}
          </div>
        )}

        {mode === 'target' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field id="bh-target" label="Billable hours required a year" value={v.target} onChange={set('target')} suffix="hours" />
            <Field id="bh-utilization" label="Share of your day that is billable" value={v.utilization} onChange={set('utilization')} suffix="%" />
            <Field id="bh-vacation" label="Vacation and sick days" value={v.vacation} onChange={set('vacation')} suffix="days" step="1" />
            <Field id="bh-holidays" label="Holidays" value={v.holidays} onChange={set('holidays')} suffix="days" step="1" />
            <Field id="bh-rate" label="Hourly rate" prefix="$" value={v.billingRate} onChange={set('billingRate')} />
          </div>
        )}

        <Actions onExample={() => setV((prev) => ({ ...prev, ...EXAMPLE }))} onSave={() => saveEntry({ ...v, mode }, summary)} disabled={!ready} />

        {ready && mode === 'entries' && (
          <Result>
            <Headline label="Billable hours" value={hoursText(bill.billedHours)}>
              {usd(bill.fee, 2)} at {usd(rate, 2)} an hour
            </Headline>
            <div className="grid grid-cols-3 gap-3">
              <Kpi label="Time worked" value={`${hoursText(bill.actualMinutes / 60)} h`} sub={`${hoursText(bill.actualMinutes)} minutes`} />
              <Kpi label="Added by rounding" value={`${hoursText(Math.max(0, bill.roundingHours))} h`} sub={usd(Math.max(0, bill.roundingHours) * rate, 2)} />
              <Kpi label="Total to bill" value={usd(bill.fee, 2)} color="text-emerald-600" />
            </div>
            <div className="overflow-x-auto rounded-xl border border-border/50 bg-background">
              <table className="w-full text-sm">
                <thead className="bg-muted/50 text-xs text-muted-foreground"><tr><Th>Entry</Th><Th right>Worked</Th><Th right>Billed</Th><Th right>Fee</Th></tr></thead>
                <tbody>
                  {bill.lines.map((l, i) => (
                    <tr key={i} className="border-t border-border/40">
                      <td className="px-3 py-2">{l.minutes === null ? l.text : l.note || `Entry ${i + 1}`}</td>
                      {l.minutes === null ? (
                        <td className="px-3 py-2 text-right text-red-600" colSpan={3}>No time at the start of the line</td>
                      ) : (
                        <>
                          <td className="px-3 py-2 text-right whitespace-nowrap">{hoursText(l.minutes)} min</td>
                          <td className="px-3 py-2 text-right whitespace-nowrap">{hoursText(l.billedHours)} h</td>
                          <td className="px-3 py-2 text-right">{usd(l.fee, 2)}</td>
                        </>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Note>{increment === 1 ? 'Entries are billed for the exact minutes.' : `Each entry is rounded up to the next ${increment} minutes by itself, which is how billing increments normally work.`} Your engagement letter or contract decides the increment.</Note>
          </Result>
        )}

        {ready && mode === 'utilization' && (
          <Result>
            <Headline label="Utilization rate" value={pct(use.utilization)}>
              {hoursText(use.billable)} billable hours of {hoursText(pos(v.totalHours))} worked
            </Headline>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <Kpi label={`Billable value a ${period}`} value={usd(use.value)} sub={`at ${usd(rate, 2)}/hr`} />
              <Kpi label={`Collected a ${period}`} value={usd(use.collected)} sub={pct(pos(v.collected), 0)} color="text-emerald-600" />
              <Kpi label="Earned per hour worked" value={usd(use.effectiveRate, 2)} sub="billable or not" />
              <Kpi label="Over the year" value={usd(use.yearCollected)} sub={`${int(use.yearHours)} billable hours`} />
            </div>
            <Note>
              One more billable hour a {period} adds {usd((rate * pos(v.collected)) / 100, 2)}. For comparison, the average lawyer in Clio&apos;s 2025 report spends {CLIO_2025.utilizationPct}% of an eight-hour day on billable work. {CLIO_2025.realizationPct}% of it is invoiced, and {CLIO_2025.collectionPct}% of the invoices are paid.
            </Note>
          </Result>
        )}

        {ready && mode === 'target' && (
          <Result>
            <Headline label="Billable hours a day" value={goal.perDay.toFixed(1)}>
              {goal.perWeek.toFixed(1)} a week over {int(goal.days)} working days
            </Headline>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <Kpi label="Per month" value={`${goal.perMonth.toFixed(0)} h`} sub="a twelfth of the year" />
              <Kpi label="Hours at work a day" value={goal.atWorkPerDay > 0 ? goal.atWorkPerDay.toFixed(1) : '—'} sub={`if ${pct(pos(v.utilization), 0)} is billable`} color={goal.atWorkPerDay > 10 ? 'text-red-600' : 'text-foreground'} />
              <Kpi label="Hours at work a week" value={goal.atWorkPerWeek > 0 ? goal.atWorkPerWeek.toFixed(1) : '—'} />
              <Kpi label="Value at your rate" value={usd(goal.value)} color="text-emerald-600" />
            </div>
            <Note>Working days are 260 weekdays less your days off. Every extra day off raises the daily number, so plan vacation into the target.</Note>
          </Result>
        )}

        <CalcHistoryPanel
          history={history}
          onRestore={(i) => { setV({ ...DEFAULTS, ...i }); setPicked(isMode(i.mode) ? i.mode : 'utilization'); }}
          onClear={clearHistory}
          onDelete={deleteEntry}
        />
      </div>
    </div>
  );
}
