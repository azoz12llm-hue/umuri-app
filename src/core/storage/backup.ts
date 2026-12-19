import {
  SCHEMA_VERSION,
  type FinanceData,
  type FullBackupBundle,
  type PrepData,
  type SettingsData,
  type TradingCacheData,
  type WatchlistData,
  type WritingData,
} from './types';
import { writeModuleData } from './fsAdapter';

export function buildBackupBundle(modules: FullBackupBundle['modules']): FullBackupBundle {
  return {
    app: 'umuri',
    bundleVersion: SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    modules,
  };
}

export function downloadBackupFile(bundle: FullBackupBundle): string {
  const json = JSON.stringify(bundle, null, 2);
  const datePart = new Date().toISOString().slice(0, 10);
  const filename = `umuri-backup-${datePart}.json`;

  try {
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  } catch {
    // Fallback handled by copy option
  }

  return json;
}

export async function restoreBackupJson(rawJson: string): Promise<FullBackupBundle['modules']> {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    throw new Error('ملف النسخة الاحتياطية غير صالح (خطأ في صيغة JSON).');
  }

  const obj = parsed as Partial<FullBackupBundle>;
  if (!obj || obj.app !== 'umuri' || !obj.modules || typeof obj.modules !== 'object') {
    throw new Error('هذا الملف ليس نسخة احتياطية معتمدة لتطبيق أموري.');
  }

  const m = obj.modules;
  const writes: Promise<void>[] = [];

  if (m.prep) writes.push(writeModuleData<PrepData>('prep', m.prep));
  if (m.finance) writes.push(writeModuleData<FinanceData>('finance', m.finance));
  if (m.writing) writes.push(writeModuleData<WritingData>('writing', m.writing));
  if (m.watchlist) writes.push(writeModuleData<WatchlistData>('watchlist', m.watchlist));
  if (m.settings) writes.push(writeModuleData<SettingsData>('settings', m.settings));
  if (m.trading_cache) {
    writes.push(writeModuleData<TradingCacheData>('trading_cache', m.trading_cache));
  }

  await Promise.all(writes);
  return m;
}
