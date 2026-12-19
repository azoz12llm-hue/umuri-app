import { useState } from 'react';
import { BottomSheet } from '../../design-system/components/BottomSheet';
import { EXPENSE_CATEGORIES } from './financeLogic';
import type { ExpenseCategory } from '../../core/storage/types';
import { useAppStore } from '../../core/storeContext';
import { haptics } from '../../core/haptics';

interface QuickExpenseSheetProps {
  open: boolean;
  onClose: () => void;
}

const QUICK_AMOUNTS = [15, 25, 50, 100, 200];

export function QuickExpenseSheet({ open, onClose }: QuickExpenseSheetProps) {
  const { finance, addQuickExpense, showToast } = useAppStore();
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState<ExpenseCategory>('أكل');
  const [note, setNote] = useState('');

  const handleSave = () => {
    const val = Number(amount);
    if (!Number.isFinite(val) || val <= 0) return;
    void haptics.success();
    addQuickExpense(val, category, note, 'manual');
    setAmount('');
    setNote('');
    onClose();
    showToast(`تم تسجيل ${val} ${finance.currency} (${category})`, 'positive');
  };

  return (
    <BottomSheet open={open} onClose={onClose} title="تسجيل مصروف سريع">
      <div className="space-y-4">
        <div>
          <label className="mb-1.5 block text-[12px] text-white/55">
            المبلغ ({finance.currency})
          </label>
          <input
            type="number"
            inputMode="decimal"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="0"
            className="lux-input tabular text-center text-[24px] font-bold"
          />
          <div className="mt-2 flex flex-wrap gap-1.5">
            {QUICK_AMOUNTS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => {
                  void haptics.selection();
                  setAmount(String(preset));
                }}
                className="tabular rounded-full border border-white/[0.08] bg-lux-elevated px-3 py-1 text-[12px] text-white/75 active:scale-95"
              >
                {preset}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-[12px] text-white/55">التصنيف</label>
          <div className="grid grid-cols-4 gap-2">
            {EXPENSE_CATEGORIES.map((cat) => {
              const active = cat === category;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => {
                    void haptics.selection();
                    setCategory(cat);
                  }}
                  className={`rounded-xl border py-2 text-[12px] font-medium transition-colors active:scale-95 ${
                    active
                      ? 'border-lux-gold/60 bg-lux-gold text-lux-goldInk font-semibold'
                      : 'border-white/[0.07] bg-lux-elevated text-white/70'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-[12px] text-white/55">ملاحظة (اختياري)</label>
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="مثال: محطة الدريس، غداء..."
            className="lux-input"
          />
        </div>

        <button
          type="button"
          onClick={handleSave}
          disabled={!amount || Number(amount) <= 0}
          className="lux-btn-gold w-full rounded-xl py-3.5 text-[14px] font-semibold disabled:opacity-40"
        >
          حفظ المصروف
        </button>
      </div>
    </BottomSheet>
  );
}
