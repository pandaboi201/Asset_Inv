import { useState } from 'react';
import { Plus, Sheet, Eye, Pencil, Trash2, Hammer, Wrench, CheckCircle2, DollarSign, Users, Truck } from 'lucide-react';
import { useStore } from '@/lib/store';
import type { Repair } from '@/types';
import { PageHeader } from '@/components/ui/PageHeader';
import { StatCard } from '@/components/ui/StatCard';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { DataTable, RowAction, type Column } from '@/components/ui/DataTable';
import { StatusBadge, Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { FormModal } from '@/components/ui/FormModal';
import type { FieldConfig } from '@/components/ui/Field';
import { confirm } from '@/components/ui/confirm';
import { toast } from '@/components/ui/toast';
import { money, date } from '@/lib/format';
import { exportExcel } from '@/lib/export';
import { cn } from '@/lib/utils';

const STATUSES: Repair['status'][] = ['Open', 'In Progress', 'Completed', 'Cancelled'];
const PRIORITIES = ['Low', 'Medium', 'High', 'Critical'];
const PRIO_TONE: Record<string, 'gray' | 'blue' | 'amber' | 'red'> = { Low: 'gray', Medium: 'blue', High: 'amber', Critical: 'red' };

export function Repairs() {
  const db = useStore((s) => s.db);
  const insert = useStore((s) => s.insert);
  const update = useStore((s) => s.update);
  const remove = useStore((s) => s.remove);
  const logActivity = useStore((s) => s.logActivity);

  const [view, setView] = useState<'table' | 'board'>('table');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Repair | null>(null);
  const [detail, setDetail] = useState<Repair | null>(null);

  const reps = db.repairs;
  const techs = db.users.filter((u) => u.role === 'Technician' || u.role === 'IT Manager').map((t) => t.name);
  const vendors = db.suppliers.map((s) => s.name);

  const columns: Column<Repair>[] = [
    { key: 'id', label: 'Ticket', sortable: true, render: (r) => <span className="font-mono text-xs">{r.id}</span> },
    { key: 'asset', label: 'Asset', sortable: true, render: (r) => (<div><div className="font-semibold">{r.asset}</div><div className="text-xs text-muted">{r.issue}</div></div>) },
    { key: 'priority', label: 'Priority', sortable: true, render: (r) => <Badge tone={PRIO_TONE[r.priority]} dot={false}>{r.priority}</Badge> },
    { key: 'type', label: 'Type', render: (r) => <span className="chip">{r.type === 'Internal' ? <Users size={12} /> : <Truck size={12} />}{r.type}</span> },
    { key: 'assignee', label: 'Assignee', render: (r) => r.assignee },
    { key: 'created', label: 'Created', sortable: true, sortValue: (r) => +new Date(r.created), render: (r) => date(r.created) },
    { key: 'cost', label: 'Cost', sortable: true, align: 'right', sortValue: (r) => r.cost, render: (r) => (r.cost ? money(r.cost) : '—') },
    { key: 'status', label: 'Status', render: (r) => <StatusBadge status={r.status} /> },
  ];

  const fields: FieldConfig[] = [
    { name: 'assetId', label: 'Asset', type: 'select', options: db.assets.map((a) => ({ value: a.id, label: `${a.name} (${a.id})` })), required: true },
    { name: 'issue', label: 'Issue', required: true, placeholder: 'Describe the problem' },
    { name: 'priority', label: 'Priority', type: 'select', options: PRIORITIES },
    { name: 'status', label: 'Status', type: 'select', options: STATUSES },
    { name: 'type', label: 'Handled By', type: 'select', options: ['Internal', 'External Vendor'] },
    { name: 'assignee', label: 'Assignee / Vendor', type: 'select', options: [...techs, ...vendors] },
    { name: 'cost', label: 'Cost ($)', type: 'number', min: 0 },
  ];

  return (
    <div className="p-6 lg:p-8 max-w-[1560px] mx-auto pb-16">
      <PageHeader
        title="Repairs"
        subtitle="Track repair requests through their full workflow with cost and parts tracking."
        actions={
          <>
            <Button variant="ghost" onClick={() => { exportExcel('repairs', reps.map((r) => ({ ID: r.id, Asset: r.asset, Issue: r.issue, Status: r.status, Priority: r.priority, Type: r.type, Assignee: r.assignee, Created: date(r.created), Cost: r.cost }))); toast('Exported to Excel', 'success'); }}><Sheet size={16} /> Export</Button>
            <Button onClick={() => { setEditing(null); setFormOpen(true); }}><Plus size={16} /> New Repair</Button>
          </>
        }
      />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-5">
        <StatCard label="Open" value={reps.filter((r) => r.status === 'Open').length} icon={Hammer} color="#3b82f6" index={0} />
        <StatCard label="In Progress" value={reps.filter((r) => r.status === 'In Progress').length} icon={Wrench} color="#f59e0b" index={1} />
        <StatCard label="Completed" value={reps.filter((r) => r.status === 'Completed').length} icon={CheckCircle2} color="#10b981" index={2} />
        <StatCard label="Repair Costs" value={money(reps.reduce((a, r) => a + r.cost, 0))} icon={DollarSign} color="#a855f7" index={3} />
      </div>

      <div className="inline-flex bg-surface2 border border-border rounded-lg p-0.5 gap-0.5 mb-4">
        {(['table', 'board'] as const).map((v) => (
          <button key={v} onClick={() => setView(v)} className={cn('px-3 py-1.5 rounded-md text-sm font-semibold transition', view === v ? 'bg-surface text-content shadow-soft' : 'text-soft')}>
            {v === 'table' ? 'Table' : 'Kanban Board'}
          </button>
        ))}
      </div>

      {view === 'table' ? (
        <DataTable
          data={reps}
          columns={columns}
          searchable={['id', 'asset', 'issue', 'assignee']}
          filters={[{ name: 'status', label: 'Status', get: (r) => r.status, options: STATUSES }, { name: 'priority', label: 'Priority', get: (r) => r.priority, options: PRIORITIES }, { name: 'type', label: 'Type', get: (r) => r.type, options: ['Internal', 'External Vendor'] }]}
          onRowClick={(r) => setDetail(r)}
          rowActions={(r) => (
            <>
              <RowAction title="View" onClick={() => setDetail(r)}><Eye size={16} /></RowAction>
              <RowAction title="Edit" onClick={() => { setEditing(r); setFormOpen(true); }}><Pencil size={16} /></RowAction>
              <RowAction title="Delete" danger onClick={() => confirm({ title: 'Delete ticket?', message: `${r.id} will be removed.`, onConfirm: () => { remove('repairs', r.id); toast('Deleted', 'success'); } })}><Trash2 size={16} /></RowAction>
            </>
          )}
        />
      ) : (
        <Board reps={reps} onOpen={setDetail} />
      )}

      {formOpen && (
        <FormModal
          open={formOpen}
          onClose={() => setFormOpen(false)}
          title={editing ? 'Edit Repair' : 'New Repair Request'}
          subtitle={editing ? editing.id : 'Log a new repair ticket'}
          fields={fields}
          initial={editing ?? { priority: 'Medium', status: 'Open', type: 'Internal' }}
          submitText={editing ? 'Save' : 'Create Ticket'}
          onSubmit={(v) => {
            const a = db.assets.find((x) => x.id === v.assetId);
            const payload = { ...v, asset: a?.name ?? v.assetId, cost: Number(v.cost) || 0 };
            if (editing) { update('repairs', editing.id, payload); if (v.status === 'Completed' && a) update('assets', a.id, { status: 'Available' }); toast('Repair updated', 'success'); }
            else { insert('repairs', { ...(payload as object), created: new Date().toISOString(), parts: [], resolvedOn: null } as Omit<Repair, 'id'>, { prefix: 'REP-', padLen: 4 }); if (a) update('assets', a.id, { status: 'Under Repair' }); logActivity('repair', 'created', `Repair request for ${payload.asset}: ${v.issue}`, v.assetId as string); toast('Repair ticket created', 'success'); }
            setFormOpen(false);
          }}
        />
      )}

      {detail && <RepairDetail repair={detail} onClose={() => setDetail(null)} onChanged={(r) => setDetail(r)} />}
    </div>
  );
}

function Board({ reps, onOpen }: { reps: Repair[]; onOpen: (r: Repair) => void }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 items-start">
      {STATUSES.map((col) => {
        const items = reps.filter((r) => r.status === col);
        return (
          <div key={col} className="card-base bg-surface2/50">
            <div className="flex items-center gap-2 px-4 py-3.5">
              <h3 className="text-sm font-bold">{col}</h3>
              <span className="chip">{items.length}</span>
            </div>
            <div className="p-2.5 flex flex-col gap-2.5 min-h-[80px]">
              {items.length ? items.map((r) => (
                <button key={r.id} onClick={() => onOpen(r)} className="card-base p-3 text-left hover:border-borderStrong transition">
                  <div className="flex items-center justify-between mb-1.5"><span className="font-mono text-xs">{r.id}</span><Badge tone={PRIO_TONE[r.priority]} dot={false}>{r.priority}</Badge></div>
                  <div className="font-semibold text-sm">{r.asset}</div>
                  <div className="text-xs text-muted my-1">{r.issue}</div>
                  <div className="flex items-center gap-1.5 text-xs text-muted">{r.type === 'Internal' ? <Users size={12} /> : <Truck size={12} />} {r.assignee}</div>
                </button>
              )) : <div className="text-center text-xs text-muted py-4">No tickets</div>}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function RepairDetail({ repair, onClose, onChanged }: { repair: Repair; onClose: () => void; onChanged: (r: Repair) => void }) {
  const db = useStore((s) => s.db);
  const update = useStore((s) => s.update);
  const logActivity = useStore((s) => s.logActivity);
  const [partId, setPartId] = useState('');
  const availableParts = db.parts.filter((p) => p.qty > 0);

  const setStatus = (status: Repair['status']) => {
    const resolvedOn = status === 'Completed' ? new Date().toISOString() : repair.resolvedOn;
    if (status === 'Completed') {
      const a = db.assets.find((x) => x.id === repair.assetId);
      if (a) update('assets', a.id, { status: 'Available' });
    }
    update('repairs', repair.id, { status, resolvedOn });
    logActivity('repair', 'updated', `${repair.id} → ${status}`, repair.assetId);
    toast('Status updated', 'success');
    onChanged({ ...repair, status, resolvedOn });
  };

  const assignPart = () => {
    const part = db.parts.find((p) => p.id === partId) ?? availableParts[0];
    if (!part || part.qty <= 0) return;
    update('parts', part.id, { qty: part.qty - 1, used: part.used + 1 });
    const parts = [...(repair.parts ?? []), part.name];
    const cost = repair.cost + part.cost;
    update('repairs', repair.id, { parts, cost });
    logActivity('parts', 'used', `Used ${part.name} on ${repair.id}`, repair.assetId);
    toast(`${part.name} assigned · stock deducted`, 'success');
    onChanged({ ...repair, parts, cost });
  };

  return (
    <Modal open onClose={onClose} title={repair.asset} subtitle={`${repair.id} · ${repair.issue}`} size="lg" footer={<Button variant="ghost" onClick={onClose}>Close</Button>}>
      <div className="py-1.5 pb-3">
        <div className="flex items-center gap-3 mb-4">
          <StatusBadge status={repair.status} />
          <Badge tone={PRIO_TONE[repair.priority]} dot={false}>{repair.priority}</Badge>
          <span className="chip">{repair.type === 'Internal' ? <Users size={12} /> : <Truck size={12} />}{repair.type}</span>
        </div>
        <dl className="grid grid-cols-2 gap-x-6 gap-y-3.5 mb-4">
          <DL k="Ticket" v={<span className="font-mono">{repair.id}</span>} />
          <DL k="Asset" v={repair.asset} />
          <DL k="Issue" v={repair.issue} />
          <DL k="Assignee" v={repair.assignee} />
          <DL k="Created" v={date(repair.created)} />
          <DL k="Resolved" v={repair.resolvedOn ? date(repair.resolvedOn) : '—'} />
          <DL k="Cost" v={repair.cost ? money(repair.cost) : '—'} />
          <DL k="Parts Used" v={repair.parts?.length ? repair.parts.map((p, i) => <span key={i} className="chip mr-1">{p}</span>) : '—'} />
        </dl>
        <div className="border-t border-border pt-4">
          <div className="text-xs text-muted font-semibold uppercase mb-2">Update Status</div>
          <div className="flex gap-2 flex-wrap">
            {STATUSES.map((st) => (
              <Button key={st} size="sm" variant={st === repair.status ? 'primary' : 'ghost'} onClick={() => setStatus(st)}>{st}</Button>
            ))}
          </div>
        </div>
        <div className="mt-4">
          <div className="text-xs text-muted font-semibold uppercase mb-2">Assign Part (deducts stock)</div>
          <div className="flex gap-2">
            <select value={partId} onChange={(e) => setPartId(e.target.value)} className="input-base flex-1 h-10 appearance-none">
              {availableParts.map((p) => (<option key={p.id} value={p.id}>{p.name} ({p.qty} in stock)</option>))}
            </select>
            <Button variant="ghost" onClick={assignPart} disabled={!availableParts.length}><Plus size={16} /> Add</Button>
          </div>
        </div>
      </div>
    </Modal>
  );
}

function DL({ k, v }: { k: string; v: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5">
      <dt className="text-xs uppercase tracking-wide text-muted font-semibold">{k}</dt>
      <dd className="text-[0.92rem] font-medium">{v}</dd>
    </div>
  );
}
