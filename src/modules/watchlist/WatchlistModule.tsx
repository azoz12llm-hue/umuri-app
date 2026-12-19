import { useMemo, useState } from 'react';
import { Film, Gamepad2, Plus, Star, Trash2, Tv } from 'lucide-react';
import { useAppStore } from '../../core/storeContext';
import type { MediaKind, MediaStatus, WatchlistEntry } from '../../core/storage/types';
import { Card } from '../../design-system/components/Card';
import { Badge } from '../../design-system/components/Badge';
import { PillFilter } from '../../design-system/components/PillFilter';
import { BottomSheet } from '../../design-system/components/BottomSheet';
import { uid } from '../../core/formatters';
import { haptics } from '../../core/haptics';

const STATUSES: MediaStatus[] = ['أتابعه حالياً', 'قائمة الانتظار', 'مكتمل'];
const KINDS: MediaKind[] = ['مسلسل', 'فيلم', 'لعبة'];

export function WatchlistModule() {
  const { watchlist, updateWatchlist, showToast } = useAppStore();
  const [statusFilter, setStatusFilter] = useState<MediaStatus>('أتابعه حالياً');
  const [kindFilter, setKindFilter] = useState<'all' | MediaKind>('all');
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [kind, setKind] = useState<MediaKind>('مسلسل');
  const [status, setStatus] = useState<MediaStatus>('أتابعه حالياً');
  const [rating, setRating] = useState<string>('');
  const [impression, setImpression] = useState('');

  const filtered = useMemo(() => {
    return watchlist.entries
      .filter((e) => e.status === statusFilter && (kindFilter === 'all' || e.kind === kindFilter))
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }, [watchlist.entries, statusFilter, kindFilter]);

  const openNew = () => {
    void haptics.light();
    setEditingId(null);
    setTitle('');
    setKind('مسلسل');
    setStatus(statusFilter);
    setRating('');
    setImpression('');
    setSheetOpen(true);
  };

  const openEdit = (item: WatchlistEntry) => {
    void haptics.light();
    setEditingId(item.id);
    setTitle(item.title);
    setKind(item.kind);
    setStatus(item.status);
    setRating(item.rating !== null ? String(item.rating) : '');
    setImpression(item.impression);
    setSheetOpen(true);
  };

  const handleSave = () => {
    if (!title.trim()) return;
    void haptics.success();
    const parsedRating = rating.trim()
      ? Math.min(10, Math.max(1, Number(rating)))
      : null;
    const now = new Date().toISOString();

    if (editingId) {
      updateWatchlist((prev) => ({
        entries: prev.entries.map((e) =>
          e.id === editingId
            ? {
                ...e,
                title: title.trim(),
                kind,
                status,
                rating: Number.isFinite(parsedRating ?? NaN) ? parsedRating : null,
                impression: impression.trim(),
                updatedAt: now,
              }
            : e
        ),
      }));
      showToast('تم تحديث السجل', 'positive');
    } else {
      updateWatchlist((prev) => ({
        entries: [
          {
            id: uid('wlc'),
            title: title.trim(),
            kind,
            status,
            rating: Number.isFinite(parsedRating ?? NaN) ? parsedRating : null,
            impression: impression.trim(),
            updatedAt: now,
          },
          ...prev.entries,
        ],
      }));
      showToast('تمت الإضافة إلى سجل المشاهدات', 'positive');
    }
    setSheetOpen(false);
  };

  const KindIcon = ({ k }: { k: MediaKind }) => {
    if (k === 'فيلم') return <Film size={15} className="text-lux-gold" strokeWidth={1.6} />;
    if (k === 'لعبة') return <Gamepad2 size={15} className="text-lux-gold" strokeWidth={1.6} />;
    return <Tv size={15} className="text-lux-gold" strokeWidth={1.6} />;
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <PillFilter<MediaStatus>
          value={statusFilter}
          onChange={setStatusFilter}
          options={STATUSES.map((s) => ({
            id: s,
            label: s,
            count: watchlist.entries.filter((e) => e.status === s).length,
          }))}
        />
        <button
          type="button"
          onClick={openNew}
          className="lux-btn-gold flex h-9 shrink-0 items-center gap-1 rounded-full px-3.5 text-[12px] font-semibold"
        >
          <Plus size={14} strokeWidth={2.3} />
          <span>إضافة</span>
        </button>
      </div>

      <PillFilter<'all' | MediaKind>
        value={kindFilter}
        onChange={setKindFilter}
        options={[
          { id: 'all', label: 'الكل' },
          ...KINDS.map((k) => ({ id: k, label: k })),
        ]}
      />

      {filtered.length === 0 ? (
        <Card className="p-8 text-center">
          <Film size={22} className="mx-auto text-lux-gold/70" strokeWidth={1.6} />
          <p className="mt-3 text-[14px] font-medium text-white/75">لا توجد أعمال في هذا القسم</p>
          <p className="mt-1 text-[12px] text-white/45">
            أضف مسلسلاً أو فيلماً أو لعبة لتتبعها مع تقييمك الشخصي.
          </p>
        </Card>
      ) : (
        <div className="space-y-2.5">
          {filtered.map((item) => (
            <Card key={item.id} onClick={() => openEdit(item)} className="p-4">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <KindIcon k={item.kind} />
                  <h3 className="text-[15px] font-semibold text-white">{item.title}</h3>
                </div>
                {item.rating !== null ? (
                  <Badge variant="gold">
                    <Star size={11} strokeWidth={2} />
                    <span className="tabular">{item.rating}/10</span>
                  </Badge>
                ) : (
                  <Badge variant="neutral">{item.kind}</Badge>
                )}
              </div>
              {item.impression && (
                <p className="mt-2 text-[12px] leading-relaxed text-white/60">{item.impression}</p>
              )}
            </Card>
          ))}
        </div>
      )}

      <BottomSheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title={editingId ? 'تعديل العمل' : 'إضافة عمل جديد'}
      >
        <div className="space-y-3.5">
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="اسم المسلسل، الفيلم، أو اللعبة"
            className="lux-input"
          />

          <div className="grid grid-cols-3 gap-2">
            {KINDS.map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => setKind(k)}
                className={`rounded-xl border py-2 text-[12px] font-medium ${
                  kind === k
                    ? 'border-lux-gold/60 bg-lux-gold text-lux-goldInk font-semibold'
                    : 'border-white/[0.08] bg-lux-elevated text-white/70'
                }`}
              >
                {k}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-3 gap-2">
            {STATUSES.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setStatus(s)}
                className={`rounded-xl border py-2 text-[11px] font-medium ${
                  status === s
                    ? 'border-lux-gold/60 bg-lux-gold/15 text-lux-gold font-semibold'
                    : 'border-white/[0.08] bg-lux-elevated text-white/65'
                }`}
              >
                {s}
              </button>
            ))}
          </div>

          <input
            type="number"
            min={1}
            max={10}
            step={0.5}
            value={rating}
            onChange={(e) => setRating(e.target.value)}
            placeholder="التقييم الشخصي من 10 (اختياري)"
            className="lux-input tabular"
          />

          <input
            type="text"
            value={impression}
            onChange={(e) => setImpression(e.target.value)}
            placeholder="سطر انطباع أو ملاحظة مختصرة..."
            className="lux-input"
          />

          <div className="flex gap-2">
            <button
              type="button"
              onClick={handleSave}
              className="lux-btn-gold flex-1 rounded-xl py-3 text-[13px] font-semibold"
            >
              حفظ
            </button>
            {editingId && (
              <button
                type="button"
                aria-label="حذف"
                onClick={() => {
                  void haptics.light();
                  updateWatchlist((prev) => ({
                    entries: prev.entries.filter((e) => e.id !== editingId),
                  }));
                  setSheetOpen(false);
                }}
                className="flex h-[46px] w-[46px] items-center justify-center rounded-xl border border-lux-negative/30 bg-lux-negative/10 text-lux-negative active:scale-95"
              >
                <Trash2 size={17} strokeWidth={1.7} />
              </button>
            )}
          </div>
        </div>
      </BottomSheet>
    </div>
  );
}
