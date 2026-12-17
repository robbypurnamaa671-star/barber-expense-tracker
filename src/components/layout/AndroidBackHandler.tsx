import { useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { App as CapApp } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { toast } from 'sonner';
import { useSettings } from '@/hooks/useSettings';

const ROOT_PATHS = ['/dashboard', '/onboarding'];
const TAB_PATHS = ['/transactions', '/reports', '/settings'];

/**
 * Android hardware/gesture back:
 * 1. closes an open dialog or sheet,
 * 2. otherwise goes back in the app's history (tabs return to Home),
 * 3. on Home, a second press within 2 s exits the app.
 */
export function AndroidBackHandler() {
  const navigate = useNavigate();
  const location = useLocation();
  const { t } = useSettings();
  const lastPress = useRef(0);
  const locRef = useRef(location);
  locRef.current = location;

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    const handle = CapApp.addListener('backButton', () => {
      const dialog = document.querySelector('[role="dialog"][data-state="open"], [role="alertdialog"][data-state="open"]');
      if (dialog) {
        dialog.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
        return;
      }
      const path = locRef.current.pathname;
      if (ROOT_PATHS.includes(path)) {
        const now = Date.now();
        if (now - lastPress.current < 2000) {
          CapApp.exitApp();
        } else {
          lastPress.current = now;
          toast(t('exit.hint'), { duration: 2000 });
        }
        return;
      }
      if (TAB_PATHS.includes(path)) {
        navigate('/dashboard', { replace: true });
        return;
      }
      if (window.history.state?.idx > 0) navigate(-1);
      else navigate('/dashboard', { replace: true });
    });
    return () => {
      handle.then((h) => h.remove());
    };
  }, [navigate, t]);

  return null;
}
