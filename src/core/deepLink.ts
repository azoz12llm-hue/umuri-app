import { Capacitor } from '@capacitor/core';
import { App } from '@capacitor/app';
import type { ExpenseCategory } from './storage/types';
import type { TabId } from '../app/navigation';

export interface DeepLinkExpensePayload {
  amount: number;
  category: ExpenseCategory;
  note: string;
}

export interface DeepLinkHandlers {
  onExpense: (payload: DeepLinkExpensePayload) => void;
  onNavigate?: (tab: TabId) => void;
}

const VALID_CATEGORIES: ExpenseCategory[] = [
  'أكل',
  'بنزين',
  'التزامات',
  'قهوة',
  'مقاضي',
  'ترفيه',
  'صحة',
  'أخرى',
];

export function parseUmuriUrl(rawUrl: string): {
  type: 'expense' | 'open' | 'unknown';
  expense?: DeepLinkExpensePayload;
  tab?: TabId;
} {
  try {
    const normalized = rawUrl.trim();
    if (!normalized.toLowerCase().startsWith('umuri://')) {
      return { type: 'unknown' };
    }

    const withoutScheme = normalized.slice('umuri://'.length);
    const [hostPart, queryPart = ''] = withoutScheme.split('?');
    const action = hostPart.replace(/\/+$/, '').toLowerCase();
    const params = new URLSearchParams(queryPart);

    if (action === 'expense') {
      const amount = Number(params.get('amount') ?? '0');
      if (!Number.isFinite(amount) || amount <= 0) return { type: 'unknown' };

      const rawCat = decodeURIComponent(params.get('category') ?? 'أخرى').trim();
      const category = VALID_CATEGORIES.includes(rawCat as ExpenseCategory)
        ? (rawCat as ExpenseCategory)
        : 'أخرى';
      const note = decodeURIComponent(params.get('note') ?? '').trim();

      return {
        type: 'expense',
        expense: { amount, category, note },
      };
    }

    if (action === 'open') {
      const tab = params.get('tab') as TabId | null;
      if (tab && ['dashboard', 'trading', 'prep', 'finance', 'more'].includes(tab)) {
        return { type: 'open', tab };
      }
    }

    return { type: 'unknown' };
  } catch {
    return { type: 'unknown' };
  }
}

export function registerDeepLinkListener(handlers: DeepLinkHandlers): () => void {
  if (!Capacitor.isNativePlatform()) {
    return () => {};
  }

  const handleUrl = (url?: string) => {
    if (!url) return;
    const parsed = parseUmuriUrl(url);
    if (parsed.type === 'expense' && parsed.expense) {
      handlers.onExpense(parsed.expense);
    } else if (parsed.type === 'open' && parsed.tab && handlers.onNavigate) {
      handlers.onNavigate(parsed.tab);
    }
  };

  void App.getLaunchUrl().then((launch) => {
    if (launch?.url) handleUrl(launch.url);
  });

  const listenerPromise = App.addListener('appUrlOpen', (event) => {
    handleUrl(event.url);
  });

  return () => {
    void listenerPromise.then((h) => h.remove());
  };
}
