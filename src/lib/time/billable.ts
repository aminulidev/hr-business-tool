// Billable time: rounding entries to a billing increment, utilization, and what
// a yearly target means per week and day. Used by the billable hours calculator
// and its article.

export const INCREMENTS = [6, 10, 15, 30, 1] as const;

/** Minutes billed for a task: any part of an increment counts as a whole one */
export const roundUpMinutes = (minutes: number, increment: number) => Math.max(0, Math.ceil(minutes / increment - 1e-9)) * increment;

/**
 * Read one line of a time log: a duration, then an optional note. A bare whole
 * number is minutes ("12 call with client"); "1:25", "1h 25m" and "1.4" are
 * hours. Returns null when the line does not start with a duration.
 */
export function parseEntry(line: string): { minutes: number; note: string } | null {
  const m = line.trim().match(/^(?:(\d+):([0-5]\d)|(\d+(?:\.\d+)?)\s*h(?:ours?|rs?)?(?:\s*(\d+)\s*m(?:in(?:ute)?s?)?)?|(\d+\.\d+)|(\d+)\s*(?:m(?:in(?:ute)?s?)?)?)(?=$|[\s,;–-])[\s,;–-]*(.*)$/i);
  if (!m) return null;
  const n = (s: string | undefined) => Number(s ?? 0);
  const minutes = m[1] !== undefined ? n(m[1]) * 60 + n(m[2]) : m[3] !== undefined ? n(m[3]) * 60 + n(m[4]) : m[5] !== undefined ? n(m[5]) * 60 : n(m[6]);
  return { minutes: Math.round(minutes * 100) / 100, note: m[7] };
}

export function billEntries(log: string, increment: number, rate: number) {
  const lines = log.split(/\r?\n/).map((l) => l.trim()).filter(Boolean).map((text) => {
    const entry = parseEntry(text);
    if (!entry) return { text, minutes: null, note: '', billedHours: 0, fee: 0 };
    const billedHours = roundUpMinutes(entry.minutes, increment) / 60;
    return { text, minutes: entry.minutes, note: entry.note, billedHours, fee: billedHours * rate };
  });
  const actualMinutes = lines.reduce((s, l) => s + (l.minutes ?? 0), 0);
  const billedHours = lines.reduce((s, l) => s + l.billedHours, 0);
  return { lines, actualMinutes, billedHours, fee: billedHours * rate, roundingHours: billedHours - actualMinutes / 60 };
}

export type Period = 'week' | 'month' | 'year';

export interface UtilizationInput {
  totalHours: number;
  nonBillableHours: number;
  rate: number;
  period: Period;
  /** Weeks worked in a year, after vacation and holidays */
  weeks: number;
  /** Share of the billable value that is finally paid, in percent */
  collectedPct?: number;
}

export function computeUtilization({ totalHours, nonBillableHours, rate, period, weeks, collectedPct = 100 }: UtilizationInput) {
  const billable = Math.max(0, totalHours - nonBillableHours);
  const perYear = period === 'week' ? weeks : period === 'month' ? (weeks * 12) / 52 : 1;
  const value = billable * rate;
  const collected = (value * collectedPct) / 100;
  return {
    billable,
    utilization: totalHours > 0 ? (billable / totalHours) * 100 : 0,
    value,
    collected,
    /** Money received for every hour worked, billable or not */
    effectiveRate: totalHours > 0 ? collected / totalHours : 0,
    yearHours: billable * perYear,
    yearCollected: collected * perYear,
  };
}

export interface TargetInput {
  /** Billable hours required in a year */
  target: number;
  vacationDays: number;
  holidays: number;
  /** Share of the working day that is billable, in percent */
  utilizationPct: number;
  rate?: number;
}

/** 52 weeks of 5 days, less vacation and holidays */
export function billableTarget({ target, vacationDays, holidays, utilizationPct, rate = 0 }: TargetInput) {
  const days = Math.max(0, 260 - vacationDays - holidays);
  const perDay = days > 0 ? target / days : 0;
  const atWorkPerDay = utilizationPct > 0 ? perDay / (utilizationPct / 100) : 0;
  return { days, perDay, perWeek: perDay * 5, perMonth: target / 12, atWorkPerDay, atWorkPerWeek: atWorkPerDay * 5, value: target * rate };
}

/** Clio, 2025 Legal Trends Report, pages 122–123: averages for law firms, as shares of an eight-hour day, of that work and of the bill. The hours are the ones the report prints; the rounded percentages give 0.1 more. */
export const CLIO_2025 = { utilizationPct: 38, realizationPct: 88, collectionPct: 93, invoicedHours: 2.6, collectedHours: 2.4 };
export const CLIO_2016 = { utilizationPct: 28, realizationPct: 76, collectionPct: 87, collectedHours: 1.5 };
