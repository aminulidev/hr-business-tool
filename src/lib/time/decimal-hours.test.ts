import { describe, expect, it } from 'vitest';
import { clockDuration, decimalHours, parseBatch, parseDuration, roundSeconds, splitSeconds, toSeconds } from './decimal-hours';

describe('time to decimal hours', () => {
  it('divides the minutes by 60', () => {
    expect(decimalHours(toSeconds(7, 45))).toBe('7.75');
    expect(decimalHours(toSeconds(0, 20))).toBe('0.33');
    expect(decimalHours(toSeconds(8, 10))).toBe('8.17');
    expect(decimalHours(toSeconds(7, 59, 59))).toBe('8.00');
    expect(decimalHours(toSeconds(0, 20), 4)).toBe('0.3333');
  });

  it('goes back from decimal hours to a clock duration', () => {
    expect(clockDuration(7.75 * 3600)).toBe('7:45');
    expect(clockDuration(7.33 * 3600)).toBe('7:19:48');
    expect(splitSeconds(2.5 * 3600)).toEqual({ hours: 2, minutes: 30, seconds: 0 });
  });

  it('rounds to the nearest 5, 6 or 15 minutes with halves going up', () => {
    const at = (h: number, m: number, r: '5' | '6' | '15') => clockDuration(roundSeconds(toSeconds(h, m), r));
    expect([at(7, 52, '15'), at(7, 53, '15')]).toEqual(['7:45', '8:00']); // the 7-minute rule
    expect([at(8, 2, '6'), at(8, 3, '6')]).toEqual(['8:00', '8:06']);
    expect([at(8, 2, '5'), at(8, 3, '5')]).toEqual(['8:00', '8:05']);
    expect(roundSeconds(1234, 'none')).toBe(1234);
  });

  it('reads the ways a duration is written', () => {
    const s = toSeconds(7, 45);
    for (const t of ['7:45', '7h 45m', '7 hrs 45 min', '7 45', '7.75', ' 7H45M ', '465m']) expect(parseDuration(t), t).toBe(s);
    expect(parseDuration('7:45:30')).toBe(s + 30);
    expect(parseDuration('8h')).toBe(28800);
    expect(parseDuration('.5')).toBe(1800);
    for (const t of ['', '7:75', 'abc', '.', '7:', '-3', '7 80']) expect(parseDuration(t), t).toBeNull();
  });

  it('adds a batch and counts the lines it could not read', () => {
    const r = parseBatch('7:45\n8:10, 8h 30m\n\nlunch\n7.5');
    expect(r).toMatchObject({ readable: 4, unreadable: 1 });
    expect(clockDuration(r.totalSeconds)).toBe('31:55');
    expect(decimalHours(r.totalSeconds)).toBe('31.92');
  });
});
