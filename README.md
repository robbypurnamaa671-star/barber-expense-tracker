# Barber Expense Tracker

Offline-first Android app for independent barbers and small barber shops to record daily income and expenses, see an estimated net, and back up their records. Built with React, TypeScript, Vite, Tailwind CSS, shadcn/ui-style components, Recharts and Capacitor.

*Track your money. Understand your spending. Grow your barber business.*

- **Fully offline.** No backend, no account, no login, no cloud, no analytics, no network requests. The Android manifest has no `INTERNET` permission.
- **Local storage only.** All data lives in the app WebView's LocalStorage, behind one storage service.
- **Languages:** English (default) and Bahasa Indonesia. **Currencies:** IDR (default), USD, EUR, GBP, MYR, SGD.

---

## 1. Requirements

| Tool | Version |
|---|---|
| Node.js | 22.12 or newer (Capacitor 8 CLI needs ≥ 22) |
| npm | 10+ |
| Android Studio | Recent stable (Ladybug or newer) with Android SDK 36 and a JDK 21 (bundled with Android Studio) |

## 2. Install and run in the browser

```bash
cd barber-expense-tracker
npm install
npm run dev          # http://localhost:5173
```

Other scripts:

```bash
npm run build        # type-check + production build into dist/
npm test             # unit tests (Vitest)
npm run preview      # serve the production build locally
```

## 3. Android (Capacitor)

The `android/` project is already generated and synced in this package. If you ever delete it, recreate it with `npx cap add android`.

```bash
npm install
npm run build
npx cap add android      # only if the android/ folder does not exist yet
npx cap sync android     # copies dist/ into the Android project
npx cap open android     # opens Android Studio
```

In Android Studio:

1. Wait for Gradle sync to finish (first time it downloads Gradle and Android libraries).
2. Plug in a phone with **USB debugging** on (Settings → About phone → tap Build number 7× → Developer options → USB debugging), or start an emulator.
3. Press **Run ▶** to install a debug build.
4. For a Play Store build: **Build → Generate Signed App Bundle / APK…**, choose **Android App Bundle**, create/select your upload keystore, build `release`. Keep the keystore safe: you need it for every future update.

After changing web code, always run `npm run build && npx cap sync android` before running again from Android Studio.

Android configuration already applied:

- `appId` `com.barberexpensetracker.app`, `appName` "Barber Expense Tracker", `webDir` `dist` (no remote server URL; the bundled build is loaded).
- `INTERNET` permission removed (`tools:node="remove"`). Storage permissions only for Android ≤ 10, used to save backup files into Documents.
- `android:allowBackup="false"` so Android does not copy financial data to Google's cloud backup. Use the app's own JSON backup instead.
- `windowSoftInputMode="adjustResize"` so the keyboard does not cover form fields.
- Edge-to-edge with safe-area insets (Capacitor SystemBars `insetsHandling: 'css'`); status bar icon colour follows the app theme.
- Hardware/gesture back button: closes an open sheet/dialog → goes back → from a tab returns Home → on Home, press twice to exit.
- Launcher icons and splash screens generated from `assets/`.

## 4. Project structure

```
src/
  components/
    layout/        AppLayout, BottomNavigation, AddSheet, PageHeader, AndroidBackHandler
    dashboard/     SummaryCard, MonthlyOverview, RecentTransactions, FinancialInsight
    transactions/  TransactionForm, TransactionItem, TransactionFilter, TransactionDetails, CategoryQuickAdd
    reports/       IncomeExpenseChart, ExpenseBreakdown, FinancialSummary
    common/        EmptyState, ConfirmDialog, CurrencyDisplay, LoadingState, CategoryIcon, RecoveryScreen
    ui/            shadcn/ui-style primitives (button, card, input, dialog, select, segmented, switch, label)
  pages/           Onboarding, Dashboard, Transactions, AddIncome, AddExpense, EditTransaction,
                   TransactionDetail, Reports, Categories, Settings, Backup
  services/        storage.ts, transactionService.ts, categoryService.ts, settingsService.ts,
                   financeService.ts, backupService.ts, fileService.ts (+ *.test.ts)
  contexts/        SettingsContext, TransactionContext, CategoryContext
  hooks/           useSettings, useTransactions, useCategories, useNow, useThemeColors
  i18n/            en.ts, id.ts
  types/           index.ts
  utils/           currency.ts, date.ts, validation.ts, id.ts, transactionFilter.ts
  dev/seed.ts      demo data (development builds only)
android/           Capacitor Android project (open in Android Studio)
assets/            source images for icon & splash
scripts/smoke-test.mjs  optional end-to-end browser check
```

Routes (hash router, so it works from the bundled files): `/onboarding`, `/dashboard`, `/transactions`, `/transactions/:id`, `/transactions/:id/edit`, `/add-income`, `/add-expense`, `/reports`, `/categories`, `/settings`, `/backup`.

## 5. Data architecture

- **Only `services/storage.ts` touches `localStorage`.** Keys: `barber_app_settings`, `barber_shop_profile`, `barber_transactions`, `barber_categories`, `barber_storage_version`, `barber_backup_metadata`.
- `transactionService`, `categoryService`, `settingsService` and `backupService` do all reads/writes through it. Contexts call the services, then re-read storage, so UI state always matches what was saved (no manual refresh).
- **Totals are never stored.** `financeService.ts` computes everything (daily, monthly, ranges, categories, averages, best/worst day, previous-month comparison, chart series, insights) from the saved transactions, using local calendar dates.
- **Amounts are integers** in the smallest unit (whole rupiah for IDR, cents for USD/EUR/GBP/MYR/SGD).
- **IDs** use `crypto.randomUUID()` with a v4 fallback; never array indexes. Default categories have stable ids (`inc-haircut`, `exp-rent`, …) so backups merge cleanly.
- **Schema versioning:** `barber_storage_version` + an ordered migration table in `storage.ts`. Data from a newer app version is refused rather than misread.
- **Corruption handling:** on startup every key is validated. If anything can't be read, a recovery screen appears instead of the app. Nothing is overwritten: the user can save a raw copy, keep only the valid records, or reset just the damaged section.
- **Quota errors** are caught and shown as "Device storage is full".
- To move to IndexedDB or Capacitor SQLite later, replace the internals of `storage.ts` (and make the service calls async); pages and calculations don't change.

### Categories
Default categories can be renamed/recoloured but not deleted. A custom category that is used by transactions can only be deleted after choosing another category of the same type to move those transactions to, so no record ever points at a missing category.

### Backup & restore
- **Export JSON**: profile, transactions, categories, settings, storage version, timestamp. On Android it is saved to `Documents/BarberExpenseTracker/` (falls back to app storage on devices that block it) and can also be sent through the Android share sheet. In a browser it downloads.
- **Import JSON**: the file is fully validated (JSON syntax, app name, backup version, profile, settings, every category and transaction, duplicate ids, category references) before anything is shown. The user then picks **Merge** (by unique id; newer `updatedAt` wins; same-named categories are mapped together) or **Replace**. All keys are written together and rolled back if a write fails, so a failed import never damages existing data.
- **Export CSV**: Date, Type, Description, Category, Amount, Payment Method, Notes. RFC 4180 quoting for commas, quotes and newlines; UTF-8 BOM for Excel; formula-injection guard.

### Demo data
In `npm run dev`, Settings shows **Load demo transactions**. Demo records get a `demo-` id prefix and can be removed with **Remove demo transactions**. Production builds never load demo data; onboarding starts clean.

## 6. Tests

```bash
npm test
```

51 unit tests cover: no transactions, income only, expenses only, zero income (ratio N/A), multiple transactions, month and year boundaries, inclusive date ranges, averages over elapsed days, best/worst day, chart buckets, insights, editing (same id, no duplicates, totals move), deleting (totals update), validation, storage corruption/versioning/rollback, category rules, backup round-trip, merge without duplicates, invalid imports leaving data untouched, CSV escaping, currency parsing/formatting, date utilities and search/filter/sort.

Optional browser smoke test (37 checks through the real UI at phone size, including persistence after reload, offline/no network requests, and no horizontal overflow at 320 px):

```bash
npm i -D playwright-core
npm run build && npx vite preview --port 4173 &
node scripts/smoke-test.mjs
```

## 7. Manual testing checklist (on a phone)

- [ ] First launch shows onboarding; shop name is required; currency/language apply.
- [ ] Add income and expense; amount keypad is numeric; totals on Home are correct.
- [ ] Double-tapping Save creates only one record.
- [ ] Edit a transaction → no duplicate, Home/Reports update. Delete → confirmation, totals update.
- [ ] History: search, type/category/date filters, newest/oldest sort, totals row.
- [ ] Reports: This Week / This Month / Last Month / This Year / Custom; charts and insights.
- [ ] Categories: add, rename, recolour; delete a used custom category (moves transactions).
- [ ] Settings: theme, language, date format persist after closing the app.
- [ ] Export JSON (find it in Files → Documents/BarberExpenseTracker), share it, Clear All Data, Import → Replace restores everything.
- [ ] Import the same file with Merge → no duplicates. Import a random file → error, data unchanged.
- [ ] Export CSV opens in a spreadsheet app.
- [ ] Airplane mode on: every screen works.
- [ ] Force-close and reopen, restart the phone: data still there.
- [ ] Back button: closes sheets, returns Home from tabs, double-press exits on Home.
- [ ] Keyboard does not cover the field being typed in; bottom nav never covers content.

## 8. Known limitations

- **No APK was built in the development environment** (the Android SDK could not be downloaded there). The Android project is generated, configured and synced; build it in Android Studio as described above.
- LocalStorage is **not encrypted**. Anyone with access to the unlocked device or its app data could read the records. The app says this in Settings.
- LocalStorage is cleared if the user uninstalls the app or uses "Clear storage" in Android settings, and Android cloud backup is deliberately off. Regular JSON backups are the safeguard.
- Changing currency does not convert amounts (a warning explains this; switching between IDR and a 2-decimal currency changes how existing amounts display).
- LocalStorage holds roughly 5 MB, which is tens of thousands of transactions; fine for a single shop for years, but the storage layer is isolated for a later move to SQLite/IndexedDB.
- Cloud sync is a "Coming soon" placeholder only; it makes no network calls.
