import { useEffect, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { StatusBar, Style } from '@capacitor/status-bar';
import { TABS, type TabId } from './navigation';
import { BottomTabBar } from '../design-system/components/BottomTabBar';
import { NavHeader } from '../design-system/components/NavHeader';
import { Toast } from '../design-system/components/Toast';
import { AppStoreProvider, useAppStore } from '../core/storeContext';
import { registerDeepLinkListener } from '../core/deepLink';
import { formatArabicToday } from '../core/formatters';
import { DashboardModule } from '../modules/dashboard/DashboardModule';
import { TradingModule } from '../modules/trading/TradingModule';
import { PrepModule } from '../modules/prep/PrepModule';
import { FinanceModule } from '../modules/finance/FinanceModule';
import { QuickExpenseSheet } from '../modules/finance/QuickExpenseSheet';
import { MoreModule, type MoreSubPage } from '../modules/more/MoreModule';
import { haptics } from '../core/haptics';

function TabKeepAlivePane({
  tabId,
  active,
  title,
  subtitle,
  showAvatar = false,
  children,
}: {
  tabId: TabId;
  active: boolean;
  title: string;
  subtitle?: string;
  showAvatar?: boolean;
  children: React.ReactNode;
}) {
  const [isScrolled, setIsScrolled] = useState(false);

  return (
    <section
      aria-hidden={!active}
      data-tab={tabId}
      className={active ? 'h-full w-full' : 'hidden'}
    >
      <div
        onScroll={(e) => {
          const top = e.currentTarget.scrollTop;
          setIsScrolled(top > 26);
        }}
        className="ios-scroll h-full w-full"
        style={{
          paddingBottom: 'calc(var(--dock-clearance) + var(--safe-bottom) + 18px)',
        }}
      >
        <div className="mx-auto max-w-lg">
          <NavHeader
            title={title}
            subtitle={subtitle}
            isScrolled={isScrolled}
            showAvatar={showAvatar}
          />
          <main className="px-4 pt-1">{children}</main>
        </div>
      </div>
    </section>
  );
}

function AppShell() {
  const { addQuickExpense, showToast, toast } = useAppStore();
  const [activeTab, setActiveTab] = useState<TabId>('dashboard');
  const [moreSubPage, setMoreSubPage] = useState<MoreSubPage>('hub');
  const [quickExpenseOpen, setQuickExpenseOpen] = useState(false);

  const todayLabel = formatArabicToday();

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    void StatusBar.setStyle({ style: Style.Dark }).catch(() => {});
  }, []);

  // Listen to umuri:// deep links (Apple Shortcuts)
  useEffect(() => {
    return registerDeepLinkListener({
      onExpense: ({ amount, category, note }) => {
        void haptics.success();
        addQuickExpense(amount, category, note, 'shortcut');
        setActiveTab('finance');
        showToast(`تم تسجيل مصروف عبر الاختصار: ${amount} (${category})`, 'positive');
      },
      onNavigate: (tab) => {
        setActiveTab(tab);
      },
    });
  }, [addQuickExpense, showToast]);

  const openMoreSub = (sub: Exclude<MoreSubPage, 'hub'>) => {
    setMoreSubPage(sub);
    setActiveTab('more');
  };

  const tabMeta = (id: TabId) => TABS.find((t) => t.id === id) ?? TABS[0];

  return (
    <div className="relative h-full w-full bg-lux-bg text-white">
      {/* Keep-Alive 0ms Tabs (UITabBarController behavior) */}
      <TabKeepAlivePane
        tabId="dashboard"
        active={activeTab === 'dashboard'}
        title="أموري"
        subtitle={todayLabel}
        showAvatar
      >
        <DashboardModule
          onNavigateTab={setActiveTab}
          onOpenQuickExpense={() => setQuickExpenseOpen(true)}
          onOpenMoreSub={openMoreSub}
        />
      </TabKeepAlivePane>

      <TabKeepAlivePane
        tabId="trading"
        active={activeTab === 'trading'}
        title={tabMeta('trading').title}
        subtitle={tabMeta('trading').subtitle}
      >
        <TradingModule
          isActive={activeTab === 'trading'}
          onOpenSettings={() => openMoreSub('settings')}
        />
      </TabKeepAlivePane>

      <TabKeepAlivePane
        tabId="prep"
        active={activeTab === 'prep'}
        title={tabMeta('prep').title}
        subtitle={tabMeta('prep').subtitle}
      >
        <PrepModule />
      </TabKeepAlivePane>

      <TabKeepAlivePane
        tabId="finance"
        active={activeTab === 'finance'}
        title={tabMeta('finance').title}
        subtitle={tabMeta('finance').subtitle}
      >
        <FinanceModule onOpenQuickExpense={() => setQuickExpenseOpen(true)} />
      </TabKeepAlivePane>

      <TabKeepAlivePane
        tabId="more"
        active={activeTab === 'more'}
        title={tabMeta('more').title}
        subtitle={tabMeta('more').subtitle}
      >
        <MoreModule subPage={moreSubPage} onChangeSubPage={setMoreSubPage} />
      </TabKeepAlivePane>

      <BottomTabBar
        activeTab={activeTab}
        onSelect={(tab) => {
          if (tab === 'more' && activeTab === 'more') {
            setMoreSubPage('hub');
          }
          setActiveTab(tab);
        }}
      />

      <QuickExpenseSheet
        open={quickExpenseOpen}
        onClose={() => setQuickExpenseOpen(false)}
      />

      <Toast message={toast.message} tone={toast.tone} />
    </div>
  );
}

export function App() {
  return (
    <AppStoreProvider>
      <AppShell />
    </AppStoreProvider>
  );
}
