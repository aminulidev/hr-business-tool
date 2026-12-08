'use client';

/** Workers' comp premium estimate. The math and the state index are in src/lib/payroll/workers-comp.ts. */

import { useMemo, useState } from 'react';
import { Plus, X } from 'lucide-react';
import CalcHistoryPanel from './CalcHistoryPanel';
import { Actions, Field, Headline, Kpi, Note, Result, Th, num, pct, usd } from './suite-ui';
import { SelectField, pos } from './premium-ui';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useCalcHistory } from '@/hooks/useCalcHistory';
import { WC_INDEX_YEAR, WC_MEDIAN_INDEX, WC_STATE_FUND_ONLY, WC_STATE_INDEX, computeWorkersComp } from '@/lib/payroll/workers-comp';

interface ClassRow { name: string; payroll: string; rate: string }
interface Inputs { classes: ClassRow[]; mod: string; adjustment: string; fees: string; overtimePay: string; employees: string; state: string }
/** What the older calculator saved */
interface OldInputs { annualPayroll?: string; ratePerHundred?: string; emr?: string }

const MAX_CLASSES = 6;
const DEFAULTS: Inputs = {
  classes: [{ name: 'All staff', payroll: '500000', rate: WC_MEDIAN_INDEX.toFixed(2) }],
  mod: '1.00', adjustment: '0', fees: '0', overtimePay: '0', employees: '10', state: '',
};
const EXAMPLE: Inputs = {
  classes: [{ name: 'Office', payroll: '180000', rate: '0.20' }, { name: 'Field crew', payroll: '620000', rate: '6.50' }],
  mod: '1.15', adjustment: '-5', fees: '250', overtimePay: '45000', employees: '14', state: '',
};
const NO_STATE = 'none';
const STATE_OPTIONS = [{ value: NO_STATE, label: 'Choose a state' }, ...WC_STATE_INDEX.map((s) => ({ value: s.state, label: s.state })).sort((a, b) => a.label.localeCompare(b.label))];

export default function WorkersCompCalculator() {
  const [v, setV] = useState<Inputs>(DEFAULTS);
  const set = (key: Exclude<keyof Inputs, 'classes'>) => (value: string) => setV((prev) => ({ ...prev, [key]: value }));
  const setRow = (i: number, key: keyof ClassRow) => (value: string) => setV((prev) => ({ ...prev, classes: prev.classes.map((c, n) => (n === i ? { ...c, [key]: value } : c)) }));
  const { history, saveEntry, clearHistory, deleteEntry } = useCalcHistory<Partial<Inputs> & OldInputs>('workers-comp-calculator');

  const r = useMemo(
    () => computeWorkersComp({
      classes: v.classes.map((c) => ({ payroll: pos(c.payroll), rate: pos(c.rate) })),
      mod: pos(v.mod) || 1,
      adjustmentPct: num(v.adjustment),
      fees: pos(v.fees),
      overtimePay: pos(v.overtimePay),
      employees: pos(v.employees),
    }),
    [v],
  );
  const ready = r.manualPremium > 0;
  const rank = WC_STATE_INDEX.findIndex((s) => s.state === v.state);
  const state = rank >= 0 ? WC_STATE_INDEX[rank] : null;

  const restore = ({ annualPayroll, ratePerHundred, emr, ...i }: Partial<Inputs> & OldInputs) =>
    setV({
      ...DEFAULTS,
      ...i,
      classes: Array.isArray(i.classes) && i.classes.length > 0 ? i.classes : [{ name: 'All staff', payroll: annualPayroll ?? '', rate: ratePerHundred ?? '' }],
      mod: i.mod ?? emr ?? DEFAULTS.mod,
      employees: i.employees ?? '',
    });

  return (
    <div className="w-full">
      <div className="p-4 sm:p-6 space-y-6">
        <div className="space-y-3">
          <p className="text-sm font-medium">Payroll by job class</p>
          {v.classes.map((c, i) => (
            <div key={i} className="grid grid-cols-2 sm:grid-cols-[1.2fr_1fr_1fr_auto] gap-3 items-end">
              <div className="space-y-1.5 col-span-2 sm:col-span-1">
                <Label htmlFor={`wc-name-${i}`} className="text-xs text-muted-foreground">Job class or code</Label>
                <Input id={`wc-name-${i}`} value={c.name} onChange={(e) => setRow(i, 'name')(e.target.value)} className="text-sm" />
              </div>
              <Field id={`wc-payroll-${i}`} label="Annual payroll" prefix="$" value={c.payroll} onChange={setRow(i, 'payroll')} />
              <Field id={`wc-rate-${i}`} label="Rate per $100" prefix="$" value={c.rate} onChange={setRow(i, 'rate')} step="0.01" />
              {v.classes.length > 1 && (
                <Button type="button" variant="ghost" size="icon" aria-label={`Remove ${c.name || `class ${i + 1}`}`} onClick={() => setV((prev) => ({ ...prev, classes: prev.classes.filter((_, n) => n !== i) }))}><X className="h-4 w-4" /></Button>
              )}
            </div>
          ))}
          <p className="text-xs text-muted-foreground">
            Take the rates from your quote or the information page of your policy. The starting rate of ${WC_MEDIAN_INDEX.toFixed(2)} is only the middle state in a {WC_INDEX_YEAR} comparison of 50 job classes.
          </p>
          {v.classes.length < MAX_CLASSES && (
            <Button type="button" variant="outline" size="sm" onClick={() => setV((prev) => ({ ...prev, classes: [...prev.classes, { name: '', payroll: '', rate: '' }] }))}><Plus className="h-4 w-4 mr-1" /> Add a job class</Button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field id="wc-mod" label="Experience mod" value={v.mod} onChange={set('mod')} step="0.01" help="1.00 if you have none; small and new businesses often do not" />
          <Field id="wc-employees" label="Employees" value={v.employees} onChange={set('employees')} step="1" help="For the cost per person" />
          <Field id="wc-overtime" label="Overtime pay in that payroll" prefix="$" value={v.overtimePay} onChange={set('overtimePay')} help="Paid at time and a half; the extra half is left out" />
          <Field id="wc-adjust" label="Insurer credit (−) or debit (+)" suffix="%" value={v.adjustment} onChange={set('adjustment')} min="-100" />
          <Field id="wc-fees" label="Fees and assessments" prefix="$" value={v.fees} onChange={set('fees')} />
          <SelectField id="wc-state" label="Compare with a state" value={v.state || NO_STATE} onChange={(s) => set('state')(s === NO_STATE ? '' : s)} options={STATE_OPTIONS} />
        </div>
        {state && (
          <div className="flex flex-col sm:flex-row sm:items-center gap-3 rounded-xl border border-border/50 bg-muted/30 p-4 text-sm">
            <p className="flex-1">
              {state.state} ranks {rank + 1} of 51 with an index rate of ${state.index.toFixed(2)} per $100, {Math.round((state.index / WC_MEDIAN_INDEX) * 100)}% of the middle state.
              {WC_STATE_FUND_ONLY.includes(state.state) && ' Coverage there comes from the state fund, not from private insurers.'}
              {state.state === 'Texas' && ' Most private employers in Texas may go without coverage.'}
            </p>
            <Button type="button" variant="outline" size="sm" onClick={() => setRow(0, 'rate')(state.index.toFixed(2))}>Use ${state.index.toFixed(2)}</Button>
          </div>
        )}

        <Actions
          onExample={() => setV(EXAMPLE)}
          onSave={() => saveEntry(v, `${usd(r.total)} a year on ${usd(r.payroll)} of payroll · mod ${(pos(v.mod) || 1).toFixed(2)}`)}
          disabled={!ready}
        />

        {ready && (
          <Result>
            <Headline label="Estimated annual premium" value={usd(r.total)}>
              {usd(r.perMonth)} a month, {pct(r.pctOfPayroll, 2)} of payroll
            </Headline>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <Kpi label="Before the mod" value={usd(r.manualPremium)} sub="manual premium" />
              <Kpi label="Effect of the mod" value={`${r.modEffect > 0 ? '+' : ''}${usd(r.modEffect)}`} color={r.modEffect > 0 ? 'text-red-600' : 'text-emerald-600'} />
              <Kpi label="Per employee" value={usd(r.perEmployee)} sub="a year" />
              <Kpi label="Per hour worked" value={usd(r.perHour, 2)} sub="2,080 hours each" />
            </div>
            <div className="overflow-x-auto rounded-xl border border-border/50 bg-background">
              <table className="w-full text-sm">
                <thead className="bg-muted/50 text-xs text-muted-foreground"><tr><Th>Job class</Th><Th right>Payroll</Th><Th right>Rate per $100</Th><Th right>Premium</Th></tr></thead>
                <tbody>
                  {r.lines.map((l, i) => l.payroll > 0 && (
                    <tr key={i} className="border-t border-border/40">
                      <td className="px-3 py-2">{v.classes[i]?.name || `Class ${i + 1}`}</td>
                      <td className="px-3 py-2 text-right">{usd(l.payroll)}</td>
                      <td className="px-3 py-2 text-right">{usd(l.rate, 2)}</td>
                      <td className="px-3 py-2 text-right">{usd(l.premium)}</td>
                    </tr>
                  ))}
                  {r.modEffect !== 0 && <tr className="border-t border-border/40"><td className="px-3 py-2" colSpan={3}>Experience mod of {pos(v.mod).toFixed(2)}</td><td className="px-3 py-2 text-right">{usd(r.modEffect)}</td></tr>}
                  {r.adjustment !== 0 && <tr className="border-t border-border/40"><td className="px-3 py-2" colSpan={3}>Insurer {r.adjustment < 0 ? 'credit' : 'debit'} of {Math.abs(num(v.adjustment))}%</td><td className="px-3 py-2 text-right">{usd(r.adjustment)}</td></tr>}
                  {pos(v.fees) > 0 && <tr className="border-t border-border/40"><td className="px-3 py-2" colSpan={3}>Fees and assessments</td><td className="px-3 py-2 text-right">{usd(pos(v.fees))}</td></tr>}
                  <tr className="border-t border-border font-semibold"><td className="px-3 py-2" colSpan={3}>Estimated annual premium</td><td className="px-3 py-2 text-right">{usd(r.total)}</td></tr>
                </tbody>
              </table>
            </div>
            <Note>
              {r.excluded > 0 && `${usd(r.excluded)} of overtime premium was left out of the payroll, shared across the classes. `}
              An estimate, not a quote. Insurers may also apply a minimum premium or a size discount, and they adjust the premium after the year-end payroll audit.
            </Note>
          </Result>
        )}

        <CalcHistoryPanel history={history} onRestore={restore} onClear={clearHistory} onDelete={deleteEntry} />
      </div>
    </div>
  );
}
