import { TABS, type TabId } from '../../app/navigation';
import { haptics } from '../../core/haptics';

interface BottomTabBarProps {
  activeTab: TabId;
  onSelect: (tab: TabId) => void;
}

export function BottomTabBar({ activeTab, onSelect }: BottomTabBarProps) {
  const handlePointerDown = (id: TabId) => {
    if (id === activeTab) return;
    void haptics.selection();
    onSelect(id);
  };

  return (
    <div
      className="pointer-events-none fixed inset-x-0 bottom-0 z-40 flex justify-center px-4"
      style={{
        paddingBottom: 'calc(var(--safe-bottom) + 10px)',
      }}
    >
      <nav
        role="tablist"
        aria-label="التنقل الرئيسي"
        className="lux-glass pointer-events-auto grid h-[60px] w-full max-w-md grid-cols-5 items-center rounded-dock border border-white/[0.08] px-1.5"
        style={{
          boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.07), 0 12px 30px rgba(0,0,0,0.45)',
        }}
      >
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = tab.id === activeTab;

          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onPointerDown={() => handlePointerDown(tab.id)}
              className={`flex h-12 flex-col items-center justify-center gap-1 rounded-[20px] transition-colors duration-100 active:scale-95 ${
                isActive
                  ? 'bg-lux-gold/[0.12] text-lux-gold'
                  : 'text-white/45'
              }`}
            >
              <Icon size={20} strokeWidth={1.6} />
              <span className="text-[10px] font-medium leading-none tracking-tight">
                {tab.label}
              </span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
