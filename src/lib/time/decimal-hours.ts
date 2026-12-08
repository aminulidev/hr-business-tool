// Clock time ↔ decimal hours, for the time to decimal calculator.
// Durations are held in seconds so nothing is lost between the two forms.

export type Rounding = 'none' | '5' | '6' | '15';

/** Round a duration to the nearest 5, 6 or 15 minutes; a half goes up, as time clocks do */
export function roundSeconds(seconds: number, rounding: Rounding): number {
  if (rounding === 'none') return seconds;
  const step = Number(rounding) * 60;
  return Math.floor(seconds / step + 0.5) * step;
}

export const toSeconds = (hours: number, minutes: number, seconds = 0) => hours * 3600 + minutes * 60 + seconds;

/** Decimal hours rounded to two places, the form payroll systems take */
export const decimalHours = (seconds: number, places = 2) => (Math.round((seconds / 3600) * 10 ** places + 1e-9) / 10 ** places).toFixed(places);

/** 27900 → { hours: 7, minutes: 45, seconds: 0 } */
export function splitSeconds(total: number): { hours: number; minutes: number; seconds: number } {
  const t = Math.round(total);
  return { hours: Math.floor(t / 3600), minutes: Math.floor((t % 3600) / 60), seconds: t % 60 };
}

/** "7:45", or "7:45:30" when there are seconds */
export function clockDuration(total: number): string {
  const { hours, minutes, seconds } = splitSeconds(total);
  const two = (n: number) => String(n).padStart(2, '0');
  return `${hours}:${two(minutes)}${seconds ? `:${two(seconds)}` : ''}`;
}

/**
 * Read one duration as people write it on a time sheet: "7:45", "7:45:30",
 * "7h 45m", "7 45", "45m", "7h", or decimal hours such as "7.75".
 * Returns seconds, or null when the text is not a duration.
 */
export function parseDuration(text: string): number | null {
  const s = text.trim().toLowerCase();
  if (!s) return null;
  const colon = s.match(/^(\d{1,4}):(\d{1,2})(?::(\d{1,2}))?$/);
  if (colon) {
    const [h, m, sec] = [Number(colon[1]), Number(colon[2]), Number(colon[3] ?? 0)];
    return m < 60 && sec < 60 ? toSeconds(h, m, sec) : null;
  }
  const words = s.match(/^(?:(\d{1,4})\s*(?:h|hr|hrs|hour|hours))?\s*(?:(\d{1,4})\s*(?:m|min|mins|minute|minutes))?$/);
  if (words && (words[1] !== undefined || words[2] !== undefined)) return toSeconds(Number(words[1] ?? 0), Number(words[2] ?? 0));
  const spaced = s.match(/^(\d{1,4})\s+(\d{1,2})$/);
  if (spaced) return Number(spaced[2]) < 60 ? toSeconds(Number(spaced[1]), Number(spaced[2])) : null;
  const decimal = s.match(/^\d{0,4}(?:\.\d+)?$/);
  return decimal && /\d/.test(s) ? Math.round(Number(s) * 3600) : null;
}

export interface BatchLine {
  text: string;
  /** Seconds after rounding, or null when the line could not be read */
  seconds: number | null;
}

export interface BatchResult {
  lines: BatchLine[];
  /** Exact total of the rounded lines */
  totalSeconds: number;
  readable: number;
  unreadable: number;
}

/** One duration per line (or separated by commas); blank entries are skipped */
export function parseBatch(text: string, rounding: Rounding = 'none'): BatchResult {
  const lines = text
    .split(/[\n,;]+/)
    .map((t) => t.trim())
    .filter(Boolean)
    .map((t) => {
      const seconds = parseDuration(t);
      return { text: t, seconds: seconds === null ? null : roundSeconds(seconds, rounding) };
    });
  const readable = lines.filter((l) => l.seconds !== null);
  return {
    lines,
    totalSeconds: readable.reduce((sum, l) => sum + l.seconds!, 0),
    readable: readable.length,
    unreadable: lines.length - readable.length,
  };
}
