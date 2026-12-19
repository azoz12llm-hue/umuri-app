import type { OpenPosition } from '../../core/storage/types';

interface PositionTrackBarProps {
  pos: OpenPosition;
}

export function PositionTrackBar({ pos }: PositionTrackBarProps) {
  const sl = pos.sl;
  const entry = pos.entry;
  const tp5 = pos.tp5 ?? entry * 1.05;
  const tp14 = pos.tp14 ?? entry * 1.14;

  const min = Math.min(sl, entry, pos.current);
  const max = Math.max(tp14, pos.current, entry * 1.02);
  const span = Math.max(0.0001, max - min);

  const pct = (v: number) => Math.max(0, Math.min(100, ((v - min) / span) * 100));

  const entryPct = pct(entry);
  const tp5Pct = pct(tp5);
  const currentPct = pct(pos.current);
  const pnlPct = pos.pnlPct ?? (entry > 0 ? ((pos.current - entry) / entry) * 100 : 0);

  return (
    <div className="rounded-xl border border-white/[0.06] bg-lux-elevated/80 p-2.5">
      <div className="flex items-center justify-between text-[12px]">
        <div className="flex items-center gap-1.5" dir="ltr">
          <span className="font-semibold text-white">{pos.symbol}</span>
          <span className="tabular text-[11px] text-white/45">${pos.current.toFixed(2)}</span>
        </div>
        <span
          className={`tabular font-semibold ${
            pnlPct >= 0 ? 'text-lux-positive' : 'text-lux-negative'
          }`}
          dir="ltr"
        >
          {pnlPct >= 0 ? '+' : ''}
          {pnlPct.toFixed(2)}%
        </span>
      </div>

      {/* Track */}
      <div className="relative mt-2.5 h-[5px] w-full rounded-full bg-white/[0.08]" dir="ltr">
        {/* Entry marker */}
        <span
          className="absolute top-1/2 h-2.5 w-[1.5px] -translate-y-1/2 bg-white/45"
          style={{ left: `${entryPct}%` }}
        />
        {/* +5% floor marker */}
        <span
          className="absolute top-1/2 h-2 w-[1.5px] -translate-y-1/2 bg-lux-gold/65"
          style={{ left: `${tp5Pct}%` }}
        />
        {/* Live Price Dot */}
        <span
          className={`absolute top-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#070708] ${
            pnlPct >= 0 ? 'bg-lux-positive' : 'bg-lux-negative'
          }`}
          style={{ left: `${currentPct}%` }}
        />
      </div>

      <div className="tabular mt-1.5 flex items-center justify-between text-[10px] text-white/40" dir="ltr">
        <span>SL {sl.toFixed(2)}</span>
        <span>Entry {entry.toFixed(2)}</span>
        <span>+5%</span>
        <span>+14%</span>
      </div>
    </div>
  );
}
