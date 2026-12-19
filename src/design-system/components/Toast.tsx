interface ToastProps {
  message: string | null;
  tone?: 'gold' | 'positive' | 'negative';
}

export function Toast({ message, tone = 'gold' }: ToastProps) {
  if (!message) return null;
  const dot =
    tone === 'positive'
      ? 'bg-lux-positive'
      : tone === 'negative'
        ? 'bg-lux-negative'
        : 'bg-lux-gold';

  return (
    <div
      className="pointer-events-none fixed inset-x-0 z-50 flex justify-center px-4"
      style={{ top: 'calc(var(--safe-top) + 12px)' }}
    >
      <div className="lux-glass flex items-center gap-2 rounded-full border border-white/[0.1] px-4 py-2 text-[13px] font-medium text-white shadow-lg">
        <span className={`h-2 w-2 rounded-full ${dot}`} />
        <span>{message}</span>
      </div>
    </div>
  );
}
