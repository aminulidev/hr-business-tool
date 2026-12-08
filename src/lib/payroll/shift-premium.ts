// ---------------------------------------------------------------------------
// Pay for a week with premium hours: shift differentials, night work, hazard pay
// ---------------------------------------------------------------------------
// The three calculators and their articles share this math. Overtime follows
// 29 CFR Part 778: shift differentials and hazard premiums are part of the
// regular rate (778.207(b)), and with more than one rate in a week the regular
// rate is the weighted average, total earnings ÷ total hours (778.115).

export type PremiumKind = 'percent' | 'hourly';

export interface PremiumHours {
  hours: number;
  /** Percent of the base rate, or dollars per hour */
  premium: number;
  kind: PremiumKind;
  /** The hours are already counted in another row, e.g. a weekend premium on top of a night shift */
  stacked?: boolean;
}

export interface PremiumWeekInput {
  baseRate: number;
  rows: PremiumHours[];
  /** A flat weekly amount paid for the work, such as a hazard stipend */
  lumpSum?: number;
  /** False for an employee who is exempt from overtime */
  overtime?: boolean;
}

/** Dollars per hour a premium adds to the base rate */
export const premiumPerHour = (baseRate: number, premium: number, kind: PremiumKind) => (kind === 'percent' ? (baseRate * premium) / 100 : premium);

export function premiumWeek({ baseRate, rows, lumpSum = 0, overtime = true }: PremiumWeekInput) {
  const totalHours = rows.reduce((sum, r) => sum + (r.stacked ? 0 : r.hours), 0);
  const basePay = baseRate * totalHours;
  const rowPremiums = rows.map((r) => premiumPerHour(baseRate, r.premium, r.kind) * r.hours);
  const premiumPay = rowPremiums.reduce((a, b) => a + b, 0) + lumpSum;
  const straightTime = basePay + premiumPay;
  const regularRate = totalHours > 0 ? straightTime / totalHours : 0;
  const overtimeHours = overtime ? Math.max(0, totalHours - 40) : 0;
  // Every hour is already paid once at straight time, so overtime adds the other half
  const overtimePremium = overtimeHours * regularRate * 0.5;
  const total = straightTime + overtimePremium;
  return {
    totalHours,
    basePay,
    rowPremiums,
    premiumPay,
    straightTime,
    regularRate,
    overtimeHours,
    overtimePremium,
    total,
    effectiveRate: totalHours > 0 ? total / totalHours : 0,
    /** What the week would pay without any premium, overtime included */
    withoutPremium: basePay + overtimeHours * baseRate * 0.5,
  };
}

// ── Clock times ────────────────────────────────────────────────────────────

const DAY = 1440;

/** "19:00" → 1140 minutes after midnight, or null */
export function parseClock(text: string): number | null {
  const m = text.match(/^(\d{1,2}):(\d{2})$/);
  if (!m || Number(m[1]) > 23 || Number(m[2]) > 59) return null;
  return Number(m[1]) * 60 + Number(m[2]);
}

/** Length of a shift in minutes; an end at or before the start is the next day */
export const shiftMinutes = (start: number, end: number) => (end <= start ? end + DAY : end) - start;

/** Minutes of a shift that fall inside a daily window such as 6 p.m. to 6 a.m. */
export function minutesInWindow(start: number, end: number, from: number, to: number): number {
  const shiftEnd = start + shiftMinutes(start, end);
  const length = shiftMinutes(from, to);
  let minutes = 0;
  // The window that began the day before, the one of the same day and the next one
  for (const open of [from - DAY, from, from + DAY]) {
    minutes += Math.max(0, Math.min(shiftEnd, open + length) - Math.max(start, open));
  }
  return minutes;
}

// ── Federal employees ──────────────────────────────────────────────────────

/** General Schedule night pay: 10% of basic pay for regularly scheduled work between 6 p.m. and 6 a.m. (5 U.S.C. 5545(a), 5 CFR 550.121) */
export const GS_NIGHT_PCT = 10;
export const GS_NIGHT_WINDOW = { from: 18 * 60, to: 6 * 60 };
/** Federal Wage System night shift differential (5 U.S.C. 5343(f), 5 CFR 532.505) */
export const WAGE_GRADE_SHIFTS = [
  { name: 'Second shift', pct: 7.5, from: 15 * 60, to: 0, window: '3 p.m. to midnight' },
  { name: 'Third shift', pct: 10, from: 23 * 60, to: 8 * 60, window: '11 p.m. to 8 a.m.' },
] as const;

/** General Schedule: hours of one shift that earn night pay, with any unpaid meal in the night part taken out */
export const gsNightHours = (start: number, end: number, nightMealMinutes = 0) =>
  Math.max(0, minutesInWindow(start, end, GS_NIGHT_WINDOW.from, GS_NIGHT_WINDOW.to) - nightMealMinutes) / 60;

/**
 * Wage grade: which differential a shift earns. It is paid for the whole shift
 * when the majority of its hours, "a number of whole hours greater than one-half
 * (including meal breaks)" in OPM's words, fall in one of the two periods.
 */
export function wageGradeShift(start: number, end: number): (typeof WAGE_GRADE_SHIFTS)[number] | null {
  const half = shiftMinutes(start, end) / 2;
  const eligible = WAGE_GRADE_SHIFTS.map((shift) => ({ shift, hours: Math.floor(minutesInWindow(start, end, shift.from, shift.to) / 60) })).filter((s) => s.hours * 60 > half);
  eligible.sort((a, b) => b.hours - a.hours || b.shift.pct - a.shift.pct);
  return eligible[0]?.shift ?? null;
}

/** Main duties in the hazard pay schedule for General Schedule employees: Appendix A to 5 CFR Part 550, Subpart I */
export const FEDERAL_HAZARDS = [
  { id: 'wildfire', duty: 'Fighting forest and range fires on the fireline', pct: 25 },
  { id: 'prescribed', duty: 'Prescribed wildland fire on the fireline (from the first pay period on or after September 14, 2026)', pct: 25 },
  { id: 'explosives', duty: 'Unstable, highly sensitive explosives or incendiary materials', pct: 25 },
  { id: 'toxic', duty: 'Toxic chemicals that could leak or spill', pct: 25 },
  { id: 'biological', duty: 'Virulent biologicals that protective devices do not fully stop', pct: 25 },
  { id: 'height', duty: 'Structures 50 feet or higher that are unstable, unguarded or worked in bad conditions', pct: 25 },
  { id: 'terrain', duty: 'Cliffs, narrow ledges and slopes with a danger of falls, rock falls or avalanches', pct: 25 },
  { id: 'trench', duty: 'Open trenches 15 feet or deeper before shoring is installed', pct: 25 },
  { id: 'tunnel', duty: 'Building or inspecting tunnels and shafts before they are lined', pct: 25 },
  { id: 'diving', duty: 'Diving at 20 feet or deeper, or in cold, fast or low-visibility water', pct: 25 },
  { id: 'unsafe', duty: 'Work in or next to a damaged building declared unsafe', pct: 25 },
  { id: 'asbestos', duty: 'Significant risk of airborne asbestos above the OSHA limit', pct: 8 },
  { id: 'altitude', duty: 'Land worksites above 12,795 feet with a same-day climb from much lower', pct: 8 },
  { id: 'hot', duty: 'Confined spaces hotter than 110 °F', pct: 4 },
] as const;

/** Federal hazard pay covers every hour in a pay status on the day, not only the hazardous ones (5 CFR 550.905) */
export function federalHazardPay(hourlyRate: number, days: number, hoursPerDay: number, pct: number) {
  const hours = days * hoursPerDay;
  const basePay = hourlyRate * hours;
  return { hours, basePay, differential: (basePay * pct) / 100, perHour: (hourlyRate * pct) / 100 };
}
