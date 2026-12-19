import type { ReactNode } from 'react';

interface CardProps {
  children: ReactNode;
  className?: string;
  elevated?: boolean;
}

export function Card({ children, className = '', elevated = false }: CardProps) {
  return (
    <div
      className={`rounded-card border border-white/[0.08] ${
        elevated ? 'bg-ios-elevated' : 'bg-ios-surface'
      } ${className}`}
    >
      {children}
    </div>
  );
}
