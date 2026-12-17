import { useRef, useState } from 'react';
import { Download, FileSpreadsheet, Share2, ShieldCheck, Upload, type LucideIcon } from 'lucide-react';
import { toast } from 'sonner';
import type { BackupFile } from '@/types';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { PageHeader } from '@/components/layout/PageHeader';
import { useCategories } from '@/hooks/useCategories';
import { useSettings } from '@/hooks/useSettings';
import { useTransactions } from '@/hooks/useTransactions';
import {
  applyImport,
  backupFileName,
  createBackup,
  parseBackup,
  recordExport,
  serializeBackup,
  transactionsToCsv,
  type ImportMode,
} from '@/services/backupService';
import { errorMessageKey } from '@/services/errorMessages';
import { isNative, readFileAsText, saveTextFile, shareTextFile } from '@/services/fileService';
import { settingsService } from '@/services/settingsService';
import { formatDateTime } from '@/utils/date';
import { cn } from '@/lib/utils';

function ActionRow({
  Icon,
  label,
  hint,
  onClick,
  disabled,
  tone = 'primary',
}: {
  Icon: LucideIcon;
  label: string;
  hint: string;
  onClick: () => void;
  disabled?: boolean;
  tone?: 'primary' | 'warning';
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="flex min-h-16 w-full items-center gap-3 px-4 py-3 text-left active:bg-card-elevated disabled:opacity-50"
    >
      <span className={cn('flex size-10 shrink-0 items-center justify-center rounded-xl', tone === 'warning' ? 'bg-warning/15 text-warning' : 'bg-primary/30 text-income')}>
        <Icon className="size-5" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] font-medium">{label}</span>
        <span className="block text-[12px] text-muted">{hint}</span>
      </span>
    </button>
  );
}

export default function Backup() {
  const { t, settings, reload: reloadSettings } = useSettings();
  const { transactions, reload: reloadTx } = useTransactions();
  const { nameOf, reload: reloadCategories } = useCategories();
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [pending, setPending] = useState<BackupFile | null>(null);
  const [mode, setMode] = useState<ImportMode>('merge');
  const [meta, setMeta] = useState(() => {
    try {
      return settingsService.getBackupMetadata();
    } catch {
      return {};
    }
  });

  const run = async (fn: () => Promise<void>, failKey: string) => {
    if (busy) return;
    setBusy(true);
    try {
      await fn();
    } catch {
      toast.error(t(failKey));
    } finally {
      setBusy(false);
    }
  };

  const exportJson = (share: boolean) =>
    run(async () => {
      const now = new Date();
      const content = serializeBackup(createBackup(now));
      const name = backupFileName(now);
      if (share) {
        const ok = await shareTextFile(name, content, 'application/json', t('backup.shareJson'));
        if (ok) recordExport(now);
      } else {
        const saved = await saveTextFile(name, content, 'application/json');
        recordExport(now);
        toast.success(t('backup.saved', { location: saved.location }));
      }
      setMeta(settingsService.getBackupMetadata());
    }, 'backup.exportFailed');

  const exportCsv = (share: boolean) => {
    if (transactions.length === 0) {
      toast.error(t('backup.noTransactions'));
      return;
    }
    return run(async () => {
      const content = transactionsToCsv(transactions, (id) => nameOf(id), settings.currency);
      const name = backupFileName(new Date(), 'csv');
      if (share) await shareTextFile(name, content, 'text/csv', t('backup.shareCsv'));
      else {
        const saved = await saveTextFile(name, content, 'text/csv');
        toast.success(t('backup.saved', { location: saved.location }));
      }
    }, 'backup.csvFailed');
  };

  const onFile = async (file: File | undefined) => {
    if (fileRef.current) fileRef.current.value = '';
    if (!file) return;
    let text: string;
    try {
      text = await readFileAsText(file);
    } catch {
      toast.error(t('backup.readFailed'));
      return;
    }
    // Full validation happens before anything is shown or written.
    try {
      setPending(parseBackup(text));
      setMode(transactions.length ? 'merge' : 'replace');
    } catch (err) {
      toast.error(t(errorMessageKey(err)));
    }
  };

  const confirmImport = () => {
    if (!pending) return;
    try {
      const plan = applyImport(pending, mode);
      reloadTx();
      reloadCategories();
      reloadSettings();
      setMeta(settingsService.getBackupMetadata());
      toast.success(
        mode === 'replace'
          ? t('backup.replaced', { count: plan.transactions.length })
          : t('backup.imported', { added: plan.added, updated: plan.updated, skipped: plan.skipped }),
      );
      setPending(null);
    } catch (err) {
      toast.error(t(errorMessageKey(err)));
    }
  };

  return (
    <div>
      <PageHeader title={t('backup.title')} back="/settings" />
      <div className="space-y-5 px-4">
        <Card className="flex gap-3 p-4">
          <ShieldCheck className="size-5 shrink-0 text-income" />
          <div className="text-[13px] leading-relaxed text-muted">
            <p>{t('backup.intro')}</p>
            <p className="mt-2 font-medium text-foreground">
              {meta.lastExportAt ? t('backup.lastExport', { date: formatDateTime(meta.lastExportAt, settings.language) }) : t('backup.neverExported')}
            </p>
          </div>
        </Card>

        <Card className="divide-y divide-border">
          <ActionRow Icon={Download} label={t('backup.exportJson')} hint={t('backup.exportJsonHint')} onClick={() => exportJson(false)} disabled={busy} />
          {isNative() && <ActionRow Icon={Share2} label={t('backup.shareJson')} hint={t('backup.exportJsonHint')} onClick={() => exportJson(true)} disabled={busy} />}
          <ActionRow Icon={Upload} label={t('backup.importJson')} hint={t('backup.importJsonHint')} onClick={() => fileRef.current?.click()} disabled={busy} tone="warning" />
        </Card>

        <Card className="divide-y divide-border">
          <ActionRow Icon={FileSpreadsheet} label={t('backup.exportCsv')} hint={t('backup.exportCsvHint')} onClick={() => exportCsv(false)} disabled={busy} />
          {isNative() && <ActionRow Icon={Share2} label={t('backup.shareCsv')} hint={t('backup.exportCsvHint')} onClick={() => exportCsv(true)} disabled={busy} />}
        </Card>

        <input ref={fileRef} type="file" className="hidden" onChange={(e) => onFile(e.target.files?.[0])} aria-hidden tabIndex={-1} />
      </div>

      <Dialog open={!!pending} onOpenChange={(o) => !o && setPending(null)}>
        <DialogContent>
          {pending && (
            <>
              <DialogHeader>
                <DialogTitle>{t('backup.importTitle')}</DialogTitle>
                <DialogDescription>
                  {t('backup.importSummary', {
                    date: pending.exportedAt ? formatDateTime(pending.exportedAt, settings.language) : '—',
                    transactions: pending.transactions.length,
                    categories: pending.categories.length,
                    shop: pending.shopProfile.shopName || '—',
                  })}
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-2" role="radiogroup">
                {(['merge', 'replace'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    role="radio"
                    aria-checked={mode === m}
                    onClick={() => setMode(m)}
                    className={cn(
                      'w-full rounded-2xl border p-4 text-left',
                      mode === m ? (m === 'replace' ? 'border-expense bg-expense/10' : 'border-secondary bg-primary/25') : 'border-border',
                    )}
                  >
                    <span className="block text-[15px] font-semibold">{t(m === 'merge' ? 'backup.modeMerge' : 'backup.modeReplace')}</span>
                    <span className="mt-1 block text-[13px] text-muted">
                      {m === 'merge' ? t('backup.modeMergeHint') : t('backup.modeReplaceHint', { count: transactions.length })}
                    </span>
                  </button>
                ))}
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setPending(null)}>
                  {t('common.cancel')}
                </Button>
                <Button variant={mode === 'replace' ? 'destructive' : 'default'} onClick={confirmImport}>
                  {t('backup.importConfirm')}
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
