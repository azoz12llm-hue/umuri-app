import { useMemo, useState } from 'react';
import { Feather, Plus, Search, Trash2 } from 'lucide-react';
import { useAppStore } from '../../core/storeContext';
import type { WritingEntry, WritingStatus } from '../../core/storage/types';
import { Card } from '../../design-system/components/Card';
import { Badge } from '../../design-system/components/Badge';
import { PillFilter } from '../../design-system/components/PillFilter';
import { BottomSheet } from '../../design-system/components/BottomSheet';
import { uid } from '../../core/formatters';
import { haptics } from '../../core/haptics';

const STATUSES: WritingStatus[] = ['مسودة', 'مكتمل', 'بيت عابر'];

export function WritingModule() {
  const { writing, updateWriting, showToast } = useAppStore();
  const [filter, setFilter] = useState<'all' | WritingStatus>('all');
  const [query, setQuery] = useState('');
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [status, setStatus] = useState<WritingStatus>('مسودة');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return [...writing.entries]
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
      .filter((e) => {
        if (filter !== 'all' && e.status !== filter) return false;
        if (!q) return true;
        return e.title.toLowerCase().includes(q) || e.content.toLowerCase().includes(q);
      });
  }, [writing.entries, filter, query]);

  const openNew = () => {
    void haptics.light();
    setEditingId(null);
    setTitle('');
    setContent('');
    setStatus('بيت عابر');
    setEditorOpen(true);
  };

  const openEdit = (entry: WritingEntry) => {
    void haptics.light();
    setEditingId(entry.id);
    setTitle(entry.title);
    setContent(entry.content);
    setStatus(entry.status);
    setEditorOpen(true);
  };

  const handleSave = () => {
    if (!content.trim() && !title.trim()) return;
    void haptics.success();
    const now = new Date().toISOString();
    if (editingId) {
      updateWriting((prev) => ({
        entries: prev.entries.map((e) =>
          e.id === editingId
            ? {
                ...e,
                title: title.trim() || 'بدون عنوان',
                content: content.trim(),
                status,
                updatedAt: now,
              }
            : e
        ),
      }));
      showToast('تم حفظ التعديلات', 'positive');
    } else {
      updateWriting((prev) => ({
        entries: [
          {
            id: uid('wrt'),
            title: title.trim() || 'بدون عنوان',
            content: content.trim(),
            status,
            createdAt: now,
            updatedAt: now,
          },
          ...prev.entries,
        ],
      }));
      showToast('تمت إضافة النص إلى الديوان', 'positive');
    }
    setEditorOpen(false);
  };

  const handleDelete = (id: string) => {
    void haptics.light();
    updateWriting((prev) => ({
      entries: prev.entries.filter((e) => e.id !== id),
    }));
    if (editingId === id) setEditorOpen(false);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <Search
            size={15}
            className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-white/40"
          />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="ابحث في خواطرك وأبياتك..."
            className="lux-input pr-9"
          />
        </div>
        <button
          type="button"
          onClick={openNew}
          className="lux-btn-gold flex h-[44px] shrink-0 items-center gap-1.5 rounded-xl px-3.5 text-[13px] font-semibold"
        >
          <Plus size={16} strokeWidth={2.2} />
          <span>جديد</span>
        </button>
      </div>

      <PillFilter<'all' | WritingStatus>
        value={filter}
        onChange={setFilter}
        options={[
          { id: 'all', label: 'الكل', count: writing.entries.length },
          ...STATUSES.map((s) => ({
            id: s,
            label: s,
            count: writing.entries.filter((e) => e.status === s).length,
          })),
        ]}
      />

      {filtered.length === 0 ? (
        <Card className="p-8 text-center">
          <Feather size={22} className="mx-auto text-lux-gold/70" strokeWidth={1.6} />
          <p className="mt-3 text-[14px] font-medium text-white/75">مساحة هادئة للكتابة والشعر</p>
          <p className="mt-1 text-[12px] text-white/45">
            اكتب بيتاً عابراً أو خاطرة بدون تشتيت.
          </p>
        </Card>
      ) : (
        <div className="space-y-2.5">
          {filtered.map((entry) => (
            <Card key={entry.id} onClick={() => openEdit(entry)} className="p-4">
              <div className="flex items-start justify-between gap-2">
                <h3 className="text-[15px] font-semibold text-white">{entry.title}</h3>
                <Badge
                  variant={
                    entry.status === 'مكتمل'
                      ? 'olive'
                      : entry.status === 'بيت عابر'
                        ? 'gold'
                        : 'neutral'
                  }
                >
                  {entry.status}
                </Badge>
              </div>
              <p className="mt-2 line-clamp-3 whitespace-pre-line text-[13px] leading-[1.85] text-white/70">
                {entry.content}
              </p>
              <p className="tabular mt-3 text-[11px] text-white/35">
                {new Date(entry.updatedAt).toLocaleDateString('ar-SA', {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                })}
              </p>
            </Card>
          ))}
        </div>
      )}

      <BottomSheet
        open={editorOpen}
        onClose={() => setEditorOpen(false)}
        title={editingId ? 'تعديل النص' : 'نص جديد'}
      >
        <div className="space-y-3.5">
          <div className="grid grid-cols-3 gap-2">
            {STATUSES.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => {
                  void haptics.selection();
                  setStatus(s);
                }}
                className={`rounded-xl border py-2 text-[12px] font-medium ${
                  status === s
                    ? 'border-lux-gold/60 bg-lux-gold text-lux-goldInk font-semibold'
                    : 'border-white/[0.08] bg-lux-elevated text-white/70'
                }`}
              >
                {s}
              </button>
            ))}
          </div>

          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="العنوان (اختياري)"
            className="lux-input font-semibold"
          />

          <textarea
            rows={7}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="اكتب هنا بهدوء..."
            className="lux-input resize-none leading-[1.9]"
          />

          <div className="flex gap-2">
            <button
              type="button"
              onClick={handleSave}
              className="lux-btn-gold flex-1 rounded-xl py-3 text-[13px] font-semibold"
            >
              حفظ في الديوان
            </button>
            {editingId && (
              <button
                type="button"
                aria-label="حذف"
                onClick={() => handleDelete(editingId)}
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
