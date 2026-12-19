import { TABS, type TabId } from '../../app/navigation';
import { haptics } from '../../core/haptics';

interface BottomTabBarProps {
  activeTab: TabId;
  onSelect: (tab: TabId) => void;
}

export function BottomTabBar({ activeTab, onSelect }: BottomTabBarProps) {
  const handlePress = (id: TabId) => {
    if (id === activeTab) return;
    void haptics.selection();
    onSelect(id);
  };

  return (
    <nav
      role="tablist"
      aria-label="التنقل الرئيسي"
      className="ios-glass fixed inset-x-0 bottom-0 z-40 border-t border-white/[0.08]"
      style={{
        paddingBottom: 'var(--safe-bottom)',
      }}
    >
      <div className="mx-auto grid h-[54px] max-w-lg grid-cols-5 items-center px-1">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = tab.id === activeTab;

          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => handlePress(tab.id)}
              className={`flex h-full flex-col items-center justify-center gap-0.5 transition-transform duration-100 active:scale-95 ${
                isActive ? 'text-ios-accent' : 'text-white/45'
              }`}
            >
              <Icon size={22} strokeWidth={isActive ? 2.1 : 1.75} />
              <span className="text-[10px] font-medium leading-none">
                {tab.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
