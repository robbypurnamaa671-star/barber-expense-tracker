import { useCallback, useState, type ReactNode } from 'react';
import { HashRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { Toaster } from 'sonner';
import { SettingsProvider } from '@/contexts/SettingsContext';
import { TransactionProvider } from '@/contexts/TransactionContext';
import { CategoryProvider } from '@/contexts/CategoryContext';
import { AppLayout } from '@/components/layout/AppLayout';
import { AndroidBackHandler } from '@/components/layout/AndroidBackHandler';
import { RecoveryScreen } from '@/components/common/RecoveryScreen';
import { useSettings } from '@/hooks/useSettings';
import { initializeStorage, type InitResult } from '@/services/storage';
// Register record validators before initializeStorage runs.
import '@/services/transactionService';
import '@/services/categoryService';
import '@/services/settingsService';
import Onboarding from '@/pages/Onboarding';
import Dashboard from '@/pages/Dashboard';
import Transactions from '@/pages/Transactions';
import AddIncome from '@/pages/AddIncome';
import AddExpense from '@/pages/AddExpense';
import EditTransaction from '@/pages/EditTransaction';
import TransactionDetail from '@/pages/TransactionDetail';
import Reports from '@/pages/Reports';
import Categories from '@/pages/Categories';
import Settings from '@/pages/Settings';
import Backup from '@/pages/Backup';

/** Sends users to onboarding until it is completed, and away from it afterwards. */
function OnboardingGate({ children }: { children: ReactNode }) {
  const { settings } = useSettings();
  const { pathname } = useLocation();
  if (!settings.onboardingCompleted && pathname !== '/onboarding') return <Navigate to="/onboarding" replace />;
  if (settings.onboardingCompleted && pathname === '/onboarding') return <Navigate to="/dashboard" replace />;
  return <>{children}</>;
}

function ThemedToaster() {
  const { settings } = useSettings();
  const theme = settings.theme === 'system' ? 'system' : settings.theme;
  return (
    <Toaster
      position="top-center"
      theme={theme}
      richColors
      closeButton={false}
      offset={{ top: 'calc(env(safe-area-inset-top, 0px) + 12px)' }}
      mobileOffset={{ top: 'calc(env(safe-area-inset-top, 0px) + 12px)' }}
      toastOptions={{ style: { borderRadius: 14, fontFamily: 'inherit' } }}
    />
  );
}

function AppRoutes() {
  return (
    <OnboardingGate>
      <AndroidBackHandler />
      <Routes>
        <Route path="/onboarding" element={<Onboarding />} />
        <Route element={<AppLayout />}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/transactions" element={<Transactions />} />
          <Route path="/transactions/:id" element={<TransactionDetail />} />
          <Route path="/reports" element={<Reports />} />
          <Route path="/categories" element={<Categories />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="/backup" element={<Backup />} />
        </Route>
        {/* Forms hide the bottom bar to leave room for the keyboard. */}
        <Route element={<AppLayout showNav={false} />}>
          <Route path="/add-income" element={<AddIncome />} />
          <Route path="/add-expense" element={<AddExpense />} />
          <Route path="/transactions/:id/edit" element={<EditTransaction />} />
        </Route>
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </OnboardingGate>
  );
}

export default function App() {
  const [init, setInit] = useState<InitResult>(() => initializeStorage());
  const retry = useCallback(() => setInit(initializeStorage()), []);

  if (init.status === 'unavailable') return <RecoveryScreen issues={[]} unavailable onRetry={retry} />;
  if (init.status === 'issues') return <RecoveryScreen issues={init.issues} onRetry={retry} />;

  return (
    <SettingsProvider>
      <TransactionProvider>
        <CategoryProvider>
          <HashRouter>
            <AppRoutes />
          </HashRouter>
          <ThemedToaster />
        </CategoryProvider>
      </TransactionProvider>
    </SettingsProvider>
  );
}
