import {
  LayoutDashboard, Boxes, Package, Truck, UserCheck, Wrench, Hammer, Cog,
  Video, BarChart3, History, Users, Bell, Settings, type LucideIcon,
} from 'lucide-react';

export interface NavItem {
  path: string;
  label: string;
  icon: LucideIcon;
  badge?: boolean;
}
export interface NavGroup {
  group: string;
  items: NavItem[];
}

export const NAV: NavGroup[] = [
  {
    group: 'Overview',
    items: [{ path: '/', label: 'Dashboard', icon: LayoutDashboard }],
  },
  {
    group: 'Assets',
    items: [
      { path: '/assets', label: 'IT Assets', icon: Boxes },
      { path: '/inventory', label: 'Inventory', icon: Package },
      { path: '/suppliers', label: 'Suppliers', icon: Truck },
    ],
  },
  {
    group: 'Operations',
    items: [
      { path: '/issues', label: 'Device Issues', icon: UserCheck },
      { path: '/maintenance', label: 'Maintenance', icon: Wrench },
      { path: '/repairs', label: 'Repairs', icon: Hammer },
      { path: '/parts', label: 'Parts', icon: Cog },
      { path: '/cctv', label: 'CCTV', icon: Video },
    ],
  },
  {
    group: 'Insights',
    items: [
      { path: '/reports', label: 'Reports', icon: BarChart3 },
      { path: '/history', label: 'History & Audit', icon: History },
    ],
  },
  {
    group: 'Administration',
    items: [
      { path: '/users', label: 'Users & Roles', icon: Users },
      { path: '/notifications', label: 'Notifications', icon: Bell, badge: true },
      { path: '/settings', label: 'Settings', icon: Settings },
    ],
  },
];

export const PAGE_META: Record<string, [string, string]> = {
  '/': ['Dashboard', 'Overview'],
  '/assets': ['IT Assets', 'Assets'],
  '/inventory': ['Inventory', 'Assets'],
  '/suppliers': ['Suppliers', 'Assets'],
  '/issues': ['Device Issues', 'Operations'],
  '/maintenance': ['Maintenance', 'Operations'],
  '/repairs': ['Repairs', 'Operations'],
  '/parts': ['Parts', 'Operations'],
  '/cctv': ['CCTV', 'Operations'],
  '/reports': ['Reports', 'Insights'],
  '/history': ['History & Audit', 'Insights'],
  '/users': ['Users & Roles', 'Administration'],
  '/notifications': ['Notifications', 'Administration'],
  '/settings': ['Settings', 'Administration'],
};
