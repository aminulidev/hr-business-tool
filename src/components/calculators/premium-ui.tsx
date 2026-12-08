'use client';

// Shared by the shift pay, night shift differential and hazard pay calculators.

import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import type { PremiumKind, premiumWeek } from '@/lib/payroll/shift-premium';
import { Th, num, usd } from './suite-ui';

/** Never negative: these fields hold hours, rates and premiums */
export const pos = (v: string) => Math.max(0, num(v));
/** Entries saved by the older calculators say "fixed" for dollars per hour */
export const toKind = (v: string): PremiumKind => (v === 'percent' ? 'percent' : 'hourly');
export const hoursText = (n: number) => n.toLocaleString('en-US', { maximumFractionDigits: 2 });
export const premiumText = (premium: number, kind: PremiumKind) => (kind === 'percent' ? `${hoursText(premium)}%` : `${usd(premium, 2)}/hr`);

/** A number with a switch between percent and dollars per hour */
export function PremiumField({ id, label, value, kind, onValue, onKind, help }: { id: string; label: string; value: string; kind: PremiumKind; onValue: (v: string) => void; onKind: (k: string) => void; help?: string }) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id} className="text-xs text-muted-foreground">{label}</Label>
      <div className="flex gap-2">
        <Input id={id} type="number" inputMode="decimal" min="0" step="any" value={value} onChange={(e) => onValue(e.target.value)} className="text-sm min-w-0" />
        <div className="inline-flex shrink-0 rounded-md border border-border p-0.5" role="group" aria-label={`${label}: unit`}>
          {([['percent', '%'], ['hourly', '$/hr']] as const).map(([k, text]) => (
            <button key={k} type="button" aria-pressed={kind === k} onClick={() => onKind(k)} className={`rounded px-2 text-xs font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${kind === k ? 'bg-emerald-600 text-white' : 'text-muted-foreground hover:text-foreground'}`}>{text}</button>
          ))}
        </div>
      </div>
      {help && <p className="text-xs text-muted-foreground">{help}</p>}
    </div>
  );
}

export function SelectField({ id, label, value, onChange, options, help }: { id: string; label: string; value: string; onChange: (v: string) => void; options: { value: string; label: string }[]; help?: string }) {
  return (
    <div className="space-y-1.5 min-w-0">
      <Label htmlFor={id} className="text-xs text-muted-foreground">{label}</Label>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger id={id} className="w-full text-sm [&>span]:truncate"><SelectValue /></SelectTrigger>
        <SelectContent className="max-w-[calc(100vw-2rem)]">{options.map((o) => (<SelectItem key={o.value} value={o.value} className="whitespace-normal">{o.label}</SelectItem>))}</SelectContent>
      </Select>
      {help && <p className="text-xs text-muted-foreground">{help}</p>}
    </div>
  );
}

export function OvertimeCheck({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <label className="flex items-start gap-2 text-sm">
      <input type="checkbox" className="mt-1 accent-emerald-600" checked={value !== 'no'} onChange={(e) => onChange(e.target.checked ? 'yes' : 'no')} />
      <span>Pay overtime after 40 hours <span className="text-muted-foreground">(untick for an employee who is exempt from overtime)</span></span>
    </label>
  );
}

/** How the week adds up, line by line, with the regular rate written out */
export function WeekTable({ lines, week }: { lines: { label: string; detail: string; amount: number }[]; week: ReturnType<typeof premiumWeek> }) {
  const rows = [
    ...lines,
    ...(week.overtimeHours > 0
      ? [{ label: 'Overtime half', detail: `${hoursText(week.overtimeHours)} h × ½ of the ${usd(week.regularRate, 2)} regular rate`, amount: week.overtimePremium }]
      : []),
  ];
  return (
    <div className="overflow-x-auto rounded-xl border border-border/50 bg-background">
      <table className="w-full text-sm">
        <thead className="bg-muted/50 text-xs text-muted-foreground"><tr><Th>This week</Th><Th>How</Th><Th right>Pay</Th></tr></thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.label} className="border-t border-border/40">
              <td className="px-3 py-2">{r.label}</td>
              <td className="px-3 py-2 text-muted-foreground">{r.detail}</td>
              <td className="px-3 py-2 text-right">{usd(r.amount, 2)}</td>
            </tr>
          ))}
          <tr className="border-t border-border font-semibold">
            <td className="px-3 py-2" colSpan={2}>Gross pay</td>
            <td className="px-3 py-2 text-right">{usd(week.total, 2)}</td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}

export const OVERTIME_NOTE = 'Gross pay before taxes. Shift, night and hazard premiums count in the regular rate that overtime is paid on (29 CFR 778.207), so overtime is figured on the average rate for the week, not on the base rate. Some states, such as California, also require daily overtime, which is not included.';
