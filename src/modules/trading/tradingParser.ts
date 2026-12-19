import type {
  ClosedTrade,
  EquityPoint,
  OpenPosition,
  RadarRow,
  TradingPortfolio,
  TradingStatusSnapshot,
} from '../../core/storage/types';

type AnyRecord = Record<string, unknown>;

function num(v: unknown, fallback = 0): number {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

function str(v: unknown, fallback = ''): string {
  return typeof v === 'string' ? v : fallback;
}

function parseCurve(raw: unknown): EquityPoint[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((pt, idx) => {
      if (typeof pt === 'number') {
        return { ts: `#${idx + 1}`, equity: pt };
      }
      if (pt && typeof pt === 'object') {
        const r = pt as AnyRecord;
        const equity = num(r.equity ?? r.value ?? r.balance ?? r.y ?? r.pnl, NaN);
        if (!Number.isFinite(equity)) return null;
        const ts = str(r.ts ?? r.time ?? r.timestamp ?? r.date ?? r.x, `#${idx + 1}`);
        return { ts, equity };
      }
      return null;
    })
    .filter((x): x is EquityPoint => x !== null);
}

function parsePositions(raw: unknown): OpenPosition[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((p): OpenPosition | null => {
      if (!p || typeof p !== 'object') return null;
      const r = p as AnyRecord;
      const entry = num(r.entry ?? r.entry_price ?? r.avg_entry, 0);
      const current = num(r.current ?? r.price ?? r.last_price ?? r.mark_price, entry);
      const sl = num(r.sl ?? r.stop_loss, entry * 0.96);
      const tp5 = num(r.tp5 ?? r.floor_5 ?? r.target_5, entry * 1.05);
      const tp14 = num(r.tp14 ?? r.floor_14 ?? r.target_14, entry * 1.14);
      const pnlPct =
        r.pnl_pct !== undefined
          ? num(r.pnl_pct)
          : entry > 0
            ? ((current - entry) / entry) * 100
            : 0;

      return {
        symbol: str(r.symbol ?? r.ticker, '—'),
        side: str(r.side, 'LONG'),
        entry,
        current,
        sl,
        tp5,
        tp14,
        pnl: r.pnl !== undefined ? num(r.pnl) : undefined,
        pnlPct,
      };
    })
    .filter((x): x is OpenPosition => x !== null);
}

function parseClosedTrades(raw: unknown, portfolioName?: string): ClosedTrade[] {
  if (!Array.isArray(raw)) return [];
  return raw.slice(0, 30).map((t, idx) => {
    const r = (t && typeof t === 'object' ? t : {}) as AnyRecord;
    return {
      id: str(r.id, `tr_${idx}`),
      symbol: str(r.symbol ?? r.ticker, '—'),
      pnl: num(r.pnl ?? r.net_pnl ?? r.profit, 0),
      pnlPct: r.pnl_pct !== undefined ? num(r.pnl_pct) : undefined,
      closedAt: str(r.closed_at ?? r.exit_time ?? r.time ?? r.date, ''),
      portfolio: str(r.portfolio ?? r.strategy, portfolioName ?? ''),
    };
  });
}

/**
 * Server-Driven UI parser: maps /api/status JSON dynamically without hardcoding
 * any strategy or portfolio names.
 */
export function parseTradingStatus(payload: unknown): TradingStatusSnapshot {
  const root = (payload && typeof payload === 'object' ? payload : {}) as AnyRecord;

  const paperMode = Boolean(
    root.PAPER_MODE ?? root.paper_mode ?? root.paperMode ?? root.is_paper ?? false
  );

  // Portfolios can come as an array or keyed object map
  const rawPortfolios = root.portfolios ?? root.strategies ?? root.accounts ?? [];
  const portfolioList: TradingPortfolio[] = [];

  const normalizeOne = (item: AnyRecord, fallbackId: string): TradingPortfolio => {
    const name = str(item.name ?? item.label ?? item.id, fallbackId);
    const closed = parseClosedTrades(
      item.recent_trades ?? item.trades ?? item.trade_history ?? item.history,
      name
    );

    let curve = parseCurve(item.equity_curve ?? item.curve);
    if (curve.length === 0 && closed.length > 0) {
      let running = 0;
      curve = closed
        .slice()
        .reverse()
        .map((tr, i) => {
          running += tr.pnl;
          return { ts: tr.closedAt || `#${i + 1}`, equity: Math.round(running * 100) / 100 };
        });
    }

    return {
      id: str(item.id, fallbackId),
      name,
      color: str(item.color, '#C8A96A'),
      status: str(item.status ?? item.state, 'ACTIVE'),
      netPnl: num(item.net_pnl ?? item.pnl ?? item.total_pnl, 0),
      equity: item.equity !== undefined ? num(item.equity) : undefined,
      wr: item.wr !== undefined ? num(item.wr) : item.win_rate !== undefined ? num(item.win_rate) : undefined,
      pf: item.pf !== undefined ? num(item.pf) : item.profit_factor !== undefined ? num(item.profit_factor) : undefined,
      fees: item.fees !== undefined ? num(item.fees) : item.commissions !== undefined ? num(item.commissions) : undefined,
      openPositions: parsePositions(item.open_positions ?? item.positions),
      equityCurve: curve,
      recentTrades: closed,
    };
  };

  if (Array.isArray(rawPortfolios)) {
    rawPortfolios.forEach((p, idx) => {
      if (p && typeof p === 'object') {
        portfolioList.push(normalizeOne(p as AnyRecord, `p_${idx}`));
      }
    });
  } else if (rawPortfolios && typeof rawPortfolios === 'object') {
    Object.entries(rawPortfolios as AnyRecord).forEach(([k, v]) => {
      if (v && typeof v === 'object') {
        portfolioList.push(normalizeOne(v as AnyRecord, k));
      }
    });
  }

  // Global equity & daily P&L
  const summedEquity = portfolioList.reduce((acc, p) => acc + (p.equity ?? 0), 0);
  const summedPnl = portfolioList.reduce((acc, p) => acc + p.netPnl, 0);

  const totalEquity = num(
    root.total_equity ?? root.equity ?? root.account_equity,
    summedEquity
  );
  const dailyPnl = num(
    root.daily_pnl ?? root.today_pnl ?? root.net_today,
    summedPnl
  );

  // Global equity curve (or derived from trade_history)
  let equityCurve = parseCurve(root.equity_curve ?? root.curve);
  if (equityCurve.length === 0) {
    const globalTrades = parseClosedTrades(root.trade_history ?? root.trades);
    if (globalTrades.length > 0) {
      let running = Math.max(0, totalEquity - globalTrades.reduce((a, t) => a + t.pnl, 0));
      equityCurve = globalTrades
        .slice()
        .reverse()
        .map((tr, i) => {
          running += tr.pnl;
          return { ts: tr.closedAt || `#${i + 1}`, equity: Math.round(running * 100) / 100 };
        });
    }
  }

  // Radar rows
  const rawRadar = root.radar ?? root.scanner ?? root.daily_radar ?? [];
  const radar: RadarRow[] = Array.isArray(rawRadar)
    ? rawRadar.map((row, idx) => {
        const r = (row && typeof row === 'object' ? row : {}) as AnyRecord;
        const reasonsRaw = r.reasons ?? r.reject_reasons ?? r.reason ?? r.note;
        const reasons = Array.isArray(reasonsRaw)
          ? reasonsRaw.map((x) => String(x))
          : typeof reasonsRaw === 'string' && reasonsRaw.trim()
            ? [reasonsRaw.trim()]
            : [];
        return {
          id: str(r.id, `rad_${idx}`),
          symbol: str(r.symbol ?? r.ticker, '—'),
          portfolio: str(r.portfolio ?? r.strategy ?? r.bucket, 'عام'),
          reasons,
          score: r.score !== undefined ? num(r.score) : undefined,
          status: str(r.status, ''),
        };
      })
    : [];

  return {
    fetchedAt: new Date().toISOString(),
    online: true,
    paperMode,
    totalEquity,
    dailyPnl,
    dailyPnlPct:
      root.daily_pnl_pct !== undefined ? num(root.daily_pnl_pct) : undefined,
    cycS: root.cyc_s !== undefined ? num(root.cyc_s) : root.cycle_s !== undefined ? num(root.cycle_s) : undefined,
    serverTimestamp: str(root.timestamp ?? root.updated_at, ''),
    equityCurve,
    portfolios: portfolioList,
    radar,
  };
}
