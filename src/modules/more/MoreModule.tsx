import { ArrowRight, Feather, Film, Settings } from 'lucide-react';
import { Card } from '../../design-system/components/Card';
import { Badge } from '../../design-system/components/Badge';
import { useAppStore } from '../../core/storeContext';
import { WritingModule } from '../writing/WritingModule';
import { WatchlistModule } from '../watchlist/WatchlistModule';
import { SettingsModule } from '../settings/SettingsModule';
import { haptics } from '../../core/haptics';

export type MoreSubPage = 'hub' | 'writing' | 'watchlist' | 'settings';

interface MoreModuleProps {
  subPage: MoreSubPage;
  onChangeSubPage: (sub: MoreSubPage) => void;
}

const SUB_TITLES: Record<Exclude<MoreSubPage, 'hub'>, string> = {
  writing: 'مساحة الكتابة والديوان',
  watchlist: 'سجل المشاهدات والألعاب',
  settings: 'الإعدادات والنسخ الاحتياطي',
};

export function MoreModule({ subPage, onChangeSubPage }: MoreModuleProps) {
  const { writing, watchlist, settings } = useAppStore();

  if (subPage !== 'hub') {
    return (
      <div className="space-y-4">
        <button
          type="button"
          onClick={() => {
            void haptics.selection();
            onChangeSubPage('hub');
          }}
          className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.08] bg-lux-surface px-3 py-1.5 text-[12px] font-medium text-lux-gold active:scale-95"
        >
          <ArrowRight size={14} strokeWidth={1.8} />
          <span>العودة إلى المزيد</span>
          <span className="text-white/30">·</span>
          <span className="text-white/80">{SUB_TITLES[subPage]}</span>
        </button>

        {subPage === 'writing' && <WritingModule />}
        {subPage === 'watchlist' && <WatchlistModule />}
        {subPage === 'settings' && <SettingsModule />}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <Card
        onClick={() => {
          void haptics.selection();
          onChangeSubPage('writing');
        }}
        className="flex items-center justify-between p-4"
      >
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-lux-elevated text-lux-gold">
            <Feather size={20} strokeWidth={1.6} />
          </div>
          <div>
            <h3 className="text-[15px] font-semibold text-white">مساحة الكتابة والديوان</h3>
            <p className="mt-0.5 text-[12px] text-white/50">الخواطر والأبيات الشعرية بهدوء</p>
          </div>
        </div>
        <Badge variant="neutral">
          <span className="tabular">{writing.entries.length}</span>
        </Badge>
      </Card>

      <Card
        onClick={() => {
          void haptics.selection();
          onChangeSubPage('watchlist');
        }}
        className="flex items-center justify-between p-4"
      >
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-lux-elevated text-lux-gold">
            <Film size={20} strokeWidth={1.6} />
          </div>
          <div>
            <h3 className="text-[15px] font-semibold text-white">سجل المشاهدات والألعاب</h3>
            <p className="mt-0.5 text-[12px] text-white/50">مسلسلات، أفلام، وألعاب مع تقييمك</p>
          </div>
        </div>
        <Badge variant="neutral">
          <span className="tabular">{watchlist.entries.length}</span>
        </Badge>
      </Card>

      <Card
        onClick={() => {
          void haptics.selection();
          onChangeSubPage('settings');
        }}
        className="flex items-center justify-between p-4"
      >
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-lux-elevated text-lux-gold">
            <Settings size={20} strokeWidth={1.6} />
          </div>
          <div>
            <h3 className="text-[15px] font-semibold text-white">الإعدادات والاتصال</h3>
            <p className="mt-0.5 text-[12px] text-white/50">سيرفر التداول، النسخ الاحتياطي، واختصارات umuri://</p>
          </div>
        </div>
        <Badge variant={settings.tradingApiBaseUrl.trim() ? 'olive' : 'neutral'}>
          {settings.tradingApiBaseUrl.trim() ? 'مربوط' : 'إعداد'}
        </Badge>
      </Card>
    </div>
  );
}
