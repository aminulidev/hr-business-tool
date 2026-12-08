'use client';

/** Pay for a week spread over several shifts. The math is in src/lib/payroll/shift-premium.ts. */

import { useMemo, useState } from 'react';
import CalcHistoryPanel from './CalcHistoryPanel';
import { Actions, Field, Headline, Kpi, Note, Result, usd } from './suite-ui';
import { OVERTIME_NOTE, OvertimeCheck, PremiumField, WeekTable, hoursText, pos, premiumText, toKind } from './premium-ui';
import { useCalcHistory } from '@/hooks/useCalcHistory';
import { premiumPerHour, premiumWeek } from '@/lib/payroll/shift-premium';

// Field names are those of the older calculator, so saved entries still load
const DEFAULTS = {
  baseRate: '24.50',
  dayHours: '24', dayDiffType: 'percent', dayDiffVal: '0',
  swingHours: '8', swingDiffType: 'hourly', swingDiffVal: '1.50',
  nightHours: '12', nightDiffType: 'percent', nightDiffVal: '10',
  weekendHours: '0', weekendDiffType: 'hourly', weekendDiffVal: '2',
  overtime: 'yes',
};
/** Three 12-hour night shifts, one of them at the weekend, plus a day shift */
const EXAMPLE: typeof DEFAULTS = { ...DEFAULTS, baseRate: '36', dayHours: '12', swingHours: '0', nightHours: '36', nightDiffType: 'hourly', nightDiffVal: '4.50', weekendHours: '12' };
type Inputs = typeof DEFAULTS;

const SHIFTS = [
  { key: 'day', name: '1st shift (day)', hint: 'Often 7 a.m. to 3 p.m.' },
  { key: 'swing', name: '2nd shift (evening)', hint: 'Often 3 p.m. to 11 p.m.' },
  { key: 'night', name: '3rd shift (night)', hint: 'Often 11 p.m. to 7 a.m.' },
  { key: 'weekend', name: 'Weekend premium', hint: 'Hours already counted above that also earn a weekend rate' },
] as const;

export default function ShiftPayCalculator() {
  const [v, setV] = useState<Inputs>(DEFAULTS);
  const set = (key: keyof Inputs) => (value: string) => setV((prev) => ({ ...prev, [key]: value }));
  const { history, saveEntry, clearHistory, deleteEntry } = useCalcHistory<Partial<Inputs>>('shift-pay-calculator');

  const base = pos(v.baseRate);
  const rows = SHIFTS.map((s) => ({ ...s, hours: pos(v[`${s.key}Hours`]), premium: pos(v[`${s.key}DiffVal`]), kind: toKind(v[`${s.key}DiffType`]) }));
  const week = useMemo(
    () => premiumWeek({
      baseRate: pos(v.baseRate),
      rows: SHIFTS.map((s) => ({ hours: pos(v[`${s.key}Hours`]), premium: pos(v[`${s.key}DiffVal`]), kind: toKind(v[`${s.key}DiffType`]), stacked: s.key === 'weekend' })),
      overtime: v.overtime !== 'no',
    }),
    [v],
  );
  const ready = base > 0 && week.totalHours > 0;
  const weekendTooLong = pos(v.weekendHours) > week.totalHours;

  const lines = rows.filter((r) => r.hours > 0).map((r) => {
    const add = premiumPerHour(base, r.premium, r.kind);
    return r.key === 'weekend'
      ? { label: r.name, detail: `${hoursText(r.hours)} h × ${usd(add, 2)}`, amount: r.hours * add }
      : { label: r.name, detail: `${hoursText(r.hours)} h × ${usd(base + add, 2)}${add > 0 ? ` (${usd(base, 2)} + ${usd(add, 2)})` : ''}`, amount: r.hours * (base + add) };
  });

  return (
    <div className="w-full">
      <div className="p-4 sm:p-6 space-y-6">
        <Field id="sp-rate" label="Base hourly rate" prefix="$" value={v.baseRate} onChange={set('baseRate')} help="Your day rate, before any shift premium" />
        <div className="space-y-4">
          {rows.map((r) => (
            <fieldset key={r.key} className="rounded-xl border border-border/50 p-4">
              <legend className="px-1 text-sm font-medium">{r.name}</legend>
              <p className="mb-3 text-xs text-muted-foreground">{r.hint}{base > 0 && r.premium > 0 && r.key !== 'weekend' && ` · pays ${usd(base + premiumPerHour(base, r.premium, r.kind), 2)} an hour`}</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Field id={`sp-${r.key}-hours`} label="Hours this week" value={v[`${r.key}Hours`]} onChange={set(`${r.key}Hours`)} suffix="hours" />
                <PremiumField id={`sp-${r.key}-premium`} label="Extra pay" value={v[`${r.key}DiffVal`]} kind={r.kind} onValue={set(`${r.key}DiffVal`)} onKind={set(`${r.key}DiffType`)} />
              </div>
            </fieldset>
          ))}
        </div>
        <OvertimeCheck value={v.overtime} onChange={set('overtime')} />

        <Actions
          onExample={() => setV(EXAMPLE)}
          onSave={() => saveEntry(v, `${usd(week.total, 2)} for ${hoursText(week.totalHours)} h at ${usd(base, 2)} · ${usd(week.premiumPay, 2)} in shift premiums`)}
          disabled={!ready}
        />

        {ready && (
          <Result>
            <Headline label="Gross pay for the week" value={usd(week.total, 2)}>
              {hoursText(week.totalHours)} hours, {usd(week.effectiveRate, 2)} an hour on average
            </Headline>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <Kpi label="Shift premiums" value={usd(week.premiumPay, 2)} sub={rows.filter((r) => r.hours > 0 && r.premium > 0).map((r) => premiumText(r.premium, r.kind)).join(', ') || 'none'} color="text-emerald-600" />
              <Kpi label="Regular rate" value={usd(week.regularRate, 2)} sub="what overtime is paid on" />
              <Kpi label="Overtime hours" value={hoursText(week.overtimeHours)} sub={`${usd(week.overtimePremium, 2)} extra`} />
              <Kpi label="More than all day shifts" value={usd(week.total - week.withoutPremium, 2)} sub={`${usd((week.total - week.withoutPremium) * 52)} over 52 such weeks`} />
            </div>
            <WeekTable lines={lines} week={week} />
            {weekendTooLong && <p className="text-sm text-amber-700 dark:text-amber-400">The weekend hours are more than the hours worked. Enter only hours that are already in a shift above.</p>}
            <Note>{OVERTIME_NOTE}</Note>
          </Result>
        )}

        <CalcHistoryPanel history={history} onRestore={(i) => setV({ ...DEFAULTS, ...i })} onClear={clearHistory} onDelete={deleteEntry} />
      </div>
    </div>
  );
}
