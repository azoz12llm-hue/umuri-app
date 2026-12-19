interface ProgressBarProps {
  value: number; // 0 to 100
  tone?: 'gold' | 'positive' | 'warning' | 'negative';
  height?: 'thin' | 'normal';
  className?: string;
}

const TONE_CLASS = {
  gold: 'bg-lux-gold',
  positive: 'bg-lux-positive',
  warning: 'bg-lux-warning',
  negative: 'bg-lux-negative',
};

export function ProgressBar({
  value,
  tone = 'gold',
  height = 'thin',
  className = '',
}: ProgressBarProps) {
  const clamped = Math.max(0, Math.min(100, value));
  return (
    <div
      className={`w-full overflow-hidden rounded-full bg-white/[0.07] ${
        height === 'thin' ? 'h-[3.5px]' : 'h-[5px]'
      } ${className}`}
    >
      <div
        className={`h-full rounded-full transition-[width] duration-300 ${TONE_CLASS[tone]}`}
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
}
