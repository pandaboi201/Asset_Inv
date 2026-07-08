import { useState } from 'react';
import { Plus, Sheet, Pencil, Trash2, Truck, CheckCircle2, DollarSign, Box, Star } from 'lucide-react';
import { useStore } from '@/lib/store';
import type { Supplier } from '@/types';
import { PageHeader } from '@/components/ui/PageHeader';
import { StatCard } from '@/components/ui/StatCard';
import { Button } from '@/components/ui/Button';
import { DataTable, RowAction, type Column } from '@/components/ui/DataTable';
import { StatusBadge } from '@/components/ui/Badge';
import { Avatar } from '@/components/ui/Avatar';
import { FormModal } from '@/components/ui/FormModal';
import type { FieldConfig } from '@/components/ui/Field';
import { confirm } from '@/components/ui/confirm';
import { toast } from '@/components/ui/toast';
import { money } from '@/lib/format';
import { exportExcel } from '@/lib/export';

const CATS = ['Hardware', 'Networking', 'Peripherals', 'Components', 'Services'];

export function Suppliers() {
  const db = useStore((s) => s.db);
  const insert = useStore((s) => s.insert);
  const update = useStore((s) => s.update);
  const remove = useStore((s) => s.remove);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Supplier | null>(null);
  const sups = db.suppliers;

  const columns: Column<Supplier>[] = [
    { key: 'name', label: 'Supplier', sortable: true, render: (s) => (<div className="flex items-center gap-2.5"><Avatar name={s.name} size={32} /><div><div className="font-semibold">{s.name}</div><div className="text-xs text-muted">{s.id}</div></div></div>) },
    { key: 'contact', label: 'Contact', render: (s) => (<div><div>{s.contact}</div><div className="text-xs text-muted">{s.email}</div></div>) },
    { key: 'category', label: 'Category', sortable: true, render: (s) => <span className="chip">{s.category}</span> },
    { key: 'rating', label: 'Rating', sortable: true, sortValue: (s) => Number(s.rating), render: (s) => (<span className="font-semibold inline-flex items-center gap-1"><Star size={14} className="text-warning fill-warning" /> {s.rating}</span>) },
    { key: 'orders', label: 'Orders', sortable: true, render: (s) => s.orders },
    { key: 'totalSpend', label: 'Total Spend', sortable: true, align: 'right', sortValue: (s) => s.totalSpend, render: (s) => <b>{money(s.totalSpend)}</b> },
    { key: 'status', label: 'Status', render: (s) => <StatusBadge status={s.status} /> },
  ];

  const fields: FieldConfig[] = [
    { name: 'name', label: 'Company Name', required: true },
    { name: 'category', label: 'Category', type: 'select', options: CATS },
    { name: 'contact', label: 'Contact Person' },
    { name: 'email', label: 'Email', type: 'email' },
    { name: 'phone', label: 'Phone' },
    { name: 'rating', label: 'Rating (1-5)', type: 'number', min: 1, step: '0.1' },
    { name: 'status', label: 'Status', type: 'select', options: ['Active', 'Inactive'] },
  ];

  return (
    <div className="p-6 lg:p-8 max-w-[1560px] mx-auto pb-16">
      <PageHeader
        title="Suppliers"
        subtitle="Manage vendors, purchase relationships, and procurement records."
        actions={
          <>
            <Button variant="ghost" onClick={() => { exportExcel('suppliers', sups.map((s) => ({ ID: s.id, Name: s.name, Contact: s.contact, Email: s.email, Phone: s.phone, Category: s.category, Rating: s.rating, Orders: s.orders, TotalSpend: s.totalSpend, Status: s.status }))); toast('Exported to Excel', 'success'); }}><Sheet size={16} /> Export</Button>
            <Button onClick={() => { setEditing(null); setFormOpen(true); }}><Plus size={16} /> Add Supplier</Button>
          </>
        }
      />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-5">
        <StatCard label="Total Suppliers" value={sups.length} icon={Truck} color="#6366f1" index={0} />
        <StatCard label="Active" value={sups.filter((s) => s.status === 'Active').length} icon={CheckCircle2} color="#10b981" index={1} />
        <StatCard label="Total Spend" value={money(sups.reduce((a, s) => a + s.totalSpend, 0))} icon={DollarSign} color="#a855f7" index={2} />
        <StatCard label="Total Orders" value={sups.reduce((a, s) => a + s.orders, 0)} icon={Box} color="#06b6d4" index={3} />
      </div>

      <DataTable
        data={sups}
        columns={columns}
        searchable={['name', 'contact', 'email', 'category', 'id']}
        filters={[{ name: 'category', label: 'Category', get: (s) => s.category }, { name: 'status', label: 'Status', get: (s) => s.status, options: ['Active', 'Inactive'] }]}
        rowActions={(s) => (
          <>
            <RowAction title="Edit" onClick={() => { setEditing(s); setFormOpen(true); }}><Pencil size={16} /></RowAction>
            <RowAction title="Delete" danger onClick={() => confirm({ title: 'Delete supplier?', message: `${s.name} will be removed.`, onConfirm: () => { remove('suppliers', s.id); toast('Supplier deleted', 'success'); } })}><Trash2 size={16} /></RowAction>
          </>
        )}
      />

      {formOpen && (
        <FormModal
          open={formOpen}
          onClose={() => setFormOpen(false)}
          title={editing ? 'Edit Supplier' : 'Add Supplier'}
          subtitle={editing ? editing.id : 'Register a new vendor'}
          fields={fields}
          initial={editing ?? { status: 'Active', rating: 4.5, category: 'Hardware' }}
          submitText={editing ? 'Save' : 'Add Supplier'}
          onSubmit={(v) => {
            if (editing) { update('suppliers', editing.id, v); toast('Supplier updated', 'success'); }
            else { insert('suppliers', { ...(v as object), orders: 0, totalSpend: 0 } as Omit<Supplier, 'id'>, { prefix: 'SUP-', padLen: 3 }); toast('Supplier added', 'success'); }
            setFormOpen(false);
          }}
        />
      )}
    </div>
  );
}
