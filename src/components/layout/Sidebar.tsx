import { NavLink } from 'react-router-dom';
import { Layers } from 'lucide-react';
import { NAV } from '@/lib/nav';
import { useStore, useSession, useUnreadCount } from '@/lib/store';
import { Avatar } from '@/components/ui/Avatar';
import { cn } from '@/lib/utils';

export function Sidebar({ collapsed, onNavigate }: { collapsed: boolean; onNavigate?: () => void }) {
  const session = useSession();
  const unread = useUnreadCount();

  return (
    <aside className="relative z-40 flex flex-col h-full glass border-r border-white/5 overflow-hidden">
      {/* Brand */}
      <div className="h-[66px] flex items-center gap-3 px-[18px] shrink-0">
        <div className="w-[38px] h-[38px] rounded-[11px] bg-gradient-to-br from-primary to-primary-700 grid place-items-center shrink-0 shadow-[0_6px_16px_-4px_rgb(99_102_241/0.5)]">
          <Layers size={20} className="text-white" />
        </div>
        {!collapsed && (
          <div className="whitespace-nowrap">
            <div className="font-extrabold text-[1.12rem] tracking-tight leading-none">AssetIQ</div>
            <div className="text-[0.62rem] font-medium tracking-[0.14em] uppercase text-muted mt-0.5">IT Asset Suite</div>
          </div>
        )}
      </div>

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto no-scrollbar px-3 pb-5 pt-2.5">
        {NAV.map((g) => (
          <div key={g.group}>
            {!collapsed && <div className="text-[0.66rem] font-bold tracking-[0.12em] uppercase text-muted px-3 pt-4 pb-2">{g.group}</div>}
            {collapsed && <div className="h-3" />}
            {g.items.map((it) => (
              <NavLink
                key={it.path}
                to={it.path}
                end={it.path === '/'}
                onClick={onNavigate}
                className={({ isActive }) =>
                  cn(
                    'relative flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors mb-0.5',
                    collapsed && 'justify-center',
                    isActive ? 'text-primary bg-primary/10 font-semibold' : 'text-soft hover:bg-surface3 hover:text-content',
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    {isActive && <span className="absolute -left-3 top-1/2 -translate-y-1/2 w-1 h-5 rounded-r bg-primary" />}
                    <it.icon size={19} className="shrink-0" />
                    {!collapsed && <span className="flex-1 whitespace-nowrap">{it.label}</span>}
                    {!collapsed && it.badge && unread > 0 && (
                      <span className="text-[0.68rem] font-bold bg-danger text-white rounded-full px-1.5 leading-5">{unread}</span>
                    )}
                  </>
                )}
              </NavLink>
            ))}
          </div>
        ))}
      </nav>

      {/* User */}
      <div className="p-3 border-t border-border shrink-0">
        <div className={cn('flex items-center gap-2.5 p-2 rounded-lg', !collapsed && 'hover:bg-surface3')}>
          <Avatar name={session?.name ?? 'Guest'} size={34} />
          {!collapsed && (
            <div className="leading-tight overflow-hidden">
              <b className="text-sm block truncate">{session?.name ?? 'Guest'}</b>
              <span className="text-xs text-muted">{session?.role ?? 'Viewer'}</span>
            </div>
          )}
        </div>
      </div>
    </aside>
  );
}
