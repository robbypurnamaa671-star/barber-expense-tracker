import { describe, expect, it } from 'vitest';
import { currentWeekRange, daysInRange, isValidISODate, previousMonthRange, toISODate } from './date';

describe('date utils', () => {
  it('uses local calendar dates', () => {
    expect(toISODate(new Date(2026, 11, 17, 23, 59))).toBe('2026-12-17');
  });
  it('validates real dates only', () => {
    expect(isValidISODate('2026-02-29')).toBe(false);
    expect(isValidISODate('2028-02-29')).toBe(true);
    expect(isValidISODate('17/12/2026')).toBe(false);
  });
  it('computes ranges', () => {
    expect(previousMonthRange(new Date(2027, 0, 10))).toEqual({ start: '2026-12-01', end: '2026-12-31' });
    expect(currentWeekRange(new Date(2026, 11, 17))).toEqual({ start: '2026-12-14', end: '2026-12-20' });
    expect(daysInRange({ start: '2026-03-01', end: '2026-03-31' })).toBe(31);
  });
});
