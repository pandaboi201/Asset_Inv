import { useState } from 'react';
import { Sheet, Activity, History as HistoryIcon, Clock, Layers } from 'lucide-react';
import { useStore } from '@/lib/store';
import { PageHeader } from '@/components/ui/PageHeader';
import { StatCard } from '@/components/ui/StatCard';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader, CardBody } from '@/components/ui/Card';
import { DataTable, type Column } from '@/components/ui/DataTable';
import { Badge } from '@/components/ui/Badge';
import { Avatar } from '@/components/ui/Avatar';
import { Tabs } from './Inventory';
import type { AuditEntry } from '@/types';
import { dateTime, timeAgo } from '@/lib/format';
import { exportExcel } from '@/lib/export';
import { toast } from '@/components/ui/toast';

const AUDIT_TONE: Record<string, 'green' | 'blue' | 'red' | 'gray' | 'purple' | 'amber'> = {
  CREATE: 'green', UPDATE: 'blue', DELETE: 'red', LOGIN: 'gray', EXPORT: 'purple', ASSIGN: 'amber',
  ISSUED: 'blue', RETURNED: 'green', COMPLETED: 'green', RESTOCKED: 'green', ADDED: 'green', SCHEDULED: 'blue', USED: 'amber',
};

export function HistoryPage() {
  const db = useStore((s) => s.db);
  const [tab, setTab] = useState<'activity' | 'audit'>('activity');
  const acts = db.activities;
  const audit = db.audit;

  const columns: Column<AuditEntry>[] = [
    { key: 'time', label: 'Timestamp', sortable: true, sortValue: (a) => +new Date(a.time), render: (a) => <span className="text-sm">{dateTime(a.time)}</span> },
    { key: 'action', label: 'Action', render: (a) => <Badge tone={AUDIT_TONE[a.action] ?? 'gray'} dot={false}>{a.action}</Badge> },
    { key: 'module', label: 'Module', sortable: true, render: (a) => <span className="chip">{a.module}</span> },
    { key: 'user', label: 'User', sortable: true, render: (a) => (<div className="flex items-center gap-2.5"><Avatar name={a.user} size={26} /><span>{a.user}</span></div>) },
    { key: 'detail', label: 'Detail', render: (a) => <span className="text-sm text-soft">{a.detail || '—'}</span> },
    { key: 'ip', label: 'IP Address', render: (a) => <span className="font-mono text-xs">{a.ip}</span> },
  ];

  return (
    <div className="p-6 lg:p-8 max-w-[1560px] mx-auto pb-16">
      <PageHeader
        title="History & Audit"
        subtitle="Complete historical records and audit trail of all system changes."
        actions={<Button variant="ghost" onClick={() => { exportExcel('audit-log', audit.map((a) => ({ ID: a.id, Action: a.action, Module: a.module, User: a.user, Detail: a.detail, IP: a.ip, Time: dateTime(a.time) }))); toast('Exported to Excel', 'success'); }}><Sheet size={16} /> Export Audit</Button>}
      />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-5">
        <StatCard label="Total Events" value={acts.length + audit.length} icon={Activity} color="#6366f1" index={0} />
        <StatCard label="Audit Entries" value={audit.length} icon={HistoryIcon} color="#a855f7" index={1} />
        <StatCard label="Today" value={audit.filter((a) => new Date(a.time).toDateString() === new Date().toDateString()).length} icon={Clock} color="#06b6d4" index={2} />
        <StatCard label="Modules Tracked" value={9} icon={Layers} color="#10b981" index={3} />
      </div>

      <Tabs tab={tab} onChange={(t) => setTab(t as 'activity' | 'audit')} tabs={[['activity', 'Activity Feed'], ['audit', 'Audit Log']]} />

      {tab === 'activity' ? (
        <Card>
          <CardHeader title="Activity Timeline" subtitle={`${acts.length} events`} />
          <CardBody>
            <div className="relative pl-6 before:absolute before:left-[7px] before:top-1.5 before:bottom-1.5 before:w-0.5 before:bg-border">
              {acts.map((a) => (
                <div key={a.id} className="relative pb-4 last:pb-0">
                  <span className="absolute -left-[23px] top-1 w-3 h-3 rounded-full bg-primary ring-2 ring-surface shadow-[0_0_0_3px_rgb(99_102_241/0.2)]" />
                  <div className="flex items-center gap-2 flex-wrap"><b className="text-sm">{a.text}</b>{a.entity && <span className="font-mono text-xs text-muted">{a.entity}</span>}</div>
                  <p className="text-sm text-soft">by {a.user} · <span className="chip">{a.module}</span></p>
                  <time className="text-xs text-muted">{dateTime(a.time)} · {timeAgo(a.time)}</time>
                </div>
              ))}
            </div>
          </CardBody>
        </Card>
      ) : (
        <DataTable
          data={audit}
          columns={columns}
          searchable={['action', 'module', 'user', 'detail', 'ip']}
          filters={[{ name: 'action', label: 'Action', get: (a) => a.action }, { name: 'module', label: 'Module', get: (a) => a.module }]}
          pageSize={12}
        />
      )}
    </div>
  );
}
