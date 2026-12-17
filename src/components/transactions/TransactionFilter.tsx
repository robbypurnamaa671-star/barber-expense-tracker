import { useState } from 'react';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import type { TransactionType } from '@/types';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/select';
import { Segmented } from '@/components/ui/segmented';
import { useCategories } from '@/hooks/useCategories';
import { useSettings } from '@/hooks/useSettings';
import { EMPTY_FILTERS, activeFilterCount, type TransactionFilters } from '@/utils/transactionFilter';
import { cn } from '@/lib/utils';

export function TransactionFilter({
  filters,
  onChange,
}: {
  filters: TransactionFilters;
  onChange: (f: TransactionFilters) => void;
}) {
  const { t } = useSettings();
  const { categories, nameOf } = useCategories();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(filters);
  const count = activeFilterCount(filters);

  const visibleCategories = categories.filter((c) => draft.type === 'all' || c.type === draft.type);

  return (
    <div className="space-y-3">
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-5 -translate-y-1/2 text-muted" />
          <Input
            type="search"
            value={filters.query}
            onChange={(e) => onChange({ ...filters, query: e.target.value })}
            placeholder={t('tx.search')}
            aria-label={t('tx.search')}
            enterKeyHint="search"
            className="pl-11 pr-10"
          />
          {filters.query && (
            <button
              type="button"
              aria-label={t('common.close')}
              onClick={() => onChange({ ...filters, query: '' })}
              className="absolute right-1 top-1/2 flex size-10 -translate-y-1/2 items-center justify-center text-muted"
            >
              <X className="size-4" />
            </button>
          )}
        </div>
        <Button
          variant="outline"
          size="icon"
          className={cn('relative h-12 w-12', count > 0 && 'border-secondary text-income')}
          aria-label={t('tx.filters')}
          onClick={() => {
            setDraft(filters);
            setOpen(true);
          }}
        >
          <SlidersHorizontal />
          {count > 0 && (
            <span className="absolute -right-1 -top-1 flex size-5 items-center justify-center rounded-full bg-secondary text-[11px] font-bold text-white">
              {count}
            </span>
          )}
        </Button>
      </div>

      <Segmented
        ariaLabel={t('tx.type')}
        value={filters.type}
        onChange={(type) => {
          const cat = categories.find((c) => c.id === filters.categoryId);
          onChange({ ...filters, type, categoryId: cat && type !== 'all' && cat.type !== type ? '' : filters.categoryId });
        }}
        options={[
          { value: 'all', label: t('common.all') },
          { value: 'income', label: t('common.income') },
          { value: 'expense', label: t('common.expense') },
        ]}
      />

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('tx.filters')}</DialogTitle>
          </DialogHeader>
          <div className="space-y-5">
            <div>
              <Label>{t('tx.type')}</Label>
              <Segmented
                ariaLabel={t('tx.type')}
                value={draft.type}
                onChange={(type: TransactionType | 'all') => {
                  const cat = categories.find((c) => c.id === draft.categoryId);
                  setDraft({ ...draft, type, categoryId: cat && type !== 'all' && cat.type !== type ? '' : draft.categoryId });
                }}
                options={[
                  { value: 'all', label: t('common.all') },
                  { value: 'income', label: t('common.income') },
                  { value: 'expense', label: t('common.expense') },
                ]}
              />
            </div>
            <div>
              <Label htmlFor="filter-category">{t('tx.category')}</Label>
              <NativeSelect
                id="filter-category"
                value={draft.categoryId}
                onChange={(e) => setDraft({ ...draft, categoryId: e.target.value })}
              >
                <option value="">{t('tx.allCategories')}</option>
                {(['income', 'expense'] as const).map((type) => {
                  const items = visibleCategories.filter((c) => c.type === type);
                  if (!items.length) return null;
                  return (
                    <optgroup key={type} label={t(type === 'income' ? 'common.income' : 'common.expense')}>
                      {items.map((c) => (
                        <option key={c.id} value={c.id}>
                          {nameOf(c)}
                        </option>
                      ))}
                    </optgroup>
                  );
                })}
              </NativeSelect>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="min-w-0">
                <Label htmlFor="filter-from">{t('tx.from')}</Label>
                <Input id="filter-from" type="date" value={draft.from} max={draft.to || undefined} onChange={(e) => setDraft({ ...draft, from: e.target.value })} />
              </div>
              <div className="min-w-0">
                <Label htmlFor="filter-to">{t('tx.to')}</Label>
                <Input id="filter-to" type="date" value={draft.to} min={draft.from || undefined} onChange={(e) => setDraft({ ...draft, to: e.target.value })} />
              </div>
            </div>
            <div>
              <Label>{t('tx.sort')}</Label>
              <Segmented
                ariaLabel={t('tx.sort')}
                value={draft.sort}
                onChange={(sort) => setDraft({ ...draft, sort })}
                options={[
                  { value: 'newest', label: t('tx.newest') },
                  { value: 'oldest', label: t('tx.oldest') },
                ]}
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                onChange({ ...EMPTY_FILTERS, query: filters.query });
                setOpen(false);
              }}
            >
              {t('tx.clearFilters')}
            </Button>
            <Button
              onClick={() => {
                onChange({ ...draft, query: filters.query });
                setOpen(false);
              }}
            >
              {t('common.confirm')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
