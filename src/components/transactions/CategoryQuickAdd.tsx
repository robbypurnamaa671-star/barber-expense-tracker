import { useState } from 'react';
import type { Category, TransactionType } from '@/types';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { FieldError, Label } from '@/components/ui/label';
import { CATEGORY_COLORS } from '@/services/categoryService';
import { AppError } from '@/services/errors';
import { errorMessageKey } from '@/services/errorMessages';
import { useCategories } from '@/hooks/useCategories';
import { useSettings } from '@/hooks/useSettings';

/** Small dialog to create a custom category without leaving the transaction form. */
export function CategoryQuickAdd({
  open,
  onOpenChange,
  type,
  onCreated,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  type: TransactionType;
  onCreated: (c: Category) => void;
}) {
  const { t } = useSettings();
  const { create } = useCategories();
  const [name, setName] = useState('');
  const [error, setError] = useState<string>();

  const submit = () => {
    try {
      const color = CATEGORY_COLORS[Math.floor(Math.random() * CATEGORY_COLORS.length)];
      const c = create({ name, type, icon: type === 'income' ? 'scissors' : 'tag', color });
      setName('');
      setError(undefined);
      onCreated(c);
      onOpenChange(false);
    } catch (err) {
      setError(err instanceof AppError && err.fields?.name ? err.fields.name : errorMessageKey(err));
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t('form.newCategory')}</DialogTitle>
        </DialogHeader>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            e.stopPropagation();
            submit();
          }}
        >
          <Label htmlFor="quick-cat-name">{t('categories.name')}</Label>
          <Input
            id="quick-cat-name"
            value={name}
            maxLength={40}
            autoFocus
            placeholder={t('categories.namePlaceholder')}
            onChange={(e) => setName(e.target.value)}
            aria-invalid={!!error}
            enterKeyHint="done"
          />
          <FieldError>{error && t(error)}</FieldError>
          <DialogFooter>
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              {t('common.cancel')}
            </Button>
            <Button type="submit">{t('common.save')}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
