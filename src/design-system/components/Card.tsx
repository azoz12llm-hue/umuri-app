import type { ReactNode } from 'react';

interface CardProps {
  children: ReactNode;
  className?: string;
  elevated?: boolean;
  onClick?: () => void;
}

export function Card({ children, className = '', elevated = false, onClick }: CardProps) {
  const baseClass = elevated ? 'lux-card-elevated' : 'lux-card';
  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className={`${baseClass} w-full text-right transition-transform duration-100 active:scale-[0.985] ${className}`}
      >
        {children}
      </button>
    );
  }

  return <div className={`${baseClass} ${className}`}>{children}</div>;
}
