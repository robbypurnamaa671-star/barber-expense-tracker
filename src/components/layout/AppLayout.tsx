import { Outlet, useLocation } from 'react-router-dom';
import { useEffect } from 'react';
import { BottomNavigation, BOTTOM_NAV_HEIGHT } from './BottomNavigation';

/** Main shell: scrollable content plus the fixed bottom navigation, which never covers content. */
export function AppLayout({ showNav = true }: { showNav?: boolean }) {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return (
    <div className="mx-auto min-h-full w-full max-w-lg">
      <main
        style={{
          paddingBottom: showNav
            ? `calc(${BOTTOM_NAV_HEIGHT + 24}px + env(safe-area-inset-bottom, 0px))`
            : 'calc(24px + env(safe-area-inset-bottom, 0px))',
        }}
      >
        <Outlet />
      </main>
      {showNav && <BottomNavigation />}
    </div>
  );
}
