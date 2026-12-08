'use client';

/**
 * Night shift differential for a private employer, and night pay for federal
 * employees. The math and the federal rules are in src/lib/payroll/shift-premium.ts.
 */

import { useMemo, useState } from 'react';
import { Building2, Landmark } from 'lucide-react';
import CalcHistoryPanel from './CalcHistoryPanel';
import { Actions, Field, Headline, Kpi, ModeTabs, Note, Result, usd } from './suite-ui';
import { OVERTIME_NOTE, OvertimeCheck, PremiumField, SelectField, WeekTable, hoursText, pos, premiumText, toKind } from './premium-ui';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useCalcHistory } from '@/hooks/useCalcHistory';
import { useSearchParam } from '@/hooks/useSearchParam';
import { GS_NIGHT_PCT, gsNightHours, parseClock, premiumPerHour, premiumWeek, shiftMinutes, wageGradeShift } from '@/lib/payroll/shift-premium';

type Mode = 'employer' | 'federal';
const MODES: { value: Mode; label: string; short: string }[] = [
  { value: 'employer', label: 'Private employer', short: 'Employer' },
  { value: 'federal', label: 'Federal employee', short: 'Federal' },
];
const ICONS = { employer: Building2, federal: Landmark };
const SYSTEMS = [
  { value: 'gs', label: 'General Schedule (GS)' },
  { value: 'wg', label: 'Wage grade (WG, WL, WS)' },
];

// The first five names are those of the older calculator, so saved entries still load
const DEFAULTS = {
  baseRate: '32', diffType: 'hourly', differential: '4.50', nightHours: '36', regularHours: '0', overtime: 'yes',
  mode: 'employer', system: 'gs', start: '19:00', end: '07:00', meal: '0', shifts: '6',
};
const EXAMPLE: Partial<typeof DEFAULTS> = { baseRate: '24', diffType: 'percent', differential: '15', nightHours: '40', regularHours: '8', start: '15:30', end: '00:00', meal: '30', shifts: '10' };
type Inputs = typeof DEFAULTS;

function federal(v: Inputs) {
  const [start, end] = [parseClock(v.start), parseClock(v.end)];
  if (start === null || end === null) return null;
  const meal = pos(v.meal);
  const paidHours = Math.max(0, shiftMinutes(start, end) - meal) / 60;
  const wageShift = wageGradeShift(start, end);
  const wage = v.system === 'wg';
  const pct = wage ? (wageShift?.pct ?? 0) : GS_NIGHT_PCT;
  const eligible = wage ? (wageShift ? paidHours : 0) : gsNightHours(start, end, meal);
  const perShift = premiumPerHour(pos(v.baseRate), pct, 'percent') * eligible;
  return { pct, eligible, paidHours, perShift, perPeriod: perShift * pos(v.shifts), wageShift };
}

export default function NightShiftDifferentialCalculator() {
  const [v, setV] = useState<Inputs>(DEFAULTS);
  const [picked, setPicked] = useState<Mode | null>(null);
  const urlMode = useSearchParam('mode');
  const mode: Mode = picked ?? (urlMode === 'federal' ? 'federal' : 'employer');
  const set = (key: keyof Inputs) => (value: string) => setV((prev) => ({ ...prev, [key]: value }));
  const { history, saveEntry, clearHistory, deleteEntry } = useCalcHistory<Partial<Inputs>>('night-shift-differential-calculator');

  const base = pos(v.baseRate);
  const kind = toKind(v.diffType);
  const add = premiumPerHour(base, pos(v.differential), kind);
  const week = useMemo(
    () => premiumWeek({
      baseRate: pos(v.baseRate),
      rows: [{ hours: pos(v.nightHours), premium: pos(v.differential), kind: toKind(v.diffType) }, { hours: pos(v.regularHours), premium: 0, kind: 'hourly' }],
      overtime: v.overtime !== 'no',
    }),
    [v],
  );
  const fed = useMemo(() => federal(v), [v]);
  const shifts = pos(v.shifts);
  const ready = base > 0 && (mode === 'employer' ? week.totalHours > 0 : fed !== null && shifts > 0);

  const save = () => saveEntry(
    { ...v, mode },
    mode === 'employer'
      ? `${usd(week.total, 2)} for the week · ${hoursText(pos(v.nightHours))} night h at ${usd(base, 2)} + ${premiumText(pos(v.differential), kind)}`
      : `${usd(fed?.perPeriod, 2)} night pay for ${hoursText(shifts)} shifts at ${usd(base, 2)} (${v.system === 'wg' ? 'wage grade' : 'GS'})`,
  );

  return (
    <div className="w-full">
      <div className="p-4 sm:p-6 space-y-6">
        <ModeTabs modes={MODES} mode={mode} onChange={setPicked} label="Employer" icons={ICONS} />

        {mode === 'employer' ? (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field id="ns-rate" label="Base hourly rate" prefix="$" value={v.baseRate} onChange={set('baseRate')} />
              <PremiumField id="ns-premium" label="Night differential" value={v.differential} kind={kind} onValue={set('differential')} onKind={set('diffType')} help={kind === 'percent' && base > 0 ? `${usd(add, 2)} an hour` : 'From your offer letter, handbook or union contract'} />
              <Field id="ns-night" label="Night hours this week" value={v.nightHours} onChange={set('nightHours')} suffix="hours" />
              <Field id="ns-other" label="Other hours this week" value={v.regularHours} onChange={set('regularHours')} suffix="hours" help="Paid at the base rate" />
            </div>
            <OvertimeCheck value={v.overtime} onChange={set('overtime')} />
          </>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <SelectField id="ns-system" label="Pay system" value={v.system} onChange={set('system')} options={SYSTEMS} />
            <Field id="ns-fed-rate" label="Hourly rate of basic pay" prefix="$" value={v.baseRate} onChange={set('baseRate')} help={v.system === 'gs' ? 'Include locality pay' : undefined} />
            {([['start', 'Shift starts'], ['end', 'Shift ends']] as const).map(([key, label]) => (
              <div key={key} className="space-y-1.5">
                <Label htmlFor={`ns-${key}`} className="text-xs text-muted-foreground">{label}</Label>
                <Input id={`ns-${key}`} type="time" value={v[key]} onChange={(e) => set(key)(e.target.value)} className="text-sm" />
              </div>
            ))}
            <Field id="ns-meal" label={v.system === 'gs' ? 'Unpaid meal during night hours' : 'Unpaid meal'} value={v.meal} onChange={set('meal')} suffix="min" step="5" />
            <Field id="ns-shifts" label="Shifts like this in a pay period" value={v.shifts} onChange={set('shifts')} step="1" help="Federal pay periods are two weeks" />
          </div>
        )}

        <Actions onExample={() => setV((prev) => ({ ...prev, ...EXAMPLE }))} onSave={save} disabled={!ready} />

        {ready && mode === 'employer' && (
          <Result>
            <Headline label="Gross pay for the week" value={usd(week.total, 2)}>
              Nights pay {usd(base + add, 2)} an hour: {usd(base, 2)} + {usd(add, 2)}
            </Headline>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <Kpi label="Night differential" value={usd(week.premiumPay, 2)} sub="this week" color="text-emerald-600" />
              <Kpi label="Over 52 such weeks" value={usd(week.premiumPay * 52)} sub="before taxes" />
              <Kpi label="Regular rate" value={usd(week.regularRate, 2)} sub="what overtime is paid on" />
              <Kpi label="Overtime hours" value={hoursText(week.overtimeHours)} sub={`${usd(week.overtimePremium, 2)} extra`} />
            </div>
            <WeekTable
              week={week}
              lines={[
                { label: 'Night hours', detail: `${hoursText(pos(v.nightHours))} h × ${usd(base + add, 2)}`, amount: pos(v.nightHours) * (base + add) },
                ...(pos(v.regularHours) > 0 ? [{ label: 'Other hours', detail: `${hoursText(pos(v.regularHours))} h × ${usd(base, 2)}`, amount: pos(v.regularHours) * base }] : []),
              ]}
            />
            <Note>{OVERTIME_NOTE}</Note>
          </Result>
        )}

        {ready && mode === 'federal' && fed && (
          <Result>
            <Headline label="Night pay for the pay period" value={usd(fed.perPeriod, 2)}>
              {fed.perShift > 0
                ? `${hoursText(shifts)} shifts × ${hoursText(fed.eligible)} hours × ${fed.pct}% of ${usd(base, 2)}`
                : 'This shift does not qualify'}
            </Headline>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <Kpi label="Differential" value={fed.perShift > 0 ? `${fed.pct}%` : 'None'} sub={fed.perShift > 0 ? `${usd((base * fed.pct) / 100, 2)} an hour` : undefined} color="text-emerald-600" />
              <Kpi label="Hours that earn it" value={hoursText(fed.eligible)} sub={`of ${hoursText(fed.paidHours)} paid hours a shift`} />
              <Kpi label="Per shift" value={usd(fed.perShift, 2)} />
              <Kpi label="Per year" value={usd(fed.perPeriod * 26)} sub="26 pay periods" />
            </div>
            <Note>
              {v.system === 'gs'
                ? 'General Schedule night pay is 10% of basic pay for regularly scheduled work between 6 p.m. and 6 a.m. (5 U.S.C. 5545(a)). It is paid on top of overtime, Sunday and holiday pay.'
                : `Wage grade employees get one rate for the whole shift: 7.5% when most of it falls between 3 p.m. and midnight, 10% when most of it falls between 11 p.m. and 8 a.m.${fed.wageShift ? ` This one counts as ${fed.wageShift.name.toLowerCase()}.` : ''} Enter the regular shift only: overtime hours do not decide which rate applies.`}
            </Note>
          </Result>
        )}

        <CalcHistoryPanel history={history} onRestore={(i) => { setV({ ...DEFAULTS, ...i }); setPicked(i.mode === 'federal' ? 'federal' : 'employer'); }} onClear={clearHistory} onDelete={deleteEntry} />
      </div>
    </div>
  );
}
