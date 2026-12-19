import type { ReactNode } from 'react';
import { AnimatePresence, motion, type PanInfo } from 'framer-motion';
import { X } from 'lucide-react';
import { haptics } from '../../core/haptics';

interface BottomSheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
}

const IOS_SPRING = {
  type: 'spring' as const,
  stiffness: 380,
  damping: 34,
  mass: 0.9,
};

export function BottomSheet({ open, onClose, title, children }: BottomSheetProps) {
  const handleDragEnd = (_: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    if (info.offset.y > 90 || info.velocity.y > 450) {
      void haptics.light();
      onClose();
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-end justify-center">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={() => {
              void haptics.light();
              onClose();
            }}
            className="fixed inset-0 bg-black/65"
          />

          {/* Sheet */}
          <motion.div
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={IOS_SPRING}
            drag="y"
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0.05, bottom: 0.45 }}
            onDragEnd={handleDragEnd}
            className="relative z-10 w-full max-w-lg rounded-t-sheet border-t border-white/[0.1] bg-ios-surface"
            style={{
              paddingBottom: 'calc(var(--safe-bottom) + 20px)',
            }}
          >
            {/* Grabber */}
            <div className="flex justify-center pb-2 pt-2.5">
              <div className="h-[5px] w-9 rounded-full bg-white/25" />
            </div>

            {/* Header */}
            <div className="flex items-center justify-between border-b border-white/[0.08] px-5 pb-3.5 pt-1">
              <h3 className="text-[17px] font-semibold text-white">{title}</h3>
              <button
                type="button"
                aria-label="إغلاق"
                onClick={() => {
                  void haptics.light();
                  onClose();
                }}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-ios-elevated text-white/70 active:scale-95"
              >
                <X size={16} strokeWidth={2.2} />
              </button>
            </div>

            {/* Body */}
            <div className="px-5 pt-4">{children}</div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
