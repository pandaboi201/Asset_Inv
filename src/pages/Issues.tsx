import { useState } from 'react';
import { Plus, Sheet, CheckCircle2, Eye, UserCheck, Clock, Check } from 'lucide-react';
import { useStore } from '@/lib/store';
import type { Issue } from '@/types';
import { PageHeader } from '@/components/ui/PageHeader';
import { StatCard } from '@/components/ui/StatCard';
import { Button } from '@/components/ui/Button';
import { DataTable, RowAction, type Column } from '@/components/ui/DataTable';
import { StatusBadge, Badge } from '@/components/ui/Badge';
import { Avatar } from '@/components/ui/Avatar';
import { Modal } from '@/components/ui/Modal';
import { FormModal } from '@/components/ui/FormModal';
import type { FieldConfig } from '@/components/ui/Field';
import { toast } from '@/components/ui/toast';
import { date, daysUntil, isoDate } from '@/lib/format';

function DueCell({ issue }: { issue: Issue }) {
  if (issue.status === 'Returned') return <span className="text-muted text-sm">Returned</span>;
  const d = daysUntil(issue.dueDate);
  if (d < 0) return <Badge tone="red" dot={false}>{Math.abs(d)}d overdue</Badge>;
  if (d < 7) return <Badge tone="amber" dot={false}>{d}d left</Badge>;
  return <span className="text-sm">{date(issue.dueDate)}</span>;
}

export function Issues() {
  const db = useStore((s) => s.db);
  const insert = useStore((s) => s.insert);
  const update = useStore((s) => s.update);
  const logActivity = useStore((s) => s.logActivity);

  const [issueOpen, setIssueOpen] = useState(false);
  const [returnItem, setReturnItem] = useState<Issue | null>(null);
  const [viewItem, setViewItem] = useState<Issue | null>(null);

  const issues = db.issues;
  const active = issues.filter((i) => i.status !== 'Returned');
  const overdue = issues.filter((i) => i.status === 'Overdue');
  const available = db.assets.filter((a) => a.status === 'Available');

  const columns: Column<Issue>[] = [
    { key: 'id', label: 'Issue ID', sortable: true, render: (i) => <span className="font-mono text-xs">{i.id}</span> },
    { key: 'asset', label: 'Device', sortable: true, render: (i) => (<div><div className="font-semibold">{i.asset}</div><div className="text-xs text-muted">{i.assetId}</div></div>) },
    { key: 'employee', label: 'Assigned To', sortable: true, render: (i) => (<div className="flex items-center gap-2.5"><Avatar name={i.employee} size={28} /><div><div>{i.employee}</div><div className="text-xs text-muted">{i.dept}</div></div></div>) },
    { key: 'issuedOn', label: 'Issued', sortable: true, sortValue: (i) => +new Date(i.issuedOn), render: (i) => date(i.issuedOn) },
    { key: 'dueDate', label: 'Due', sortable: true, sortValue: (i) => +new Date(i.dueDate), render: (i) => <DueCell issue={i} /> },
    { key: 'ackSigned', label: 'Ack.', render: (i) => (i.ackSigned ? <Badge tone="green" dot={false}><Check size={12} /> Signed</Badge> : <Badge tone="amber" dot={false}>Pending</Badge>) },
    { key: 'status', label: 'Status', render: (i) => <StatusBadge status={i.status} /> },
  ];

  const issueFields: FieldConfig[] = [
    { name: 'assetId', label: 'Device', type: 'select', options: available.map((a) => ({ value: a.id, label: `${a.name} (${a.id})` })), required: true },
    { name: 'employee', label: 'Employee', type: 'select', options: db.users.map((u) => u.name), required: true },
    { name: 'issuedOn', label: 'Issue Date', type: 'date' },
    { name: 'dueDate', label: 'Return Due', type: 'date', required: true },
    { name: 'condition', label: 'Condition', type: 'select', options: ['Excellent', 'Good', 'Fair'] },
    { name: 'ackSigned', label: 'Digital acknowledgement signed', type: 'checkbox', colSpan: true },
  ];

  const doReturn = (v: Record<string, unknown>, issue: Issue) => {
    update('issues', issue.id, { status: 'Returned', returnedOn: new Date().toISOString(), condition: v.returnCondition });
    const a = db.assets.find((x) => x.id === issue.assetId);
    if (a) update('assets', a.id, { status: v.returnCondition === 'Damaged' ? 'Under Repair' : 'Available', assignedTo: null });
    logActivity('issue', 'returned', `${issue.asset} returned by ${issue.employee}`, issue.assetId);
    toast('Device returned', 'success');
    setReturnItem(null);
  };

  return (
    <div className="p-6 lg:p-8 max-w-[1560px] mx-auto pb-16">
      <PageHeader
        title="Device Issues"
        subtitle="Assign devices to employees with acknowledgement and return tracking."
        actions={
          <>
            <Button variant="ghost" onClick={() => { import('@/lib/export').then(({ exportExcel }) => { exportExcel('device-issues', issues.map((i) => ({ ID: i.id, Device: i.asset, Employee: i.employee, Department: i.dept, IssuedOn: date(i.issuedOn), DueDate: date(i.dueDate), Status: i.status, Acknowledged: i.ackSigned ? 'Yes' : 'No' }))); toast('Exported to Excel', 'success'); }); }}><Sheet size={16} /> Export</Button>
            <Button onClick={() => { if (!available.length) return toast('No available devices to issue', 'warn'); setIssueOpen(true); }}><Plus size={16} /> Issue Device</Button>
          </>
        }
      />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-5">
        <StatCard label="Active Assignments" value={active.length} icon={UserCheck} color="#3b82f6" index={0} />
        <StatCard label="Overdue" value={overdue.length} icon={Clock} color="#ef4444" index={1} />
        <StatCard label="Returned" value={issues.filter((i) => i.status === 'Returned').length} icon={CheckCircle2} color="#10b981" index={2} />
        <StatCard label="Acknowledged" value={issues.filter((i) => i.ackSigned).length} icon={Check} color="#6366f1" index={3} />
      </div>

      <DataTable
        data={issues}
        columns={columns}
        searchable={['id', 'asset', 'assetId', 'employee', 'dept']}
        filters={[{ name: 'status', label: 'Status', get: (i) => i.status, options: ['Issued', 'Overdue', 'Returned'] }, { name: 'dept', label: 'Department', get: (i) => i.dept }]}
        onRowClick={(i) => setViewItem(i)}
        rowActions={(i) => (
          <>
            {i.status !== 'Returned' && <RowAction title="Return" onClick={() => setReturnItem(i)}><CheckCircle2 size={16} /></RowAction>}
            <RowAction title="View" onClick={() => setViewItem(i)}><Eye size={16} /></RowAction>
          </>
        )}
      />

      {issueOpen && (
        <FormModal
          open={issueOpen}
          onClose={() => setIssueOpen(false)}
          title="Issue Device"
          subtitle="Assign an available device to an employee"
          fields={issueFields}
          initial={{ issuedOn: isoDate(), dueDate: isoDate(new Date(Date.now() + 90 * 86400000)), ackSigned: true, condition: 'Good' }}
          submitText="Issue Device"
          onSubmit={(v) => {
            const a = db.assets.find((x) => x.id === v.assetId);
            const emp = db.users.find((x) => x.name === v.employee);
            if (!a) return;
            update('assets', a.id, { status: 'Issued', assignedTo: v.employee });
            insert('issues', { assetId: a.id, asset: a.name, employee: v.employee as string, dept: emp?.dept ?? '—', issuedOn: new Date(v.issuedOn as string).toISOString(), dueDate: v.dueDate as string, status: 'Issued', ackSigned: !!v.ackSigned, condition: v.condition as string, returnedOn: null }, { prefix: 'ISS-', padLen: 4 });
            logActivity('issue', 'issued', `Issued ${a.name} to ${v.employee}`, a.id);
            toast('Device issued', 'success');
            setIssueOpen(false);
          }}
        />
      )}

      {returnItem && (
        <FormModal
          open={!!returnItem}
          onClose={() => setReturnItem(null)}
          title="Return Device"
          subtitle={`${returnItem.asset} · ${returnItem.employee}`}
          size="md"
          fields={[{ name: 'returnCondition', label: 'Return Condition', type: 'select', options: ['Excellent', 'Good', 'Fair', 'Damaged'] }, { name: 'notes', label: 'Notes', type: 'textarea', colSpan: true, placeholder: 'Any damage or observations…' }]}
          initial={{ returnCondition: 'Good' }}
          submitText="Confirm Return"
          onSubmit={(v) => doReturn(v, returnItem)}
        />
      )}

      {viewItem && (
        <Modal
          open={!!viewItem}
          onClose={() => setViewItem(null)}
          title={viewItem.asset}
          subtitle={viewItem.id}
          size="md"
          footer={
            <>
              <Button variant="ghost" onClick={() => setViewItem(null)}>Close</Button>
              {viewItem.status !== 'Returned' && <Button onClick={() => { const it = viewItem; setViewItem(null); setReturnItem(it); }}><CheckCircle2 size={16} /> Process Return</Button>}
            </>
          }
        >
          <div className="py-2">
            <div className="flex items-center gap-3 mb-4">
              <StatusBadge status={viewItem.status} />
              {viewItem.ackSigned ? <Badge tone="green" dot={false}><Check size={12} /> Acknowledged</Badge> : <Badge tone="amber" dot={false}>Ack. pending</Badge>}
            </div>
            <dl className="grid grid-cols-2 gap-x-6 gap-y-3.5">
              <DL k="Device" v={viewItem.asset} />
              <DL k="Asset ID" v={<span className="font-mono">{viewItem.assetId}</span>} />
              <DL k="Employee" v={<span className="flex items-center gap-2"><Avatar name={viewItem.employee} size={24} />{viewItem.employee}</span>} />
              <DL k="Department" v={viewItem.dept} />
              <DL k="Issued On" v={date(viewItem.issuedOn)} />
              <DL k="Due Date" v={date(viewItem.dueDate)} />
              <DL k="Condition" v={viewItem.condition} />
              <DL k="Returned On" v={viewItem.returnedOn ? date(viewItem.returnedOn) : '—'} />
            </dl>
          </div>
        </Modal>
      )}
    </div>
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
