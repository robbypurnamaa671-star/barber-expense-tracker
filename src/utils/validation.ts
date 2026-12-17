import type {
  AppSettings,
  Category,
  CategoryInput,
  PaymentMethod,
  ShopProfile,
  Transaction,
  TransactionInput,
} from '@/types';
import { isCurrencyCode } from './currency';
import { isValidISODate } from './date';

export const PAYMENT_METHODS: PaymentMethod[] = ['cash', 'bank', 'ewallet'];
export const MAX_AMOUNT = 9_999_999_999_999; // well inside Number.MAX_SAFE_INTEGER
export const MAX_DESCRIPTION = 120;
export const MAX_NOTES = 500;
export const MAX_CATEGORY_NAME = 40;

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const isNonEmptyString = (v: unknown): v is string => typeof v === 'string' && v.trim().length > 0;
const isTimestamp = (v: unknown) => typeof v === 'string' && !Number.isNaN(Date.parse(v));

export function isValidAmount(v: unknown): v is number {
  return typeof v === 'number' && Number.isInteger(v) && v > 0 && v <= MAX_AMOUNT;
}

export function isPaymentMethod(v: unknown): v is PaymentMethod {
  return typeof v === 'string' && (PAYMENT_METHODS as string[]).includes(v);
}

export function isValidTransaction(v: unknown): v is Transaction {
  if (!isObject(v)) return false;
  return (
    isNonEmptyString(v.id) &&
    (v.type === 'income' || v.type === 'expense') &&
    isValidAmount(v.amount) &&
    isNonEmptyString(v.categoryId) &&
    typeof v.description === 'string' &&
    typeof v.date === 'string' &&
    isValidISODate(v.date) &&
    isPaymentMethod(v.paymentMethod) &&
    (v.notes === undefined || typeof v.notes === 'string') &&
    isTimestamp(v.createdAt) &&
    isTimestamp(v.updatedAt)
  );
}

export function isValidCategory(v: unknown): v is Category {
  if (!isObject(v)) return false;
  return (
    isNonEmptyString(v.id) &&
    isNonEmptyString(v.name) &&
    (v.type === 'income' || v.type === 'expense') &&
    typeof v.icon === 'string' &&
    typeof v.color === 'string' &&
    /^#[0-9a-fA-F]{6}$/.test(v.color) &&
    typeof v.isDefault === 'boolean' &&
    isTimestamp(v.createdAt)
  );
}

export function isValidShopProfile(v: unknown): v is ShopProfile {
  return isObject(v) && typeof v.shopName === 'string' && typeof v.ownerName === 'string';
}

export function isValidSettings(v: unknown): v is AppSettings {
  return (
    isObject(v) &&
    isCurrencyCode(v.currency) &&
    (v.language === 'en' || v.language === 'id') &&
    (v.theme === 'dark' || v.theme === 'light' || v.theme === 'system') &&
    (v.dateFormat === 'long' || v.dateFormat === 'short' || v.dateFormat === 'iso') &&
    typeof v.showCurrencyDecimals === 'boolean' &&
    typeof v.onboardingCompleted === 'boolean'
  );
}

/** Error keys map to i18n messages. */
export type FieldErrors<K extends string> = Partial<Record<K, string>>;

export function validateTransactionInput(
  input: Partial<TransactionInput>,
): FieldErrors<'amount' | 'categoryId' | 'date' | 'paymentMethod' | 'description' | 'notes' | 'type'> {
  const errors: FieldErrors<'amount' | 'categoryId' | 'date' | 'paymentMethod' | 'description' | 'notes' | 'type'> = {};
  if (input.type !== 'income' && input.type !== 'expense') errors.type = 'error.type';
  if (typeof input.amount !== 'number' || Number.isNaN(input.amount)) errors.amount = 'error.amountRequired';
  else if (!isValidAmount(input.amount)) errors.amount = input.amount > MAX_AMOUNT ? 'error.amountTooLarge' : 'error.amountPositive';
  if (!isNonEmptyString(input.categoryId)) errors.categoryId = 'error.categoryRequired';
  if (!input.date || !isValidISODate(input.date)) errors.date = 'error.dateInvalid';
  if (!isPaymentMethod(input.paymentMethod)) errors.paymentMethod = 'error.paymentRequired';
  if ((input.description ?? '').length > MAX_DESCRIPTION) errors.description = 'error.descriptionTooLong';
  if ((input.notes ?? '').length > MAX_NOTES) errors.notes = 'error.notesTooLong';
  return errors;
}

export function validateCategoryInput(input: Partial<CategoryInput>): FieldErrors<'name' | 'type' | 'color'> {
  const errors: FieldErrors<'name' | 'type' | 'color'> = {};
  if (!isNonEmptyString(input.name)) errors.name = 'error.categoryNameRequired';
  else if (input.name.trim().length > MAX_CATEGORY_NAME) errors.name = 'error.categoryNameTooLong';
  if (input.type !== 'income' && input.type !== 'expense') errors.type = 'error.type';
  if (!input.color || !/^#[0-9a-fA-F]{6}$/.test(input.color)) errors.color = 'error.color';
  return errors;
}

export const hasErrors = (e: object) => Object.keys(e).length > 0;
