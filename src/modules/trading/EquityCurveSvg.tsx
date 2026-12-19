import { useRef, useState } from 'react';
import type { EquityPoint } from '../../core/storage/types';
import { formatUsd } from '../../core/formatters';
import { haptics } from '../../core/haptics';

interface EquityCurveSvgProps {
  points: EquityPoint[];
  height?: number;
  signed?: boolean;
}

export function EquityCurveSvg({
  points,
  height = 148,
  signed = false,
}: EquityCurveSvgProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const [activeIdx, setActiveIdx] = useState<number | null>(null);
  const lastHapticIdx = useRef<number | null>(null);

  if (points.length < 2) {
    return (
      <div
        className="flex items-center justify-center rounded-xl bg-lux-elevated/60 text-[12px] text-white/40"
        style={{ height }}
      >
        لا توجد نقاط كافية لرسم المنحنى بعد
      </div>
    );
  }

  const width = 340;
  const padX = 6;
  const padY = 12;

  const values = points.map((p) => p.equity);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = Math.max(0.0001, max - min);

  const coords = points.map((p, i) => {
    const x = padX + (i / (points.length - 1)) * (width - padX * 2);
    const y = padY + (1 - (p.equity - min) / range) * (height - padY * 2);
    return { x, y, point: p };
  });

  const pathD = coords
    .map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
    .join(' ');

  const areaD = `${pathD} L ${coords[coords.length - 1].x.toFixed(1)} ${height} L ${coords[0].x.toFixed(1)} ${height} Z`;

  const isPositive = points[points.length - 1].equity >= points[0].equity;
  const strokeColor = isPositive ? '#C8A96A' : '#E5484D';

  const handleScrub = (clientX: number) => {
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0) return;
    const rel = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    const idx = Math.round(rel * (points.length - 1));
    setActiveIdx(idx);
    if (lastHapticIdx.current !== idx) {
      lastHapticIdx.current = idx;
      void haptics.selection();
    }
  };

  const activeCoord = activeIdx !== null ? coords[activeIdx] : null;

  return (
    <div className="select-none">
      <div className="mb-1.5 flex h-5 items-center justify-between text-[12px]">
        {activeCoord ? (
          <>
            <span className="tabular font-semibold text-lux-gold" dir="ltr">
              {formatUsd(activeCoord.point.equity, signed)}
            </span>
            <span className="tabular text-[11px] text-white/50" dir="ltr">
              {activeCoord.point.ts}
            </span>
          </>
        ) : (
          <span className="text-[11px] text-white/40">اسحب إصبعك على المنحنى لقراءة القيم</span>
        )}
      </div>

      <svg
        ref={svgRef}
        viewBox={`0 0 ${width} ${height}`}
        className="w-full touch-none overflow-visible"
        style={{ height }}
        onPointerDown={(e) => handleScrub(e.clientX)}
        onPointerMove={(e) => {
          if (e.buttons > 0 || e.pointerType === 'touch') {
            handleScrub(e.clientX);
          }
        }}
        onPointerUp={() => {
          setActiveIdx(null);
          lastHapticIdx.current = null;
        }}
        onPointerLeave={() => {
          setActiveIdx(null);
          lastHapticIdx.current = null;
        }}
        onTouchMove={(e) => {
          if (e.touches[0]) handleScrub(e.touches[0].clientX);
        }}
        onTouchEnd={() => {
          setActiveIdx(null);
          lastHapticIdx.current = null;
        }}
      >
        <defs>
          <linearGradient id="umuriCurveGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={strokeColor} stopOpacity="0.22" />
            <stop offset="100%" stopColor={strokeColor} stopOpacity="0.0" />
          </linearGradient>
        </defs>

        <path d={areaD} fill="url(#umuriCurveGrad)" />
        <path
          d={pathD}
          fill="none"
          stroke={strokeColor}
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {activeCoord && (
          <>
            <line
              x1={activeCoord.x}
              y1={4}
              x2={activeCoord.x}
              y2={height - 4}
              stroke="rgba(255,255,255,0.22)"
              strokeWidth="1"
              strokeDasharray="3 3"
            />
            <circle
              cx={activeCoord.x}
              cy={activeCoord.y}
              r="4.5"
              fill={strokeColor}
              stroke="#070708"
              strokeWidth="2"
            />
          </>
        )}
      </svg>
    </div>
  );
}
