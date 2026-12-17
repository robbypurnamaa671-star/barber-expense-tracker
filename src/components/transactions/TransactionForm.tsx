import { useMemo, useRef, useState, type FormEvent } from 'react';
import { Banknote, Building2, Plus, Smartphone } from 'lucide-react';
import { toast } from 'sonner';
import type { PaymentMethod, Transaction, TransactionInput, TransactionType } from '@/types';
import { Button } from '@/components/ui/button';
import { Input, Textarea } from '@/components/ui/input';
import { FieldError, Label } from '@/components/ui/label';
import { CategoryIcon } from '@/components/common/CategoryIcon';
import { useCategories } from '@/hooks/useCategories';
import { useSettings } from '@/hooks/useSettings';
import { useTransactions } from '@/hooks/useTransactions';
import { AppError } from '@/services/errors';
import { errorMessageKey } from '@/services/errorMessages';
import { CURRENCIES, currencySymbol, formatAmountInput, formatTypingAmount, parseAmountInput } from '@/utils/currency';
import { todayISO } from '@/utils/date';
import { MAX_DESCRIPTION, MAX_NOTES, hasErrors, validateTransactionInput } from '@/utils/validation';
import { cn } from '@/lib/utils';
import { CategoryQuickAdd } from './CategoryQuickAdd';

type Field = 'amount' | 'categoryId' | 'date' | 'paymentMethod' | 'description' | 'notes';

const PAYMENT_ICONS = { cash: Banknote, bank: Building2, ewallet: Smartphone } as const;

/**
 * Shared income/expense form. With `initial` it edits that transaction in place
 * (same id); without, it creates a new one.
 */
export function TransactionForm({
  type,
  initial,
  onSaved,
}: {
  type: TransactionType;
  initial?: Transaction;
  onSaved: (tx: Transaction) => void;
}) {
  const { t, settings } = useSettings();
  const { byType, nameOf } = useCategories();
  const { create, update } = useTransactions();
  const currency = settings.currency;
  const categories = byType(type);

  const [amountText, setAmountText] = useState(initial ? formatAmountInput(initial.amount, currency) : '');
  const [categoryId, setCategoryId] = useState(initial?.categoryId ?? '');
  const [description, setDescription] = useState(initial?.description ?? '');
  const [date, setDate] = useState(initial?.date ?? todayISO());
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(initial?.paymentMethod ?? 'cash');
  const [notes, setNotes] = useState(initial?.notes ?? '');
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [submitting, setSubmitting] = useState(false);
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const submittingRef = useRef(false);
  const amountRef = useRef<HTMLInputElement>(null);

  const isIncome = type === 'income';
  const symbol = useMemo(() => currencySymbol(currency), [currency]);

  const buildInput = (): Partial<TransactionInput> => ({
    type,
    amount: parseAmountInput(amountText, currency),
    categoryId,
    description,
    date,
    paymentMethod,
    notes,
  });

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    // Guard against double taps: a ref updates synchronously, state does not.
    if (submittingRef.current) return;
    const input = buildInput();
    const fieldErrors = validateTransactionInput(input);
    if (amountText.trim() !== '' && Number.isNaN(input.amount)) fieldErrors.amount = 'error.amountFormat';
    if (hasErrors(fieldErrors)) {
      setErrors(fieldErrors);
      if (fieldErrors.amount) amountRef.current?.focus();
      return;
    }
    submittingRef.current = true;
    setSubmitting(true);
    try {
      const saved = initial ? update(initial.id, input as TransactionInput) : create(input as TransactionInput);
      toast.success(t(initial ? 'form.updated' : isIncome ? 'form.savedIncome' : 'form.savedExpense'));
      onSaved(saved);
    } catch (err) {
      if (err instanceof AppError && err.fields) setErrors(err.fields as Partial<Record<Field, string>>);
      toast.error(t(errorMessageKey(err)));
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  const clearError = (f: Field) => setErrors((e) => (e[f] ? { ...e, [f]: undefined } : e));

  const submitLabel = initial ? t('form.saveChanges') : t(isIncome ? 'form.saveIncome' : 'form.saveExpense');

  return (
    <>
    <form onSubmit={handleSubmit} noValidate className="space-y-6 px-4">
      {/* Amount */}
      <div className={cn('rounded-[var(--radius-card)] border bg-card p-4', errors.amount ? 'border-expense' : 'border-border')}>
        <label htmlFor="amount" className="text-[13px] font-medium text-muted">
          {t('form.amount')}
        </label>
        <div className="mt-1 flex items-baseline gap-2">
          <span className={cn('text-2xl font-semibold', isIncome ? 'text-income' : 'text-expense')}>{symbol}</span>
          <input
            id="amount"
            ref={amountRef}
            type="text"
            inputMode={CURRENCIES[currency].decimals > 0 ? 'decimal' : 'numeric'}
            autoComplete="off"
            enterKeyHint="next"
            placeholder="0"
            autoFocus={!initial}
            value={amountText}
            onChange={(e) => {
              setAmountText(formatTypingAmount(e.target.value, currency));
              clearError('amount');
            }}
            aria-invalid={!!errors.amount}
            aria-describedby={errors.amount ? 'amount-error' : undefined}
            className="tabular w-full min-w-0 bg-transparent text-4xl font-bold tracking-tight text-foreground placeholder:text-muted/40 focus:outline-none"
          />
        </div>
        <FieldError id="amount-error">{errors.amount && t(errors.amount)}</FieldError>
      </div>

      {/* Category */}
      <fieldset>
        <legend className="mb-2 text-[13px] font-medium text-muted">{t('form.category')}</legend>
        <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label={t('form.category')}>
          {categories.map((c) => {
            const active = c.id === categoryId;
            return (
              <button
                key={c.id}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => {
                  setCategoryId(c.id);
                  clearError('categoryId');
                }}
                className={cn(
                  'flex min-h-20 flex-col items-center justify-center gap-1.5 rounded-2xl border p-2 text-center text-[12px] font-medium leading-tight transition-colors',
                  active ? 'border-secondary bg-primary/30 text-foreground' : 'border-border bg-card text-muted',
                )}
              >
                <CategoryIcon category={c} size="sm" />
                <span className="line-clamp-2">{nameOf(c)}</span>
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => setQuickAddOpen(true)}
            className="flex min-h-20 flex-col items-center justify-center gap-1.5 rounded-2xl border border-dashed border-border p-2 text-[12px] font-medium text-muted"
          >
            <span className="flex size-9 items-center justify-center rounded-xl bg-card-elevated">
              <Plus className="size-5" />
            </span>
            {t('form.newCategory')}
          </button>
        </div>
        <FieldError>{errors.categoryId && t(errors.categoryId)}</FieldError>
      </fieldset>

      {/* Description */}
      <div>
        <Label htmlFor="description">
          {t('form.description')} <span className="text-muted/70">({t('common.optional')})</span>
        </Label>
        <Input
          id="description"
          value={description}
          maxLength={MAX_DESCRIPTION}
          enterKeyHint="next"
          placeholder={t(isIncome ? 'form.descriptionPlaceholderIncome' : 'form.descriptionPlaceholderExpense')}
          onChange={(e) => {
            setDescription(e.target.value);
            clearError('description');
          }}
          aria-invalid={!!errors.description}
        />
        <FieldError>{errors.description && t(errors.description)}</FieldError>
      </div>

      {/* Date */}
      <div>
        <Label htmlFor="date">{t('form.date')}</Label>
        <Input
          id="date"
          type="date"
          value={date}
          onChange={(e) => {
            setDate(e.target.value);
            clearError('date');
          }}
          aria-invalid={!!errors.date}
        />
        <FieldError>{errors.date && t(errors.date)}</FieldError>
      </div>

      {/* Payment method */}
      <fieldset>
        <legend className="mb-2 text-[13px] font-medium text-muted">{t('form.paymentMethod')}</legend>
        <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label={t('form.paymentMethod')}>
          {(['cash', 'bank', 'ewallet'] as const).map((m) => {
            const Icon = PAYMENT_ICONS[m];
            const active = paymentMethod === m;
            return (
              <button
                key={m}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => {
                  setPaymentMethod(m);
                  clearError('paymentMethod');
                }}
                className={cn(
                  'flex h-14 items-center justify-center gap-2 rounded-xl border px-2 text-[13px] font-medium',
                  active ? 'border-secondary bg-primary/30 text-foreground' : 'border-border bg-card text-muted',
                )}
              >
                <Icon className="size-[18px] shrink-0" />
                <span className="truncate">{t(`payment.${m}`)}</span>
              </button>
            );
          })}
        </div>
        <FieldError>{errors.paymentMethod && t(errors.paymentMethod)}</FieldError>
      </fieldset>

      {/* Notes */}
      <div>
        <Label htmlFor="notes">
          {t('form.notes')} <span className="text-muted/70">({t('common.optional')})</span>
        </Label>
        <Textarea
          id="notes"
          value={notes}
          maxLength={MAX_NOTES}
          rows={3}
          placeholder={t('form.notesPlaceholder')}
          onChange={(e) => {
            setNotes(e.target.value);
            clearError('notes');
          }}
          aria-invalid={!!errors.notes}
        />
        <FieldError>{errors.notes && t(errors.notes)}</FieldError>
      </div>

      <Button type="submit" size="lg" className="w-full" disabled={submitting}>
        {submitting ? t('common.saving') : submitLabel}
      </Button>
    </form>

      <CategoryQuickAdd
        open={quickAddOpen}
        onOpenChange={setQuickAddOpen}
        type={type}
        onCreated={(c) => {
          setCategoryId(c.id);
          clearError('categoryId');
        }}
      />
    </>
  );
}
