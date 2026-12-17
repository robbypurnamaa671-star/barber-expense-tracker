import { useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { ChartColumn, House, ArrowLeftRight, Plus, Settings, type LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useSettings } from '@/hooks/useSettings';
import { AddSheet } from './AddSheet';

export const BOTTOM_NAV_HEIGHT = 72;

function Tab({ to, label, Icon, also = [] }: { to: string; label: string; Icon: LucideIcon; also?: string[] }) {
  const { pathname } = useLocation();
  const active = pathname.startsWith(to) || also.some((p) => pathname.startsWith(p));
  return (
    <NavLink
      to={to}
      aria-current={active ? 'page' : undefined}
      className={cn(
        'flex min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-xl py-1 text-[11px] font-medium transition-colors',
        active ? 'text-foreground' : 'text-muted',
      )}
    >
      <span className={cn('flex h-8 w-14 items-center justify-center rounded-full', active && 'bg-primary/40 text-income')}>
        <Icon className="size-[22px]" aria-hidden />
      </span>
      <span className="truncate">{label}</span>
    </NavLink>
  );
}

export function BottomNavigation() {
  const { t } = useSettings();
  const [addOpen, setAddOpen] = useState(false);
  return (
    <>
      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card/95 pb-safe backdrop-blur"
      >
        <div className="mx-auto flex max-w-lg items-stretch px-2" style={{ height: BOTTOM_NAV_HEIGHT }}>
          <Tab to="/dashboard" label={t('nav.home')} Icon={House} />
          <Tab to="/transactions" label={t('nav.transactions')} Icon={ArrowLeftRight} />
          <div className="flex flex-1 items-center justify-center">
            <button
              type="button"
              onClick={() => setAddOpen(true)}
              aria-label={t('nav.add')}
              aria-haspopup="dialog"
              className="-mt-7 flex size-16 items-center justify-center rounded-full border-4 border-background bg-primary text-white shadow-lg shadow-black/30 active:bg-primary-hover"
            >
              <Plus className="size-8" strokeWidth={2.5} />
            </button>
          </div>
          <Tab to="/reports" label={t('nav.reports')} Icon={ChartColumn} />
          <Tab to="/settings" label={t('nav.settings')} Icon={Settings} also={['/categories', '/backup']} />
        </div>
      </nav>
      <AddSheet open={addOpen} onOpenChange={setAddOpen} />
    </>
  );
}
