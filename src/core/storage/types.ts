export type ModuleStorageKey =
  | 'prep'
  | 'finance'
  | 'writing'
  | 'watchlist'
  | 'settings'
  | 'trading_cache';

export interface StorageEnvelope<T> {
  schemaVersion: number;
  updatedAt: string;
  data: T;
}

export const SCHEMA_VERSION = 1;

// --- Prep Module ---
export interface ChecklistItem {
  id: string;
  title: string;
  done: boolean;
}

export interface PrepData {
  targetTime24: string; // e.g. "07:30"
  commuteMinutes: number;
  safetyBufferMinutes: number;
  customWakeTime24: string; // e.g. "06:00"
  preferredSleepHours: 7.5 | 9;
  checklist: ChecklistItem[];
  weekendRoutine: ChecklistItem[];
  lastWeekendResetKey: string; // YYYY-MM-DD of last Thursday reset
  notificationsScheduledAt: string | null;
}

// --- Finance Module ---
export type ExpenseCategory =
  | 'أكل'
  | 'بنزين'
  | 'التزامات'
  | 'قهوة'
  | 'مقاضي'
  | 'ترفيه'
  | 'صحة'
  | 'أخرى';

export interface ExpenseEntry {
  id: string;
  amount: number;
  category: ExpenseCategory;
  note: string;
  createdAt: string; // ISO
  source?: 'manual' | 'shortcut';
}

export interface FixedItem {
  id: string;
  title: string;
  amount: number;
  kind: 'fixed' | 'debt';
  dueDay?: number; // 1-31
  paid: boolean;
}

export interface ArchivedMonth {
  id: string;
  monthLabel: string;
  salary: number;
  totalFixed: number;
  totalVariable: number;
  saved: number;
  archivedAt: string;
}

export interface InvestmentState {
  currentValue: number;
  goalValue: number;
  monthlyContribution: number;
  annualReturnPct: number;
  years: number;
  fundName: string;
  includeTradingLine: boolean;
}

export interface FinanceData {
  currency: string;
  salary: number;
  cycleStartDay: number;
  fixedItems: FixedItem[];
  expenses: ExpenseEntry[];
  archivedMonths: ArchivedMonth[];
  investment: InvestmentState;
  lowCapThreshold: number;
}

// --- Writing Module ---
export type WritingStatus = 'مسودة' | 'مكتمل' | 'بيت عابر';

export interface WritingEntry {
  id: string;
  title: string;
  content: string;
  status: WritingStatus;
  createdAt: string;
  updatedAt: string;
}

export interface WritingData {
  entries: WritingEntry[];
}

// --- Watchlist Module ---
export type MediaKind = 'مسلسل' | 'فيلم' | 'لعبة';
export type MediaStatus = 'قائمة الانتظار' | 'أتابعه حالياً' | 'مكتمل';

export interface WatchlistEntry {
  id: string;
  title: string;
  kind: MediaKind;
  status: MediaStatus;
  rating: number | null; // 1-10
  impression: string;
  updatedAt: string;
}

export interface WatchlistData {
  entries: WatchlistEntry[];
}

// --- Settings Module ---
export interface SettingsData {
  tradingApiBaseUrl: string; // https://...
  tradingBearerToken: string;
  tradingWebDashboardUrl: string; // https://...
}

// --- Trading Server-Driven Cache ---
export interface EquityPoint {
  ts: string;
  equity: number;
}

export interface OpenPosition {
  symbol: string;
  side?: string;
  entry: number;
  current: number;
  sl: number;
  tp5?: number;
  tp14?: number;
  pnl?: number;
  pnlPct?: number;
}

export interface ClosedTrade {
  id: string;
  symbol: string;
  pnl: number;
  pnlPct?: number;
  closedAt: string;
  portfolio?: string;
}

export interface TradingPortfolio {
  id: string;
  name: string;
  color?: string;
  status: string;
  netPnl: number;
  equity?: number;
  wr?: number; // Win rate %
  pf?: number; // Profit factor
  fees?: number;
  openPositions: OpenPosition[];
  equityCurve: EquityPoint[];
  recentTrades: ClosedTrade[];
}

export interface RadarRow {
  id: string;
  symbol: string;
  portfolio: string;
  reasons: string[];
  score?: number;
  status?: string;
}

export interface TradingStatusSnapshot {
  fetchedAt: string;
  online: boolean;
  paperMode: boolean;
  totalEquity: number;
  dailyPnl: number;
  dailyPnlPct?: number;
  cycS?: number;
  serverTimestamp?: string;
  equityCurve: EquityPoint[];
  portfolios: TradingPortfolio[];
  radar: RadarRow[];
}

export interface TradingCacheData {
  snapshot: TradingStatusSnapshot | null;
}

export interface FullBackupBundle {
  app: 'umuri';
  bundleVersion: number;
  exportedAt: string;
  modules: {
    prep: PrepData;
    finance: FinanceData;
    writing: WritingData;
    watchlist: WatchlistData;
    settings: SettingsData;
    trading_cache: TradingCacheData;
  };
}
