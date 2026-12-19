import { useMemo, useState } from 'react';
import {
  Bell,
  CalendarClock,
  Check,
  Clock,
  Moon,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useAppStore } from '../../core/storeContext';
import { Card } from '../../design-system/components/Card';
import { Badge } from '../../design-system/components/Badge';
import { ProgressBar } from '../../design-system/components/ProgressBar';
import { PillFilter } from '../../design-system/components/PillFilter';
import { BottomSheet } from '../../design-system/components/BottomSheet';
import { computePrepSchedule, parsePrepMessage } from './prepLogic';
import { formatCountdown, formatTime12Ar, uid } from '../../core/formatters';
import { haptics } from '../../core/haptics';
import { notifications } from '../../core/notifications';

type PrepSection = 'schedule' | 'checklist' | 'weekend';

export function PrepModule() {
  const { prep, updatePrep, showToast } = useAppStore();
  const [section, setSection] = useState<PrepSection>('schedule');
  const [newTask, setNewTask] = useState('');
  const [parserOpen, setParserOpen] = useState(false);
  const [rawMsg, setRawMsg] = useState('');

  const schedule = useMemo(() => computePrepSchedule(prep), [prep]);
  const parsedPreview = useMemo(() => parsePrepMessage(rawMsg), [rawMsg]);

  const checklistDone = prep.checklist.filter((i) => i.done).length;
  const weekendDone = prep.weekendRoutine.filter((i) => i.done).length;

  const handleToggleItem = (listKey: 'checklist' | 'weekendRoutine', id: string) => {
    void haptics.light();
    updatePrep((prev) => ({
      ...prev,
      [listKey]: prev[listKey].map((item) =>
        item.id === id ? { ...item, done: !item.done } : item
      ),
    }));
  };

  const handleAddItem = (listKey: 'checklist' | 'weekendRoutine') => {
    const title = newTask.trim();
    if (!title) return;
    void haptics.medium();
    updatePrep((prev) => ({
      ...prev,
      [listKey]: [...prev[listKey], { id: uid('chk'), title, done: false }],
    }));
    setNewTask('');
  };

  const handleDeleteItem = (listKey: 'checklist' | 'weekendRoutine', id: string) => {
    void haptics.light();
    updatePrep((prev) => ({
      ...prev,
      [listKey]: prev[listKey].filter((item) => item.id !== id),
    }));
  };

  const handleResetList = (listKey: 'checklist' | 'weekendRoutine') => {
    void haptics.medium();
    updatePrep((prev) => ({
      ...prev,
      [listKey]: prev[listKey].map((item) => ({ ...item, done: false })),
    }));
    showToast('تم تصفير القائمة بنجاح', 'gold');
  };

  const handleScheduleNotifications = async () => {
    void haptics.medium();
    const ok = await notifications.schedulePrepAlerts(
      schedule.recommendedBedtimeDate,
      schedule.departureDate
    );
    if (ok) {
      updatePrep((prev) => ({
        ...prev,
        notificationsScheduledAt: new Date().toISOString(),
      }));
      showToast('تم جدولة تنبيه النوم (-30د) والانطلاق (-15د)', 'positive');
    } else {
      showToast('يرجى السماح بالإشعارات من إعدادات الآيفون', 'negative');
    }
  };

  const handleApplyParsed = () => {
    void haptics.success();
    updatePrep((prev) => ({
      ...prev,
      targetTime24: parsedPreview.extractedTime24 ?? prev.targetTime24,
      checklist: [
        ...prev.checklist,
        ...parsedPreview.tasks.map((title) => ({
          id: uid('chk'),
          title,
          done: false,
        })),
      ],
    }));
    setRawMsg('');
    setParserOpen(false);
    showToast('تم استخراج الوقت والمهام وإضافتها للتحضير', 'positive');
  };

  const activeList = section === 'weekend' ? prep.weekendRoutine : prep.checklist;
  const activeKey = section === 'weekend' ? 'weekendRoutine' : 'checklist';

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <PillFilter<PrepSection>
          value={section}
          onChange={setSection}
          options={[
            { id: 'schedule', label: 'المواعيد والنوم' },
            { id: 'checklist', label: 'التحضير', count: prep.checklist.length - checklistDone },
            { id: 'weekend', label: 'الويكند', count: prep.weekendRoutine.length - weekendDone },
          ]}
        />
        <button
          type="button"
          onClick={() => {
            void haptics.light();
            setParserOpen(true);
          }}
          className="flex shrink-0 items-center gap-1.5 rounded-full border border-lux-gold/30 bg-lux-gold/10 px-3 py-1.5 text-[12px] font-medium text-lux-gold active:scale-95"
        >
          <Sparkles size={14} strokeWidth={1.7} />
          <span>تحليل رسالة</span>
        </button>
      </div>

      {section === 'schedule' ? (
        <>
          {/* Hero Departure Bento */}
          <Card className="p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[12px] text-white/55">وقت المغادرة المحسوب</p>
                <div className="mt-1 flex items-baseline gap-2.5">
                  <span className="tabular text-[32px] font-bold tracking-tight text-lux-gold">
                    {formatTime12Ar(schedule.departureTime24)}
                  </span>
                  <span className="tabular text-[13px] text-white/45" dir="ltr">
                    {schedule.departureTime24}
                  </span>
                </div>
              </div>
              <Badge variant="olive">
                <Clock size={12} strokeWidth={1.8} />
                <span className="tabular">بعد {formatCountdown(schedule.departureDate)}</span>
              </Badge>
            </div>

            <div className="mt-4 grid grid-cols-3 gap-2.5">
              <div>
                <label className="mb-1 block text-[11px] text-white/50">موعد الحضور (24س)</label>
                <input
                  type="time"
                  value={prep.targetTime24}
                  onChange={(e) =>
                    updatePrep((p) => ({ ...p, targetTime24: e.target.value || '07:30' }))
                  }
                  className="lux-input tabular text-center"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] text-white/50">الطريق (د)</label>
                <input
                  type="number"
                  min={0}
                  max={240}
                  value={prep.commuteMinutes}
                  onChange={(e) =>
                    updatePrep((p) => ({ ...p, commuteMinutes: Math.max(0, Number(e.target.value)) }))
                  }
                  className="lux-input tabular text-center"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] text-white/50">هامش أمان (د)</label>
                <input
                  type="number"
                  min={0}
                  max={120}
                  value={prep.safetyBufferMinutes}
                  onChange={(e) =>
                    updatePrep((p) => ({
                      ...p,
                      safetyBufferMinutes: Math.max(0, Number(e.target.value)),
                    }))
                  }
                  className="lux-input tabular text-center"
                />
              </div>
            </div>

            <div className="mt-3 flex items-center justify-between border-t border-white/[0.07] pt-3 text-[12px]">
              <span className="text-white/55">تحويل الحضور إلى 12 ساعة</span>
              <span className="tabular font-semibold text-white">
                {formatTime12Ar(prep.targetTime24)}
              </span>
            </div>
          </Card>

          {/* Smart Sleep Cycles */}
          <Card className="p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Moon size={16} className="text-lux-gold" strokeWidth={1.7} />
                <h3 className="text-[15px] font-semibold text-white">دورات النوم الذكية</h3>
              </div>
              <Badge
                variant={
                  schedule.sleepAdequacy.status === 'optimal'
                    ? 'olive'
                    : schedule.sleepAdequacy.status === 'borderline'
                      ? 'warning'
                      : 'negative'
                }
              >
                {schedule.sleepAdequacy.label}
              </Badge>
            </div>

            <div className="mt-3.5 flex items-center justify-between gap-3 rounded-xl bg-lux-elevated px-3.5 py-2.5">
              <div>
                <p className="text-[12px] text-white/55">وقت الاستيقاظ المخصص</p>
                <p className="tabular text-[13px] font-medium text-white">
                  {formatTime12Ar(prep.customWakeTime24)}
                </p>
              </div>
              <input
                type="time"
                value={prep.customWakeTime24}
                onChange={(e) =>
                  updatePrep((p) => ({ ...p, customWakeTime24: e.target.value || '06:00' }))
                }
                className="lux-input tabular w-28 text-center"
              />
            </div>

            <div className="mt-3 grid grid-cols-2 gap-2.5">
              {([7.5, 9] as const).map((hours) => {
                const selected = prep.preferredSleepHours === hours;
                const time24 = hours === 9 ? schedule.bedtime90Time24 : schedule.bedtime75Time24;
                const cycles = hours === 9 ? '6 دورات' : '5 دورات';
                return (
                  <button
                    key={hours}
                    type="button"
                    onClick={() => {
                      void haptics.selection();
                      updatePrep((p) => ({ ...p, preferredSleepHours: hours }));
                    }}
                    className={`rounded-2xl border p-3.5 text-right transition-colors ${
                      selected
                        ? 'border-lux-gold/55 bg-lux-gold/[0.1]'
                        : 'border-white/[0.07] bg-lux-elevated'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] text-white/55">{cycles} + 15د</span>
                      <span className="tabular text-[11px] font-medium text-lux-gold">
                        {hours} س
                      </span>
                    </div>
                    <p className="tabular mt-1.5 text-[20px] font-bold text-white">
                      {formatTime12Ar(time24)}
                    </p>
                  </button>
                );
              })}
            </div>

            <div className="mt-3 flex items-center justify-between text-[12px] text-white/55">
              <span>لو نمت الآن ستحصل على</span>
              <span className="tabular font-semibold text-white">
                {schedule.sleepAdequacy.hoursAvailable} ساعة نوم صافية
              </span>
            </div>

            <button
              type="button"
              onClick={handleScheduleNotifications}
              className="lux-btn-gold mt-4 flex w-full items-center justify-center gap-2 rounded-xl py-3 text-[13px] font-semibold"
            >
              <Bell size={16} strokeWidth={2} />
              <span>جدولة تنبيه النوم (-30د) والانطلاق (-15د)</span>
            </button>
          </Card>
        </>
      ) : (
        <Card className="p-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-[15px] font-semibold text-white">
                {section === 'weekend' ? 'روتين الويكند المتكرر' : 'قائمة التحضير التفاعلية'}
              </h3>
              <p className="mt-0.5 text-[12px] text-white/50">
                {section === 'weekend'
                  ? 'تتصفر تلقائياً كل يوم خميس'
                  : 'جاهزية الانطلاق قبل كل موعد'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => handleResetList(activeKey)}
              className="flex items-center gap-1 rounded-lg border border-white/[0.08] bg-lux-elevated px-2.5 py-1.5 text-[11px] text-white/70 active:scale-95"
            >
              <RotateCcw size={13} strokeWidth={1.7} />
              <span>تصفير</span>
            </button>
          </div>

          <div className="mt-3">
            <ProgressBar
              value={
                activeList.length === 0
                  ? 0
                  : (activeList.filter((i) => i.done).length / activeList.length) * 100
              }
              tone="gold"
            />
          </div>

          <div className="mt-3.5 flex gap-2">
            <input
              type="text"
              value={newTask}
              onChange={(e) => setNewTask(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleAddItem(activeKey);
              }}
              placeholder={section === 'weekend' ? 'أضف مهمة للويكند...' : 'أضف عنصر تحضير...'}
              className="lux-input flex-1"
            />
            <button
              type="button"
              onClick={() => handleAddItem(activeKey)}
              aria-label="إضافة"
              className="lux-btn-gold flex h-[44px] w-[44px] shrink-0 items-center justify-center rounded-xl"
            >
              <Plus size={18} strokeWidth={2.2} />
            </button>
          </div>

          <div className="mt-3.5 divide-y divide-white/[0.06]">
            {activeList.length === 0 ? (
              <p className="py-6 text-center text-[13px] text-white/45">
                لا توجد مهام في هذه القائمة بعد.
              </p>
            ) : (
              activeList.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-3 py-3"
                >
                  <button
                    type="button"
                    onClick={() => handleToggleItem(activeKey, item.id)}
                    className="flex flex-1 items-center gap-3 text-right"
                  >
                    <span
                      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors ${
                        item.done
                          ? 'border-lux-gold bg-lux-gold text-lux-goldInk'
                          : 'border-white/25 bg-transparent'
                      }`}
                    >
                      {item.done && <Check size={12} strokeWidth={2.8} />}
                    </span>
                    <span
                      className={`text-[14px] ${
                        item.done ? 'text-white/35 line-through' : 'text-white'
                      }`}
                    >
                      {item.title}
                    </span>
                  </button>
                  <button
                    type="button"
                    aria-label="حذف"
                    onClick={() => handleDeleteItem(activeKey, item.id)}
                    className="p-1.5 text-white/30 active:text-lux-negative"
                  >
                    <Trash2 size={15} strokeWidth={1.6} />
                  </button>
                </div>
              ))
            )}
          </div>
        </Card>
      )}

      {/* Smart Message Parser Sheet */}
      <BottomSheet
        open={parserOpen}
        onClose={() => setParserOpen(false)}
        title="المحلل الذكي لرسائل التحضير"
        subtitle="الصق رسالة الجدول لاستخراج الوقت والمهام تلقائياً"
      >
        <div className="space-y-3.5">
          <textarea
            rows={5}
            value={rawMsg}
            onChange={(e) => setRawMsg(e.target.value)}
            placeholder={'مثال:\nالحضور الساعة 7:30 ص\n- إحضار البطاقة\n- طباعة التقرير'}
            className="lux-input resize-none leading-relaxed"
          />

          {(parsedPreview.extractedTime24 || parsedPreview.tasks.length > 0) && (
            <div className="lux-card-elevated space-y-2 p-3.5">
              <div className="flex items-center justify-between text-[12px]">
                <span className="flex items-center gap-1.5 text-white/60">
                  <CalendarClock size={14} className="text-lux-gold" />
                  <span>الوقت المستخرج</span>
                </span>
                <span className="tabular font-semibold text-lux-gold">
                  {parsedPreview.extractedTime24
                    ? formatTime12Ar(parsedPreview.extractedTime24)
                    : 'لم يُرصد وقت'}
                </span>
              </div>
              <div className="border-t border-white/[0.06] pt-2 text-[12px] text-white/60">
                المهام المرصودة: <span className="tabular font-semibold text-white">{parsedPreview.tasks.length}</span>
              </div>
            </div>
          )}

          <button
            type="button"
            disabled={!parsedPreview.extractedTime24 && parsedPreview.tasks.length === 0}
            onClick={handleApplyParsed}
            className="lux-btn-gold w-full rounded-xl py-3 text-[13px] font-semibold disabled:opacity-40"
          >
            اعتماد الوقت وإضافة المهام للتحضير
          </button>
        </div>
      </BottomSheet>
    </div>
  );
}
