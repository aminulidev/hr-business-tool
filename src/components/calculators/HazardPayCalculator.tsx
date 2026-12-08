'use client';

/**
 * Hazard pay from a private employer (percent, dollars per hour or a weekly
 * stipend) and the federal hazard differential. The math and the federal
 * schedule are in src/lib/payroll/shift-premium.ts.
 */

import { useMemo, useState } from 'react';
import { Building2, Landmark } from 'lucide-react';
import CalcHistoryPanel from './CalcHistoryPanel';
import { Actions, Field, Headline, Kpi, ModeTabs, Note, Result, usd } from './suite-ui';
import { OVERTIME_NOTE, OvertimeCheck, SelectField, WeekTable, hoursText, pos } from './premium-ui';
import { useCalcHistory } from '@/hooks/useCalcHistory';
import { useSearchParam } from '@/hooks/useSearchParam';
import { FEDERAL_HAZARDS, federalHazardPay, premiumPerHour, premiumWeek } from '@/lib/payroll/shift-premium';

type Mode = 'employer' | 'federal';
const MODES: { value: Mode; label: string; short: string }[] = [
  { value: 'employer', label: 'Private employer', short: 'Employer' },
  { value: 'federal', label: 'Federal employee (GS)', short: 'Federal' },
];
const ICONS = { employer: Building2, federal: Landmark };
const METHODS = [
  { value: 'percent', label: 'Percent of base pay' },
  { value: 'hourly', label: 'Dollars per hour' },
  { value: 'stipend', label: 'Flat amount per week' },
];
const HAZARD_OPTIONS = FEDERAL_HAZARDS.map((h) => ({ value: h.id as string, label: `${h.pct}% · ${h.duty}` }));

// The first seven names are those of the older calculator, so saved entries still load
const DEFAULTS = {
  baseRate: '26', hazardousHours: '24', standardHours: '16', method: 'percent', percent: '15', hourlyAdd: '4', stipend: '250', overtime: 'yes',
  mode: 'employer', hazard: 'wildfire', days: '5', hoursPerDay: '8',
};
const EXAMPLE: Partial<typeof DEFAULTS> = { baseRate: '25', hazardousHours: '30', standardHours: '18', method: 'hourly', hourlyAdd: '4', hazard: 'height', days: '3', hoursPerDay: '10' };
type Inputs = typeof DEFAULTS;

function employerWeek(v: Inputs) {
  const hourly = v.method === 'hourly';
  return premiumWeek({
    baseRate: pos(v.baseRate),
    rows: [
      { hours: pos(v.hazardousHours), premium: v.method === 'stipend' ? 0 : pos(hourly ? v.hourlyAdd : v.percent), kind: hourly ? 'hourly' : 'percent' },
      { hours: pos(v.standardHours), premium: 0, kind: 'hourly' },
    ],
    lumpSum: v.method === 'stipend' ? pos(v.stipend) : 0,
    overtime: v.overtime !== 'no',
  });
}

export default function HazardPayCalculator() {
  const [v, setV] = useState<Inputs>(DEFAULTS);
  const [picked, setPicked] = useState<Mode | null>(null);
  const urlMode = useSearchParam('mode');
  const mode: Mode = picked ?? (urlMode === 'federal' ? 'federal' : 'employer');
  const set = (key: keyof Inputs) => (value: string) => setV((prev) => ({ ...prev, [key]: value }));
  const { history, saveEntry, clearHistory, deleteEntry } = useCalcHistory<Partial<Inputs> & { hours?: string }>('hazard-pay-calculator');

  const base = pos(v.baseRate);
  const hazardHours = pos(v.hazardousHours);
  const otherHours = pos(v.standardHours);
  const stipend = v.method === 'stipend';
  const week = useMemo(() => employerWeek(v), [v]);
  const add = stipend ? (hazardHours > 0 ? pos(v.stipend) / hazardHours : 0) : v.method === 'hourly' ? pos(v.hourlyAdd) : premiumPerHour(base, pos(v.percent), 'percent');

  const hazard = FEDERAL_HAZARDS.find((h) => h.id === v.hazard) ?? FEDERAL_HAZARDS[0];
  const fed = federalHazardPay(base, pos(v.days), pos(v.hoursPerDay), hazard.pct);
  const ready = base > 0 && (mode === 'employer' ? week.totalHours > 0 : fed.hours > 0);

  const save = () => saveEntry(
    { ...v, mode },
    mode === 'employer'
      ? `${usd(week.premiumPay, 2)} hazard pay · ${usd(week.total, 2)} for ${hoursText(week.totalHours)} h at ${usd(base, 2)}`
      : `${usd(fed.differential, 2)} federal hazard pay · ${hazard.pct}% on ${hoursText(fed.hours)} h at ${usd(base, 2)}`,
  );

  return (
    <div className="w-full">
      <div className="p-4 sm:p-6 space-y-6">
        <ModeTabs modes={MODES} mode={mode} onChange={setPicked} label="Employer" icons={ICONS} />

        {mode === 'employer' ? (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field id="hz-rate" label="Base hourly rate" prefix="$" value={v.baseRate} onChange={set('baseRate')} />
              <SelectField id="hz-method" label="How hazard pay is set" value={METHODS.some((m) => m.value === v.method) ? v.method : 'percent'} onChange={set('method')} options={METHODS} />
              {v.method === 'hourly' ? (
                <Field id="hz-premium" label="Hazard pay per hour" prefix="$" value={v.hourlyAdd} onChange={set('hourlyAdd')} />
              ) : stipend ? (
                <Field id="hz-premium" label="Hazard pay per week" prefix="$" value={v.stipend} onChange={set('stipend')} />
              ) : (
                <Field id="hz-premium" label="Hazard pay percentage" suffix="%" value={v.percent} onChange={set('percent')} />
              )}
              <Field id="hz-hours" label="Hazardous hours this week" suffix="hours" value={v.hazardousHours} onChange={set('hazardousHours')} />
              <Field id="hz-other" label="Other hours this week" suffix="hours" value={v.standardHours} onChange={set('standardHours')} help="Paid at the base rate" />
            </div>
            <OvertimeCheck value={v.overtime} onChange={set('overtime')} />
          </>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2"><SelectField id="hz-duty" label="Hazardous duty" value={hazard.id} onChange={set('hazard')} options={HAZARD_OPTIONS} help="Main duties in the federal schedule (Appendix A to 5 CFR Part 550, Subpart I)" /></div>
            <Field id="hz-fed-rate" label="Hourly rate of basic pay" prefix="$" value={v.baseRate} onChange={set('baseRate')} help="Include locality pay" />
            <Field id="hz-days" label="Days you did the duty" value={v.days} onChange={set('days')} step="1" help="One hazardous hour makes it a hazard day" />
            <Field id="hz-day-hours" label="Paid hours on those days" suffix="hours" value={v.hoursPerDay} onChange={set('hoursPerDay')} help="All hours in a pay status, not only the hazardous ones" />
          </div>
        )}

        <Actions onExample={() => setV((prev) => ({ ...prev, ...EXAMPLE }))} onSave={save} disabled={!ready} />

        {ready && mode === 'employer' && (
          <Result>
            <Headline label="Hazard pay this week" value={usd(week.premiumPay, 2)}>
              {usd(week.total, 2)} gross for {hoursText(week.totalHours)} hours
            </Headline>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <Kpi label="Hazard pay per hour" value={usd(add, 2)} sub={stipend ? 'stipend ÷ hazardous hours' : 'on top of the base rate'} color="text-emerald-600" />
              <Kpi label="Hazardous hour pays" value={usd(base + add, 2)} sub={`${usd(base, 2)} + ${usd(add, 2)}`} />
              <Kpi label="Regular rate" value={usd(week.regularRate, 2)} sub="what overtime is paid on" />
              <Kpi label="Overtime hours" value={hoursText(week.overtimeHours)} sub={`${usd(week.overtimePremium, 2)} extra`} />
            </div>
            <WeekTable
              week={week}
              lines={[
                { label: 'Base pay', detail: `${hoursText(hazardHours + otherHours)} h × ${usd(base, 2)}`, amount: week.basePay },
                { label: 'Hazard pay', detail: stipend ? 'flat weekly amount' : `${hoursText(hazardHours)} h × ${usd(add, 2)}`, amount: week.premiumPay },
              ]}
            />
            <Note>{OVERTIME_NOTE}</Note>
          </Result>
        )}

        {ready && mode === 'federal' && (
          <Result>
            <Headline label="Hazard pay differential" value={usd(fed.differential, 2)}>
              {hazard.pct}% of {usd(base, 2)} × {hoursText(fed.hours)} hours
            </Headline>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <Kpi label="Rate" value={`${hazard.pct}%`} color="text-emerald-600" />
              <Kpi label="Per hour" value={usd(fed.perHour, 2)} />
              <Kpi label="Basic pay for those hours" value={usd(fed.basePay, 2)} />
              <Kpi label="Together" value={usd(fed.basePay + fed.differential, 2)} sub="before overtime and other premiums" />
            </div>
            <Note>
              The differential is paid for all hours in a pay status on the day the duty is performed (5 CFR 550.905). It is normally not paid when the hazard was already counted in setting the grade of the position.
              Wage grade employees have a separate schedule of environmental differentials.
            </Note>
          </Result>
        )}

        <CalcHistoryPanel
          history={history}
          onRestore={({ hours, ...i }) => { setV({ ...DEFAULTS, ...i, hazardousHours: i.hazardousHours ?? hours ?? DEFAULTS.hazardousHours }); setPicked(i.mode === 'federal' ? 'federal' : 'employer'); }}
          onClear={clearHistory}
          onDelete={deleteEntry}
        />
      </div>
    </div>
  );
}
