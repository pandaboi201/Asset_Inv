import { useState } from 'react';
import { Plus, Sheet, RefreshCw, ArrowDown, ArrowUp, Pencil, Trash2, Package, DollarSign, AlertTriangle, Box } from 'lucide-react';
import { useStore } from '@/lib/store';
import type { InventoryItem } from '@/types';
import { PageHeader } from '@/components/ui/PageHeader';
import { StatCard } from '@/components/ui/StatCard';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader, CardBody } from '@/components/ui/Card';
import { DataTable, RowAction, type Column } from '@/components/ui/DataTable';
import { StatusBadge } from '@/components/ui/Badge';
import { FormModal } from '@/components/ui/FormModal';
import type { FieldConfig } from '@/components/ui/Field';
import { confirm } from '@/components/ui/confirm';
import { toast } from '@/components/ui/toast';
import { DonutStat, BarStat, PALETTE } from '@/components/charts/Charts';
import { money, dateTime } from '@/lib/format';
import { exportExcel } from '@/lib/export';
import { cn } from '@/lib/utils';

const CATS = ['Peripherals', 'Cables', 'Storage', 'Memory', 'Consumables', 'Networking', 'Power'];
const UNITS = ['pcs', 'm', 'packs', 'kits', 'tubes'];
const LOCS = ['Store Room A', 'Store Room B', 'Warehouse'];
type Tab = 'items' | 'tx' | 'analytics';

export function Inventory() {
  const db = useStore((s) => s.db);
  const insert = useStore((s) => s.insert);
  const update = useStore((s) => s.update);
  const remove = useStore((s) => s.remove);
  const logActivity = useStore((s) => s.logActivity);
  const pushNotification = useStore((s) => s.pushNotification);
  const session = useStore((s) => s.session);

  const [tab, setTab] = useState<Tab>('items');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<InventoryItem | null>(null);
  const [txOpen, setTxOpen] = useState(false);
  const [txItem, setTxItem] = useState<InventoryItem | null>(null);
  const [txType, setTxType] = useState<'IN' | 'OUT'>('IN');

  const inv = db.inventory;
  const totalValue = inv.reduce((a, i) => a + i.value, 0);
  const low = inv.filter((i) => i.qty <= i.minStock).length;
  const out = inv.filter((i) => i.qty === 0).length;

  const openTx = (item: InventoryItem | null, type: 'IN' | 'OUT') => { setTxItem(item); setTxType(type); setTxOpen(true); };

  const itemColumns: Column<InventoryItem>[] = [
    { key: 'name', label: 'Item', sortable: true, render: (i) => (<div><div className="font-semibold">{i.name}</div><div className="text-xs text-muted">{i.id} · {i.location}</div></div>) },
    { key: 'category', label: 'Category', sortable: true, render: (i) => <span className="chip">{i.category}</span> },
    { key: 'qty', label: 'Stock Level', sortable: true, render: (i) => <StockCell item={i} /> },
    { key: 'unitCost', label: 'Unit Cost', sortable: true, align: 'right', sortValue: (i) => i.unitCost, render: (i) => money(i.unitCost) },
    { key: 'value', label: 'Total Value', sortable: true, align: 'right', sortValue: (i) => i.value, render: (i) => <b>{money(i.value)}</b> },
    { key: 'supplier', label: 'Supplier', render: (i) => <span className="text-sm">{i.supplier}</span> },
  ];

  const fields: FieldConfig[] = [
    { name: 'name', label: 'Item Name', required: true },
    { name: 'category', label: 'Category', type: 'select', options: CATS },
    { name: 'qty', label: 'Current Quantity', type: 'number', min: 0, required: true },
    { name: 'unit', label: 'Unit', type: 'select', options: UNITS },
    { name: 'minStock', label: 'Minimum Stock', type: 'number', min: 0, required: true },
    { name: 'unitCost', label: 'Unit Cost ($)', type: 'number', min: 0, step: '0.01', required: true },
    { name: 'supplier', label: 'Supplier', type: 'select', options: db.suppliers.map((x) => x.name) },
    { name: 'location', label: 'Location', type: 'select', options: LOCS },
  ];

  const submitItem = (v: Record<string, unknown>) => {
    const value = (Number(v.qty) || 0) * (Number(v.unitCost) || 0);
    if (editing) { update('inventory', editing.id, { ...v, value }); toast('Item updated', 'success'); }
    else { insert('inventory', { ...(v as object), value, lastRestock: new Date().toISOString() } as Omit<InventoryItem, 'id'>, { prefix: 'INV-', padLen: 3 }); logActivity('inventory', 'added', `Added ${v.name}`); toast('Item added', 'success'); }
    setFormOpen(false);
  };

  const submitTx = (v: Record<string, unknown>) => {
    const it = db.inventory.find((i) => i.id === v.itemId);
    if (!it) return setTxOpen(false);
    const q = Number(v.qty) || 0;
    const newQty = v.type === 'IN' ? it.qty + q : Math.max(0, it.qty - q);
    update('inventory', it.id, { qty: newQty, value: newQty * it.unitCost, lastRestock: v.type === 'IN' ? new Date().toISOString() : it.lastRestock });
    insert('invTx', { item: it.name, itemId: it.id, type: v.type as 'IN' | 'OUT', qty: q, by: session?.name ?? 'System', date: new Date().toISOString(), ref: (v.ref as string) || (v.type === 'IN' ? 'PO-' + String(Date.now()).slice(-4) : 'REQ-' + String(Date.now()).slice(-4)), note: (v.note as string) || '' }, { prefix: 'TX-', padLen: 4 });
    logActivity('inventory', v.type === 'IN' ? 'restocked' : 'issued', `${v.type} ${q} ${it.unit} of ${it.name}`);
    if (newQty <= it.minStock) pushNotification({ type: 'error', icon: 'Package', title: 'Low stock alert', text: `${it.name} is at ${newQty} ${it.unit}` });
    toast('Transaction recorded', 'success');
    setTxOpen(false);
  };

  return (
    <div className="p-6 lg:p-8 max-w-[1560px] mx-auto pb-16">
      <PageHeader
        title="Inventory"
        subtitle="Track consumables and stock levels with automated reorder alerts."
        actions={
          <>
            <Button variant="ghost" onClick={() => { exportExcel('inventory', inv.map((i) => ({ ID: i.id, Item: i.name, Category: i.category, Qty: i.qty, Unit: i.unit, MinStock: i.minStock, UnitCost: i.unitCost, Value: i.value, Supplier: i.supplier, Location: i.location }))); toast('Exported to Excel', 'success'); }}><Sheet size={16} /> Export</Button>
            <Button variant="ghost" onClick={() => openTx(null, 'IN')}><RefreshCw size={16} /> Stock In/Out</Button>
            <Button onClick={() => { setEditing(null); setFormOpen(true); }}><Plus size={16} /> Add Item</Button>
          </>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-5">
        <StatCard label="Total SKUs" value={inv.length} icon={Package} color="#06b6d4" index={0} />
        <StatCard label="Inventory Value" value={money(totalValue)} icon={DollarSign} color="#a855f7" index={1} />
        <StatCard label="Low Stock" value={low} icon={AlertTriangle} color="#f59e0b" index={2} />
        <StatCard label="Out of Stock" value={out} icon={Box} color="#ef4444" index={3} />
      </div>

      <Tabs tab={tab} onChange={(t) => setTab(t as Tab)} tabs={[['items', 'Stock Items'], ['tx', 'Transactions'], ['analytics', 'Analytics']]} />

      {tab === 'items' && (
        <DataTable
          data={inv}
          columns={itemColumns}
          searchable={['name', 'id', 'category', 'supplier']}
          filters={[
            { name: 'category', label: 'Category', get: (i) => i.category },
            { name: 'stock', label: 'Stock', get: (i) => (i.qty === 0 ? 'Out of Stock' : i.qty <= i.minStock ? 'Low Stock' : 'In Stock'), options: ['In Stock', 'Low Stock', 'Out of Stock'] },
          ]}
          rowActions={(i) => (
            <>
              <RowAction title="Stock In" onClick={() => openTx(i, 'IN')}><ArrowDown size={16} /></RowAction>
              <RowAction title="Stock Out" onClick={() => openTx(i, 'OUT')}><ArrowUp size={16} /></RowAction>
              <RowAction title="Edit" onClick={() => { setEditing(i); setFormOpen(true); }}><Pencil size={16} /></RowAction>
              <RowAction title="Delete" danger onClick={() => confirm({ title: 'Delete item?', message: `${i.name} will be removed.`, onConfirm: () => { remove('inventory', i.id); toast('Item deleted', 'success'); } })}><Trash2 size={16} /></RowAction>
            </>
          )}
        />
      )}

      {tab === 'tx' && (
        <DataTable
          data={db.invTx}
          columns={[
            { key: 'date', label: 'Date', sortable: true, sortValue: (t) => +new Date(t.date), render: (t) => dateTime(t.date) },
            { key: 'item', label: 'Item', sortable: true, render: (t) => t.item },
            { key: 'type', label: 'Type', render: (t) => <span className={cn('inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full', t.type === 'IN' ? 'text-success bg-success/15' : 'text-info bg-info/15')}>{t.type === 'IN' ? <ArrowDown size={12} /> : <ArrowUp size={12} />}{t.type}</span> },
            { key: 'qty', label: 'Quantity', sortable: true, render: (t) => <b className={t.type === 'IN' ? 'text-success' : 'text-info'}>{t.type === 'IN' ? '+' : '-'}{t.qty}</b> },
            { key: 'ref', label: 'Reference', render: (t) => <span className="font-mono text-xs">{t.ref}</span> },
            { key: 'by', label: 'By', render: (t) => t.by },
            { key: 'note', label: 'Note', render: (t) => <span className="text-sm text-soft">{t.note}</span> },
          ]}
          searchable={['item', 'ref', 'by', 'note']}
          filters={[{ name: 'type', label: 'Type', get: (t) => t.type, options: ['IN', 'OUT'] }]}
        />
      )}

      {tab === 'analytics' && <InventoryAnalytics inv={inv} />}

      {formOpen && (
        <FormModal open={formOpen} onClose={() => setFormOpen(false)} title={editing ? 'Edit Item' : 'Add Inventory Item'} subtitle={editing ? editing.id : 'Create a new stock line'} fields={fields} initial={editing ?? { unit: 'pcs', category: 'Peripherals' }} submitText={editing ? 'Save' : 'Add Item'} onSubmit={submitItem} />
      )}
      {txOpen && (
        <FormModal
          open={txOpen}
          onClose={() => setTxOpen(false)}
          title="Stock Transaction"
          subtitle="Record stock movement"
          size="md"
          fields={[
            { name: 'itemId', label: 'Item', type: 'select', options: inv.map((i) => ({ value: i.id, label: `${i.name} (${i.qty} ${i.unit})` })), required: true },
            { name: 'type', label: 'Type', type: 'select', options: [{ value: 'IN', label: 'Stock In (+)' }, { value: 'OUT', label: 'Stock Out (-)' }] },
            { name: 'qty', label: 'Quantity', type: 'number', min: 1, required: true },
            { name: 'ref', label: 'Reference', placeholder: 'PO / Request no.' },
            { name: 'note', label: 'Note', type: 'textarea', colSpan: true },
          ]}
          initial={{ itemId: txItem?.id ?? inv[0]?.id, type: txType }}
          submitText="Record Transaction"
          onSubmit={submitTx}
        />
      )}
    </div>
  );
}

function StockCell({ item }: { item: InventoryItem }) {
  const pct = Math.min(100, (item.qty / (item.minStock * 2.5)) * 100);
  const color = item.qty === 0 ? '#ef4444' : item.qty <= item.minStock ? '#f59e0b' : '#10b981';
  return (
    <div className="min-w-[150px]">
      <div className="flex items-center justify-between mb-1"><b>{item.qty} {item.unit}</b>{item.qty <= item.minStock && <StatusBadge status={item.qty === 0 ? 'Out of Stock' : 'Low Stock'} dot={false} />}</div>
      <div className="h-[7px] rounded-full bg-surface3 overflow-hidden"><div className="h-full rounded-full transition-all duration-700" style={{ width: `${pct}%`, background: color }} /></div>
      <div className="text-xs text-muted mt-0.5">Min: {item.minStock}</div>
    </div>
  );
}

function InventoryAnalytics({ inv }: { inv: InventoryItem[] }) {
  const byCat: Record<string, number> = {};
  inv.forEach((i) => (byCat[i.category] = (byCat[i.category] || 0) + i.value));
  const catData = Object.entries(byCat).map(([label, value], i) => ({ label, value: Math.round(value), color: PALETTE[i % PALETTE.length] }));
  const topValue = [...inv].sort((a, b) => b.value - a.value).slice(0, 8);
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <Card>
        <CardHeader title="Inventory Value by Category" subtitle="Distribution of stock value" />
        <CardBody><DonutStat data={catData} centerValue={money(inv.reduce((s, i) => s + i.value, 0))} centerLabel="Total" /></CardBody>
      </Card>
      <Card>
        <CardHeader title="Top Items by Value" subtitle="Highest value stock lines" />
        <CardBody><BarStat data={topValue.map((i) => ({ label: i.name.slice(0, 8), value: i.value }))} color="#a855f7" height={260} /></CardBody>
      </Card>
    </div>
  );
}

export function Tabs({ tab, onChange, tabs }: { tab: string; onChange: (t: string) => void; tabs: string[][] }) {
  return (
    <div className="flex gap-1 border-b border-border mb-5 overflow-x-auto">
      {tabs.map((t) => {
        const [key, label] = t;
        return (
          <button
            key={key}
            onClick={() => onChange(key)}
            className={cn('px-4 py-2.5 text-sm font-semibold whitespace-nowrap relative transition-colors', tab === key ? 'text-primary' : 'text-muted hover:text-content')}
          >
            {label}
            {tab === key && <span className="absolute bottom-[-1px] left-0 right-0 h-0.5 bg-primary rounded-t" />}
          </button>
        );
      })}
    </div>
  );
}
