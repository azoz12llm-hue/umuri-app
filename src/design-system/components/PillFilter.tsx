import { haptics } from '../../core/haptics';

export interface PillOption<T extends string> {
  id: T;
  label: string;
  count?: number;
}

interface PillFilterProps<T extends string> {
  options: PillOption<T>[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
}

export function PillFilter<T extends string>({
  options,
  value,
  onChange,
  className = '',
}: PillFilterProps<T>) {
  return (
    <div className={`no-scrollbar flex gap-2 overflow-x-auto pb-0.5 ${className}`}>
      {options.map((opt) => {
        const active = opt.id === value;
        return (
          <button
            key={opt.id}
            type="button"
            onClick={() => {
              if (active) return;
              void haptics.selection();
              onChange(opt.id);
            }}
            className={`shrink-0 rounded-full border px-3.5 py-1.5 text-[12px] font-medium transition-colors duration-100 active:scale-95 ${
              active
                ? 'border-lux-gold/50 bg-lux-gold text-lux-goldInk font-semibold'
                : 'border-white/[0.08] bg-lux-surface text-white/65'
            }`}
          >
            <span>{opt.label}</span>
            {typeof opt.count === 'number' && (
              <span
                className={`tabular mr-1.5 text-[11px] ${
                  active ? 'text-lux-goldInk/75' : 'text-white/40'
                }`}
              >
                {opt.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
