import type { ReactNode } from 'react';

interface NavHeaderProps {
  title: string;
  subtitle?: string;
  isScrolled: boolean;
  trailing?: ReactNode;
  leading?: ReactNode;
  showAvatar?: boolean;
}

export function NavHeader({
  title,
  subtitle,
  isScrolled,
  trailing,
  leading,
  showAvatar = false,
}: NavHeaderProps) {
  return (
    <>
      <header
        className={`fixed inset-x-0 top-0 z-30 transition-colors duration-150 ${
          isScrolled
            ? 'lux-glass border-b border-white/[0.07]'
            : 'border-b border-transparent bg-transparent'
        }`}
        style={{
          paddingTop: 'var(--safe-top)',
        }}
      >
        <div className="mx-auto flex h-11 max-w-lg items-center justify-between px-4">
          <div className="flex min-w-10 items-center justify-start">{leading}</div>
          <h2
            className={`text-[16px] font-semibold tracking-tight text-white transition-opacity duration-150 ${
              isScrolled ? 'opacity-100' : 'opacity-0'
            }`}
          >
            {title}
          </h2>
          <div className="flex min-w-10 items-center justify-end">{trailing}</div>
        </div>
      </header>

      <div
        className="px-4 pb-3"
        style={{
          paddingTop: 'calc(var(--safe-top) + 46px)',
        }}
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            {showAvatar && (
              <img
                src="/app-icon.png"
                alt="أموري"
                className="h-[38px] w-[38px] shrink-0 rounded-full object-cover"
                style={{ border: '1px solid rgba(200, 169, 106, 0.45)' }}
              />
            )}
            <div>
              <h1 className="text-[28px] font-bold leading-tight tracking-tight text-white">
                {title}
              </h1>
              {subtitle && (
                <p className="mt-0.5 text-[13px] font-normal text-white/55">{subtitle}</p>
              )}
            </div>
          </div>
          {!isScrolled && trailing ? <div className="shrink-0">{trailing}</div> : null}
        </div>
      </div>
    </>
  );
}
