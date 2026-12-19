import { useEffect, useRef, useState, type ReactNode } from 'react';
import { X } from 'lucide-react';
import { haptics } from '../../core/haptics';

interface BottomSheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: ReactNode;
}

export function BottomSheet({ open, onClose, title, subtitle, children }: BottomSheetProps) {
  const [rendered, setRendered] = useState(open);
  const [visible, setVisible] = useState(false);
  const [dragY, setDragY] = useState(0);
  const startYRef = useRef<number | null>(null);
  const draggingRef = useRef(false);

  useEffect(() => {
    if (open) {
      setRendered(true);
      setDragY(0);
      const id = requestAnimationFrame(() => {
        requestAnimationFrame(() => setVisible(true));
      });
      return () => cancelAnimationFrame(id);
    } else {
      setVisible(false);
      const t = window.setTimeout(() => setRendered(false), 290);
      return () => window.clearTimeout(t);
    }
  }, [open]);

  if (!rendered) return null;

  const handleTouchStart = (e: React.TouchEvent) => {
    startYRef.current = e.touches[0].clientY;
    draggingRef.current = true;
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!draggingRef.current || startYRef.current === null) return;
    const delta = e.touches[0].clientY - startYRef.current;
    if (delta > 0) {
      setDragY(delta);
    }
  };

  const handleTouchEnd = () => {
    if (!draggingRef.current) return;
    draggingRef.current = false;
    startYRef.current = null;
    if (dragY > 85) {
      void haptics.light();
      setDragY(0);
      onClose();
    } else {
      setDragY(0);
    }
  };

  const panelTransform = visible
    ? `translate3d(0, ${dragY}px, 0)`
    : 'translate3d(0, 100%, 0)';

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center">
      {/* Backdrop */}
      <div
        onClick={() => {
          void haptics.light();
          onClose();
        }}
        className="sheet-backdrop fixed inset-0 bg-black/70"
        style={{ opacity: visible ? 1 : 0 }}
      />

      {/* GPU-accelerated Sheet */}
      <div
        className="sheet-panel relative z-10 flex max-h-[88vh] w-full max-w-lg flex-col rounded-t-sheet border-t border-white/[0.09] bg-lux-surface"
        style={{
          transform: panelTransform,
          transition: draggingRef.current
            ? 'none'
            : 'transform 280ms cubic-bezier(0.32, 0.72, 0, 1)',
          boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.08)',
          paddingBottom: 'calc(var(--safe-bottom) + 18px)',
        }}
      >
        {/* Drag Handle + Header */}
        <div
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
          className="shrink-0"
        >
          <div className="flex justify-center pb-2 pt-2.5">
            <div className="h-[4px] w-10 rounded-full bg-white/20" />
          </div>

          <div className="flex items-center justify-between border-b border-white/[0.07] px-5 pb-3.5 pt-0.5">
            <div>
              <h3 className="text-[16px] font-semibold text-white">{title}</h3>
              {subtitle && <p className="mt-0.5 text-[12px] text-white/50">{subtitle}</p>}
            </div>
            <button
              type="button"
              aria-label="إغلاق"
              onClick={() => {
                void haptics.light();
                onClose();
              }}
              className="flex h-8 w-8 items-center justify-center rounded-full bg-lux-elevated text-white/65 active:scale-95"
            >
              <X size={16} strokeWidth={2} />
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="ios-scroll flex-1 px-5 pt-4">{children}</div>
      </div>
    </div>
  );
}
