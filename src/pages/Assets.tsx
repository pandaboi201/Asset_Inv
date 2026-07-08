import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, FileText, Sheet, Eye, Pencil, Trash2, MapPin, Boxes, CheckCircle2, UserCheck, Hammer } from 'lucide-react';
import { useStore } from '@/lib/store';
import { stats } from '@/lib/analytics';
import type { Asset } from '@/types';
import { PageHeader } from '@/components/ui/PageHeader';
import { StatCard } from '@/components/ui/StatCard';
import { Button } from '@/components/ui/Button';
import { DataTable, RowAction, type Column } from '@/components/ui/DataTable';
import { StatusBadge, Badge } from '@/components/ui/Badge';
import { Avatar } from '@/components/ui/Avatar';
import { FormModal } from '@/components/ui/FormModal';
import type { FieldConfig } from '@/components/ui/Field';
import { confirm } from '@/components/ui/confirm';
import { toast } from '@/components/ui/toast';
import { money, date, daysUntil, isoDate } from '@/lib/format';
import { exportExcel, exportPDF, rowsToHTMLTable } from '@/lib/export';

const LOCATIONS = ['HQ - Floor 1', 'HQ - Floor 2', 'HQ - Floor 3', 'Data Center A', 'Data Center B', 'Warehouse', 'Branch - North', 'Branch - South', 'Remote'];
const STATUSES = ['Available', 'Issued', 'Under Repair', 'Maintenance', 'Retired'];
const CONDITIONS = ['Excellent', 'Good', 'Fair', 'Poor'];

export function WarrantyCell({ asset }: { asset: Asset }) {
  const d = daysUntil(asset.warrantyExpiry);
  if (d < 0) return <Badge tone="gray" dot={false}>Expired</Badge>;
  if (d < 60) return <Badge tone="amber" dot={false}>{d}d left</Badge>;
  return <span className="text-sm text-soft">{date(asset.warrantyExpiry)}</span>;
}

export function Assets() {
  const navigate = useNavigate();
  const db = useStore((s) => s.db);
  const insert = useStore((s) => s.insert);
  const update = useStore((s) => s.update);
  const remove = useStore((s) => s.remove);
  const logActivity = useStore((s) => s.logActivity);
  const s = stats(db);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Asset | null>(null);

  const categories = db.categories.map((c) => c.name);

  const columns: Column<Asset>[] = [
    { key: 'id', label: 'Asset ID', sortable: true, render: (a) => <span className="font-mono text-xs text-soft">{a.id}</span> },
    { key: 'name', label: 'Asset', sortable: true, render: (a) => (<div><div className="font-semibold">{a.name}</div><div className="text-xs text-muted">{a.category} · {a.serial}</div></div>) },
    { key: 'status', label: 'Status', sortable: true, render: (a) => <StatusBadge status={a.status} /> },
    { key: 'assignedTo', label: 'Assigned To', render: (a) => a.assignedTo ? (<div className="flex items-center gap-2.5"><Avatar name={a.assignedTo} size={26} /><span>{a.assignedTo}</span></div>) : <span className="text-muted">—</span> },
    { key: 'location', label: 'Location', sortable: true, render: (a) => <span className="chip"><MapPin size={12} />{a.location}</span> },
    { key: 'warrantyExpiry', label: 'Warranty', sortable: true, sortValue: (a) => +new Date(a.warrantyExpiry), render: (a) => <WarrantyCell asset={a} /> },
    { key: 'currentValue', label: 'Value', sortable: true, align: 'right', sortValue: (a) => a.currentValue, render: (a) => <span className="font-semibold">{money(a.currentValue)}</span> },
  ];

  const fields: FieldConfig[] = [
    { name: 'name', label: 'Asset Name', required: true, placeholder: 'e.g. Dell Latitude 7440' },
    { name: 'category', label: 'Category', type: 'select', options: categories },
    { name: 'brand', label: 'Brand', placeholder: 'Dell, Apple…' },
    { name: 'model', label: 'Model', placeholder: 'Model number' },
    { name: 'serial', label: 'Serial Number', placeholder: 'SN…' },
    { name: 'status', label: 'Status', type: 'select', options: STATUSES },
    { name: 'location', label: 'Location', type: 'select', options: LOCATIONS },
    { name: 'condition', label: 'Condition', type: 'select', options: CONDITIONS },
    { name: 'cost', label: 'Purchase Cost ($)', type: 'number', min: 0 },
    { name: 'purchaseDate', label: 'Purchase Date', type: 'date' },
    { name: 'warrantyExpiry', label: 'Warranty Expiry', type: 'date' },
    { name: 'assignedTo', label: 'Assigned To', placeholder: 'Employee name (optional)' },
    { name: 'notes', label: 'Notes', type: 'textarea', colSpan: true, placeholder: 'Additional details…' },
  ];

  const openAdd = () => { setEditing(null); setFormOpen(true); };
  const openEdit = (a: Asset) => { setEditing(a); setFormOpen(true); };

  const initial = editing
    ? { ...editing, purchaseDate: editing.purchaseDate?.slice(0, 10), warrantyExpiry: editing.warrantyExpiry?.slice(0, 10) }
    : { status: 'Available', condition: 'Good', purchaseDate: isoDate() };

  const submit = (v: Record<string, unknown>) => {
    const cost = Number(v.cost) || 0;
    if (editing) {
      update('assets', editing.id, v);
      logActivity('assets', 'update', `Updated asset ${editing.id}`, editing.id);
      toast('Asset updated', 'success');
    } else {
      const a = insert('assets', { ...v, assignedTo: (v.assignedTo as string) || null, cost, currentValue: Math.round(cost * 0.95), depreciation: 5 }, { prefix: 'AST-', padLen: 4 }) as Asset;
      logActivity('assets', 'added', `Registered ${a.name}`, a.id);
      toast('Asset registered', 'success', 'Success');
    }
    setFormOpen(false);
  };

  const del = (a: Asset) =>
    confirm({ title: 'Delete asset?', message: `${a.name} (${a.id}) will be permanently removed.`, confirmText: 'Delete', onConfirm: () => { remove('assets', a.id); logActivity('assets', 'delete', `Deleted asset ${a.id}`, a.id); toast('Asset deleted', 'success'); } });

  const doExportPDF = () => {
    const rows = db.assets.map((a) => ({ ID: a.id, Asset: a.name, Category: a.category, Status: a.status, Assigned: a.assignedTo ?? '-', Location: a.location, Value: money(a.currentValue) }));
    if (!exportPDF('IT Asset Register', rowsToHTMLTable(rows, ['ID', 'Asset', 'Category', 'Status', 'Assigned', 'Location', 'Value']))) toast('Allow popups to export PDF', 'error');
    else toast('Report opened in new tab', 'info', 'PDF ready');
  };
  const doExportExcel = () => {
    exportExcel('assets', db.assets.map((a) => ({ ID: a.id, Name: a.name, Category: a.category, Brand: a.brand, Model: a.model, Serial: a.serial, Status: a.status, AssignedTo: a.assignedTo ?? '', Location: a.location, Cost: a.cost, CurrentValue: a.currentValue, PurchaseDate: date(a.purchaseDate), WarrantyExpiry: date(a.warrantyExpiry) })));
    toast('Exported to Excel', 'success');
  };

  return (
    <div className="p-6 lg:p-8 max-w-[1560px] mx-auto pb-16">
      <PageHeader
        title="IT Assets"
        subtitle="Register, track, and manage every hardware asset across its lifecycle."
        actions={
          <>
            <Button variant="ghost" onClick={doExportPDF}><FileText size={16} /> PDF</Button>
            <Button variant="ghost" onClick={doExportExcel}><Sheet size={16} /> Excel</Button>
            <Button onClick={openAdd}><Plus size={16} /> Register Asset</Button>
          </>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-5">
        <StatCard label="Total Assets" value={s.totalAssets} icon={Boxes} color="#6366f1" index={0} />
        <StatCard label="Available" value={s.available} icon={CheckCircle2} color="#10b981" index={1} />
        <StatCard label="Issued" value={s.issued} icon={UserCheck} color="#3b82f6" index={2} />
        <StatCard label="Repair / Maint." value={s.underRepair + s.maintenance} icon={Hammer} color="#f59e0b" index={3} />
      </div>

      <DataTable
        data={db.assets}
        columns={columns}
        searchable={['id', 'name', 'serial', 'assignedTo', 'brand', 'model']}
        filters={[
          { name: 'status', label: 'Status', get: (a) => a.status, options: STATUSES },
          { name: 'category', label: 'Category', get: (a) => a.category, options: categories },
          { name: 'location', label: 'Location', get: (a) => a.location },
        ]}
        onRowClick={(a) => navigate(`/assets/${a.id}`)}
        rowActions={(a) => (
          <>
            <RowAction title="View" onClick={() => navigate(`/assets/${a.id}`)}><Eye size={16} /></RowAction>
            <RowAction title="Edit" onClick={() => openEdit(a)}><Pencil size={16} /></RowAction>
            <RowAction title="Delete" danger onClick={() => del(a)}><Trash2 size={16} /></RowAction>
          </>
        )}
      />

      {formOpen && (
        <FormModal
          open={formOpen}
          onClose={() => setFormOpen(false)}
          title={editing ? 'Edit Asset' : 'Register New Asset'}
          subtitle={editing ? editing.id : 'Add a new hardware asset to the register'}
          fields={fields}
          initial={initial}
          submitText={editing ? 'Save Changes' : 'Register Asset'}
          onSubmit={submit}
        />
      )}
    </div>
  );
}
