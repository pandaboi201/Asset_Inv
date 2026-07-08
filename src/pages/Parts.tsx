import { useState } from 'react';
import { Plus, Sheet, ArrowDown, Pencil, Trash2, Cog, DollarSign, AlertTriangle, Wrench } from 'lucide-react';
import { useStore } from '@/lib/store';
import type { Part } from '@/types';
import { PageHeader } from '@/components/ui/PageHeader';
import { StatCard } from '@/components/ui/StatCard';
import { Button } from '@/components/ui/Button';
import { DataTable, RowAction, type Column } from '@/components/ui/DataTable';
import { StatusBadge } from '@/components/ui/Badge';
import { FormModal } from '@/components/ui/FormModal';
import type { FieldConfig } from '@/components/ui/Field';
import { confirm } from '@/components/ui/confirm';
import { toast } from '@/components/ui/toast';
import { money } from '@/lib/format';
import { exportExcel } from '@/lib/export';

export function Parts() {
  const db = useStore((s) => s.db);
  const insert = useStore((s) => s.insert);
  const update = useStore((s) => s.update);
  const remove = useStore((s) => s.remove);
  const logActivity = useStore((s) => s.logActivity);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Part | null>(null);
  const [restockOpen, setRestockOpen] = useState(false);
  const [restockPart, setRestockPart] = useState<Part | null>(null);

  const parts = db.parts;
  const low = parts.filter((p) => p.qty <= p.minStock).length;
  const totalValue = parts.reduce((a, p) => a + p.qty * p.cost, 0);

  const columns: Column<Part>[] = [
    { key: 'name', label: 'Part', sortable: true, render: (p) => (<div><div className="font-semibold">{p.name}</div><div className="text-xs text-muted">{p.id} · {p.location}</div></div>) },
    { key: 'qty', label: 'In Stock', sortable: true, render: (p) => (<div className="flex items-center gap-2"><b>{p.qty}</b>{p.qty <= p.minStock && <StatusBadge status={p.qty === 0 ? 'Out of Stock' : 'Low Stock'} dot={false} />}</div>) },
    { key: 'minStock', label: 'Min', render: (p) => p.minStock },
    { key: 'cost', label: 'Unit Cost', sortable: true, align: 'right', sortValue: (p) => p.cost, render: (p) => money(p.cost) },
    { key: 'used', label: 'Times Used', sortable: true, render: (p) => p.used },
    { key: 'supplier', label: 'Supplier', render: (p) => <span className="text-sm">{p.supplier}</span> },
  ];

  const fields: FieldConfig[] = [
    { name: 'name', label: 'Part Name', required: true },
    { name: 'cost', label: 'Unit Cost ($)', type: 'number', min: 0, required: true },
    { name: 'qty', label: 'Quantity', type: 'number', min: 0, required: true },
    { name: 'minStock', label: 'Minimum Stock', type: 'number', min: 0 },
    { name: 'supplier', label: 'Supplier', type: 'select', options: db.suppliers.map((s) => s.name) },
    { name: 'location', label: 'Storage Location', placeholder: 'e.g. Parts Bin A' },
  ];

  return (
    <div className="p-6 lg:p-8 max-w-[1560px] mx-auto pb-16">
      <PageHeader
        title="Parts Management"
        subtitle="Spare parts inventory with automatic stock deduction on repairs."
        actions={
          <>
            <Button variant="ghost" onClick={() => { exportExcel('parts', parts.map((p) => ({ ID: p.id, Name: p.name, Qty: p.qty, MinStock: p.minStock, UnitCost: p.cost, TimesUsed: p.used, Supplier: p.supplier, Location: p.location }))); toast('Exported to Excel', 'success'); }}><Sheet size={16} /> Export</Button>
            <Button onClick={() => { setEditing(null); setFormOpen(true); }}><Plus size={16} /> Add Part</Button>
          </>
        }
      />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-5">
        <StatCard label="Total Parts" value={parts.length} icon={Cog} color="#6366f1" index={0} />
        <StatCard label="Stock Value" value={money(totalValue)} icon={DollarSign} color="#a855f7" index={1} />
        <StatCard label="Low Stock" value={low} icon={AlertTriangle} color="#f59e0b" index={2} />
        <StatCard label="Total Used" value={parts.reduce((a, p) => a + p.used, 0)} icon={Wrench} color="#06b6d4" index={3} />
      </div>

      <DataTable
        data={parts}
        columns={columns}
        searchable={['name', 'id', 'supplier']}
        filters={[{ name: 'stock', label: 'Stock', get: (p) => (p.qty === 0 ? 'Out of Stock' : p.qty <= p.minStock ? 'Low Stock' : 'In Stock'), options: ['In Stock', 'Low Stock', 'Out of Stock'] }]}
        rowActions={(p) => (
          <>
            <RowAction title="Restock" onClick={() => { setRestockPart(p); setRestockOpen(true); }}><ArrowDown size={16} /></RowAction>
            <RowAction title="Edit" onClick={() => { setEditing(p); setFormOpen(true); }}><Pencil size={16} /></RowAction>
            <RowAction title="Delete" danger onClick={() => confirm({ title: 'Delete part?', message: `${p.name} will be removed.`, onConfirm: () => { remove('parts', p.id); toast('Part deleted', 'success'); } })}><Trash2 size={16} /></RowAction>
          </>
        )}
      />

      {formOpen && (
        <FormModal
          open={formOpen}
          onClose={() => setFormOpen(false)}
          title={editing ? 'Edit Part' : 'Add Spare Part'}
          subtitle={editing ? editing.id : 'Register a new spare part'}
          fields={fields}
          initial={editing ?? { minStock: 5 }}
          submitText={editing ? 'Save' : 'Add Part'}
          onSubmit={(v) => {
            if (editing) { update('parts', editing.id, v); toast('Part updated', 'success'); }
            else { insert('parts', { ...(v as object), used: 0 } as Omit<Part, 'id'>, { prefix: 'PRT-', padLen: 3 }); toast('Part added', 'success'); }
            setFormOpen(false);
          }}
        />
      )}
      {restockOpen && restockPart && (
        <FormModal
          open={restockOpen}
          onClose={() => setRestockOpen(false)}
          title="Restock Part"
          subtitle={restockPart.name}
          size="sm"
          fields={[{ name: 'add', label: 'Quantity to Add', type: 'number', min: 1, required: true }]}
          initial={{ add: restockPart.minStock }}
          submitText="Restock"
          onSubmit={(v) => { update('parts', restockPart.id, { qty: restockPart.qty + (Number(v.add) || 0) }); logActivity('parts', 'restocked', `Restocked ${v.add} × ${restockPart.name}`); toast('Part restocked', 'success'); setRestockOpen(false); }}
        />
      )}
    </div>
  );
}
