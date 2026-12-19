import { useEffect, useRef, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { StatusBar, Style } from '@capacitor/status-bar';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, Layers, Smartphone, Vibrate } from 'lucide-react';
import { TABS, type TabId } from './navigation';
import { BottomTabBar } from '../design-system/components/BottomTabBar';
import { NavHeader } from '../design-system/components/NavHeader';
import { Card } from '../design-system/components/Card';
import { BottomSheet } from '../design-system/components/BottomSheet';
import { haptics } from '../core/haptics';

const PHASE0_CHECKS = [
  { label: 'الهوية التقنية', value: 'com.az.umuri' },
  { label: 'رابط الاختصارات', value: 'umuri://' },
  { label: 'الخط المحلي أوفلاين', value: 'IBM Plex Sans Arabic' },
  { label: 'الوضع الليلي الأصلي', value: 'OLED #000000' },
];

export function App() {
  const [activeTab, setActiveTab] = useState<TabId>('dashboard');
  const [isScrolled, setIsScrolled] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  const currentTab = TABS.find((t) => t.id === activeTab) ?? TABS[0];

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    void StatusBar.setStyle({ style: Style.Dark }).catch(() => {});
  }, []);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = 0;
    }
    setIsScrolled(false);
  }, [activeTab]);

  const handleScroll = () => {
    const top = scrollRef.current?.scrollTop ?? 0;
    setIsScrolled(top > 28);
  };

  return (
    <div className="relative h-full w-full bg-black text-white">
      <div
        ref={scrollRef}
        onScroll={handleScroll}
        className="ios-scroll h-full w-full"
        style={{
          paddingBottom: 'calc(var(--tab-bar-height) + var(--safe-bottom) + 24px)',
        }}
      >
        <div className="mx-auto max-w-lg">
          <NavHeader
            title={currentTab.title}
            subtitle={currentTab.subtitle}
            isScrolled={isScrolled}
          />

          <AnimatePresence mode="wait" initial={false}>
            <motion.main
              key={activeTab}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
              className="space-y-3.5 px-4 pt-2"
            >
              {activeTab === 'dashboard' ? (
                <>
                  <Card className="p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-ios-positive/15 text-ios-positive">
                          <CheckCircle2 size={19} strokeWidth={2} />
                        </div>
                        <div>
                          <p className="text-[15px] font-semibold text-white">
                            المرحلة 0 جاهزة للاختبار
                          </p>
                          <p className="text-[12px] text-white/55">
                            هيكل iOS الأصلي وخط البناء يعملان بنجاح
                          </p>
                        </div>
                      </div>
                      <span className="tabular rounded-full bg-ios-elevated px-2.5 py-1 text-[11px] font-medium text-white/75">
                        v0.1.0
                      </span>
                    </div>

                    <div className="mt-4 divide-y divide-white/[0.08] border-t border-white/[0.08]">
                      {PHASE0_CHECKS.map((item) => (
                        <div
                          key={item.label}
                          className="flex items-center justify-between py-2.5 text-[13px]"
                        >
                          <span className="text-white/60">{item.label}</span>
                          <span className="tabular font-medium text-white" dir="ltr">
                            {item.value}
                          </span>
                        </div>
                      ))}
                    </div>
                  </Card>

                  <Card className="p-4">
                    <p className="text-[14px] font-semibold text-white">
                      اختبار السلاسة والاستجابة اللمسية
                    </p>
                    <p className="mt-1 text-[12px] leading-relaxed text-white/55">
                      جرّب التنقل بين التبويبات السفلية، أو اختبر قائمة السحب السفلية والاهتزاز اللمسي قبل الانتقال للمرحلة 1.
                    </p>

                    <div className="mt-3.5 grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() => {
                          void haptics.medium();
                          setSheetOpen(true);
                        }}
                        className="flex items-center justify-center gap-2 rounded-xl bg-ios-accent px-3.5 py-2.5 text-[13px] font-semibold text-white transition-transform duration-100 active:scale-[0.98]"
                      >
                        <Layers size={16} strokeWidth={2} />
                        <span>قائمة سفلية</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          void haptics.success();
                        }}
                        className="flex items-center justify-center gap-2 rounded-xl bg-ios-elevated px-3.5 py-2.5 text-[13px] font-medium text-white transition-transform duration-100 active:scale-[0.98]"
                      >
                        <Vibrate size={16} strokeWidth={2} />
                        <span>اختبار Haptics</span>
                      </button>
                    </div>
                  </Card>
                </>
              ) : (
                <Card className="p-5">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-ios-elevated text-ios-accent">
                      <currentTab.icon size={20} strokeWidth={1.9} />
                    </div>
                    <div>
                      <p className="text-[15px] font-semibold text-white">
                        {currentTab.title}
                      </p>
                      <p className="text-[12px] text-white/55">
                        {currentTab.subtitle}
                      </p>
                    </div>
                  </div>
                  <p className="mt-3.5 border-t border-white/[0.08] pt-3.5 text-[13px] leading-relaxed text-white/60">
                    هذه الوحدة مهيأة ومعزولة ضمن المعمارية، وسيتم بناؤها بالكامل في المراحل القادمة بعد تأكيد جودة البناء والأيقونة على جهازك.
                  </p>
                </Card>
              )}
            </motion.main>
          </AnimatePresence>
        </div>
      </div>

      <BottomTabBar activeTab={activeTab} onSelect={setActiveTab} />

      <BottomSheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title="معاينة قائمة iOS السفلية"
      >
        <div className="space-y-3">
          <div className="flex items-center gap-3 rounded-xl bg-ios-elevated p-3.5">
            <Smartphone size={20} className="shrink-0 text-ios-accent" strokeWidth={1.9} />
            <p className="text-[13px] leading-relaxed text-white/80">
              اسحب القائمة للأسفل لإغلاقها بفيزياء Spring الطبيعية، بدون أي نوافذ ويب منبثقة.
            </p>
          </div>
          <div className="flex items-center justify-between rounded-xl border border-white/[0.08] px-3.5 py-3 text-[13px]">
            <span className="text-white/60">الأرقام المتوازنة (tabular-nums)</span>
            <span className="tabular font-semibold text-ios-positive" dir="ltr">
              +1,240.50 SAR
            </span>
          </div>
        </div>
      </BottomSheet>
    </div>
  );
}
