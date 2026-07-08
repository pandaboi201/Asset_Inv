import { useMemo, useRef, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Search, Sun, Moon, Bell, LogOut, Menu, PanelLeft, ChevronRight, Boxes, Users, Hammer, Package, type LucideIcon } from 'lucide-react';
import { useStore, useUnreadCount } from '@/lib/store';
import { PAGE_META } from '@/lib/nav';
import { Avatar } from '@/components/ui/Avatar';
import { useClickOutside } from '@/hooks/useClickOutside';
import { timeAgo } from '@/lib/format';
import { toast } from '@/components/ui/toast';
import { cn } from '@/lib/utils';

const NOTIF_TONE: Record<string, string> = {
  error: 'bg-danger/15 text-danger',
  warning: 'bg-warning/15 text-warning',
  info: 'bg-info/15 text-info',
  success: 'bg-success/15 text-success',
};

export function Topbar({ onToggleSidebar, onToggleMobile }: { onToggleSidebar: () => void; onToggleMobile: () => void }) {
  const navigate = useNavigate();
  const location = useLocation();
  const theme = useStore((s) => s.theme);
  const toggleTheme = useStore((s) => s.toggleTheme);
  const logout = useStore((s) => s.logout);
  const db = useStore((s) => s.db);
  const markAllRead = useStore((s) => s.markAllRead);
  const unread = useUnreadCount();

  const [q, setQ] = useState('');
  const [notifOpen, setNotifOpen] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);
  useClickOutside(searchRef, () => setQ(''));
  useClickOutside(notifRef, () => setNotifOpen(false));

  const meta = PAGE_META[location.pathname] ?? PAGE_META['/' + location.pathname.split('/')[1]] ?? ['', ''];

  const results = useMemo(() => {
    if (!q) return [];
    const query = q.toLowerCase();
    const out: { type: string; label: string; sub: string; path: string; icon: LucideIcon }[] = [];
    db.assets.forEach((a) => {
      if (`${a.name}${a.id}${a.serial}${a.assignedTo ?? ''}`.toLowerCase().includes(query))
        out.push({ type: 'Asset', label: a.name, sub: `${a.id} · ${a.status}`, path: `/assets/${a.id}`, icon: Boxes });
    });
    db.users.forEach((u) => {
      if (`${u.name}${u.email}${u.role}`.toLowerCase().includes(query)) out.push({ type: 'User', label: u.name, sub: `${u.role} · ${u.dept}`, path: '/users', icon: Users });
    });
    db.repairs.forEach((r) => {
      if (`${r.id}${r.asset}${r.issue}`.toLowerCase().includes(query)) out.push({ type: 'Repair', label: r.issue, sub: `${r.id} · ${r.status}`, path: '/repairs', icon: Hammer });
    });
    db.inventory.forEach((i) => {
      if (i.name.toLowerCase().includes(query)) out.push({ type: 'Inventory', label: i.name, sub: `${i.qty} ${i.unit} in stock`, path: '/inventory', icon: Package });
    });
    return out.slice(0, 8);
  }, [q, db]);

  return (
    <header className="h-[66px] shrink-0 flex items-center gap-3.5 px-5 glass border-b border-white/5 relative z-30">
      <button onClick={onToggleMobile} className="md:hidden h-10 w-10 grid place-items-center rounded-lg text-soft hover:bg-surface3 transition" aria-label="Menu">
        <Menu size={20} />
      </button>
      <button onClick={onToggleSidebar} className="hidden md:grid h-10 w-10 place-items-center rounded-lg text-soft hover:bg-surface3 transition" aria-label="Collapse">
        <PanelLeft size={20} />
      </button>

      {/* Search */}
      <div ref={searchRef} className="relative flex-1 max-w-[460px]">
        <Search size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search assets, people, tickets…"
          className="w-full h-[42px] rounded-full border border-border bg-surface2 pl-10 pr-4 text-sm transition focus:border-primary focus:bg-surface focus:ring-4 focus:ring-primary/15 focus:outline-none"
        />
        <AnimatePresence>
          {q && (
            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 6 }}
              className="absolute top-[52px] left-0 right-0 card-base shadow-pop overflow-hidden"
            >
              {results.length ? (
                results.map((r, i) => (
                  <button
                    key={i}
                    onClick={() => {
                      navigate(r.path);
                      setQ('');
                    }}
                    className="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-surface3 transition text-left"
                  >
                    <span className="w-8 h-8 rounded-lg bg-primary/10 text-primary grid place-items-center shrink-0">
                      <r.icon size={16} />
                    </span>
                    <span className="flex-1 min-w-0">
                      <b className="text-sm block truncate">{r.label}</b>
                      <span className="text-xs text-muted">{r.sub}</span>
                    </span>
                    <span className="chip">{r.type}</span>
                  </button>
                ))
              ) : (
                <div className="text-center py-6 text-muted text-sm">No results for “{q}”</div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div className="flex-1" />

      <div className="hidden sm:flex items-center gap-2 text-sm text-muted mr-1">
        <span>{meta[1]}</span>
        <ChevronRight size={14} className="opacity-50" />
        <b className="text-content font-semibold">{meta[0]}</b>
      </div>

      <button onClick={toggleTheme} className="h-10 w-10 grid place-items-center rounded-lg text-soft hover:bg-surface3 transition" aria-label="Toggle theme">
        {theme === 'dark' ? <Sun size={20} /> : <Moon size={20} />}
      </button>

      {/* Notifications */}
      <div ref={notifRef} className="relative">
        <button onClick={() => setNotifOpen((o) => !o)} className="relative h-10 w-10 grid place-items-center rounded-lg text-soft hover:bg-surface3 transition" aria-label="Notifications">
          <Bell size={20} />
          {unread > 0 && <span className="absolute top-2 right-2.5 w-2 h-2 rounded-full bg-danger ring-2 ring-surface" />}
        </button>
        <AnimatePresence>
          {notifOpen && (
            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 6 }}
              className="absolute top-12 right-0 w-[360px] max-h-[70vh] card-base shadow-pop overflow-hidden flex flex-col"
            >
              <div className="flex items-center justify-between px-4 py-3 border-b border-border">
                <h3 className="font-bold">Notifications</h3>
                <button onClick={() => { markAllRead(); toast('All marked as read', 'success'); }} className="text-xs font-semibold text-primary hover:underline">
                  Mark all read
                </button>
              </div>
              <div className="overflow-y-auto">
                {db.notifications.length ? (
                  db.notifications.slice(0, 8).map((n) => (
                    <div key={n.id} className={cn('flex items-start gap-3 px-4 py-3 border-b border-border last:border-0', n.read && 'opacity-60')}>
                      <span className={cn('w-9 h-9 rounded-lg grid place-items-center shrink-0', NOTIF_TONE[n.type])}>
                        <Bell size={16} />
                      </span>
                      <div className="flex-1 min-w-0">
                        <b className="text-sm block">{n.title}</b>
                        <span className="text-xs text-muted">{n.text}</span>
                      </div>
                      <span className="text-xs text-muted whitespace-nowrap">{timeAgo(n.time)}</span>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-8 text-muted text-sm">No notifications</div>
                )}
              </div>
              <button onClick={() => { navigate('/notifications'); setNotifOpen(false); }} className="text-sm font-semibold text-center py-3 border-t border-border hover:bg-surface3 transition">
                View all notifications
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <button
        onClick={() => { logout(); navigate('/'); }}
        className="h-10 w-10 grid place-items-center rounded-lg text-soft hover:bg-surface3 transition"
        aria-label="Log out"
      >
        <LogOut size={20} />
      </button>
    </header>
  );
}
