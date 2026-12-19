import type { ReactNode } from 'react';

type BadgeVariant = 'gold' | 'olive' | 'warning' | 'negative' | 'neutral';

interface BadgeProps {
  children: ReactNode;
  variant?: BadgeVariant;
  className?: string;
}

const STYLES: Record<BadgeVariant, string> = {
  gold: 'bg-lux-gold/15 text-lux-gold border-lux-gold/30',
  olive: 'bg-lux-olive text-lux-positive border-lux-oliveBorder',
  warning: 'bg-lux-warning/15 text-lux-warning border-lux-warning/30',
  negative: 'bg-lux-negative/15 text-lux-negative border-lux-negative/30',
  neutral: 'bg-lux-elevated text-white/70 border-white/[0.08]',
};

export function Badge({ children, variant = 'neutral', className = '' }: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-medium leading-tight ${STYLES[variant]} ${className}`}
    >
      {children}
    </span>
  );
}
