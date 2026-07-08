import { useState } from 'react';
import { Check, Trash2, Bell, AlertTriangle, Package, Clock, X } from 'lucide-react';
import { useStore } from '@/lib/store';
import type { NotificationType } from '@/types';
import { PageHeader } from '@/components/ui/PageHeader';
import { StatCard } from '@/components/ui/StatCard';
import { Button } from '@/components/ui/Button';
import { Card, CardBody } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { toast } from '@/components/ui/toast';
import { timeAgo } from '@/lib/format';
import { cn } from '@/lib/utils';

const TONE: Record<NotificationType, string> = {
  error: 'bg-danger/15 text-danger',
  warning: 'bg-warning/15 text-warning',
  info: 'bg-info/15 text-info',
  success: 'bg-success/15 text-success',
};
type FilterKey = 'all' | 'unread' | 'error' | 'warning' | 'info';

export function Notifications() {
  const db = useStore((s) => s.db);
  const update = useStore((s) => s.update);
  const dismiss = useStore((s) => s.dismissNotification);
  const markAllRead = useStore((s) => s.markAllRead);
  const clear = useStore((s) => s.clearNotifications);
  const [filter, setFilter] = useState<FilterKey>('all');

  const notifs = db.notifications;
  const unread = notifs.filter((n) => !n.read).length;

  let items = notifs;
  if (filter === 'unread') items = notifs.filter((n) => !n.read);
  else if (filter !== 'all') items = notifs.filter((n) => n.type === filter);

  const filters: [FilterKey, string][] = [['all', 'All'], ['unread', 'Unread'], ['error', 'Alerts'], ['warning', 'Warnings'], ['info', 'Info']];

  return (
    <div className="p-6 lg:p-8 max-w-[1560px] mx-auto pb-16">
      <PageHeader
        title="Notifications"
        subtitle="System alerts, reminders, and updates across all modules."
        actions={
          <>
            <Button variant="ghost" onClick={() => { markAllRead(); toast('All marked as read', 'success'); }}><Check size={16} /> Mark all read</Button>
            <Button variant="ghost" onClick={() => { clear(); toast('Notifications cleared', 'info'); }}><Trash2 size={16} /> Clear all</Button>
          </>
        }
      />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-5">
        <StatCard label="Total" value={notifs.length} icon={Bell} color="#6366f1" index={0} />
        <StatCard label="Unread" value={unread} icon={AlertTriangle} color="#ef4444" index={1} />
        <StatCard label="Alerts" value={notifs.filter((n) => n.type === 'error').length} icon={Package} color="#f59e0b" index={2} />
        <StatCard label="Reminders" value={notifs.filter((n) => n.type === 'info' || n.type === 'warning').length} icon={Clock} color="#06b6d4" index={3} />
      </div>

      <div className="inline-flex bg-surface2 border border-border rounded-lg p-0.5 gap-0.5 mb-4 flex-wrap">
        {filters.map(([key, label]) => (
          <button key={key} onClick={() => setFilter(key)} className={cn('px-3 py-1.5 rounded-md text-sm font-semibold transition', filter === key ? 'bg-surface text-content shadow-soft' : 'text-soft')}>{label}</button>
        ))}
      </div>

      <Card>
        <CardBody className="py-1">
          {items.length ? items.map((n) => (
            <div key={n.id} className={cn('flex items-center gap-3 py-3 border-b border-border last:border-0', n.read && 'opacity-60')}>
              <span className={cn('w-9 h-9 rounded-lg grid place-items-center shrink-0', TONE[n.type])}><Bell size={18} /></span>
              <div className="flex-1 min-w-0">
                <b className="text-sm flex items-center gap-2">{n.title}{!n.read && <Badge tone="blue" dot={false}>New</Badge>}</b>
                <span className="text-sm text-muted">{n.text}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs text-muted whitespace-nowrap">{timeAgo(n.time)}</span>
                {!n.read && <button onClick={() => update('notifications', n.id, { read: true })} className="w-7 h-7 rounded-lg grid place-items-center text-muted hover:bg-surface3 hover:text-content transition" title="Mark read"><Check size={15} /></button>}
                <button onClick={() => { dismiss(n.id); toast('Notification dismissed', 'info'); }} className="w-7 h-7 rounded-lg grid place-items-center text-muted hover:bg-danger/10 hover:text-danger transition" title="Dismiss"><X size={15} /></button>
              </div>
            </div>
          )) : (
            <div className="text-center py-14 text-muted"><Bell size={48} className="mx-auto mb-3 opacity-50" /><h4 className="text-content text-base font-semibold">No notifications</h4><p className="text-sm">You're all caught up!</p></div>
          )}
        </CardBody>
      </Card>
    </div>
  );
}
