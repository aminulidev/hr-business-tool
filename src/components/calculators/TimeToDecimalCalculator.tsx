'use client';

import { useMemo, useState } from 'react';
import { ArrowLeftRight, Clock, ListPlus } from 'lucide-react';
import CalcHistoryPanel from './CalcHistoryPanel';
import { Actions, Field, Headline, Kpi, ModeTabs, Note, Result, Th, num, usd } from './suite-ui';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useCalcHistory } from '@/hooks/useCalcHistory';
import { clockDuration, decimalHours, parseBatch, roundSeconds, toSeconds, type Rounding } from '@/lib/time/decimal-hours';

type Mode = 'to-decimal' | 'to-time' | 'batch';
const MODES: { value: Mode; label: string; short: string }[] = [
  { value: 'to-decimal', label: 'Time to decimal', short: 'To decimal' },
  { value: 'to-time', label: 'Decimal to time', short: 'To time' },
  { value: 'batch', label: 'Add up a list', short: 'List' },
];
const ICONS = { 'to-decimal': Clock, 'to-time': ArrowLeftRight, batch: ListPlus };
const ROUNDING: { value: Rounding; label: string }[] = [
  { value: 'none', label: 'No rounding' },
  { value: '5', label: 'Nearest 5 minutes' },
  { value: '6', label: 'Nearest 6 minutes (tenth of an hour)' },
  { value: '15', label: 'Nearest 15 minutes (quarter hour)' },
];

const DEFAULTS = { mode: 'to-decimal', hours: '7', minutes: '45', seconds: '0', decimal: '7.75', list: '7:45\n8:10\n8:30\n7:55\n8:00', rounding: 'none', rate: '' };
const EXAMPLE = { hours: '38', minutes: '20', seconds: '0', decimal: '38.33', list: '8:12\n7:48\n8h 30m\n7:53\n5:57', rounding: 'none', rate: '21.50' };
type Inputs = typeof DEFAULTS;

const isMode = (m: string): m is Mode => MODES.some((x) => x.value === m);
const toRounding = (r: string): Rounding => ROUNDING.find((x) => x.value === r)?.value ?? 'none';

export default function TimeToDecimalCalculator() {
  const [v, setV] = useState<Inputs>(DEFAULTS);
  const set = (key: keyof Inputs) => (value: string) => setV((prev) => ({ ...prev, [key]: value }));
  const { history, saveEntry, clearHistory, deleteEntry } = useCalcHistory<Partial<Inputs>>('time-to-decimal-calculator');

  const mode: Mode = isMode(v.mode) ? v.mode : 'to-decimal';
  const rounding = toRounding(v.rounding);
  const rate = num(v.rate);
  const batch = useMemo(() => parseBatch(v.list, toRounding(v.rounding)), [v.list, v.rounding]);

  const entered = mode === 'to-decimal' ? Math.max(0, toSeconds(num(v.hours), num(v.minutes), num(v.seconds))) : mode === 'to-time' ? Math.max(0, Math.round(num(v.decimal) * 3600)) : batch.totalSeconds;
  const total = mode === 'batch' ? entered : roundSeconds(entered, rounding);
  const decimal = decimalHours(total);
  const clock = clockDuration(total);
  const pay = rate * Number(decimal);
  const primary = mode === 'to-time' ? clock : decimal;

  return (
    <div className="w-full">
      <div className="p-4 sm:p-6 space-y-6">
        <ModeTabs modes={MODES} mode={mode} onChange={set('mode')} label="Conversion" icons={ICONS} />

        {mode === 'to-decimal' && (
          <div className="grid grid-cols-3 gap-4">
            <Field id="td-hours" label="Hours" value={v.hours} onChange={set('hours')} step="1" />
            <Field id="td-minutes" label="Minutes" value={v.minutes} onChange={set('minutes')} step="1" />
            <Field id="td-seconds" label="Seconds" value={v.seconds} onChange={set('seconds')} step="1" />
          </div>
        )}
        {mode === 'to-time' && <Field id="td-decimal" label="Decimal hours" value={v.decimal} onChange={set('decimal')} step="0.01" suffix="hours" />}
        {mode === 'batch' && (
          <div className="space-y-1.5">
            <Label htmlFor="td-list" className="text-xs text-muted-foreground">Times, one per line</Label>
            <Textarea id="td-list" rows={6} value={v.list} onChange={(e) => set('list')(e.target.value)} className="font-mono text-sm" />
            <p className="text-xs text-muted-foreground">Write them as 7:45, 7h 45m or 7.75. Lines are added up as durations, not clock-in times.</p>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label htmlFor="td-rounding" className="text-xs text-muted-foreground">Rounding{mode === 'batch' ? ' (each line)' : ''}</Label>
            <Select value={rounding} onValueChange={set('rounding')}>
              <SelectTrigger id="td-rounding" className="w-full text-sm"><SelectValue /></SelectTrigger>
              <SelectContent>{ROUNDING.map((r) => (<SelectItem key={r.value} value={r.value}>{r.label}</SelectItem>))}</SelectContent>
            </Select>
          </div>
          <Field id="td-rate" label="Hourly rate (optional)" prefix="$" value={v.rate} onChange={set('rate')} step="0.01" />
        </div>

        <Actions
          onExample={() => setV({ ...EXAMPLE, mode })}
          onSave={() => saveEntry({ ...v, mode }, `${clock} = ${decimal} hours${rate > 0 ? ` · ${usd(pay, 2)}` : ''}`)}
          disabled={total <= 0}
        />

        {total > 0 && (
          <Result>
            <Headline label={mode === 'to-time' ? 'Hours and minutes' : mode === 'batch' ? 'Total decimal hours' : 'Decimal hours'} value={primary}>
              {mode === 'to-time' ? `${v.decimal} hours` : clock} = {mode === 'to-time' ? clock : `${decimal} hours`}
              {rounding !== 'none' && ` after rounding to the nearest ${rounding} minutes`}
            </Headline>
            <div className={`grid gap-3 ${rate > 0 ? 'grid-cols-2 sm:grid-cols-4' : 'grid-cols-3'}`}>
              <Kpi label="Hours : minutes" value={clock} />
              <Kpi label="Decimal hours" value={decimal} sub={`${decimalHours(total, 4)} to four places`} />
              <Kpi label="Total minutes" value={(total / 60).toLocaleString('en-US', { maximumFractionDigits: 2 })} />
              {rate > 0 && <Kpi label="Gross pay" value={usd(pay, 2)} sub={`${decimal} × ${usd(rate, 2)}`} color="text-emerald-600" />}
            </div>

            {mode === 'batch' && (
              <div className="overflow-x-auto rounded-xl border border-border/50 bg-background">
                <table className="w-full text-sm">
                  <thead className="bg-muted/50 text-xs text-muted-foreground"><tr><Th>Entry</Th><Th right>Hours : minutes</Th><Th right>Decimal</Th></tr></thead>
                  <tbody>
                    {batch.lines.map((l, i) => (
                      <tr key={i} className="border-t border-border/40">
                        <td className="px-3 py-2 font-mono">{l.text}</td>
                        {l.seconds === null ? (
                          <td className="px-3 py-2 text-right text-red-600" colSpan={2}>Not read as a time</td>
                        ) : (
                          <><td className="px-3 py-2 text-right">{clockDuration(l.seconds)}</td><td className="px-3 py-2 text-right">{decimalHours(l.seconds)}</td></>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <Note>
              {mode === 'batch'
                ? 'The total is converted once from the exact sum, so it can differ by 0.01 from adding the rounded decimals in the table.'
                : 'Minutes ÷ 60 = the decimal part of the hour. Payroll systems use two decimal places.'}
            </Note>
          </Result>
        )}

        <CalcHistoryPanel history={history} onRestore={(i) => setV({ ...DEFAULTS, ...i, mode: isMode(i.mode ?? '') ? i.mode! : 'to-decimal' })} onClear={clearHistory} onDelete={deleteEntry} />
      </div>
    </div>
  );
}
