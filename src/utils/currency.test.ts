import { describe, expect, it } from 'vitest';
import { formatAmountInput, formatCurrency, formatTypingAmount, parseAmountInput } from './currency';

describe('currency', () => {
  it('formats IDR as Rp75.000', () => {
    expect(formatCurrency(75_000, 'IDR')).toBe('Rp75.000');
    expect(formatCurrency(-75_000, 'IDR')).toBe('\u2212Rp75.000');
  });
  it('formats USD from cents', () => {
    expect(formatCurrency(1250, 'USD')).toBe('$12.50');
  });
  it('parses typed amounts into integer minor units', () => {
    expect(parseAmountInput('75.000', 'IDR')).toBe(75_000);
    expect(parseAmountInput('12.5', 'USD')).toBe(1250);
    expect(parseAmountInput('12,50', 'EUR')).toBe(1250);
    expect(parseAmountInput('12.505', 'USD')).toBeNaN();
    expect(parseAmountInput('', 'IDR')).toBeNaN();
    expect(parseAmountInput('abc', 'IDR')).toBeNaN();
  });
  it('live-formats typing', () => {
    expect(formatTypingAmount('75000', 'IDR')).toBe('75.000');
    expect(formatTypingAmount('0075', 'IDR')).toBe('75');
    expect(formatTypingAmount('12,345', 'USD')).toBe('12.34');
    expect(formatAmountInput(75_000, 'IDR')).toBe('75.000');
    expect(formatAmountInput(1250, 'USD')).toBe('12.5');
  });
});
