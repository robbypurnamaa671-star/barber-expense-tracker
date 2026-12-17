export type TransactionType = 'income' | 'expense';
export type PaymentMethod = 'cash' | 'bank' | 'ewallet';

export interface Transaction {
  id: string;
  type: TransactionType;
  /** Integer amount in the smallest practical unit (whole rupiah for IDR, cents for USD/EUR...). */
  amount: number;
  categoryId: string;
  description: string;
  /** Local calendar date, ISO format YYYY-MM-DD. */
  date: string;
  paymentMethod: PaymentMethod;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export type TransactionInput = Omit<Transaction, 'id' | 'createdAt' | 'updatedAt'>;

export interface Category {
  id: string;
  name: string;
  type: TransactionType;
  icon: string;
  color: string;
  isDefault: boolean;
  createdAt: string;
}

export type CategoryInput = Pick<Category, 'name' | 'type' | 'icon' | 'color'>;

export type CurrencyCode = 'IDR' | 'USD' | 'EUR' | 'GBP' | 'MYR' | 'SGD';
export type LanguageCode = 'en' | 'id';
export type ThemeMode = 'dark' | 'light' | 'system';
export type DateFormat = 'long' | 'short' | 'iso';

export interface ShopProfile {
  shopName: string;
  ownerName: string;
}

export interface AppSettings {
  currency: CurrencyCode;
  language: LanguageCode;
  theme: ThemeMode;
  dateFormat: DateFormat;
  /** Show decimals for currencies that have minor units. */
  showCurrencyDecimals: boolean;
  onboardingCompleted: boolean;
}

export interface BackupMetadata {
  lastExportAt?: string;
  lastImportAt?: string;
}

export interface BackupFile {
  appName: 'Barber Expense Tracker';
  backupVersion: number;
  storageVersion: number;
  exportedAt: string;
  shopProfile: ShopProfile;
  transactions: Transaction[];
  categories: Category[];
  settings: AppSettings;
}

export interface DateRange {
  /** Inclusive, YYYY-MM-DD */
  start: string;
  /** Inclusive, YYYY-MM-DD */
  end: string;
}
