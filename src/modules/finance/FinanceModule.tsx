import { useMemo, useState } from 'react';
import {
  Archive,
  Bell,
  Check,
  Landmark,
  PieChart as PieIcon,
  Plus,
  Trash2,
  TrendingUp,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAppStore } from '../../core/storeContext';
import { Card } from '../../design-system/components/Card';
import { Badge } from '../../design-system/components/Badge';
import { ProgressBar } from '../../design-system/components/ProgressBar';
import { PillFilter } from '../../design-system/components/PillFilter';
import { BottomSheet } from '../../design-system/components/BottomSheet';
import { computeCompoundProjection, computeFinanceSummary } from './financeLogic';
import { formatCurrency, formatUsd, uid } from '../../core/formatters';
import { haptics } from '../../core/haptics';
import { notifications } from '../../core/notifications';

type FinanceSection = 'overview' | 'fixed' | 'invest' | 'analytics';

interface FinanceModuleProps {
  onOpenQuickExpense: () => void;
}

const CHART_COLORS = ['#C8A96A', '#9A8455', '#6E6655', '#4E4B45', '#3B3A38', '#2E2F33'];

export function FinanceModule({ onOpenQuickExpense }: FinanceModuleProps) {
  const { finance, tradingCache, updateFinance, showToast } = useAppStore();
  const [section, setSection] = useState<FinanceSection>('overview');
  const [fixedSheetOpen, setFixedSheetOpen] = useState(false);
  const [fixedTitle, setFixedTitle] = useState('');
  const [fixedAmount, setFixedAmount] = useState('');
  const [fixedKind, setFixedKind] = useState<'fixed' | 'debt'>('fixed');
  const [fixedDueDay, setFixedDueDay] = useState('1');

  const summary = useMemo(() => computeFinanceSummary(finance), [finance]);
  const projection = useMemo(
    () =>
      computeCompoundProjection(
        finance.investment.currentValue,
        finance.investment.monthlyContribution,
        finance.investment.annualReturnPct,
        finance.investment.years
      ),
    [finance.investment]
  );

  const goalPct =
    finance.investment.goalValue > 0
      ? Math.min(100, (finance.investment.currentValue / finance.investment.goalValue) * 100)
      : 0;

  const tradingSnap = tradingCache.snapshot;

  const handleAddFixed = () => {
    const amt = Number(fixedAmount);
    if (!fixedTitle.trim() || !Number.isFinite(amt) || amt <= 0) return;
    void haptics.success();
    updateFinance((prev) => ({
      ...prev,
      fixedItems: [
        ...prev.fixedItems,
        {
          id: uid('fix'),
          title: fixedTitle.trim(),
          amount: amt,
          kind: fixedKind,
          dueDay: Math.min(31, Math.max(1, Number(fixedDueDay) || 1)),
          paid: false,
        },
      ],
    }));
    setFixedTitle('');
    setFixedAmount('');
    setFixedSheetOpen(false);
    showToast('تمت إضافة البند الثابت بنجاح', 'positive');
  };

  const handleArchiveMonth = () => {
    void haptics.medium();
    const monthLabel = new Intl.DateTimeFormat('ar-SA', {
      month: 'long',
      year: 'numeric',
    }).format(new Date());

    updateFinance((prev) => ({
      ...prev,
      archivedMonths: [
        {
          id: uid('arc'),
          monthLabel,
          salary: prev.salary,
          totalFixed: summary.totalFixed,
          totalVariable: summary.totalVariable,
          saved: summary.remainingMonth,
          archivedAt: new Date().toISOString(),
        },
        ...prev.archivedMonths,
      ],
      expenses: [],
      fixedItems: prev.fixedItems.map((i) => ({ ...i, paid: false })),
    }));
    showToast(`تمت أرشفة شهر ${monthLabel} وتصفير الدورة`, 'gold');
  };

  const handleRemindInstallment = async (title: string, dueDay = 1) => {
    void haptics.light();
    const now = new Date();
    const target = new Date(now.getFullYear(), now.getMonth(), dueDay, 9, 0, 0);
    if (target.getTime() <= now.getTime()) {
      target.setMonth(target.getMonth() + 1);
    }
    const ok = await notifications.scheduleFinanceAlert(
      2100 + dueDay,
      `تذكير التزام مالي — ${title}`,
      `موعد استحقاق ${title} اليوم.`,
      target
    );
    showToast(
      ok ? `تمت جدولة تنبيه ${title} يوم ${dueDay}` : 'تأكد من تفعيل الإشعارات للآيفون',
      ok ? 'positive' : 'negative'
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <PillFilter<FinanceSection>
          value={section}
          onChange={setSection}
          options={[
            { id: 'overview', label: 'الدورة' },
            { id: 'fixed', label: 'الثوابت والأقساط' },
            { id: 'invest', label: 'الاستثمار' },
            { id: 'analytics', label: 'التحليل' },
          ]}
        />
        <button
          type="button"
          onClick={() => {
            void haptics.medium();
            onOpenQuickExpense();
          }}
          className="lux-btn-gold flex shrink-0 items-center gap-1 rounded-full px-3.5 py-1.5 text-[12px] font-semibold"
        >
          <Plus size={14} strokeWidth={2.3} />
          <span>مصروف</span>
        </button>
      </div>

      {section === 'overview' && (
        <>
          {/* Hero Daily Cap Bento */}
          <Card className="p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[12px] text-white/55">السقف اليومي المتبقي</p>
                <p className="tabular mt-1 text-[34px] font-bold leading-none tracking-tight text-white">
                  {formatCurrency(Math.max(0, Math.round(summary.dailyAllowance)), finance.currency)}
                </p>
              </div>
              <Badge variant={summary.healthTone}>{summary.healthLabel}</Badge>
            </div>

            <div className="mt-4">
              <div className="mb-1.5 flex items-center justify-between text-[11px] text-white/55">
                <span>المستهلك من المتاح الشهري</span>
                <span className="tabular text-lux-gold">{Math.round(summary.spentPct)}%</span>
              </div>
              <ProgressBar
                value={summary.spentPct}
                tone={summary.spentPct > 85 ? 'negative' : summary.spentPct > 65 ? 'warning' : 'gold'}
              />
            </div>

            <div className="mt-4 grid grid-cols-3 gap-2 border-t border-white/[0.07] pt-3.5 text-center">
              <div>
                <p className="text-[11px] text-white/45">مصاريف اليوم</p>
                <p className="tabular mt-0.5 text-[14px] font-semibold text-white">
                  {formatCurrency(summary.todaySpend, finance.currency)}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-white/45">المتبقي للشهر</p>
                <p
                  className={`tabular mt-0.5 text-[14px] font-semibold ${
                    summary.remainingMonth < 0 ? 'text-lux-negative' : 'text-lux-positive'
                  }`}
                >
                  {formatCurrency(Math.round(summary.remainingMonth), finance.currency)}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-white/45">الأيام المتبقية</p>
                <p className="tabular mt-0.5 text-[14px] font-semibold text-lux-gold">
                  {summary.daysLeftInCycle} يوم
                </p>
              </div>
            </div>
          </Card>

          {/* Salary & Cycle quick controls */}
          <Card className="p-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-[11px] text-white/50">
                  الراتب الشهري ({finance.currency})
                </label>
                <input
                  type="number"
                  value={finance.salary}
                  onChange={(e) =>
                    updateFinance((f) => ({ ...f, salary: Math.max(0, Number(e.target.value)) }))
                  }
                  className="lux-input tabular"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] text-white/50">يوم نزول الراتب</label>
                <input
                  type="number"
                  min={1}
                  max={31}
                  value={finance.cycleStartDay}
                  onChange={(e) =>
                    updateFinance((f) => ({
                      ...f,
                      cycleStartDay: Math.min(31, Math.max(1, Number(e.target.value) || 27)),
                    }))
                  }
                  className="lux-input tabular"
                />
              </div>
            </div>
          </Card>

          {/* Recent Expenses */}
          <Card className="p-4">
            <div className="flex items-center justify-between">
              <h3 className="text-[15px] font-semibold text-white">آخر المصاريف</h3>
              <button
                type="button"
                onClick={handleArchiveMonth}
                className="flex items-center gap-1 rounded-lg border border-white/[0.08] bg-lux-elevated px-2.5 py-1 text-[11px] text-white/65 active:scale-95"
              >
                <Archive size={13} strokeWidth={1.6} />
                <span>أرشفة الشهر</span>
              </button>
            </div>

            <div className="mt-3 divide-y divide-white/[0.06]">
              {finance.expenses.length === 0 ? (
                <p className="py-6 text-center text-[13px] text-white/45">
                  لا توجد مصاريف مسجلة في هذه الدورة بعد.
                </p>
              ) : (
                finance.expenses.slice(0, 15).map((exp) => (
                  <div key={exp.id} className="flex items-center justify-between gap-3 py-2.5">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-[14px] font-medium text-white">{exp.category}</span>
                        {exp.source === 'shortcut' && <Badge variant="gold">اختصار</Badge>}
                      </div>
                      <p className="mt-0.5 text-[11px] text-white/45">
                        {exp.note || new Date(exp.createdAt).toLocaleDateString('ar-SA')}
                      </p>
                    </div>
                    <div className="flex items-center gap-2.5">
                      <span className="tabular text-[14px] font-semibold text-white">
                        {formatCurrency(exp.amount, finance.currency)}
                      </span>
                      <button
                        type="button"
                        aria-label="حذف"
                        onClick={() => {
                          void haptics.light();
                          updateFinance((f) => ({
                            ...f,
                            expenses: f.expenses.filter((e) => e.id !== exp.id),
                          }));
                        }}
                        className="p-1 text-white/30 active:text-lux-negative"
                      >
                        <Trash2 size={14} strokeWidth={1.6} />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </Card>
        </>
      )}

      {section === 'fixed' && (
        <Card className="p-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-[15px] font-semibold text-white">المصاريف الثابتة والأقساط</h3>
              <p className="tabular mt-0.5 text-[12px] text-white/50">
                الإجمالي: {formatCurrency(summary.totalFixed, finance.currency)}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                void haptics.light();
                setFixedSheetOpen(true);
              }}
              className="lux-btn-gold flex items-center gap-1 rounded-lg px-3 py-1.5 text-[12px] font-semibold"
            >
              <Plus size={14} strokeWidth={2.2} />
              <span>إضافة</span>
            </button>
          </div>

          <div className="mt-3.5 divide-y divide-white/[0.06]">
            {finance.fixedItems.map((item) => (
              <div key={item.id} className="flex items-center justify-between gap-2 py-3">
                <button
                  type="button"
                  onClick={() => {
                    void haptics.light();
                    updateFinance((f) => ({
                      ...f,
                      fixedItems: f.fixedItems.map((x) =>
                        x.id === item.id ? { ...x, paid: !x.paid } : x
                      ),
                    }));
                  }}
                  className="flex flex-1 items-center gap-3 text-right"
                >
                  <span
                    className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                      item.paid
                        ? 'border-lux-gold bg-lux-gold text-lux-goldInk'
                        : 'border-white/25'
                    }`}
                  >
                    {item.paid && <Check size={12} strokeWidth={2.8} />}
                  </span>
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`text-[14px] ${
                          item.paid ? 'text-white/40 line-through' : 'text-white'
                        }`}
                      >
                        {item.title}
                      </span>
                      <Badge variant={item.kind === 'debt' ? 'warning' : 'neutral'}>
                        {item.kind === 'debt' ? 'قسط' : 'ثابت'}
                      </Badge>
                    </div>
                    {item.dueDay && (
                      <p className="tabular text-[11px] text-white/45">استحقاق يوم {item.dueDay}</p>
                    )}
                  </div>
                </button>
                <div className="flex items-center gap-2">
                  <span className="tabular text-[13px] font-semibold text-white">
                    {formatCurrency(item.amount, finance.currency)}
                  </span>
                  <button
                    type="button"
                    aria-label="تذكير"
                    onClick={() => void handleRemindInstallment(item.title, item.dueDay)}
                    className="p-1.5 text-white/45 active:text-lux-gold"
                  >
                    <Bell size={14} strokeWidth={1.6} />
                  </button>
                  <button
                    type="button"
                    aria-label="حذف"
                    onClick={() =>
                      updateFinance((f) => ({
                        ...f,
                        fixedItems: f.fixedItems.filter((x) => x.id !== item.id),
                      }))
                    }
                    className="p-1.5 text-white/30 active:text-lux-negative"
                  >
                    <Trash2 size={14} strokeWidth={1.6} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {section === 'invest' && (
        <>
          <Card className="p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Landmark size={16} className="text-lux-gold" strokeWidth={1.6} />
                <h3 className="text-[15px] font-semibold text-white">الهدف الاستثماري بعيد المدى</h3>
              </div>
              <Badge variant="gold">{goalPct.toFixed(1)}%</Badge>
            </div>

            <p className="tabular mt-2.5 text-[28px] font-bold text-white">
              {formatCurrency(finance.investment.currentValue, finance.currency)}
            </p>
            <p className="tabular text-[12px] text-white/50">
              الهدف: {formatCurrency(finance.investment.goalValue, finance.currency)} ·{' '}
              {finance.investment.fundName}
            </p>

            <div className="mt-3">
              <ProgressBar value={goalPct} tone="gold" height="normal" />
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2.5">
              <div>
                <label className="mb-1 block text-[11px] text-white/50">القيمة الحالية</label>
                <input
                  type="number"
                  value={finance.investment.currentValue}
                  onChange={(e) =>
                    updateFinance((f) => ({
                      ...f,
                      investment: { ...f.investment, currentValue: Math.max(0, Number(e.target.value)) },
                    }))
                  }
                  className="lux-input tabular"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] text-white/50">الهدف المالي</label>
                <input
                  type="number"
                  value={finance.investment.goalValue}
                  onChange={(e) =>
                    updateFinance((f) => ({
                      ...f,
                      investment: { ...f.investment, goalValue: Math.max(1, Number(e.target.value)) },
                    }))
                  }
                  className="lux-input tabular"
                />
              </div>
            </div>

            {/* Optional Trading Bot Net P&L Line with clear PAPER vs LIVE distinction */}
            {finance.investment.includeTradingLine && (
              <div className="mt-4 flex items-center justify-between rounded-xl border border-white/[0.07] bg-lux-elevated px-3.5 py-2.5">
                <div className="flex items-center gap-2">
                  <TrendingUp size={15} className="text-lux-gold" strokeWidth={1.7} />
                  <div>
                    <p className="text-[12px] font-medium text-white">صافي بوت التداول (عرض منفصل)</p>
                    <p className="text-[11px] text-white/45">
                      {tradingSnap ? 'آخر قراءة من السيرفر' : 'غير مربوط بالسيرفر بعد'}
                    </p>
                  </div>
                </div>
                {tradingSnap ? (
                  <div className="flex items-center gap-2">
                    <Badge variant={tradingSnap.paperMode ? 'warning' : 'olive'}>
                      {tradingSnap.paperMode ? 'ورقي PAPER' : 'حقيقي LIVE'}
                    </Badge>
                    <span
                      className={`tabular text-[13px] font-semibold ${
                        tradingSnap.dailyPnl >= 0 ? 'text-lux-positive' : 'text-lux-negative'
                      }`}
                      dir="ltr"
                    >
                      {formatUsd(tradingSnap.dailyPnl, true)}
                    </span>
                  </div>
                ) : (
                  <Badge variant="neutral">—</Badge>
                )}
              </div>
            )}
          </Card>

          {/* Quick Compound Interest Calculator */}
          <Card className="p-4">
            <h3 className="text-[15px] font-semibold text-white">حاسبة الفائدة المركبة</h3>
            <div className="mt-3 grid grid-cols-3 gap-2">
              <div>
                <label className="mb-1 block text-[11px] text-white/50">إيداع شهري</label>
                <input
                  type="number"
                  value={finance.investment.monthlyContribution}
                  onChange={(e) =>
                    updateFinance((f) => ({
                      ...f,
                      investment: {
                        ...f.investment,
                        monthlyContribution: Math.max(0, Number(e.target.value)),
                      },
                    }))
                  }
                  className="lux-input tabular text-center"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] text-white/50">العائد % سنوياً</label>
                <input
                  type="number"
                  value={finance.investment.annualReturnPct}
                  onChange={(e) =>
                    updateFinance((f) => ({
                      ...f,
                      investment: {
                        ...f.investment,
                        annualReturnPct: Math.max(0, Number(e.target.value)),
                      },
                    }))
                  }
                  className="lux-input tabular text-center"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] text-white/50">السنوات</label>
                <input
                  type="number"
                  min={1}
                  max={50}
                  value={finance.investment.years}
                  onChange={(e) =>
                    updateFinance((f) => ({
                      ...f,
                      investment: {
                        ...f.investment,
                        years: Math.min(50, Math.max(1, Number(e.target.value) || 1)),
                      },
                    }))
                  }
                  className="lux-input tabular text-center"
                />
              </div>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2.5 rounded-xl bg-lux-elevated p-3.5">
              <div>
                <p className="text-[11px] text-white/50">القيمة المتوقعة</p>
                <p className="tabular mt-0.5 text-[18px] font-bold text-lux-gold">
                  {formatCurrency(Math.round(projection.futureValue), finance.currency)}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-white/50">صافي الأرباح المركبة</p>
                <p className="tabular mt-0.5 text-[18px] font-bold text-lux-positive">
                  +{formatCurrency(Math.round(projection.totalGain), finance.currency)}
                </p>
              </div>
            </div>
          </Card>
        </>
      )}

      {section === 'analytics' && (
        <>
          <Card className="p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <PieIcon size={16} className="text-lux-gold" strokeWidth={1.6} />
                <h3 className="text-[15px] font-semibold text-white">توزيع الصرف حسب البند</h3>
              </div>
              {summary.topCategory && (
                <Badge variant="gold">الأعلى: {summary.topCategory.name}</Badge>
              )}
            </div>

            {summary.categoryBreakdown.length === 0 ? (
              <p className="py-8 text-center text-[13px] text-white/45">
                سجّل أول مصروف لعرض التحليل البصري.
              </p>
            ) : (
              <div className="mt-4 h-52 w-full" dir="ltr">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={summary.categoryBreakdown}
                    layout="vertical"
                    margin={{ top: 4, right: 12, left: 4, bottom: 4 }}
                  >
                    <XAxis type="number" hide />
                    <YAxis
                      type="category"
                      dataKey="name"
                      width={64}
                      tick={{ fill: 'rgba(235,235,245,0.72)', fontSize: 12 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      cursor={{ fill: 'rgba(255,255,255,0.03)' }}
                      contentStyle={{
                        backgroundColor: '#1B1D20',
                        border: '1px solid rgba(255,255,255,0.08)',
                        borderRadius: '12px',
                        fontSize: '12px',
                        color: '#fff',
                      }}
                    />
                    <Bar dataKey="total" radius={[0, 8, 8, 0]} barSize={18}>
                      {summary.categoryBreakdown.map((_, idx) => (
                        <Cell key={idx} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}

            <div className="mt-3 border-t border-white/[0.07] pt-3 text-[12px] leading-relaxed text-white/60">
              {summary.topCategory
                ? `أكبر بند استنزاف في الدورة الحالية هو «${summary.topCategory.name}» بإجمالي ${formatCurrency(
                    summary.topCategory.total,
                    finance.currency
                  )}.`
                : 'تقييمك المالي المحلي سيظهر تلقائياً مع تسجيل مصاريف الشهر.'}
            </div>
          </Card>

          {finance.archivedMonths.length > 0 && (
            <Card className="p-4">
              <h3 className="text-[15px] font-semibold text-white">أرشيف الشهور السابقة</h3>
              <div className="mt-3 divide-y divide-white/[0.06]">
                {finance.archivedMonths.map((m) => (
                  <div key={m.id} className="flex items-center justify-between py-2.5 text-[13px]">
                    <span className="text-white/80">{m.monthLabel}</span>
                    <span
                      className={`tabular font-semibold ${
                        m.saved >= 0 ? 'text-lux-positive' : 'text-lux-negative'
                      }`}
                    >
                      {formatCurrency(Math.round(m.saved), finance.currency)}
                    </span>
                  </div>
                ))}
              </div>
            </Card>
          )}
        </>
      )}

      {/* Add Fixed / Debt Item Sheet */}
      <BottomSheet
        open={fixedSheetOpen}
        onClose={() => setFixedSheetOpen(false)}
        title="إضافة بند ثابت أو قسط"
      >
        <div className="space-y-3.5">
          <div className="grid grid-cols-2 gap-2">
            {(['fixed', 'debt'] as const).map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => setFixedKind(k)}
                className={`rounded-xl border py-2.5 text-[13px] font-medium ${
                  fixedKind === k
                    ? 'border-lux-gold/60 bg-lux-gold text-lux-goldInk font-semibold'
                    : 'border-white/[0.08] bg-lux-elevated text-white/70'
                }`}
              >
                {k === 'fixed' ? 'مصروف ثابت' : 'قسط / دين'}
              </button>
            ))}
          </div>
          <input
            type="text"
            value={fixedTitle}
            onChange={(e) => setFixedTitle(e.target.value)}
            placeholder="اسم البند (مثال: إيجار، قسط سيارة)"
            className="lux-input"
          />
          <div className="grid grid-cols-2 gap-2.5">
            <input
              type="number"
              value={fixedAmount}
              onChange={(e) => setFixedAmount(e.target.value)}
              placeholder="المبلغ"
              className="lux-input tabular"
            />
            <input
              type="number"
              min={1}
              max={31}
              value={fixedDueDay}
              onChange={(e) => setFixedDueDay(e.target.value)}
              placeholder="يوم الاستحقاق"
              className="lux-input tabular"
            />
          </div>
          <button
            type="button"
            onClick={handleAddFixed}
            className="lux-btn-gold w-full rounded-xl py-3 text-[13px] font-semibold"
          >
            حفظ البند
          </button>
        </div>
      </BottomSheet>
    </div>
  );
}
