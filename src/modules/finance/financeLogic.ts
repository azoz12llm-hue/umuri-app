import type { ExpenseCategory, FinanceData } from '../../core/storage/types';

export const EXPENSE_CATEGORIES: ExpenseCategory[] = [
  'أكل',
  'بنزين',
  'قهوة',
  'مقاضي',
  'التزامات',
  'ترفيه',
  'صحة',
  'أخرى',
];

export interface FinanceSummary {
  totalFixed: number;
  totalVariable: number;
  todaySpend: number;
  remainingMonth: number;
  daysLeftInCycle: number;
  dailyAllowance: number;
  spentPct: number;
  topCategory: { name: string; total: number } | null;
  categoryBreakdown: { name: string; total: number }[];
  healthLabel: string;
  healthTone: 'olive' | 'warning' | 'negative';
}

export function computeFinanceSummary(finance: FinanceData, now = new Date()): FinanceSummary {
  const totalFixed = finance.fixedItems.reduce((acc, i) => acc + i.amount, 0);
  const totalVariable = finance.expenses.reduce((acc, e) => acc + e.amount, 0);

  const todayStr = now.toISOString().slice(0, 10);
  const todaySpend = finance.expenses
    .filter((e) => e.createdAt.slice(0, 10) === todayStr)
    .reduce((acc, e) => acc + e.amount, 0);

  const disposable = Math.max(1, finance.salary - totalFixed);
  const remainingMonth = finance.salary - totalFixed - totalVariable;

  // Days left until next cycleStartDay
  const todayDay = now.getDate();
  const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  let daysLeftInCycle =
    todayDay < finance.cycleStartDay
      ? finance.cycleStartDay - todayDay
      : daysInMonth - todayDay + finance.cycleStartDay;
  daysLeftInCycle = Math.max(1, daysLeftInCycle);

  const dailyAllowance = remainingMonth / daysLeftInCycle;
  const spentPct = Math.min(100, Math.max(0, (totalVariable / disposable) * 100));

  const catMap = new Map<string, number>();
  for (const e of finance.expenses) {
    catMap.set(e.category, (catMap.get(e.category) ?? 0) + e.amount);
  }
  const categoryBreakdown = Array.from(catMap.entries())
    .map(([name, total]) => ({ name, total: Math.round(total) }))
    .sort((a, b) => b.total - a.total);

  const topCategory = categoryBreakdown[0] ?? null;

  let healthLabel = 'انضباط مالي ممتاز';
  let healthTone: 'olive' | 'warning' | 'negative' = 'olive';
  if (remainingMonth < 0 || dailyAllowance < finance.lowCapThreshold * 0.5) {
    healthLabel = 'ضغط مرتفع على الميزانية';
    healthTone = 'negative';
  } else if (dailyAllowance < finance.lowCapThreshold) {
    healthLabel = 'انتبه للسقف اليومي';
    healthTone = 'warning';
  }

  return {
    totalFixed,
    totalVariable,
    todaySpend,
    remainingMonth,
    daysLeftInCycle,
    dailyAllowance,
    spentPct,
    topCategory,
    categoryBreakdown,
    healthLabel,
    healthTone,
  };
}

export function computeCompoundProjection(
  principal: number,
  monthlyContribution: number,
  annualReturnPct: number,
  years: number
): { futureValue: number; totalContributed: number; totalGain: number } {
  const r = annualReturnPct / 100 / 12;
  const n = Math.max(1, Math.round(years * 12));
  const totalContributed = principal + monthlyContribution * n;

  if (r <= 0) {
    return {
      futureValue: totalContributed,
      totalContributed,
      totalGain: 0,
    };
  }

  const compoundPrincipal = principal * Math.pow(1 + r, n);
  const compoundSeries = monthlyContribution * ((Math.pow(1 + r, n) - 1) / r);
  const futureValue = compoundPrincipal + compoundSeries;
  return {
    futureValue,
    totalContributed,
    totalGain: futureValue - totalContributed,
  };
}
