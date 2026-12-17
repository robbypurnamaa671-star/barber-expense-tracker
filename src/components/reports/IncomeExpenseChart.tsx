import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { SeriesPoint } from '@/services/financeService';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useSettings } from '@/hooks/useSettings';
import { useThemeColors } from '@/hooks/useThemeColors';
import { formatDayShort, formatMonthLabel } from '@/utils/date';

/**
 * Grouped bars, income (green, solid) next to expenses (red, striped).
 * The stripe is a secondary encoding so the two series stay distinguishable
 * for red–green colour-blind users.
 */
export function IncomeExpenseChart({ points, granularity }: { points: SeriesPoint[]; granularity: 'day' | 'month' }) {
  const { t, money, settings } = useSettings();
  const c = useThemeColors();
  const label = (key: string) => (granularity === 'day' ? formatDayShort(key, settings.language) : formatMonthLabel(key, settings.language));
  const hasData = points.some((p) => p.income > 0 || p.expenses > 0);
  const many = points.length > 14;

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('reports.incomeVsExpenses')}</CardTitle>
        <span className="text-[12px] text-muted">{t(granularity === 'day' ? 'reports.daily' : 'reports.monthly')}</span>
      </CardHeader>
      <CardContent className="pt-2">
        <div className="mb-3 flex gap-4 text-[12px] text-muted">
          <span className="flex items-center gap-1.5">
            <span className="size-3 rounded-sm" style={{ background: c.income }} /> {t('common.income')}
          </span>
          <span className="flex items-center gap-1.5">
            <span
              className="size-3 rounded-sm"
              style={{ background: `repeating-linear-gradient(45deg, ${c.expense} 0 2px, ${c.expense}88 2px 4px)` }}
            />{' '}
            {t('common.expenses')}
          </span>
        </div>
        {hasData ? (
          <div className="h-56 w-full" role="img" aria-label={t('reports.incomeVsExpenses')}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={points} margin={{ top: 4, right: 4, bottom: 0, left: 0 }} barGap={2} barCategoryGap={many ? '15%' : '25%'}>
                <defs>
                  <pattern id="expense-stripes" patternUnits="userSpaceOnUse" width="4" height="4" patternTransform="rotate(45)">
                    <rect width="4" height="4" fill={c.expense} />
                    <rect width="1.5" height="4" fill={c.card} fillOpacity={0.45} />
                  </pattern>
                </defs>
                <CartesianGrid vertical={false} stroke={c.border} strokeDasharray="3 3" />
                <XAxis
                  dataKey="key"
                  tickFormatter={label}
                  tick={{ fill: c.muted, fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  interval="preserveStartEnd"
                  minTickGap={16}
                />
                <YAxis
                  tickFormatter={(v: number) => money(v, { compact: true })}
                  tick={{ fill: c.muted, fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  width={56}
                />
                <Tooltip
                  cursor={{ fill: c.elevated, opacity: 0.6 }}
                  contentStyle={{ background: c.elevated, border: `1px solid ${c.border}`, borderRadius: 12, color: c.foreground, fontSize: 13 }}
                  labelStyle={{ color: c.muted, marginBottom: 4 }}
                  labelFormatter={(k) => label(String(k))}
                  formatter={(value, name) => [money(Number(value)), name === 'income' ? t('common.income') : t('common.expenses')]}
                />
                <Bar dataKey="income" fill={c.income} radius={[4, 4, 0, 0]} maxBarSize={18} />
                <Bar dataKey="expenses" fill="url(#expense-stripes)" radius={[4, 4, 0, 0]} maxBarSize={18} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <p className="py-10 text-center text-sm text-muted">{t('reports.noData')}</p>
        )}
      </CardContent>
    </Card>
  );
}
