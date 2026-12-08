'use client';

/**
 * 1099 contractor vs. W-2 employee. The math is in
 * src/lib/payroll/contractor-vs-employee.ts, which uses the same function as
 * the 1099 calculator.
 */

import { useMemo, useState } from 'react';
import CalcHistoryPanel from './CalcHistoryPanel';
import { Actions, Field, Headline, Kpi, Note, Result, Th, num, pct, usd } from './suite-ui';
import { useCalcHistory } from '@/hooks/useCalcHistory';
import { compareContractorEmployee } from '@/lib/payroll/contractor-vs-employee';

const DEFAULTS = { salary: '100000', contract: '120000', expenses: '5000', state: '5', qbi: 'yes' };
const EXAMPLE = { salary: '85000', contract: '110000', expenses: '8000', state: '4', qbi: 'yes' };
type Inputs = typeof DEFAULTS;

export default function ContractorVsEmployeeCalculator() {
  const [v, setV] = useState<Inputs>(DEFAULTS);
  const set = (key: keyof Inputs) => (value: string) => setV((prev) => ({ ...prev, [key]: value }));
  const { history, saveEntry, clearHistory, deleteEntry } = useCalcHistory<Partial<Inputs>>('contractor-vs-employee-calculator');

  const ready = num(v.salary) > 0 && num(v.contract) > 0;
  const r = useMemo(
    () => compareContractorEmployee({ salary: num(v.salary), contract: num(v.contract), expenses: num(v.expenses), stateRatePct: num(v.state), qbi: v.qbi === 'yes' }),
    [v],
  );

  const close = Math.abs(r.difference) < 100;
  const winner = close ? 'About the same' : r.difference > 0 ? '1099 contract' : 'W-2 job';
  const rows: [string, number, number][] = [
    ['Gross pay', r.employee.gross, r.contractor.gross],
    ['Business expenses', 0, -r.contractor.expenses],
    ['Social Security and Medicare', -r.employee.payrollTax, -r.contractor.payrollTax],
    ['Federal income tax', -r.employee.federalTax, -r.contractor.federalTax],
    ['State income tax', -r.employee.stateTax, -r.contractor.stateTax],
  ];

  return (
    <div className="w-full">
      <div className="p-4 sm:p-6 space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field id="cve-salary" label="W-2 salary" prefix="$" value={v.salary} onChange={set('salary')} />
          <Field id="cve-contract" label="1099 income" prefix="$" value={v.contract} onChange={set('contract')} help="What the client pays you in a year" />
          <Field id="cve-expenses" label="1099 business expenses" prefix="$" value={v.expenses} onChange={set('expenses')} help="Equipment, software, mileage, insurance for the business" />
          <Field id="cve-state" label="State income tax rate" suffix="%" value={v.state} onChange={set('state')} help="0 in states without an income tax" />
        </div>
        <label className="flex items-start gap-2 text-sm">
          <input type="checkbox" className="mt-1 accent-emerald-600" checked={v.qbi === 'yes'} onChange={(e) => set('qbi')(e.target.checked ? 'yes' : 'no')} />
          <span>Take the 20% business income deduction <span className="text-muted-foreground">(most contractors can; the result reduces it at high incomes, and service fields such as law, health and consulting lose it sooner)</span></span>
        </label>

        <Actions
          onExample={() => setV(EXAMPLE)}
          onSave={() => saveEntry(v, `${usd(num(v.salary))} W-2 vs ${usd(num(v.contract))} 1099 · ${close ? 'about equal' : `${winner} +${usd(Math.abs(r.difference))}`}`)}
          disabled={!ready}
        />

        {ready && (
          <Result>
            <Headline label="You keep more with" value={winner}>
              {close ? 'The two leave nearly the same after tax' : `${usd(Math.abs(r.difference))} a year more after tax, before benefits`}
            </Headline>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <Kpi label="W-2 after tax" value={usd(r.employee.net)} sub={`${pct(r.employee.effectiveRate * 100)} in tax`} />
              <Kpi label="1099 after tax" value={usd(r.contractor.net)} sub={`${pct(r.contractor.effectiveRate * 100)} in tax`} />
              <Kpi label="1099 income to match" value={usd(r.matchingContract)} sub={`the ${usd(num(v.salary))} salary`} color="text-emerald-600" />
              <Kpi label="As an hourly rate" value={usd(r.matchingContract / 2080, 2)} sub="over 2,080 hours" />
            </div>
            <div className="overflow-x-auto rounded-xl border border-border/50 bg-background">
              <table className="w-full text-sm">
                <thead className="bg-muted/50 text-xs text-muted-foreground"><tr><Th>Per year</Th><Th right>W-2 employee</Th><Th right>1099 contractor</Th></tr></thead>
                <tbody>
                  {rows.map(([label, a, b]) => (
                    <tr key={label} className="border-t border-border/40">
                      <td className="px-3 py-2">{label}</td>
                      <td className="px-3 py-2 text-right">{usd(a || 0)}</td>
                      <td className="px-3 py-2 text-right">{usd(b || 0)}</td>
                    </tr>
                  ))}
                  <tr className="border-t border-border font-semibold">
                    <td className="px-3 py-2">What you keep</td>
                    <td className="px-3 py-2 text-right">{usd(r.employee.net)}</td>
                    <td className="px-3 py-2 text-right">{usd(r.contractor.net)}</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <Note>
              Single filer with the standard deduction and no other income. Self-employment tax is charged on 92.35% of profit, and half of it is deducted before income tax.
              Employer benefits are not counted: add the value of health insurance, a retirement match and paid time off to the W-2 side before you decide.
            </Note>
          </Result>
        )}

        <CalcHistoryPanel history={history} onRestore={(i) => setV({ ...DEFAULTS, ...i })} onClear={clearHistory} onDelete={deleteEntry} />
      </div>
    </div>
  );
}
