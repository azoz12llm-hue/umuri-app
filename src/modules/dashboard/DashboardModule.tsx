import { useMemo } from 'react';
import {
  ArrowUpLeft,
  Clock,
  Feather,
  Film,
  Plus,
  Settings,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { useAppStore } from '../../core/storeContext';
import { Card } from '../../design-system/components/Card';
import { Badge } from '../../design-system/components/Badge';
import { ProgressBar } from '../../design-system/components/ProgressBar';
import { computePrepSchedule } from '../prep/prepLogic';
import { computeFinanceSummary } from '../finance/financeLogic';
import {
  formatCountdown,
  formatCurrency,
  formatTime12Ar,
  formatUsd,
} from '../../core/formatters';
import type { TabId } from '../../app/navigation';
import { haptics } from '../../core/haptics';

interface DashboardModuleProps {
  onNavigateTab: (tab: TabId) => void;
  onOpenQuickExpense: () => void;
  onOpenMoreSub: (sub: 'writing' | 'watchlist' | 'settings') => void;
}

export function DashboardModule({
  onNavigateTab,
  onOpenQuickExpense,
  onOpenMoreSub,
}: DashboardModuleProps) {
  const { prep, finance, tradingCache, settings, writing, watchlist } = useAppStore();

  const schedule = useMemo(() => computePrepSchedule(prep), [prep]);
  const fin = useMemo(() => computeFinanceSummary(finance), [finance]);

  const snap = tradingCache.snapshot;
  const isServerConfigured = Boolean(settings.tradingApiBaseUrl.trim());
  const openPositionsCount = snap
    ? snap.portfolios.reduce((acc, p) => acc + p.openPositions.length, 0)
    : 0;

  const nearestIsBedtime =
    schedule.recommendedBedtimeDate.getTime() < schedule.departureDate.getTime();
  const nearestLabel = nearestIsBedtime ? 'وقت النوم المقترح' : 'موعد المغادرة القادم';
  const nearestTime = nearestIsBedtime
    ? formatTime12Ar(schedule.recommendedBedtime24)
    : formatTime12Ar(schedule.departureTime24);
  const nearestCountdown = formatCountdown(
    nearestIsBedtime ? schedule.recommendedBedtimeDate : schedule.departureDate
  );

  const prepDone = prep.checklist.filter((i) => i.done).length;
  const weekendDone = prep.weekendRoutine.filter((i) => i.done).length;

  return (
    <div className="space-y-3.5">
      {/* HERO BENTO CARD — Finance Command */}
      <Card className="p-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-1.5 text-[12px] text-white/55">
              <Wallet size={14} className="text-lux-gold" strokeWidth={1.6} />
              <span>السقف اليومي المتبقي</span>
            </div>
            <p className="tabular mt-1.5 text-[34px] font-bold leading-none tracking-tight text-white">
              {formatCurrency(Math.max(0, Math.round(fin.dailyAllowance)), finance.currency)}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              void haptics.medium();
              onOpenQuickExpense();
            }}
            className="lux-btn-gold flex items-center gap-1 rounded-full px-3.5 py-2 text-[12px] font-semibold"
          >
            <Plus size={14} strokeWidth={2.3} />
            <span>مصروف</span>
          </button>
        </div>

        <div className="mt-4">
          <ProgressBar
            value={fin.spentPct}
            tone={fin.spentPct > 85 ? 'negative' : fin.spentPct > 65 ? 'warning' : 'gold'}
          />
        </div>

        <div className="mt-3 flex items-center justify-between text-[12px]">
          <span className="text-white/55">
            صرف اليوم:{' '}
            <strong className="tabular font-semibold text-white">
              {formatCurrency(fin.todaySpend, finance.currency)}
            </strong>
          </span>
          <button
            type="button"
            onClick={() => {
              void haptics.selection();
              onNavigateTab('finance');
            }}
            className="flex items-center gap-1 text-lux-gold"
          >
            <span>التفاصيل</span>
            <ArrowUpLeft size={13} strokeWidth={1.8} />
          </button>
        </div>
      </Card>

      {/* 2-COLUMN BENTO ROW — Prep + Trading */}
      <div className="grid grid-cols-2 gap-3">
        {/* Prep Bento */}
        <Card
          onClick={() => {
            void haptics.selection();
            onNavigateTab('prep');
          }}
          className="flex flex-col justify-between p-4"
        >
          <div className="flex items-center justify-between">
            <Clock size={16} className="text-lux-gold" strokeWidth={1.6} />
            <Badge variant="olive">
              <span className="tabular">{nearestCountdown}</span>
            </Badge>
          </div>

          <div className="mt-4">
            <p className="text-[11px] text-white/50">{nearestLabel}</p>
            <p className="tabular mt-0.5 text-[21px] font-bold tracking-tight text-white">
              {nearestTime}
            </p>
          </div>

          <div className="mt-3 flex items-center justify-between border-t border-white/[0.07] pt-2.5 text-[11px] text-white/50">
            <span>قائمة التحضير</span>
            <span className="tabular font-medium text-white">
              {prepDone}/{prep.checklist.length}
            </span>
          </div>
        </Card>

        {/* Trading Bento (Read-Only) */}
        <Card
          onClick={() => {
            void haptics.selection();
            if (!isServerConfigured) {
              onOpenMoreSub('settings');
            } else {
              onNavigateTab('trading');
            }
          }}
          className="flex flex-col justify-between p-4"
        >
          <div className="flex items-center justify-between gap-1">
            <TrendingUp size={16} className="text-lux-gold" strokeWidth={1.6} />
            {snap ? (
              snap.paperMode ? (
                <Badge variant="warning">PAPER</Badge>
              ) : (
                <Badge variant={snap.online ? 'olive' : 'negative'}>
                  {snap.online ? 'Online' : 'Offline'}
                </Badge>
              )
            ) : (
              <Badge variant="neutral">غير مربوط</Badge>
            )}
          </div>

          {snap ? (
            <>
              <div className="mt-4">
                <p className="text-[11px] text-white/50">الرصيد الحي</p>
                <p className="tabular mt-0.5 text-[20px] font-bold tracking-tight text-white" dir="ltr">
                  {formatUsd(snap.totalEquity)}
                </p>
              </div>
              <div className="mt-3 flex items-center justify-between border-t border-white/[0.07] pt-2.5 text-[11px] text-white/50">
                <span>صفقات مفتوحة</span>
                <span className="tabular font-semibold text-lux-gold">{openPositionsCount}</span>
              </div>
            </>
          ) : (
            <>
              <div className="mt-4">
                <p className="text-[13px] font-semibold text-white">بوت التداول</p>
                <p className="mt-0.5 text-[11px] leading-snug text-white/45">
                  أدخل رابط HTTPS في الإعدادات للعرض الحي
                </p>
              </div>
              <div className="mt-3 flex items-center gap-1 border-t border-white/[0.07] pt-2.5 text-[11px] font-medium text-lux-gold">
                <Settings size={12} strokeWidth={1.7} />
                <span>ربط السيرفر</span>
              </div>
            </>
          )}
        </Card>
      </div>

      {/* Weekend Routine + Personal Modules Quick Strip */}
      <Card className="p-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-[13px] font-semibold text-white">روتين الويكند</p>
            <p className="text-[11px] text-white/45">يتصفر تلقائياً كل خميس</p>
          </div>
          <span className="tabular text-[13px] font-semibold text-lux-gold">
            {weekendDone}/{prep.weekendRoutine.length}
          </span>
        </div>
        <div className="mt-2.5">
          <ProgressBar
            value={
              prep.weekendRoutine.length === 0
                ? 0
                : (weekendDone / prep.weekendRoutine.length) * 100
            }
            tone="gold"
          />
        </div>
      </Card>

      <div className="grid grid-cols-2 gap-3">
        <Card
          onClick={() => {
            void haptics.selection();
            onOpenMoreSub('writing');
          }}
          className="flex items-center justify-between p-3.5"
        >
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-lux-elevated text-lux-gold">
              <Feather size={17} strokeWidth={1.6} />
            </div>
            <div>
              <p className="text-[13px] font-semibold text-white">الديوان</p>
              <p className="tabular text-[11px] text-white/45">{writing.entries.length} نص</p>
            </div>
          </div>
          <ArrowUpLeft size={14} className="text-white/35" strokeWidth={1.6} />
        </Card>

        <Card
          onClick={() => {
            void haptics.selection();
            onOpenMoreSub('watchlist');
          }}
          className="flex items-center justify-between p-3.5"
        >
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-lux-elevated text-lux-gold">
              <Film size={17} strokeWidth={1.6} />
            </div>
            <div>
              <p className="text-[13px] font-semibold text-white">المشاهدات</p>
              <p className="tabular text-[11px] text-white/45">{watchlist.entries.length} عمل</p>
            </div>
          </div>
          <ArrowUpLeft size={14} className="text-white/35" strokeWidth={1.6} />
        </Card>
      </div>
    </div>
  );
}
