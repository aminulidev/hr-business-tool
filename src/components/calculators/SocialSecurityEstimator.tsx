'use client';

/**
 * Social Security retirement estimate. All the math and every SSA figure is in
 * src/lib/payroll/social-security.ts (2026 and 2027 notices, with tests); this
 * file is the form and the result.
 */

import { useMemo, useState } from 'react';
import CalcHistoryPanel from './CalcHistoryPanel';
import { Actions, Field, Headline, Kpi, Note, Result, Th, num, pct, usd } from './suite-ui';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useCalcHistory } from '@/hooks/useCalcHistory';
import { breakEvenAge, CLAIMING_AGES, CREDITS_REQUIRED, estimateSocialSecurity, SSA_FIGURES, SSA_YEARS, ssaWageBase, YEARS_COUNTED, type SsaYear } from '@/lib/payroll/social-security';

const DEFAULTS = { income: '75000', age: '35', worked: '12', stop: '67', claim: '67', life: '85', year: '2026' };
const EXAMPLE = { income: '95000', age: '48', worked: '24', stop: '65', claim: '70', life: '88', year: '2026' };
type Inputs = typeof DEFAULTS;

const toYear = (v: string): SsaYear => SSA_YEARS.find((y) => String(y) === v) ?? SSA_YEARS[0];
/** The benefit formula is fixed in the year a person turns 62 */
const FORMULA_AGE = 62;

export default function SocialSecurityEstimator() {
  const [v, setV] = useState<Inputs>(DEFAULTS);
  const set = (key: keyof Inputs) => (value: string) => setV((prev) => ({ ...prev, [key]: value }));
  const { history, saveEntry, clearHistory, deleteEntry } = useCalcHistory<Inputs>('social-security-estimator');

  const year = toYear(v.year);
  const claim = num(v.claim);
  const result = useMemo(
    () =>
      estimateSocialSecurity({
        annualEarnings: num(v.income),
        currentAge: num(v.age),
        yearsWorked: num(v.worked),
        stopWorkingAge: num(v.stop),
        claimingAge: num(v.claim),
        lifeAge: num(v.life),
        year: toYear(v.year),
      }),
    [v],
  );

  const formulaAlreadyFixed = num(v.age) > FORMULA_AGE;
  const [b1, b2] = SSA_FIGURES[year].bendPoints;
  const best = result ? result.rows.reduce((a, b) => (b.total > a.total ? b : a)) : null;

  return (
    <div className="w-full">
      <div className="p-4 sm:p-6 space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <Field id="ss-income" label="Typical yearly pay, in today's dollars" prefix="$" value={v.income} onChange={set('income')} help={`Counts up to ${usd(ssaWageBase(year))} in ${year}`} />
          <Field id="ss-age" label="Your age now" value={v.age} onChange={set('age')} step="1" />
          <Field id="ss-worked" label="Years you have worked so far" value={v.worked} onChange={set('worked')} step="1" help="Years with Social Security tax withheld" />
          <Field id="ss-stop" label="Age you plan to stop working" value={v.stop} onChange={set('stop')} step="1" help="Years until then are added to your record" />
          <div className="space-y-1.5">
            <Label htmlFor="ss-claim" className="text-xs text-muted-foreground">Age you plan to claim</Label>
            <Select value={v.claim} onValueChange={set('claim')}>
              <SelectTrigger id="ss-claim" className="w-full text-sm"><SelectValue /></SelectTrigger>
              <SelectContent>
                {CLAIMING_AGES.map((a) => (
                  <SelectItem key={a} value={String(a)}>{a}{a === 62 ? ' (earliest)' : a === 67 ? ' (full retirement age)' : a === 70 ? ' (maximum)' : ''}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="ss-year" className="text-xs text-muted-foreground">Benefit formula</Label>
            <Select value={v.year} onValueChange={set('year')}>
              <SelectTrigger id="ss-year" className="w-full text-sm"><SelectValue /></SelectTrigger>
              <SelectContent>
                {SSA_YEARS.map((y) => (<SelectItem key={y} value={String(y)}>{y} bend points</SelectItem>))}
              </SelectContent>
            </Select>
          </div>
          <Field id="ss-life" label="Add up benefits to age" value={v.life} onChange={set('life')} step="1" />
        </div>

        <Actions
          onExample={() => setV(EXAMPLE)}
          onSave={() => result && saveEntry(v, `${usd(num(v.income))} a year · ${result.totalYears} years · ${usd(result.monthly)}/mo at ${claim}`)}
          disabled={!result}
        />

        {result && (
          <Result>
            {result.eligible ? (
              <Headline label={`Estimated monthly benefit if you claim at ${claim}`} value={usd(result.monthly)}>
                {usd(result.annual)} a year in today&apos;s dollars, {pct(result.replacementRate * 100, 0)} of your pay
              </Headline>
            ) : (
              <Headline label="No retirement benefit on this record yet" value={`${result.credits} of ${CREDITS_REQUIRED} credits`}>
                Retirement benefits need {CREDITS_REQUIRED} credits. {year} pay of {usd(SSA_FIGURES[year].creditEarnings)} earns one credit, up to four a year.
              </Headline>
            )}

            {formulaAlreadyFixed && (
              <p className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-3 text-xs text-amber-800 dark:text-amber-300">
                Your benefit formula was fixed in the year you turned {FORMULA_AGE} and has been raised by each cost-of-living adjustment since, so this estimate is only a rough guide at your age. Your full retirement age is also below 67 if you were born before 1960. Use the figure in your Social Security account.
              </p>
            )}

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <Kpi label="Average monthly pay" value={usd(result.aime)} sub="AIME" />
              <Kpi label="Benefit at 67" value={usd(result.pia, 2)} sub="PIA" color="text-emerald-600" />
              <Kpi label="Years counted" value={`${Math.min(result.totalYears, YEARS_COUNTED)} of ${YEARS_COUNTED}`} sub={result.zeroYears > 0 ? `${result.zeroYears} zero years averaged in` : 'full record'} />
              <Kpi label="One more year of work" value={result.oneMoreYear > 0 ? `+${usd(result.oneMoreYear, 2)}` : 'No change'} sub={result.oneMoreYear > 0 ? 'a month at 67' : 'at the same pay'} />
            </div>

            {result.eligible && (
              <div className="overflow-x-auto rounded-xl border border-border/50 bg-background">
                <table className="w-full text-sm">
                  <thead className="bg-muted/50 text-xs text-muted-foreground">
                    <tr><Th>Claim at</Th><Th right>Share of full benefit</Th><Th right>Monthly</Th><Th right>Total to age {num(v.life)}</Th></tr>
                  </thead>
                  <tbody>
                    {result.rows.map((r) => (
                      <tr key={r.age} className={`border-t border-border/40 ${r.age === claim ? 'bg-emerald-500/10 font-semibold' : ''}`}>
                        <td className="px-3 py-2">{r.age}</td>
                        <td className="px-3 py-2 text-right">{pct(r.factor * 100)}</td>
                        <td className="px-3 py-2 text-right">{usd(r.monthly)}</td>
                        <td className="px-3 py-2 text-right">{usd(r.total)}{best && best.total > 0 && r.age === best.age ? ' ★' : ''}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <Note>
              Formula for {year}: 90% of the first {usd(b1)} of average monthly pay, 32% of the part up to {usd(b2)}, and 15% above that.
              {' '}★ marks the largest total to the age you entered. Waiting from 62 to 67 pays off after about age {breakEvenAge(62, 67).toFixed(1)}, and from 67 to 70 after about age {breakEvenAge(67, 70).toFixed(1)}.
            </Note>
            <Note>
              This is an estimate: it treats your typical pay as the wage-adjusted average of every year you work. Your real record will differ. The official figure is in your{' '}
              <a href="https://www.ssa.gov/myaccount/" target="_blank" rel="noopener noreferrer" className="underline">my Social Security account</a>. Taxes, Medicare premiums, spousal benefits and future cost-of-living increases are not included.
            </Note>
          </Result>
        )}

        <CalcHistoryPanel history={history} onRestore={(i) => setV({ ...DEFAULTS, ...i })} onClear={clearHistory} onDelete={deleteEntry} />
      </div>
    </div>
  );
}
