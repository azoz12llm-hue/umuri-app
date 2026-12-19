import type { ReactNode } from 'react';

interface NavHeaderProps {
  title: string;
  subtitle?: string;
  isScrolled: boolean;
  trailing?: ReactNode;
}

export function NavHeader({ title, subtitle, isScrolled, trailing }: NavHeaderProps) {
  return (
    <>
      {/* Sticky compact bar (frosted glass only when scrolled) */}
      <header
        className={`fixed inset-x-0 top-0 z-30 transition-colors duration-200 ${
          isScrolled
            ? 'ios-glass border-b border-white/[0.08]'
            : 'bg-transparent border-b border-transparent'
        }`}
        style={{
          paddingTop: 'var(--safe-top)',
        }}
      >
        <div className="mx-auto flex h-11 max-w-lg items-center justify-between px-4">
          <div className="w-10" />
          <h2
            className={`text-[17px] font-semibold tracking-tight text-white transition-opacity duration-150 ${
              isScrolled ? 'opacity-100' : 'opacity-0'
            }`}
          >
            {title}
          </h2>
          <div className="flex min-w-10 items-center justify-end">{trailing}</div>
        </div>
      </header>

      {/* Large Title block inside scroll container */}
      <div
        className="px-4 pb-3"
        style={{
          paddingTop: 'calc(var(--safe-top) + 48px)',
        }}
      >
        <h1 className="text-[32px] font-bold leading-tight tracking-tight text-white">
          {title}
        </h1>
        {subtitle && (
          <p className="mt-1 text-[14px] font-normal text-white/60">{subtitle}</p>
        )}
      </div>
    </>
  );
}
