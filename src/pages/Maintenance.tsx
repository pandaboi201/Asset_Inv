import { useState } from 'react';
import { Plus, Sheet, CalendarClock, Clock, CheckCircle2, DollarSign, Pencil, Trash2, ChevronLeft, ChevronRight } from 'lucide-react';
import { useStore } from '@/lib/store';
import type { Maintenance as MaintenanceT } from '@/types';
import { PageHeader } from '@/components/ui/PageHeader';
import { StatCard } from '@/components/ui/StatCard';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader, CardBody } from '@/components/ui/Card';
import { DataTable, RowAction, type Column } from '@/components/ui/DataTable';
import { StatusBadge, Badge } from '@/components/ui/Badge';
import { FormModal } from '@/components/ui/FormModal';
import type { FieldConfig } from '@/components/ui/Field';
import { confirm } from '@/components/ui/confirm';
import { toast } from '@/components/ui/toast';
import { Tabs } from './Inventory';
import { money, date, isoDate } from '@/lib/format';
import { exportExcel } from '@/lib/export';
import { cn } from '@/lib/utils';

const TYPES = ['Preventive', 'Corrective'];
const STATUSES = ['Scheduled', 'In Progress', 'Completed', 'Overdue'];
type Tab = 'list' | 'calendar';

export function Maintenance() {
  const db = useStore((s) => s.db);
  const insert = useStore((s) => s.insert);
  const update = useStore((s) => s.update);
  const remove = useStore((s) => s.remove);
  const logActivity = useStore((s) => s.logActivity);

  const [tab, setTab] = useState<Tab>('list');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<MaintenanceT | null>(null);
  const [completeItem, setCompleteItem] = useState<MaintenanceT | null>(null);

  const m = db.maintenance;
  const techs = db.users.filter((u) => u.role === 'Technician' || u.role === 'IT Manager');

  const columns: Column<MaintenanceT>[] = [
    { key: 'id', label: 'ID', sortable: true, render: (x) => <span className="font-mono text-xs">{x.id}</span> },
    { key: 'asset', label: 'Asset', sortable: true, render: (x) => (<div><div className="font-semibold">{x.asset}</div><div className="text-xs text-muted">{x.assetId}</div></div>) },
    { key: 'type', label: 'Type', sortable: true, render: (x) => <Badge tone={x.type === 'Preventive' ? 'blue' : 'purple'} dot={false}>{x.type}</Badge> },
    { key: 'technician', label: 'Technician', render: (x) => x.technician },
    { key: 'scheduled', label: 'Scheduled', sortable: true, sortValue: (x) => +new Date(x.scheduled), render: (x) => date(x.scheduled) },
    { key: 'cost', label: 'Cost', sortable: true, align: 'right', sortValue: (x) => x.cost, render: (x) => (x.cost ? money(x.cost) : '—') },
    { key: 'status', label: 'Status', render: (x) => <StatusBadge status={x.status} /> },
  ];

  const fields: FieldConfig[] = [
    { name: 'assetId', label: 'Asset', type: 'select', options: db.assets.map((a) => ({ value: a.id, label: `${a.name} (${a.id})` })), required: true },
    { name: 'type', label: 'Type', type: 'select', options: TYPES },
    { name: 'technician', label: 'Technician', type: 'select', options: techs.map((t) => t.name) },
    { name: 'scheduled', label: 'Scheduled Date', type: 'date', required: true },
    { name: 'status', label: 'Status', type: 'select', options: STATUSES },
    { name: 'cost', label: 'Estimated Cost ($)', type: 'number', min: 0 },
    { name: 'notes', label: 'Notes', type: 'textarea', colSpan: true },
  ];

  return (
    <div className="p-6 lg:p-8 max-w-[1560px] mx-auto pb-16">
      <PageHeader
        title="Maintenance"
        subtitle="Schedule preventive and corrective maintenance with technician assignment."
        actions={
          <>
            <Button variant="ghost" onClick={() => { exportExcel('maintenance', m.map((x) => ({ ID: x.id, Asset: x.asset, Type: x.type, Technician: x.technician, Scheduled: date(x.scheduled), Status: x.status, Cost: x.cost, Notes: x.notes }))); toast('Exported to Excel', 'success'); }}><Sheet size={16} /> Export</Button>
            <Button onClick={() => { setEditing(null); setFormOpen(true); }}><Plus size={16} /> Schedule</Button>
          </>
        }
      />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-5">
        <StatCard label="Scheduled" value={m.filter((x) => x.status === 'Scheduled').length} icon={CalendarClock} color="#3b82f6" index={0} />
        <StatCard label="Overdue" value={m.filter((x) => x.status === 'Overdue').length} icon={Clock} color="#ef4444" index={1} />
        <StatCard label="Completed" value={m.filter((x) => x.status === 'Completed').length} icon={CheckCircle2} color="#10b981" index={2} />
        <StatCard label="Total Cost" value={money(m.reduce((a, x) => a + x.cost, 0))} icon={DollarSign} color="#a855f7" index={3} />
      </div>

      <Tabs tab={tab} onChange={(t) => setTab(t as Tab)} tabs={[['list', 'List'], ['calendar', 'Calendar']]} />

      {tab === 'list' ? (
        <DataTable
          data={m}
          columns={columns}
          searchable={['id', 'asset', 'assetId', 'technician', 'notes']}
          filters={[{ name: 'type', label: 'Type', get: (x) => x.type, options: TYPES }, { name: 'status', label: 'Status', get: (x) => x.status, options: STATUSES }]}
          rowActions={(x) => (
            <>
              {x.status !== 'Completed' && <RowAction title="Complete" onClick={() => setCompleteItem(x)}><CheckCircle2 size={16} /></RowAction>}
              <RowAction title="Edit" onClick={() => { setEditing(x); setFormOpen(true); }}><Pencil size={16} /></RowAction>
              <RowAction title="Delete" danger onClick={() => confirm({ title: 'Delete record?', message: `Maintenance ${x.id} will be removed.`, onConfirm: () => { remove('maintenance', x.id); toast('Deleted', 'success'); } })}><Trash2 size={16} /></RowAction>
            </>
          )}
        />
      ) : (
        <CalendarView items={m} />
      )}

      {formOpen && (
        <FormModal
          open={formOpen}
          onClose={() => setFormOpen(false)}
          title={editing ? 'Edit Maintenance' : 'Schedule Maintenance'}
          subtitle={editing ? editing.id : 'Plan a maintenance task'}
          fields={fields}
          initial={editing ? { ...editing, scheduled: editing.scheduled?.slice(0, 10) } : { type: 'Preventive', status: 'Scheduled', scheduled: isoDate() }}
          submitText={editing ? 'Save' : 'Schedule'}
          onSubmit={(v) => {
            const a = db.assets.find((x) => x.id === v.assetId);
            const payload = { ...v, asset: a?.name ?? v.assetId, cost: Number(v.cost) || 0 };
            if (editing) { update('maintenance', editing.id, payload); toast('Maintenance updated', 'success'); }
            else { insert('maintenance', { ...(payload as object), completedOn: null } as Omit<MaintenanceT, 'id'>, { prefix: 'MNT-', padLen: 4 }); logActivity('maintenance', 'scheduled', `Scheduled ${v.type} maintenance for ${payload.asset}`, v.assetId as string); toast('Maintenance scheduled', 'success'); }
            setFormOpen(false);
          }}
        />
      )}

      {completeItem && (
        <FormModal
          open={!!completeItem}
          onClose={() => setCompleteItem(null)}
          title="Complete Maintenance"
          subtitle={completeItem.asset}
          size="md"
          fields={[{ name: 'cost', label: 'Actual Cost ($)', type: 'number', min: 0 }, { name: 'notes', label: 'Service Report', type: 'textarea', colSpan: true, placeholder: 'Work performed…' }]}
          initial={{ cost: completeItem.cost, notes: completeItem.notes }}
          submitText="Mark Completed"
          onSubmit={(v) => { update('maintenance', completeItem.id, { status: 'Completed', completedOn: new Date().toISOString(), cost: Number(v.cost) || 0, notes: (v.notes as string) || completeItem.notes }); logActivity('maintenance', 'completed', `Completed maintenance for ${completeItem.asset}`, completeItem.assetId); toast('Maintenance completed', 'success'); setCompleteItem(null); }}
        />
      )}
    </div>
  );
}

function CalendarView({ items }: { items: MaintenanceT[] }) {
  const now = new Date();
  const [month, setMonth] = useState(now.getMonth());
  const [year, setYear] = useState(now.getFullYear());

  const first = new Date(year, month, 1);
  const startDow = first.getDay();
  const days = new Date(year, month + 1, 0).getDate();
  const typeColor: Record<string, string> = { Preventive: '#3b82f6', Corrective: '#a855f7' };

  const cells: React.ReactNode[] = [];
  for (let i = 0; i < startDow; i++) cells.push(<div key={`e${i}`} className="aspect-square rounded-xl border border-border bg-surface2/40 opacity-40" />);
  for (let d = 1; d <= days; d++) {
    const dateStr = new Date(year, month, d).toDateString();
    const evs = items.filter((m) => new Date(m.scheduled).toDateString() === dateStr);
    const isToday = new Date().toDateString() === dateStr;
    cells.push(
      <div key={d} className={cn('aspect-square rounded-xl border p-1.5 text-sm bg-surface2 transition', isToday ? 'border-primary ring-2 ring-primary/20' : 'border-border hover:border-borderStrong')}>
        <div className="font-bold">{d}</div>
        {evs.slice(0, 3).map((e) => (
          <div key={e.id} title={e.asset} className="mt-0.5 text-[0.66rem] px-1.5 py-0.5 rounded overflow-hidden text-ellipsis whitespace-nowrap" style={{ background: `${typeColor[e.type]}22`, color: typeColor[e.type] }}>
            {e.asset.slice(0, 12)}
          </div>
        ))}
        {evs.length > 3 && <div className="text-[0.66rem] text-muted">+{evs.length - 3} more</div>}
      </div>,
    );
  }

  const prev = () => { if (month === 0) { setMonth(11); setYear((y) => y - 1); } else setMonth((mo) => mo - 1); };
  const next = () => { if (month === 11) { setMonth(0); setYear((y) => y + 1); } else setMonth((mo) => mo + 1); };

  return (
    <Card>
      <CardHeader
        title={`${first.toLocaleString('en-US', { month: 'long' })} ${year}`}
        actions={<div className="flex gap-1"><RowAction onClick={prev}><ChevronLeft size={16} /></RowAction><RowAction onClick={next}><ChevronRight size={16} /></RowAction></div>}
      />
      <CardBody>
        <div className="grid grid-cols-7 gap-1.5">
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
            <div key={d} className="text-center text-[0.72rem] font-bold text-muted uppercase pb-1">{d}</div>
          ))}
          {cells}
        </div>
        <div className="flex gap-3.5 mt-4">
          <span className="flex items-center gap-1.5 text-xs text-soft"><span className="w-2.5 h-2.5 rounded" style={{ background: '#3b82f6' }} /> Preventive</span>
          <span className="flex items-center gap-1.5 text-xs text-soft"><span className="w-2.5 h-2.5 rounded" style={{ background: '#a855f7' }} /> Corrective</span>
        </div>
      </CardBody>
    </Card>
  );
}
