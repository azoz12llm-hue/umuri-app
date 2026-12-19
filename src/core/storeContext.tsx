import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { readModuleData, writeModuleData } from './storage/fsAdapter';
import type {
  ExpenseCategory,
  FinanceData,
  FullBackupBundle,
  PrepData,
  SettingsData,
  TradingCacheData,
  TradingStatusSnapshot,
  WatchlistData,
  WritingData,
} from './storage/types';
import { getCurrentThursdayKey, uid } from './formatters';
import { notifications } from './notifications';

export const DEFAULT_PREP: PrepData = {
  targetTime24: '07:30',
  commuteMinutes: 25,
  safetyBufferMinutes: 10,
  customWakeTime24: '06:00',
  preferredSleepHours: 7.5,
  checklist: [
    { id: 'p1', title: 'تجهيز اللبس والبطاقة', done: false },
    { id: 'p2', title: 'شحن الجوال والساعة', done: false },
    { id: 'p3', title: 'ترتيب الشنطة والأغراض الأساسية', done: false },
  ],
  weekendRoutine: [
    { id: 'w1', title: 'مقاضي وأغراض الأسبوع', done: false },
    { id: 'w2', title: 'إنهاء المشاوير المعلقة', done: false },
    { id: 'w3', title: 'مراجعة أسبوعية للمالية والمهام', done: false },
    { id: 'w4', title: 'تجهيز شنطة الرجعة', done: false },
  ],
  lastWeekendResetKey: getCurrentThursdayKey(),
  notificationsScheduledAt: null,
};

export const DEFAULT_FINANCE: FinanceData = {
  currency: 'ر.س',
  salary: 12000,
  cycleStartDay: 27,
  fixedItems: [
    { id: 'f1', title: 'التزامات شهرية أساسية', amount: 2500, kind: 'fixed', dueDay: 28, paid: false },
    { id: 'f2', title: 'قسط شهري', amount: 1200, kind: 'debt', dueDay: 1, paid: false },
  ],
  expenses: [],
  archivedMonths: [],
  investment: {
    currentValue: 25000,
    goalValue: 500000,
    monthlyContribution: 2000,
    annualReturnPct: 9,
    years: 10,
    fundName: 'صندوق مؤشر عالمي',
    includeTradingLine: true,
  },
  lowCapThreshold: 80,
};

export const DEFAULT_WRITING: WritingData = {
  entries: [],
};

export const DEFAULT_WATCHLIST: WatchlistData = {
  entries: [],
};

export const DEFAULT_SETTINGS: SettingsData = {
  tradingApiBaseUrl: '',
  tradingBearerToken: '',
  tradingWebDashboardUrl: '',
};

export const DEFAULT_TRADING_CACHE: TradingCacheData = {
  snapshot: null,
};

interface AppStoreContextValue {
  hydrated: boolean;
  prep: PrepData;
  finance: FinanceData;
  writing: WritingData;
  watchlist: WatchlistData;
  settings: SettingsData;
  tradingCache: TradingCacheData;
  updatePrep: (updater: (prev: PrepData) => PrepData) => void;
  updateFinance: (updater: (prev: FinanceData) => FinanceData) => void;
  updateWriting: (updater: (prev: WritingData) => WritingData) => void;
  updateWatchlist: (updater: (prev: WatchlistData) => WatchlistData) => void;
  updateSettings: (updater: (prev: SettingsData) => SettingsData) => void;
  setTradingSnapshot: (snapshot: TradingStatusSnapshot) => void;
  addQuickExpense: (
    amount: number,
    category: ExpenseCategory,
    note: string,
    source?: 'manual' | 'shortcut'
  ) => void;
  replaceAllModules: (modules: Partial<FullBackupBundle['modules']>) => void;
  showToast: (message: string, tone?: 'gold' | 'positive' | 'negative') => void;
  toast: { message: string | null; tone: 'gold' | 'positive' | 'negative' };
}

const AppStoreContext = createContext<AppStoreContextValue | null>(null);

export function AppStoreProvider({ children }: { children: ReactNode }) {
  const [hydrated, setHydrated] = useState(false);
  const [prep, setPrep] = useState<PrepData>(DEFAULT_PREP);
  const [finance, setFinance] = useState<FinanceData>(DEFAULT_FINANCE);
  const [writing, setWriting] = useState<WritingData>(DEFAULT_WRITING);
  const [watchlist, setWatchlist] = useState<WatchlistData>(DEFAULT_WATCHLIST);
  const [settings, setSettings] = useState<SettingsData>(DEFAULT_SETTINGS);
  const [tradingCache, setTradingCache] = useState<TradingCacheData>(DEFAULT_TRADING_CACHE);
  const [toast, setToast] = useState<{
    message: string | null;
    tone: 'gold' | 'positive' | 'negative';
  }>({ message: null, tone: 'gold' });

  const showToast = useCallback(
    (message: string, tone: 'gold' | 'positive' | 'negative' = 'gold') => {
      setToast({ message, tone });
      window.setTimeout(() => {
        setToast((cur) => (cur.message === message ? { message: null, tone } : cur));
      }, 2600);
    },
    []
  );

  // Hydrate all modules from @capacitor/filesystem once at startup
  useEffect(() => {
    let active = true;
    void (async () => {
      const [p, f, w, wl, s, tc] = await Promise.all([
        readModuleData<PrepData>('prep', DEFAULT_PREP),
        readModuleData<FinanceData>('finance', DEFAULT_FINANCE),
        readModuleData<WritingData>('writing', DEFAULT_WRITING),
        readModuleData<WatchlistData>('watchlist', DEFAULT_WATCHLIST),
        readModuleData<SettingsData>('settings', DEFAULT_SETTINGS),
        readModuleData<TradingCacheData>('trading_cache', DEFAULT_TRADING_CACHE),
      ]);

      if (!active) return;

      // Auto-reset Weekend Routine every Thursday
      const currentThuKey = getCurrentThursdayKey();
      let finalPrep = p;
      if (p.lastWeekendResetKey !== currentThuKey) {
        finalPrep = {
          ...p,
          lastWeekendResetKey: currentThuKey,
          weekendRoutine: p.weekendRoutine.map((item) => ({ ...item, done: false })),
        };
        void writeModuleData('prep', finalPrep);
      }

      setPrep(finalPrep);
      setFinance(f);
      setWriting(w);
      setWatchlist(wl);
      setSettings(s);
      setTradingCache(tc);
      setHydrated(true);
    })();

    return () => {
      active = false;
    };
  }, []);

  const updatePrep = useCallback((updater: (prev: PrepData) => PrepData) => {
    setPrep((prev) => {
      const next = updater(prev);
      void writeModuleData('prep', next);
      return next;
    });
  }, []);

  const updateFinance = useCallback((updater: (prev: FinanceData) => FinanceData) => {
    setFinance((prev) => {
      const next = updater(prev);
      void writeModuleData('finance', next);
      return next;
    });
  }, []);

  const updateWriting = useCallback((updater: (prev: WritingData) => WritingData) => {
    setWriting((prev) => {
      const next = updater(prev);
      void writeModuleData('writing', next);
      return next;
    });
  }, []);

  const updateWatchlist = useCallback((updater: (prev: WatchlistData) => WatchlistData) => {
    setWatchlist((prev) => {
      const next = updater(prev);
      void writeModuleData('watchlist', next);
      return next;
    });
  }, []);

  const updateSettings = useCallback((updater: (prev: SettingsData) => SettingsData) => {
    setSettings((prev) => {
      const next = updater(prev);
      void writeModuleData('settings', next);
      return next;
    });
  }, []);

  const setTradingSnapshot = useCallback((snapshot: TradingStatusSnapshot) => {
    setTradingCache(() => {
      const next: TradingCacheData = { snapshot };
      void writeModuleData('trading_cache', next);
      return next;
    });
  }, []);

  const addQuickExpense = useCallback(
    (
      amount: number,
      category: ExpenseCategory,
      note: string,
      source: 'manual' | 'shortcut' = 'manual'
    ) => {
      setFinance((prev) => {
        const entry = {
          id: uid('exp'),
          amount,
          category,
          note: note.trim(),
          createdAt: new Date().toISOString(),
          source,
        };
        const next: FinanceData = {
          ...prev,
          expenses: [entry, ...prev.expenses],
        };
        void writeModuleData('finance', next);

        // Local alert if remaining daily allowance falls below threshold
        const totalFixed = next.fixedItems.reduce((acc, i) => acc + i.amount, 0);
        const totalVar = next.expenses.reduce((acc, e) => acc + e.amount, 0);
        const remainingMonth = next.salary - totalFixed - totalVar;
        const daysLeft = Math.max(1, 30 - new Date().getDate() + 1);
        const dailyCap = remainingMonth / daysLeft;
        if (dailyCap < next.lowCapThreshold) {
          void notifications.scheduleFinanceAlert(
            2001,
            'أموري — تنبيه السقف اليومي',
            `انخفض السقف اليومي المتبقي إلى ${Math.max(0, Math.round(dailyCap))} ${next.currency}.`,
            new Date(Date.now() + 2000)
          );
        }

        return next;
      });
    },
    []
  );

  const replaceAllModules = useCallback((modules: Partial<FullBackupBundle['modules']>) => {
    if (modules.prep) setPrep({ ...DEFAULT_PREP, ...modules.prep });
    if (modules.finance) setFinance({ ...DEFAULT_FINANCE, ...modules.finance });
    if (modules.writing) setWriting({ ...DEFAULT_WRITING, ...modules.writing });
    if (modules.watchlist) setWatchlist({ ...DEFAULT_WATCHLIST, ...modules.watchlist });
    if (modules.settings) setSettings({ ...DEFAULT_SETTINGS, ...modules.settings });
    if (modules.trading_cache) {
      setTradingCache({ ...DEFAULT_TRADING_CACHE, ...modules.trading_cache });
    }
  }, []);

  const value = useMemo<AppStoreContextValue>(
    () => ({
      hydrated,
      prep,
      finance,
      writing,
      watchlist,
      settings,
      tradingCache,
      updatePrep,
      updateFinance,
      updateWriting,
      updateWatchlist,
      updateSettings,
      setTradingSnapshot,
      addQuickExpense,
      replaceAllModules,
      showToast,
      toast,
    }),
    [
      hydrated,
      prep,
      finance,
      writing,
      watchlist,
      settings,
      tradingCache,
      updatePrep,
      updateFinance,
      updateWriting,
      updateWatchlist,
      updateSettings,
      setTradingSnapshot,
      addQuickExpense,
      replaceAllModules,
      showToast,
      toast,
    ]
  );

  return <AppStoreContext.Provider value={value}>{children}</AppStoreContext.Provider>;
}

export function useAppStore(): AppStoreContextValue {
  const ctx = useContext(AppStoreContext);
  if (!ctx) {
    throw new Error('useAppStore must be used inside AppStoreProvider');
  }
  return ctx;
}
