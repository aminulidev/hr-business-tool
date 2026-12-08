'use client';

import { useState, useCallback, useMemo } from 'react';
import { motion } from '@/components/motion';
import { Clock, Plus, Trash2, DollarSign, Timer, AlertCircle, BarChart as BarChartIcon, Copy, Check, Printer } from 'lucide-react';
import { BarChart as RechartsBarChart, Bar, XAxis, YAxis, CartesianGrid, ResponsiveContainer, Tooltip as RechartsTooltip, Cell } from 'recharts';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import TryExample from './TryExample';
import { parseTimeToMinutes, minutesToDecimal, formatDecimalHours, formatHHMM, TIME_FORMAT_EXAMPLES } from '@/lib/time-utils';
import { TimeCardModeSwitcher, HoursBetweenMode, ClockOutMode, BreakRulesMode, isTimeCardMode, type TimeCardMode } from './TimeCardModes';
import { useSearchParam } from '@/hooks/useSearchParam';
import { copyText } from '@/lib/copy-text';

interface WorkDay {
  id: string;
  label: string;
  clockIn: string;
  clockOut: string;
  lunchBreak: string;
}

interface TimeCardResult {
  days: {
    label: string;
    clockIn: string;
    clockOut: string;
    lunchBreak: number;
    totalHours: number;
    decimalHours: number;
  }[];
  totalRegularHours: number;
  totalOvertimeHours: number;
  totalDecimalHours: number;
  regularPay: number;
  overtimePay: number;
  totalPay: number;
  hourlyRate: number;
  overtimeThreshold: number;
  overtimeMultiplier: number;
}

const DAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

function generateId(): string {
  return Math.random().toString(36).substring(2, 9);
}

// Time parsing functions imported from @/lib/time-utils

const MINUTES_PER_DAY = 24 * 60;

// Round a punch to the nearest increment (15 min = the "7-minute rule": 1-7 down, 8-14 up)
function roundPunch(minutes: number, increment: number): number {
  if (increment <= 0) return minutes;
  return Math.round(minutes / increment) * increment;
}

const defaultDays: WorkDay[] = DAY_LABELS.slice(0, 5).map((label) => ({
  id: generateId(),
  label,
  clockIn: '09:00',
  clockOut: '17:30',
  lunchBreak: '30',
}));

type TimeCardComputation = { result: TimeCardResult | null; error: string | null };

function computeTimeCard(
  days: WorkDay[],
  hourlyRate: string,
  overtimeThreshold: string,
  overtimeMultiplier: string,
  rounding: string,
): TimeCardComputation {
  const rate = parseFloat(hourlyRate) || 0;
  const threshold = parseFloat(overtimeThreshold) || 40;
  const multiplier = parseFloat(overtimeMultiplier) || 1.5;
  const roundingIncrement = parseInt(rounding, 10) || 0;

  const parsedDays: TimeCardResult['days'] = [];
  let totalHours = 0;

  for (const day of days) {
    const rawIn = parseTimeToMinutes(day.clockIn);
    const rawOut = parseTimeToMinutes(day.clockOut);
    const lunchMinutes = parseFloat(day.lunchBreak) || 0;

    if (rawIn < 0) {
      return { result: null, error: `Invalid clock-in time for ${day.label}. Try formats like ${TIME_FORMAT_EXAMPLES}` };
    }
    if (rawOut < 0) {
      return { result: null, error: `Invalid clock-out time for ${day.label}. Try formats like ${TIME_FORMAT_EXAMPLES}` };
    }
    if (rawOut === rawIn) {
      return { result: null, error: `Clock-in and clock-out are the same time for ${day.label}.` };
    }

    const inMinutes = roundPunch(rawIn, roundingIncrement);
    // A clock-out earlier than clock-in is an overnight shift ending the next day
    let outMinutes = roundPunch(rawOut < rawIn ? rawOut + MINUTES_PER_DAY : rawOut, roundingIncrement);
    if (outMinutes <= inMinutes) outMinutes = inMinutes;

    const workedMinutes = outMinutes - inMinutes - lunchMinutes;
    if (workedMinutes < 0) {
      return { result: null, error: `Lunch break exceeds total work time for ${day.label}.` };
    }

    const totalMins = workedMinutes;
    const decimalHours = minutesToDecimal(totalMins);
    const displayHours = totalMins / 60;

    parsedDays.push({
      label: day.label,
      clockIn: day.clockIn,
      clockOut: day.clockOut,
      lunchBreak: lunchMinutes,
      totalHours: displayHours,
      decimalHours,
    });

    totalHours += displayHours;
  }

  const regularHours = Math.min(totalHours, threshold);
  const overtimeHours = Math.max(totalHours - threshold, 0);

  const regularPay = rate * regularHours;
  const overtimePay = rate * overtimeHours * multiplier;
  const totalPay = regularPay + overtimePay;

  return {
    error: null,
    result: {
    days: parsedDays,
    totalRegularHours: regularHours,
    totalOvertimeHours: overtimeHours,
    totalDecimalHours: minutesToDecimal(Math.round(totalHours * 60)),
    regularPay,
    overtimePay,
    totalPay,
    hourlyRate: rate,
    overtimeThreshold: threshold,
    overtimeMultiplier: multiplier,
    },
  };
}


export default function TimeCardCalculator() {
  // Phase 15.1: hours-between, clock-out and break pages were folded in as modes;
  // their old URLs 301 here with ?mode=…
  const urlMode = useSearchParam('mode');
  const [modeOverride, setMode] = useState<TimeCardMode | null>(null);
  const mode: TimeCardMode = modeOverride ?? (isTimeCardMode(urlMode) ? urlMode : 'timecard');
  const [days, setDays] = useState<WorkDay[]>(defaultDays);
  const [hourlyRate, setHourlyRate] = useState('25');
  const [employeeName, setEmployeeName] = useState('');
  const [payPeriodLabel, setPayPeriodLabel] = useState('');
  const [copied, setCopied] = useState(false);
  const [overtimeThreshold, setOvertimeThreshold] = useState('40');
  const [overtimeMultiplier, setOvertimeMultiplier] = useState('1.5');
  const [rounding, setRounding] = useState('0');
  // Live result: recomputed whenever a punch, the rate or a rule changes
  const { result, error } = useMemo(
    () => computeTimeCard(days, hourlyRate, overtimeThreshold, overtimeMultiplier, rounding),
    [days, hourlyRate, overtimeThreshold, overtimeMultiplier, rounding],
  );

  const addDay = useCallback(() => {
    const dayIndex = days.length % 7;
    const label = DAY_LABELS[dayIndex];
    setDays((prev) => [
      ...prev,
      {
        id: generateId(),
        label: prev.length < 7 ? label : `Day ${prev.length + 1}`,
        clockIn: '09:00',
        clockOut: '17:30',
        lunchBreak: '30',
      },
    ]);
  }, [days.length]);

  const removeDay = useCallback((id: string) => {
    setDays((prev) => {
      if (prev.length <= 1) return prev;
      return prev.filter((d) => d.id !== id);
    });
  }, []);

  const updateDay = useCallback((id: string, field: keyof WorkDay, value: string) => {
    setDays((prev) =>
      prev.map((d) => (d.id === id ? { ...d, [field]: value } : d))
    );
  }, []);

  // Copy Monday's times to all other days
  const copyMonToAll = useCallback(() => {
    setDays((prev) => {
      if (prev.length === 0) return prev;
      const mon = prev[0];
      return prev.map((d, i) =>
        i === 0 ? d : { ...d, clockIn: mon.clockIn, clockOut: mon.clockOut, lunchBreak: mon.lunchBreak }
      );
    });
  }, []);

  // Try Example: standard 9-5 workweek
  const handleTryExample = () => {
    const exampleDays: WorkDay[] = DAY_LABELS.slice(0, 5).map((label) => ({
      id: generateId(),
      label,
      clockIn: '9:00 AM',
      clockOut: '5:30 PM',
      lunchBreak: '30',
    }));
    setDays(exampleDays);
    setHourlyRate('25');
    setOvertimeThreshold('40');
    setOvertimeMultiplier('1.5');
  };


  const handleCopySummary = () => {
    if (!result) return;
    const dailyLines = result.days
      .map((d) => `  • ${d.label}: ${formatDecimalHours(d.decimalHours)} hrs (In: ${d.clockIn}, Out: ${d.clockOut}, Lunch: ${d.lunchBreak}m)`)
      .join('\n');
    const summary = [
      '--- Weekly Time Card Summary (QuickBizCalc) ---',
      employeeName ? `Employee: ${employeeName}` : null,
      payPeriodLabel ? `Pay Period: ${payPeriodLabel}` : null,
      `Total Hours Worked: ${formatDecimalHours(result.totalDecimalHours)} hrs (${formatHHMM(Math.round(result.totalDecimalHours * 60))})`,
      `Regular Hours: ${formatDecimalHours(result.totalRegularHours)} hrs`,
      result.totalOvertimeHours > 0 ? `Overtime Hours: ${formatDecimalHours(result.totalOvertimeHours)} hrs` : null,
      result.hourlyRate > 0 ? `Gross Pay: ${formatCurrency(result.totalPay)} at ${formatCurrency(result.hourlyRate)}/hr` : null,
      'Daily Breakdown:',
      dailyLines,
      'Calculated at: https://www.quickbizcalc.com/calculators/time-card-calculator',
    ].filter(Boolean).join('\n');
    void copyText(summary).then((ok) => {
      if (!ok) return;
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  const formatCurrency = (value: number): string =>
    value.toLocaleString('en-US', { style: 'currency', currency: 'USD' });

  return (
    <div className="w-full">
      <div className="px-4 pt-4 sm:px-6 sm:pt-6">
        <TimeCardModeSwitcher mode={mode} onChange={setMode} />
      </div>
      {mode === 'hours-between' && <HoursBetweenMode />}
      {mode === 'clock-out' && <ClockOutMode />}
      {mode === 'breaks' && <BreakRulesMode />}
      {mode === 'timecard' && (<>
      <div className="p-4 sm:p-6 space-y-6">
        {/* Optional Timesheet Header (for Print / Payroll Export) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-xl border border-border/50 bg-muted/20 p-3.5">
          <div className="space-y-1.5">
            <Label htmlFor="empNameTimeCard" className="text-xs font-medium text-muted-foreground">
              Employee Name (optional — for print/export)
            </Label>
            <Input
              id="empNameTimeCard"
              type="text"
              placeholder="e.g., Jordan Taylor"
              value={employeeName}
              onChange={(e) => setEmployeeName(e.target.value)}
              className="h-9 text-sm bg-background"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="payPeriodTimeCard" className="text-xs font-medium text-muted-foreground">
              Pay Period Dates (optional)
            </Label>
            <Input
              id="payPeriodTimeCard"
              type="text"
              placeholder="e.g., Nov 2 – Nov 8, 2026"
              value={payPeriodLabel}
              onChange={(e) => setPayPeriodLabel(e.target.value)}
              className="h-9 text-sm bg-background"
            />
          </div>
        </div>
        {/* Work Days */}
        <div className="space-y-3">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <Label className="text-sm font-semibold text-base">
              <Clock className="inline h-4 w-4 mr-1.5 text-muted-foreground" />
              Work Days
            </Label>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={copyMonToAll}
                className="gap-1.5 text-xs"
                title="Copy first day's times to all other days"
              >
                <Copy className="h-3.5 w-3.5" />
                Copy to All
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={addDay}
                className="gap-1.5"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Day
              </Button>
            </div>
          </div>
          <p className="text-xs text-muted-foreground">
            Accepts: {TIME_FORMAT_EXAMPLES}. Overnight shifts work too (e.g. 10:00 PM to 6:30 AM).
          </p>

          <div className="space-y-3 max-h-[480px] overflow-y-auto pr-1">
            {days.map((day) => (
              <motion.div
                key={day.id}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 10 }}
                className="rounded-xl border border-border/50 bg-muted/20 p-4"
              >
                <div className="flex items-center justify-between mb-3">
                  <span className="text-sm font-semibold text-foreground">
                    {day.label}
                  </span>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => removeDay(day.id)}
                    disabled={days.length <= 1}
                    className="h-7 w-7 p-0 text-muted-foreground hover:text-red-500"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <div className="space-y-1.5">
                    <Label className="text-xs text-muted-foreground">Clock In</Label>
                    <Input
                      type="text"
                      placeholder="9:00 AM"
                      value={day.clockIn}
                      onChange={(e) => updateDay(day.id, 'clockIn', e.target.value)}
                      className="text-sm"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs text-muted-foreground">Clock Out</Label>
                    <Input
                      type="text"
                      placeholder="5:30 PM"
                      value={day.clockOut}
                      onChange={(e) => updateDay(day.id, 'clockOut', e.target.value)}
                      className="text-sm"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs text-muted-foreground">Lunch (min)</Label>
                    <Input
                      type="number"
                      min="0"
                      step="1"
                      placeholder="30"
                      value={day.lunchBreak}
                      onChange={(e) => updateDay(day.id, 'lunchBreak', e.target.value)}
                      className="text-sm"
                    />
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>

        {/* Wage Settings */}
        <div className="rounded-xl border border-border/50 bg-muted/20 p-4 space-y-4">
          <Label className="text-sm font-semibold">
            <DollarSign className="inline h-4 w-4 mr-1.5 text-muted-foreground" />
            Pay & Rounding Settings (Optional)
          </Label>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="hourlyRate" className="text-xs text-muted-foreground">
                <DollarSign className="inline h-3 w-3 mr-1" />
                Hourly Rate ($)
              </Label>
              <Input
                id="hourlyRate"
                type="number"
                min="0"
                step="0.01"
                placeholder="25.00"
                value={hourlyRate}
                onChange={(e) => setHourlyRate(e.target.value)}
                className="text-sm"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="otThreshold" className="text-xs text-muted-foreground">
                <Timer className="inline h-3 w-3 mr-1" />
                OT Threshold (hrs/wk)
              </Label>
              <Input
                id="otThreshold"
                type="number"
                min="0"
                step="1"
                placeholder="40"
                value={overtimeThreshold}
                onChange={(e) => setOvertimeThreshold(e.target.value)}
                className="text-sm"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="otMultiplier" className="text-xs text-muted-foreground">
                OT Rate Multiplier
              </Label>
              <Input
                id="otMultiplier"
                type="number"
                min="0"
                step="0.1"
                placeholder="1.5"
                value={overtimeMultiplier}
                onChange={(e) => setOvertimeMultiplier(e.target.value)}
                className="text-sm"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="punchRounding" className="text-xs text-muted-foreground">
                <Clock className="inline h-3 w-3 mr-1" />
                Punch Rounding
              </Label>
              <Select value={rounding} onValueChange={setRounding}>
                <SelectTrigger id="punchRounding" className="text-sm"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="0">Exact (no rounding)</SelectItem>
                  <SelectItem value="5">Nearest 5 minutes</SelectItem>
                  <SelectItem value="6">Nearest 6 min (1/10 hr)</SelectItem>
                  <SelectItem value="15">Nearest 15 min (7-minute rule)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>

        {/* Error Message */}
        {error && (
          <motion.div
            initial={{ opacity: 0, y: -5 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex items-center gap-2 text-red-500 text-sm rounded-lg bg-red-500/10 border border-red-500/20 px-4 py-3"
          >
            <AlertCircle className="h-4 w-4 shrink-0" />
            {error}
          </motion.div>
        )}

        {/* Action Buttons */}
        <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <TryExample onClick={handleTryExample} />
          <Button
            onClick={() => document.querySelector('.result-display')?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
            className="w-full sm:w-auto bg-gradient-to-r from-emerald-500 to-emerald-700 hover:from-emerald-600 hover:to-emerald-800 text-white shadow-lg shadow-emerald-500/25"
            size="lg"
          >
            Calculate Hours
          </Button>
        </div>
      </div>

      {/* Results */}
      {result && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="result-display mt-8" aria-live="polite"
        >
          <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/5 p-6 space-y-6">
            {/* Main Result */}
            <div className="text-center space-y-1">
              <p className="text-sm text-muted-foreground font-medium">
                Total Hours Worked
              </p>
              <p className="text-4xl font-bold text-emerald-600">
                {formatDecimalHours(result.totalDecimalHours)} hrs
              </p>
              <p className="text-xs text-muted-foreground">
                ({formatHHMM(Math.round(result.totalDecimalHours * 60))} in hours & minutes)
              </p>
              {(employeeName || payPeriodLabel) && (
                <p className="text-xs font-medium text-foreground pt-1">
                  {employeeName && <span>Employee: {employeeName}</span>}
                  {employeeName && payPeriodLabel && <span className="mx-2 text-muted-foreground">·</span>}
                  {payPeriodLabel && <span>Period: {payPeriodLabel}</span>}
                </p>
              )}
              <div className="flex items-center justify-center gap-2 pt-2 flex-wrap print:hidden">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleCopySummary}
                  className="h-7 text-[11px] px-2.5 border-emerald-500/30 bg-emerald-500/10 text-emerald-600 hover:bg-emerald-500/20"
                >
                  {copied ? (
                    <>
                      <Check className="h-3 w-3 mr-1" /> Copied Timesheet
                    </>
                  ) : (
                    <>
                      <Copy className="h-3 w-3 mr-1" /> Copy Summary
                    </>
                  )}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => window.print()}
                  className="h-7 text-[11px] px-2.5 border-border hover:bg-muted text-muted-foreground"
                >
                  <Printer className="h-3 w-3 mr-1" /> Print Timesheet
                </Button>
              </div>
              <p className="hidden">
              </p>
            </div>

            {/* Daily Hours Bar Chart */}
            {result.days.length > 0 && (
              <div className="space-y-3">
                <p className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                  <BarChartIcon className="h-4.5 w-4.5 text-primary" />
                  Hours Worked Per Day
                </p>
                <div className="h-64 w-full rounded-xl bg-muted/20 border border-border/50 p-4">
                  <ResponsiveContainer width="100%" height="100%">
                    <RechartsBarChart
                      data={result.days}
                      margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" vertical={false} />
                      <XAxis
                        dataKey="label"
                        tick={{ fill: '#888888', fontSize: 12 }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <YAxis
                        tick={{ fill: '#888888', fontSize: 12 }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <RechartsTooltip
                        formatter={(value: number) => [`${formatDecimalHours(value)} hrs`, 'Hours Worked']}
                        labelStyle={{ color: '#888888' }}
                        contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                        cursor={{ fill: 'rgba(255,255,255,0.05)' }}
                      />
                      <Bar dataKey="decimalHours" radius={[4, 4, 0, 0]} fill="#10b981" />
                    </RechartsBarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}

            {/* Daily Breakdown Table */}
            <div className="rounded-xl bg-background border border-border/50 overflow-hidden">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border/50 bg-muted/30">
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground">
                      Day
                    </th>
                    <th className="text-center px-3 py-3 font-medium text-muted-foreground">
                      In
                    </th>
                    <th className="text-center px-3 py-3 font-medium text-muted-foreground">
                      Out
                    </th>
                    <th className="text-center px-3 py-3 font-medium text-muted-foreground">
                      Lunch
                    </th>
                    <th className="text-right px-4 py-3 font-medium text-muted-foreground">
                      Hours
                    </th>
                    <th className="text-right px-4 py-3 font-medium text-muted-foreground">
                      Decimal
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/30">
                  {result.days.map((day) => (
                    <tr key={day.label}>
                      <td className="px-4 py-3 font-medium">{day.label}</td>
                      <td className="text-center px-3 py-3 text-muted-foreground">
                        {day.clockIn}
                      </td>
                      <td className="text-center px-3 py-3 text-muted-foreground">
                        {day.clockOut}
                      </td>
                      <td className="text-center px-3 py-3 text-muted-foreground">
                        {day.lunchBreak}m
                      </td>
                      <td className="text-right px-4 py-3">
                        {formatHHMM(Math.round(day.totalHours * 60))}
                      </td>
                      <td className="text-right px-4 py-3 font-mono font-medium">
                        {formatDecimalHours(day.decimalHours)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Hours Summary */}
            <div className="grid grid-cols-3 gap-4">
              <div className="rounded-xl bg-background border border-border/50 p-4 text-center">
                <p className="text-xs text-muted-foreground mb-1">Regular</p>
                <p className="text-xl font-bold">
                  {formatDecimalHours(result.totalRegularHours)}
                </p>
                <p className="text-xs text-muted-foreground">hrs</p>
              </div>
              <div className="rounded-xl bg-background border border-border/50 p-4 text-center">
                <p className="text-xs text-muted-foreground mb-1">Overtime</p>
                <p className="text-xl font-bold text-amber-600">
                  {formatDecimalHours(result.totalOvertimeHours)}
                </p>
                <p className="text-xs text-muted-foreground">hrs</p>
              </div>
              <div className="rounded-xl bg-background border border-border/50 p-4 text-center">
                <p className="text-xs text-muted-foreground mb-1">Total</p>
                <p className="text-xl font-bold text-emerald-600">
                  {formatDecimalHours(result.totalDecimalHours)}
                </p>
                <p className="text-xs text-muted-foreground">hrs</p>
              </div>
            </div>

            {/* Pay Breakdown */}
            {result.hourlyRate > 0 && (
              <div className="rounded-xl bg-background border border-border/50 p-4 space-y-3">
                <p className="text-sm font-semibold text-center">Earnings Breakdown</p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-center">
                  <div>
                    <p className="text-xs text-muted-foreground mb-0.5">Regular Pay</p>
                    <p className="text-lg font-bold">{formatCurrency(result.regularPay)}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground mb-0.5">
                      Overtime Pay ({result.overtimeMultiplier}x)
                    </p>
                    <p className="text-lg font-bold text-amber-600">
                      {formatCurrency(result.overtimePay)}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground mb-0.5">Total Pay</p>
                    <p className="text-lg font-bold text-emerald-600">
                      {formatCurrency(result.totalPay)}
                    </p>
                  </div>
                </div>
                <div className="flex justify-center pt-1">
                  <Badge variant="outline" className="text-xs">
                    Rate: {formatCurrency(result.hourlyRate)}/hr | OT after {result.overtimeThreshold} hrs/wk
                  </Badge>
                </div>
              </div>
            )}
          </div>
        </motion.div>
      )}
      </>)}
    </div>
  );
}
