import type { LucideIcon } from 'lucide-react';
import {
  LayoutGrid,
  TrendingUp,
  Clock,
  Wallet,
  MoreHorizontal,
} from 'lucide-react';

export type TabId = 'dashboard' | 'trading' | 'prep' | 'finance' | 'more';

export interface TabDefinition {
  id: TabId;
  label: string;
  title: string;
  subtitle: string;
  icon: LucideIcon;
}

export const TABS: TabDefinition[] = [
  {
    id: 'dashboard',
    label: 'اليوم',
    title: 'أموري',
    subtitle: 'لوحة اليوم التنفيذية',
    icon: LayoutGrid,
  },
  {
    id: 'trading',
    label: 'التداول',
    title: 'مراقبة التداول',
    subtitle: 'عرض حي للقراءة فقط',
    icon: TrendingUp,
  },
  {
    id: 'prep',
    label: 'التحضير',
    title: 'التحضير والجدولة',
    subtitle: 'المواعيد، النوم، وروتين الويكند',
    icon: Clock,
  },
  {
    id: 'finance',
    label: 'المالية',
    title: 'قيادتي المالية',
    subtitle: 'المصاريف، الميزانية، والاستثمار',
    icon: Wallet,
  },
  {
    id: 'more',
    label: 'المزيد',
    title: 'المزيد',
    subtitle: 'الديوان، المشاهدات، والإعدادات',
    icon: MoreHorizontal,
  },
];
