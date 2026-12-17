import { useState } from 'react';
import { AlertTriangle, Download, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { createT } from '@/i18n';
import { saveTextFile } from '@/services/fileService';
import { exportRawData, keepValidRecords, removeItem, type StorageIssue } from '@/services/storage';

function detectLanguage() {
  try {
    const raw = localStorage.getItem('barber_app_settings');
    return raw && JSON.parse(raw)?.language === 'id' ? 'id' : 'en';
  } catch {
    return 'en';
  }
}

/**
 * Shown at startup when stored data can't be read. Nothing is replaced automatically:
 * the user can save a raw copy first, then choose what to do with each damaged section.
 */
export function RecoveryScreen({
  issues,
  unavailable,
  onRetry,
}: {
  issues: StorageIssue[];
  unavailable?: boolean;
  onRetry: () => void;
}) {
  const t = createT(detectLanguage());
  const [message, setMessage] = useState<string>();
  const [saved, setSaved] = useState(false);

  const saveRaw = async () => {
    try {
      const now = new Date();
      const content = JSON.stringify({ exportedAt: now.toISOString(), raw: exportRawData() }, null, 2);
      const result = await saveTextFile(`barber-raw-data-${now.getTime()}.json`, content, 'application/json');
      setSaved(true);
      setMessage(t('backup.saved', { location: result.location }));
    } catch {
      setMessage(t('backup.exportFailed'));
    }
  };

  const act = (fn: () => void) => {
    try {
      fn();
      onRetry();
    } catch {
      setMessage(t('error.generic'));
    }
  };

  return (
    <div className="mx-auto flex min-h-full max-w-lg flex-col gap-4 px-5 pb-[calc(24px+env(safe-area-inset-bottom,0px))] pt-[calc(32px+env(safe-area-inset-top,0px))]">
      <div className="flex size-14 items-center justify-center rounded-2xl bg-warning/15 text-warning">
        <AlertTriangle className="size-7" />
      </div>
      <h1 className="text-2xl font-bold">{unavailable ? t('recovery.unavailableTitle') : t('recovery.title')}</h1>
      <p className="text-sm leading-relaxed text-muted">{unavailable ? t('recovery.unavailableBody') : t('recovery.body')}</p>

      {!unavailable && (
        <>
          <Button size="lg" onClick={saveRaw}>
            <Download />
            {t('recovery.exportRaw')}
          </Button>
          {issues.map((issue) => (
            <Card key={issue.key} className="space-y-3 p-4">
              <div>
                <p className="font-semibold">{t(`recovery.section.${issue.key}`)}</p>
                <p className="text-[13px] text-muted">{issue.message}</p>
              </div>
              {issue.kind === 'invalid-records' && !!issue.validCount && (
                <Button variant="secondary" className="w-full" disabled={!saved} onClick={() => act(() => keepValidRecords(issue.key))}>
                  {t('recovery.keepValid', { count: issue.validCount })}
                </Button>
              )}
              <Button
                variant="outline"
                className="w-full text-expense"
                disabled={!saved}
                onClick={() => {
                  if (window.confirm(t('recovery.resetConfirm', { section: t(`recovery.section.${issue.key}`) }))) {
                    act(() => removeItem(issue.key));
                  }
                }}
              >
                {t('recovery.reset')}
              </Button>
            </Card>
          ))}
        </>
      )}
      {message && <p role="status" className="text-center text-[13px] text-muted">{message}</p>}
      <Button variant="ghost" onClick={onRetry}>
        <RotateCcw />
        {t('recovery.restart')}
      </Button>
    </div>
  );
}
