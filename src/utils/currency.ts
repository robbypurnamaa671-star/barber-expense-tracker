import type { CurrencyCode } from '@/types';

export interface CurrencyInfo {
  code: CurrencyCode;
  name: string;
  locale: string;
  /** Number of minor-unit digits used when storing amounts as integers. */
  decimals: number;
}

export const CURRENCIES: Record<CurrencyCode, CurrencyInfo> = {
  IDR: { code: 'IDR', name: 'Indonesian Rupiah', locale: 'id-ID', decimals: 0 },
  USD: { code: 'USD', name: 'US Dollar', locale: 'en-US', decimals: 2 },
  EUR: { code: 'EUR', name: 'Euro', locale: 'de-DE', decimals: 2 },
  GBP: { code: 'GBP', name: 'British Pound', locale: 'en-GB', decimals: 2 },
  MYR: { code: 'MYR', name: 'Malaysian Ringgit', locale: 'ms-MY', decimals: 2 },
  SGD: { code: 'SGD', name: 'Singapore Dollar', locale: 'en-SG', decimals: 2 },
};

export const CURRENCY_LIST = Object.values(CURRENCIES);

export function isCurrencyCode(value: unknown): value is CurrencyCode {
  return typeof value === 'string' && value in CURRENCIES;
}

const formatterCache = new Map<string, Intl.NumberFormat>();

function getFormatter(code: CurrencyCode, showDecimals: boolean, compact: boolean): Intl.NumberFormat {
  const key = `${code}|${showDecimals}|${compact}`;
  let f = formatterCache.get(key);
  if (!f) {
    const info = CURRENCIES[code];
    const digits = showDecimals ? info.decimals : 0;
    f = new Intl.NumberFormat(info.locale, {
      style: 'currency',
      currency: code,
      minimumFractionDigits: compact ? 0 : digits,
      maximumFractionDigits: compact ? 1 : digits,
      ...(compact ? { notation: 'compact' as const } : {}),
    });
    formatterCache.set(key, f);
  }
  return f;
}

/** Converts a stored integer (minor units) into a major-unit number. */
export function toMajor(amount: number, code: CurrencyCode): number {
  return amount / 10 ** CURRENCIES[code].decimals;
}

/** Converts a major-unit number (e.g. 12.5 USD) to stored integer minor units (1250). */
export function toMinor(value: number, code: CurrencyCode): number {
  return Math.round(value * 10 ** CURRENCIES[code].decimals);
}

/**
 * Formats a stored integer amount. IDR 75000 -> "Rp75.000".
 * Intl inserts a (non-breaking) space after "Rp" in id-ID; we remove it to match the local convention.
 */
export function formatCurrency(
  amount: number,
  code: CurrencyCode,
  opts: { showDecimals?: boolean; compact?: boolean; signed?: boolean } = {},
): string {
  const { showDecimals = true, compact = false, signed = false } = opts;
  const major = toMajor(Math.abs(amount), code);
  let out = getFormatter(code, showDecimals, compact).format(major);
  if (code === 'IDR') out = out.replace(/^Rp[\s\u00a0]+/, 'Rp');
  if (amount < 0) return `\u2212${out}`;
  if (signed && amount > 0) return `+${out}`;
  return out;
}

/**
 * Amount input conventions:
 * - Zero-decimal currencies (IDR): digits only, live-grouped with "." (e.g. "75.000").
 * - Other currencies: plain number with "." as decimal mark (a typed "," is accepted as decimal).
 */
const groupDigits = (digits: string, sep: string) => digits.replace(/\B(?=(\d{3})+(?!\d))/g, sep);

/** Parses user text into integer minor units. Returns NaN on invalid input. */
export function parseAmountInput(text: string, code: CurrencyCode): number {
  const decimals = CURRENCIES[code].decimals;
  const trimmed = text.replace(/[\s\u00a0]/g, '');
  if (trimmed === '') return NaN;
  if (decimals === 0) {
    const digits = trimmed.replace(/[.,]/g, '');
    if (!/^\d+$/.test(digits)) return NaN;
    return Number(digits);
  }
  const normalized = trimmed.replace(',', '.');
  if (!new RegExp(`^\\d+(\\.\\d{0,${decimals}})?$`).test(normalized)) return NaN;
  return toMinor(Number(normalized), code);
}

/** Formats stored minor units as editable input text, e.g. IDR 75000 -> "75.000", USD 1250 -> "12.5". */
export function formatAmountInput(amount: number, code: CurrencyCode): string {
  const decimals = CURRENCIES[code].decimals;
  if (decimals === 0) return groupDigits(String(Math.trunc(amount)), '.');
  return String(toMajor(amount, code));
}

/** Normalizes raw typing in the amount field. */
export function formatTypingAmount(raw: string, code: CurrencyCode): string {
  const decimals = CURRENCIES[code].decimals;
  if (decimals === 0) {
    const digits = raw.replace(/\D/g, '').replace(/^0+(?=\d)/, '').slice(0, 13);
    return groupDigits(digits, '.');
  }
  const text = raw.replace(/,/g, '.').replace(/[^\d.]/g, '');
  const [intRaw, ...rest] = text.split('.');
  const intPart = intRaw.replace(/^0+(?=\d)/, '').slice(0, 11);
  if (rest.length === 0) return intPart;
  return `${intPart || '0'}.${rest.join('').slice(0, decimals)}`;
}

export function currencySymbol(code: CurrencyCode): string {
  const parts = new Intl.NumberFormat(CURRENCIES[code].locale, { style: 'currency', currency: code }).formatToParts(0);
  return parts.find((p) => p.type === 'currency')?.value ?? code;
}
