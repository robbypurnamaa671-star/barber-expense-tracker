// Browser smoke test (optional). Needs: npm i -D playwright-core, a Chrome/Chromium install, and `npm run build && npx vite preview --port 4173` running.
// Run: node scripts/smoke-test.mjs   (CHROME_PATH=/path/to/chrome to override)
import { chromium } from 'playwright-core';
import fs from 'node:fs';
const base = process.env.BASE_URL ?? 'http://localhost:4173/';
const chrome = process.env.CHROME_PATH ?? '/usr/bin/google-chrome';
fs.mkdirSync('./e2e-output/shots', { recursive: true });
const browser = await chromium.launch({ executablePath: chrome, args: ['--no-sandbox'] });
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, acceptDownloads: true, locale: 'en-US' });
const page = await ctx.newPage();
const external = [];
page.on('request', (r) => { if (!r.url().startsWith(base) && !r.url().startsWith('data:') && !r.url().startsWith('blob:')) external.push(r.url()); });
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
const shot = (n) => page.screenshot({ path: `./e2e-output/shots/${n}.png` });
const check = (cond, msg) => { console.log((cond ? 'PASS ' : 'FAIL ') + msg); };

await page.goto(base);
await page.waitForURL(/onboarding/);
await shot('01-onboarding');
await page.getByRole('button', { name: 'Get Started' }).click();
check(await page.getByText('Please enter your shop name.').isVisible(), 'onboarding requires shop name');
await page.getByLabel('Shop name').fill('Radit Barber Shop');
await page.getByLabel('Owner name').fill('Radit');
await page.getByRole('button', { name: 'Get Started' }).click();
await page.waitForURL(/dashboard/);
await shot('02-dashboard-empty');
check(await page.getByText('Your financial journey starts here.').isVisible(), 'dashboard empty state');

// add income
await page.getByRole('button', { name: 'Add Income' }).first().click();
await page.waitForURL(/add-income/);
await page.getByRole('button', { name: 'Save Income' }).click();
check(await page.getByText('Enter an amount.').isVisible(), 'amount validation');
check(await page.getByText('Choose a category.').isVisible(), 'category validation');
await page.locator('#amount').fill('850000');
check((await page.locator('#amount').inputValue()) === '850.000', 'amount live-formatted 850.000');
await page.getByRole('radio', { name: 'Haircut' }).click();
await page.getByLabel(/Description/).fill('Haircuts today');
await shot('03-add-income');
await page.getByRole('button', { name: 'Save Income' }).dblclick();
await page.waitForURL(/dashboard/);
// add expense via nav add sheet
await page.getByRole('button', { name: 'Add', exact: true }).click();
await shot('04-add-sheet');
await page.getByRole('button', { name: /Add Expense/ }).last().click();
await page.waitForURL(/add-expense/);
await page.locator('#amount').fill('175000');
await page.getByRole('radio', { name: 'Shop Supplies' }).click();
await page.getByLabel(/Description/).fill('Hair wax, "strong", pack');
await page.getByRole('button', { name: 'Save Expense' }).click();
await page.waitForURL(/dashboard/);
await page.waitForTimeout(300);
await shot('05-dashboard');
const body = await page.locator('main').innerText();
check(body.includes('Rp850.000') && body.includes('Rp175.000') && body.includes('Rp675.000'), 'dashboard today totals 850k/175k/675k');
const txs = await page.evaluate(() => JSON.parse(localStorage.getItem('barber_transactions')));
check(txs.length === 2, `exactly 2 transactions stored despite double click (got ${txs.length})`);

// persistence after reload
await page.reload();
await page.waitForURL(/dashboard/);
check((await page.locator('main').innerText()).includes('Rp675.000'), 'data persists after reload');

// history + search + filter
await page.getByRole('link', { name: 'History' }).click();
await page.waitForURL(/transactions/);
await page.waitForTimeout(200);
await shot('06-history');
await page.getByLabel(/Search description/).fill('wax');
await page.waitForTimeout(100);
check((await page.getByText('Showing 1').count()) === 1, 'search narrows to 1');
await page.getByLabel(/Search description/).fill('zzz');
check(await page.getByText('No matching transactions').isVisible(), 'no results state');
await page.getByLabel(/Search description/).fill('');
await page.getByRole('radiogroup', { name: 'Type' }).getByRole('radio', { name: 'Income' }).click();
await page.waitForTimeout(200);
check((await page.getByText('Showing 1').count()) === 1, 'type filter income');
await page.getByRole('radiogroup', { name: 'Type' }).getByRole('radio', { name: 'All' }).click();

// detail, edit
await page.getByText('Haircuts today').click();
await page.waitForURL(/transactions\/.+/);
await shot('07-detail');
await page.getByRole('button', { name: 'Edit' }).click();
await page.waitForURL(/edit/);
check((await page.locator('#amount').inputValue()) === '850.000', 'edit form prefilled');
await page.locator('#amount').fill('900000');
await page.getByRole('button', { name: 'Save Changes' }).click();
await page.waitForURL(/transactions\/[^/]+$/);
const txs2 = await page.evaluate(() => JSON.parse(localStorage.getItem('barber_transactions')));
check(txs2.length === 2 && txs2.some((t) => t.amount === 900000), 'edit updated in place, no duplicate');

// delete expense
await page.goto(base + '#/transactions');
await page.getByText('Hair wax, "strong", pack').click();
await page.getByRole('button', { name: 'Delete' }).click();
await shot('08-delete-confirm');
await page.getByRole('dialog').getByRole('button', { name: 'Delete' }).click();
await page.waitForURL(/transactions$/);
const txs3 = await page.evaluate(() => JSON.parse(localStorage.getItem('barber_transactions')));
check(txs3.length === 1, 'delete removed transaction');
await page.getByRole('link', { name: 'Home' }).click();
check((await page.locator('main').innerText()).includes('Rp900.000'), 'dashboard recalculated after edit+delete');

// load demo data (dev only button not in prod build) -> inject via storage
await page.evaluate(() => {
  const list = JSON.parse(localStorage.getItem('barber_transactions'));
  const d = (n) => { const x = new Date(); x.setDate(x.getDate() - n); return x.toISOString().slice(0, 10); };
  const now = new Date().toISOString();
  const mk = (id, type, amount, categoryId, days, description) => ({ id, type, amount, categoryId, description, date: d(days), paymentMethod: 'cash', createdAt: now, updatedAt: now });
  list.push(mk('x1', 'expense', 1500000, 'exp-rent', 2, 'Rent'), mk('x2', 'expense', 200000, 'exp-electricity', 3, 'Electricity'), mk('x3', 'income', 400000, 'inc-beard', 4, 'Beards'), mk('x4', 'income', 2000000, 'inc-haircut', 35, 'Last month'));
  localStorage.setItem('barber_transactions', JSON.stringify(list));
});
await page.reload();
await page.waitForTimeout(300);
await page.screenshot({ path: './e2e-output/shots/09-dashboard-full.png', fullPage: true });

await page.getByRole('link', { name: 'Reports' }).click();
await page.waitForTimeout(600);
await page.screenshot({ path: './e2e-output/shots/10-reports.png', fullPage: true });
check((await page.locator('main').innerText()).includes('Estimated Net'), 'reports render');
await page.getByRole('radio', { name: 'This Year' }).click();
await page.waitForTimeout(300);
await page.getByRole('radio', { name: 'Custom' }).click();
await page.locator('#r-from').fill('2026-12-20');
await page.locator('#r-to').fill('2026-12-01');
check(await page.getByText('The start date must be on or before').isVisible(), 'custom range validation');

// categories
await page.goto(base + '#/categories');
await page.getByRole('button', { name: 'Add category' }).last().click();
await page.getByLabel('Name').fill('Kids Haircut');
await shot('11-category-editor');
await page.getByRole('dialog').getByRole('button', { name: 'Save' }).click();
check(await page.getByText('Kids Haircut').isVisible(), 'custom category created');
await page.screenshot({ path: './e2e-output/shots/12-categories.png', fullPage: true });

// backup export
await page.goto(base + '#/backup');
const [dl] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: /Export JSON Backup/ }).click()]);
const backupPath = './e2e-output/backup.json';
await dl.saveAs(backupPath);
const backup = JSON.parse(fs.readFileSync(backupPath, 'utf8'));
check(backup.appName === 'Barber Expense Tracker' && backup.transactions.length === 5, 'JSON backup exported with 5 transactions');
const [dl2] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: /Export CSV/ }).click()]);
await dl2.saveAs('./e2e-output/tx.csv');
const csv = fs.readFileSync('./e2e-output/tx.csv', 'utf8');
check(csv.split('\r\n').length === 7, 'CSV export has header + 5 rows');
await shot('13-backup');

// invalid import keeps data
fs.writeFileSync('./e2e-output/bad.json', '{"appName":"Barber Expense Tracker","backupVersion":1,"transactions":[{"id":1}],"categories":[]}');
const before = await page.evaluate(() => localStorage.getItem('barber_transactions'));
await page.locator('input[type=file]').setInputFiles('./e2e-output/bad.json');
await page.waitForTimeout(300);
check((await page.evaluate(() => localStorage.getItem('barber_transactions'))) === before, 'invalid import leaves data untouched');

// clear all then restore
await page.goto(base + '#/settings');
await page.getByRole('button', { name: /Clear All Data/ }).click();
await page.getByLabel('Type DELETE to confirm').fill('DELETE');
await page.getByRole('dialog').getByRole('button', { name: 'Clear All Data' }).click();
await page.waitForURL(/onboarding/);
check(true, 'clear all → onboarding');
await page.getByLabel('Shop name').fill('Temp');
await page.getByRole('button', { name: 'Get Started' }).click();
await page.goto(base + '#/backup');
await page.locator('input[type=file]').setInputFiles(backupPath);
await page.getByRole('radio', { name: /Replace existing data/ }).click();
await shot('14-import-dialog');
await page.getByRole('dialog').getByRole('button', { name: 'Import' }).click();
await page.waitForTimeout(300);
const restored = await page.evaluate(() => [JSON.parse(localStorage.getItem('barber_transactions')).length, JSON.parse(localStorage.getItem('barber_shop_profile')).shopName]);
check(restored[0] === 5 && restored[1] === 'Radit Barber Shop', 'replace import restored 5 tx + profile');
await page.locator('input[type=file]').setInputFiles(backupPath);
await page.getByRole('dialog').getByRole('button', { name: 'Import' }).click();
await page.waitForTimeout(300);
const merged = await page.evaluate(() => JSON.parse(localStorage.getItem('barber_transactions')).length);
check(merged === 5, 'merge import does not duplicate');

// settings, language, light theme
await page.goto(base + '#/settings');
await page.screenshot({ path: './e2e-output/shots/15-settings.png', fullPage: true });
await page.getByLabel('Language').selectOption('id');
await page.getByRole('radio', { name: 'Terang' }).click();
await page.goto(base + '#/dashboard');
await page.waitForTimeout(300);
await shot('16-dashboard-id-light');
check((await page.locator('main').innerText()).includes('Pemasukan Hari Ini'), 'Indonesian language applied');
await page.reload();
check(await page.evaluate(() => document.documentElement.classList.contains('light')), 'theme persists after reload');

// corrupted storage → recovery screen
await page.evaluate(() => localStorage.setItem('barber_transactions', '{broken'));
await page.reload();
await page.waitForTimeout(300);
await shot('17-recovery');
check((await page.locator('body').innerText()).includes('Transaksi'), 'recovery screen shown for corrupted data');
check((await page.evaluate(() => localStorage.getItem('barber_transactions'))) === '{broken', 'corrupted data not overwritten');

// horizontal overflow check on small screen
await page.evaluate(() => localStorage.clear());
await page.setViewportSize({ width: 320, height: 640 });
await page.goto(base);
await page.getByLabel('Shop name').fill('A very long barber shop name that goes on');
await page.getByRole('button', { name: 'Get Started' }).click();
for (const r of ['dashboard', 'transactions', 'reports', 'settings', 'add-expense', 'categories', 'backup']) {
  await page.goto(base + '#/' + r);
  await page.waitForTimeout(150);
  const o = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  check(o <= 0, `no horizontal overflow at 320px on ${r} (${o})`);
}
await shot('18-add-expense-320');

check(external.length === 0, `no external network requests (${external.join(', ')})`);
check(errors.length === 0, `no console/page errors ${errors.slice(0, 5).join(' | ')}`);
await browser.close();
