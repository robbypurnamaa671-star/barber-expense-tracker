import { useMemo, useState } from 'react';
import { Lock, Pencil, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import type { Category, TransactionType } from '@/types';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { FieldError, Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/select';
import { Segmented } from '@/components/ui/segmented';
import { CategoryIcon, IconByName } from '@/components/common/CategoryIcon';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { PageHeader } from '@/components/layout/PageHeader';
import { useCategories } from '@/hooks/useCategories';
import { useSettings } from '@/hooks/useSettings';
import { useTransactions } from '@/hooks/useTransactions';
import { CATEGORY_COLORS, CATEGORY_ICONS } from '@/services/categoryService';
import { AppError } from '@/services/errors';
import { errorMessageKey } from '@/services/errorMessages';
import { cn } from '@/lib/utils';

interface EditorState {
  mode: 'create' | 'edit';
  id?: string;
  type: TransactionType;
  name: string;
  icon: string;
  color: string;
}

export default function Categories() {
  const { t } = useSettings();
  const { byType, nameOf, create, update, remove } = useCategories();
  const { transactions } = useTransactions();
  const [tab, setTab] = useState<TransactionType>('income');
  const [editor, setEditor] = useState<EditorState | null>(null);
  const [nameError, setNameError] = useState<string>();
  const [deleting, setDeleting] = useState<Category | null>(null);
  const [moveTo, setMoveTo] = useState('');

  const usage = useMemo(() => {
    const m = new Map<string, number>();
    for (const tx of transactions) m.set(tx.categoryId, (m.get(tx.categoryId) ?? 0) + 1);
    return m;
  }, [transactions]);

  const list = byType(tab);

  const openCreate = () => {
    setNameError(undefined);
    setEditor({ mode: 'create', type: tab, name: '', icon: tab === 'income' ? 'scissors' : 'tag', color: CATEGORY_COLORS[0] });
  };
  const openEdit = (c: Category) => {
    setNameError(undefined);
    setEditor({ mode: 'edit', id: c.id, type: c.type, name: nameOf(c), icon: c.icon, color: c.color });
  };

  const save = () => {
    if (!editor) return;
    try {
      if (editor.mode === 'create') {
        create({ name: editor.name, type: editor.type, icon: editor.icon, color: editor.color });
        toast.success(t('categories.created'));
      } else if (editor.id) {
        update(editor.id, { name: editor.name, icon: editor.icon, color: editor.color });
        toast.success(t('categories.updated'));
      }
      setEditor(null);
    } catch (err) {
      if (err instanceof AppError && err.fields?.name) setNameError(err.fields.name);
      else toast.error(t(errorMessageKey(err)));
    }
  };

  const startDelete = (c: Category) => {
    setDeleting(c);
    setMoveTo(byType(c.type).find((x) => x.id !== c.id)?.id ?? '');
  };

  const confirmDelete = () => {
    if (!deleting) return;
    try {
      const used = usage.get(deleting.id) ?? 0;
      remove(deleting.id, used > 0 ? moveTo : undefined);
      toast.success(t('categories.deleted'));
      setDeleting(null);
    } catch (err) {
      toast.error(t(errorMessageKey(err)));
    }
  };

  const deletingUsed = deleting ? usage.get(deleting.id) ?? 0 : 0;

  return (
    <div>
      <PageHeader
        title={t('categories.title')}
        back="/settings"
        actions={
          <Button size="icon" variant="ghost" aria-label={t('categories.add')} onClick={openCreate}>
            <Plus />
          </Button>
        }
      />
      <div className="space-y-4 px-4">
        <Segmented
          ariaLabel={t('tx.type')}
          value={tab}
          onChange={setTab}
          options={[
            { value: 'income', label: t('categories.income') },
            { value: 'expense', label: t('categories.expense') },
          ]}
        />
        <Card className="divide-y divide-border">
          {list.map((c) => {
            const used = usage.get(c.id) ?? 0;
            return (
              <div key={c.id} className="flex items-center gap-3 px-3 py-2.5">
                <CategoryIcon category={c} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[15px] font-medium">{nameOf(c)}</p>
                  <p className="flex items-center gap-1.5 text-[12px] text-muted">
                    {c.isDefault && (
                      <>
                        <Lock className="size-3" aria-hidden />
                        {t('categories.default')} ·{' '}
                      </>
                    )}
                    {t('categories.used', { count: used === 1 ? t('common.transactionCount') : t('common.transactionsCount', { count: used }) })}
                  </p>
                </div>
                <Button size="icon" variant="ghost" aria-label={`${t('common.edit')} ${nameOf(c)}`} onClick={() => openEdit(c)}>
                  <Pencil className="!size-[18px]" />
                </Button>
                {!c.isDefault && (
                  <Button size="icon" variant="ghost" className="text-expense" aria-label={`${t('common.delete')} ${nameOf(c)}`} onClick={() => startDelete(c)}>
                    <Trash2 className="!size-[18px]" />
                  </Button>
                )}
              </div>
            );
          })}
        </Card>
        <Button variant="outline" className="w-full" onClick={openCreate}>
          <Plus />
          {t('categories.add')}
        </Button>
        <p className="px-1 text-[12px] leading-relaxed text-muted">{t('categories.defaultNote')}</p>
      </div>

      <Dialog open={!!editor} onOpenChange={(o) => !o && setEditor(null)}>
        <DialogContent>
          {editor && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                save();
              }}
            >
              <DialogHeader>
                <DialogTitle>{t(editor.mode === 'create' ? 'categories.add' : 'categories.edit')}</DialogTitle>
              </DialogHeader>
              <div className="mb-5 flex items-center gap-3 rounded-2xl bg-card-elevated p-3">
                <CategoryIcon category={editor} size="lg" />
                <div className="min-w-0">
                  <p className="text-[12px] text-muted">{t('categories.preview')}</p>
                  <p className="truncate font-semibold">{editor.name || '—'}</p>
                  <p className="text-[12px] text-muted">{t(editor.type === 'income' ? 'common.income' : 'common.expense')}</p>
                </div>
              </div>
              <Label htmlFor="cat-name">{t('categories.name')}</Label>
              <Input
                id="cat-name"
                value={editor.name}
                maxLength={40}
                placeholder={t('categories.namePlaceholder')}
                onChange={(e) => {
                  setEditor({ ...editor, name: e.target.value });
                  setNameError(undefined);
                }}
                aria-invalid={!!nameError}
              />
              <FieldError>{nameError && t(nameError)}</FieldError>

              <p className="mb-2 mt-5 text-[13px] font-medium text-muted">{t('categories.icon')}</p>
              <div className="grid grid-cols-6 gap-2" role="radiogroup" aria-label={t('categories.icon')}>
                {CATEGORY_ICONS.map((icon) => (
                  <button
                    key={icon}
                    type="button"
                    role="radio"
                    aria-checked={editor.icon === icon}
                    aria-label={icon}
                    onClick={() => setEditor({ ...editor, icon })}
                    className={cn(
                      'flex aspect-square min-h-11 items-center justify-center rounded-xl border',
                      editor.icon === icon ? 'border-secondary bg-primary/30 text-foreground' : 'border-border text-muted',
                    )}
                  >
                    <IconByName name={icon} className="size-5" />
                  </button>
                ))}
              </div>

              <p className="mb-2 mt-5 text-[13px] font-medium text-muted">{t('categories.color')}</p>
              <div className="grid grid-cols-6 gap-2" role="radiogroup" aria-label={t('categories.color')}>
                {CATEGORY_COLORS.map((color) => (
                  <button
                    key={color}
                    type="button"
                    role="radio"
                    aria-checked={editor.color.toLowerCase() === color.toLowerCase()}
                    aria-label={color}
                    onClick={() => setEditor({ ...editor, color })}
                    className={cn(
                      'flex aspect-square min-h-11 items-center justify-center rounded-xl border-2',
                      editor.color.toLowerCase() === color.toLowerCase() ? 'border-foreground' : 'border-transparent',
                    )}
                  >
                    <span className="size-7 rounded-full" style={{ background: color }} />
                  </button>
                ))}
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setEditor(null)}>
                  {t('common.cancel')}
                </Button>
                <Button type="submit">{t('common.save')}</Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(o) => !o && setDeleting(null)}
        title={t('categories.deleteTitle', { name: deleting ? nameOf(deleting) : '' })}
        description={deletingUsed > 0 ? t('categories.deleteInUse', { count: deletingUsed }) : t('categories.deleteBody')}
        confirmLabel={deletingUsed > 0 ? t('categories.moveAndDelete') : t('common.delete')}
        destructive
        confirmDisabled={deletingUsed > 0 && !moveTo}
        onConfirm={confirmDelete}
      >
        {deleting && deletingUsed > 0 && (
          <div>
            <Label htmlFor="move-to">{t('categories.moveTo')}</Label>
            <NativeSelect id="move-to" value={moveTo} onChange={(e) => setMoveTo(e.target.value)}>
              {byType(deleting.type)
                .filter((c) => c.id !== deleting.id)
                .map((c) => (
                  <option key={c.id} value={c.id}>
                    {nameOf(c)}
                  </option>
                ))}
            </NativeSelect>
          </div>
        )}
      </ConfirmDialog>
    </div>
  );
}
