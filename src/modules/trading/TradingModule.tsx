import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ExternalLink,
  RefreshCw,
  Search,
  Server,
  Settings,
  TrendingUp,
} from 'lucide-react';
import { useAppStore } from '../../core/storeContext';
import { secureGetJson } from '../../core/http';
import { parseTradingStatus } from './tradingParser';
import { Card } from '../../design-system/components/Card';
import { Badge } from '../../design-system/components/Badge';
import { PillFilter } from '../../design-system/components/PillFilter';
import { BottomSheet } from '../../design-system/components/BottomSheet';
import { EquityCurveSvg } from './EquityCurveSvg';
import { PositionTrackBar } from './PositionTrackBar';
import type { TradingPortfolio } from '../../core/storage/types';
import { formatUsd } from '../../core/formatters';
import { haptics } from '../../core/haptics';

type TimeRange = 'day' | 'week' | 'all';

interface TradingModuleProps {
  isActive: boolean;
  onOpenSettings: () => void;
}

const DEBOUNCE_MS = 5000;

export function TradingModule({ isActive, onOpenSettings }: TradingModuleProps) {
  const { settings, tradingCache, setTradingSnapshot, showToast } = useAppStore();
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [range, setRange] = useState<TimeRange>('all');
  const [selectedPortfolio, setSelectedPortfolio] = useState<TradingPortfolio | null>(null);
  const [radarFilter, setRadarFilter] = useState<string>('all');
  const [radarSearch, setRadarSearch] = useState('');

  const lastFetchTsRef = useRef<number>(0);
  const hasAutoFetchedRef = useRef<boolean>(false);

  const isConfigured = Boolean(settings.tradingApiBaseUrl.trim());
  const snap = tradingCache.snapshot;

  const fetchStatus = useCallback(
    async (manual = false) => {
      if (!settings.tradingApiBaseUrl.trim()) return;
      const now = Date.now();
      if (now - lastFetchTsRef.current < DEBOUNCE_MS) {
        if (manual) {
          showToast('تم التحديث للتو — انتظر بضع ثوانٍ قبل إعادة الطلب', 'gold');
        }
        return;
      }

      lastFetchTsRef.current = now;
      setLoading(true);
      setErrorMsg(null);
      if (manual) void haptics.light();

      const res = await secureGetJson<unknown>(
        settings.tradingApiBaseUrl,
        '/api/status',
        settings.tradingBearerToken
      );

      setLoading(false);

      if (!res.ok || !res.data) {
        setErrorMsg(res.error ?? 'تعذّر جلب حالة السيرفر.');
        if (manual) showToast(res.error ?? 'فشل تحديث بيانات التداول', 'negative');
        return;
      }

      const parsed = parseTradingStatus(res.data);
      setTradingSnapshot(parsed);
      if (manual) {
        void haptics.success();
        showToast('تم تحديث بيانات التداول بنجاح', 'positive');
      }
    },
    [settings.tradingApiBaseUrl, settings.tradingBearerToken, setTradingSnapshot, showToast]
  );

  // Fetch ONCE when entering Trading tab (NO background polling!)
  useEffect(() => {
    if (isActive && isConfigured && !hasAutoFetchedRef.current) {
      hasAutoFetchedRef.current = true;
      void fetchStatus(false);
    }
  }, [isActive, isConfigured, fetchStatus]);

  const filteredCurve = useMemo(() => {
    const pts = snap?.equityCurve ?? [];
    if (range === 'day') return pts.slice(-24);
    if (range === 'week') return pts.slice(-120);
    return pts;
  }, [snap?.equityCurve, range]);

  const rankedPortfolios = useMemo(() => {
    return [...(snap?.portfolios ?? [])].sort((a, b) => b.netPnl - a.netPnl);
  }, [snap?.portfolios]);

  const maxAbsPnl = useMemo(() => {
    const m = Math.max(...rankedPortfolios.map((p) => Math.abs(p.netPnl)), 1);
    return m;
  }, [rankedPortfolios]);

  const radarPills = useMemo(() => {
    const names = Array.from(
      new Set([
        ...(snap?.portfolios.map((p) => p.name) ?? []),
        ...(snap?.radar.map((r) => r.portfolio) ?? []),
      ])
    ).filter(Boolean);
    return [
      { id: 'all', label: 'الكل', count: snap?.radar.length ?? 0 },
      ...names.map((n) => ({
        id: n,
        label: n,
        count: (snap?.radar ?? []).filter((r) => r.portfolio === n).length,
      })),
    ];
  }, [snap]);

  const filteredRadar = useMemo(() => {
    const q = radarSearch.trim().toLowerCase();
    return (snap?.radar ?? []).filter((row) => {
      if (radarFilter !== 'all' && row.portfolio !== radarFilter) return false;
      if (!q) return true;
      return (
        row.symbol.toLowerCase().includes(q) ||
        row.reasons.some((r) => r.toLowerCase().includes(q))
      );
    });
  }, [snap?.radar, radarFilter, radarSearch]);

  if (!isConfigured) {
    return (
      <Card className="p-6 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-lux-elevated text-lux-gold">
          <Server size={22} strokeWidth={1.6} />
        </div>
        <h3 className="mt-4 text-[16px] font-semibold text-white">سيرفر التداول غير مربوط بعد</h3>
        <p className="mt-1.5 text-[13px] leading-relaxed text-white/55">
          أدخل رابط HTTPS لسيرفر البوت (Tailscale Serve أو Cloudflare Tunnel) وتوكن القراءة فقط من الإعدادات لعرض المحافظ والرادار بشكل حي وآمن.
        </p>
        <button
          type="button"
          onClick={() => {
            void haptics.medium();
            onOpenSettings();
          }}
          className="lux-btn-gold mt-5 inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-[13px] font-semibold"
        >
          <Settings size={15} strokeWidth={2} />
          <span>إعدادات الاتصال</span>
        </button>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {/* Header Summary Card */}
      <Card className="p-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[12px] text-white/55">إجمالي الرصيد الحي</span>
              {snap?.paperMode && <Badge variant="warning">PAPER_MODE</Badge>}
            </div>
            <p className="tabular mt-1 text-[34px] font-bold leading-none tracking-tight text-white" dir="ltr">
              {snap ? formatUsd(snap.totalEquity) : '—'}
            </p>
            {snap && (
              <p
                className={`tabular mt-1.5 text-[14px] font-semibold ${
                  snap.dailyPnl >= 0 ? 'text-lux-positive' : 'text-lux-negative'
                }`}
                dir="ltr"
              >
                {formatUsd(snap.dailyPnl, true)}{' '}
                <span className="text-[11px] font-normal text-white/45">اليوم</span>
              </p>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => void fetchStatus(true)}
              disabled={loading}
              aria-label="تحديث"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/[0.08] bg-lux-elevated text-lux-gold active:scale-95 disabled:opacity-50"
            >
              <RefreshCw
                size={16}
                strokeWidth={1.7}
                className={loading ? 'animate-spin' : ''}
              />
            </button>
            {settings.tradingWebDashboardUrl.trim() && (
              <a
                href={settings.tradingWebDashboardUrl.trim()}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="فتح لوحة الويب في سفاري"
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/[0.08] bg-lux-elevated text-white/75 active:scale-95"
              >
                <ExternalLink size={16} strokeWidth={1.7} />
              </a>
            )}
          </div>
        </div>

        <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.07] pt-3 text-[11px] text-white/50">
          <div className="flex items-center gap-2">
            <span
              className={`h-2 w-2 rounded-full ${
                errorMsg ? 'bg-lux-negative' : snap?.online ? 'bg-lux-positive' : 'bg-white/30'
              }`}
            />
            <span>{errorMsg ? 'Offline' : snap?.online ? 'Online' : 'بانتظار التحديث'}</span>
            {snap?.cycS !== undefined && (
              <span className="tabular text-white/40" dir="ltr">
                · cyc {snap.cycS.toFixed(1)}s
              </span>
            )}
          </div>
          <span className="tabular">
            {snap?.fetchedAt
              ? `آخر تحديث ${new Date(snap.fetchedAt).toLocaleTimeString('ar-SA', {
                  hour: '2-digit',
                  minute: '2-digit',
                })}`
              : 'اسحب للتحديث'}
          </span>
        </div>

        {errorMsg && (
          <p className="mt-2.5 rounded-xl border border-lux-negative/30 bg-lux-negative/10 px-3 py-2 text-[12px] text-lux-negative">
            {errorMsg}
          </p>
        )}
      </Card>

      {/* Equity Curve Card */}
      <Card className="p-4">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-[14px] font-semibold text-white">منحنى الرصيد التراكمي</h3>
          <div className="flex gap-1 rounded-full bg-lux-elevated p-0.5">
            {(
              [
                ['day', 'اليوم'],
                ['week', 'أسبوع'],
                ['all', 'الكل'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => {
                  void haptics.selection();
                  setRange(id);
                }}
                className={`rounded-full px-2.5 py-1 text-[11px] font-medium ${
                  range === id ? 'bg-lux-gold text-lux-goldInk font-semibold' : 'text-white/55'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
        <EquityCurveSvg points={filteredCurve} />
      </Card>

      {/* Portfolio Comparison Horizontal Bar Chart */}
      {rankedPortfolios.length > 0 && (
        <Card className="p-4">
          <div className="mb-3 flex items-center gap-2">
            <TrendingUp size={15} className="text-lux-gold" strokeWidth={1.7} />
            <h3 className="text-[14px] font-semibold text-white">مقارنة المحافظ</h3>
          </div>
          <div className="space-y-3">
            {rankedPortfolios.map((p) => {
              const widthPct = Math.max(4, (Math.abs(p.netPnl) / maxAbsPnl) * 100);
              return (
                <div key={p.id}>
                  <div className="mb-1 flex items-center justify-between text-[12px]">
                    <span className="font-medium text-white/85">{p.name}</span>
                    <span
                      className={`tabular font-semibold ${
                        p.netPnl >= 0 ? 'text-lux-positive' : 'text-lux-negative'
                      }`}
                      dir="ltr"
                    >
                      {formatUsd(p.netPnl, true)}
                    </span>
                  </div>
                  <div className="h-[5px] w-full overflow-hidden rounded-full bg-white/[0.06]">
                    <div
                      className={`h-full rounded-full ${
                        p.netPnl >= 0 ? 'bg-lux-gold' : 'bg-lux-negative'
                      }`}
                      style={{ width: `${widthPct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      )}

      {/* Compact Portfolio Cards */}
      {rankedPortfolios.length > 0 && (
        <div className="space-y-2.5">
          <h3 className="px-1 text-[13px] font-semibold text-white/65">المحافظ النشطة</h3>
          {rankedPortfolios.map((p) => (
            <Card
              key={p.id}
              onClick={() => {
                void haptics.light();
                setSelectedPortfolio(p);
              }}
              className="p-4"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: p.color || '#C8A96A' }}
                  />
                  <span className="text-[15px] font-semibold text-white">{p.name}</span>
                  <Badge variant="neutral">{p.status}</Badge>
                </div>
                <span
                  className={`tabular text-[15px] font-bold ${
                    p.netPnl >= 0 ? 'text-lux-positive' : 'text-lux-negative'
                  }`}
                  dir="ltr"
                >
                  {formatUsd(p.netPnl, true)}
                </span>
              </div>

              {p.openPositions.length > 0 && (
                <div className="mt-3 space-y-2">
                  {p.openPositions.map((pos) => (
                    <PositionTrackBar key={`${p.id}_${pos.symbol}`} pos={pos} />
                  ))}
                </div>
              )}
            </Card>
          ))}
        </div>
      )}

      {/* Daily Radar (List Rows + Scrollable Pills) */}
      <Card className="p-4">
        <h3 className="text-[15px] font-semibold text-white">رادار الفحص اليومي</h3>

        <div className="relative mt-3">
          <Search
            size={15}
            className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-white/40"
          />
          <input
            type="text"
            value={radarSearch}
            onChange={(e) => setRadarSearch(e.target.value)}
            placeholder="ابحث برمز السهم أو سبب الرفض..."
            className="lux-input pr-9"
          />
        </div>

        <PillFilter
          value={radarFilter}
          onChange={setRadarFilter}
          options={radarPills}
          className="mt-3"
        />

        <div className="mt-3 divide-y divide-white/[0.06]">
          {filteredRadar.length === 0 ? (
            <p className="py-6 text-center text-[12px] text-white/45">
              لا توجد نتائج مطابقة في الرادار حالياً.
            </p>
          ) : (
            filteredRadar.slice(0, 40).map((row) => (
              <div key={row.id} className="py-3">
                <div className="flex items-center justify-between">
                  <span className="tabular text-[14px] font-bold text-white" dir="ltr">
                    {row.symbol}
                  </span>
                  <Badge variant="neutral">{row.portfolio}</Badge>
                </div>
                {row.reasons.length > 0 && (
                  <p className="mt-1 text-[12px] leading-relaxed text-white/55">
                    {row.reasons.join(' · ')}
                  </p>
                )}
              </div>
            ))
          )}
        </div>
      </Card>

      {/* Portfolio Detail Bottom Sheet */}
      <BottomSheet
        open={Boolean(selectedPortfolio)}
        onClose={() => setSelectedPortfolio(null)}
        title={selectedPortfolio?.name ?? ''}
        subtitle={selectedPortfolio?.status}
      >
        {selectedPortfolio && (
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="lux-card-elevated p-3">
                <p className="text-[11px] text-white/45">نسبة النجاح WR</p>
                <p className="tabular mt-1 text-[16px] font-bold text-lux-gold">
                  {selectedPortfolio.wr !== undefined ? `${selectedPortfolio.wr.toFixed(1)}%` : '—'}
                </p>
              </div>
              <div className="lux-card-elevated p-3">
                <p className="text-[11px] text-white/45">معامل الربح PF</p>
                <p className="tabular mt-1 text-[16px] font-bold text-white">
                  {selectedPortfolio.pf !== undefined ? selectedPortfolio.pf.toFixed(2) : '—'}
                </p>
              </div>
              <div className="lux-card-elevated p-3">
                <p className="text-[11px] text-white/45">العمولات</p>
                <p className="tabular mt-1 text-[16px] font-bold text-white/80" dir="ltr">
                  {selectedPortfolio.fees !== undefined ? formatUsd(selectedPortfolio.fees) : '—'}
                </p>
              </div>
            </div>

            <EquityCurveSvg points={selectedPortfolio.equityCurve} height={124} signed />

            <div>
              <h4 className="mb-2 text-[13px] font-semibold text-white/75">آخر الصفقات المغلقة</h4>
              <div className="divide-y divide-white/[0.06] rounded-2xl border border-white/[0.07] bg-lux-elevated px-3.5">
                {selectedPortfolio.recentTrades.length === 0 ? (
                  <p className="py-5 text-center text-[12px] text-white/45">
                    لا توجد صفقات مغلقة مسجلة.
                  </p>
                ) : (
                  selectedPortfolio.recentTrades.slice(0, 12).map((tr) => (
                    <div key={tr.id} className="flex items-center justify-between py-2.5 text-[13px]">
                      <div>
                        <span className="font-semibold text-white" dir="ltr">
                          {tr.symbol}
                        </span>
                        {tr.closedAt && (
                          <p className="tabular text-[11px] text-white/40" dir="ltr">
                            {tr.closedAt}
                          </p>
                        )}
                      </div>
                      <span
                        className={`tabular font-semibold ${
                          tr.pnl >= 0 ? 'text-lux-positive' : 'text-lux-negative'
                        }`}
                        dir="ltr"
                      >
                        {formatUsd(tr.pnl, true)}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}
      </BottomSheet>
    </div>
  );
}
