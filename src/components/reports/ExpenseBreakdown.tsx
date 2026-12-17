import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import type { TransactionType } from '@/types';
import type { CategoryTotal } from '@/services/financeService';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { CategoryIcon } from '@/components/common/CategoryIcon';
import { useCategories } from '@/hooks/useCategories';
import { useSettings } from '@/hooks/useSettings';
import { useThemeColors } from '@/hooks/useThemeColors';
import { formatPercent } from '@/components/dashboard/MonthlyOverview';

/**
 * Donut of totals by category plus a labelled list (category, amount, percentage),
 * so values are never conveyed by colour alone. Used for expenses and for income.
 */
export function ExpenseBreakdown({ data, type, total }: { data: CategoryTotal[]; type: TransactionType; total: number }) {
  const { t, money, settings } = useSettings();
  const { getCategory, nameOf } = useCategories();
  const c = useThemeColors();
  const title = t(type === 'expense' ? 'reports.expenseBreakdown' : 'reports.incomeBreakdown');
  const rows = data.map((d) => ({ ...d, category: getCategory(d.categoryId), name: nameOf(d.categoryId) }));

  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent>
        {rows.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted">{t(type === 'expense' ? 'reports.noExpenses' : 'reports.noIncome')}</p>
        ) : (
          <>
            {type === 'expense' && (
              <div className="relative mx-auto h-48 w-48" role="img" aria-label={title}>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={rows}
                      dataKey="total"
                      nameKey="name"
                      innerRadius="66%"
                      outerRadius="100%"
                      paddingAngle={rows.length > 1 ? 2 : 0}
                      stroke={c.card}
                      strokeWidth={2}
                      isAnimationActive={false}
                    >
                      {rows.map((r) => (
                        <Cell key={r.categoryId} fill={r.category?.color ?? c.muted} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{ background: c.elevated, border: `1px solid ${c.border}`, borderRadius: 12, color: c.foreground, fontSize: 13 }}
                      itemStyle={{ color: c.foreground }}
                      formatter={(value, name) => [money(Number(value)), String(name)]}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="text-[11px] text-muted">{t('common.expenses')}</span>
                  <span className="tabular max-w-[7.5rem] truncate text-base font-bold">{money(total, { compact: total >= 10_000_000 })}</span>
                </div>
              </div>
            )}
            <ul className="mt-2 space-y-1">
              {rows.map((r) => (
                <li key={r.categoryId} className="flex items-center gap-3 py-1.5">
                  <CategoryIcon category={r.category} size="sm" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="truncate text-sm font-medium">{r.name}</span>
                      <span className="tabular shrink-0 text-sm font-semibold">{money(r.total)}</span>
                    </div>
                    <div className="mt-1 flex items-center gap-2">
                      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-border">
                        <div className="h-full rounded-full" style={{ width: `${r.percentage}%`, background: r.category?.color ?? c.muted }} />
                      </div>
                      <span className="tabular w-11 shrink-0 text-right text-[12px] text-muted">{formatPercent(r.percentage, settings.language)}</span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </>
        )}
      </CardContent>
    </Card>
  );
}
