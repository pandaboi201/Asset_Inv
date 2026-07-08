// parts.js — spare parts inventory, usage, stock deduction.
import { icon } from '../icons.js';
import { $, esc, fmtMoney, badge, toast, confirmDialog } from '../ui.js';
import * as store from '../store.js';
import { pageHead, statRow, dataTable, actBtns, formModal, exportExcel } from './_shared.js';

export default function render(view) {
  const parts = store.all('parts');
  const low = parts.filter((p) => p.qty <= p.minStock).length;
  const totalValue = parts.reduce((a, p) => a + p.qty * p.cost, 0);
  view.innerHTML = `<div class="page">
    ${pageHead({ title: 'Parts Management', subtitle: 'Spare parts inventory with automatic stock deduction on repairs.', actions: `
      <button class="btn btn-ghost" data-export>${icon('sheet')} Export</button>
      <button class="btn btn-primary" data-add>${icon('plus')} Add Part</button>` })}
    ${statRow([
      { label: 'Total Parts', value: parts.length, icon: 'parts', color: '#6366f1' },
      { label: 'Stock Value', value: fmtMoney(totalValue), icon: 'dollar', color: '#a855f7' },
      { label: 'Low Stock', value: low, icon: 'alert', color: '#f59e0b' },
      { label: 'Total Used', value: parts.reduce((a, p) => a + p.used, 0), icon: 'wrench', color: '#06b6d4' },
    ])}
    <div data-table></div>
  </div>`;

  dataTable({
    mount: $('[data-table]', view), getData: () => store.all('parts'),
    columns: [
      { key: 'name', label: 'Part', sortable: true, render: (p) => `<div><div class="cell-strong">${esc(p.name)}</div><div class="text-xs text-muted">${esc(p.id)} · ${esc(p.location)}</div></div>` },
      { key: 'qty', label: 'In Stock', sortable: true, render: (p) => `<div class="flex items-center gap-8"><b>${p.qty}</b>${p.qty <= p.minStock ? badge(p.qty === 0 ? 'Out of Stock' : 'Low Stock') : ''}</div>` },
      { key: 'minStock', label: 'Min', render: (p) => p.minStock },
      { key: 'cost', label: 'Unit Cost', sortable: true, value: (p) => p.cost, render: (p) => fmtMoney(p.cost) },
      { key: 'used', label: 'Times Used', sortable: true, render: (p) => p.used },
      { key: 'supplier', label: 'Supplier', render: (p) => `<span class="text-sm">${esc(p.supplier)}</span>` },
    ],
    searchFields: ['name', 'id', 'supplier'],
    filters: [{ name: 'stock', label: 'Stock', get: (p) => p.qty === 0 ? 'Out of Stock' : p.qty <= p.minStock ? 'Low Stock' : 'In Stock', options: ['In Stock', 'Low Stock', 'Out of Stock'] }],
    rowActions: (p) => `<button class="mini-btn" data-act="restock" title="Restock">${icon('arrowDown')}</button>` + actBtns(p, { view: false }),
    onAction: (act, p) => {
      if (act === 'edit') openForm(p);
      if (act === 'restock') restock(p);
      if (act === 'delete') confirmDialog({ title: 'Delete part?', message: `${p.name} will be removed.`, onConfirm: () => { store.remove('parts', p.id); toast('Part deleted', 'success'); } });
    },
  });
  $('[data-add]', view).addEventListener('click', () => openForm());
  $('[data-export]', view).addEventListener('click', () => exportExcel('parts', parts.map((p) => ({ ID: p.id, Name: p.name, Qty: p.qty, MinStock: p.minStock, UnitCost: p.cost, TimesUsed: p.used, Supplier: p.supplier, Location: p.location }))));
}

function openForm(part) {
  const isEdit = !!part;
  formModal({
    title: isEdit ? 'Edit Part' : 'Add Spare Part', subtitle: isEdit ? part.id : 'Register a new spare part', size: 'lg',
    fields: [
      { name: 'name', label: 'Part Name', required: true },
      { name: 'cost', label: 'Unit Cost ($)', type: 'number', min: 0, required: true },
      { name: 'qty', label: 'Quantity', type: 'number', min: 0, required: true },
      { name: 'minStock', label: 'Minimum Stock', type: 'number', min: 0 },
      { name: 'supplier', label: 'Supplier', type: 'select', options: store.all('suppliers').map((s) => s.name) },
      { name: 'location', label: 'Storage Location', placeholder: 'e.g. Parts Bin A' },
    ],
    values: part || { minStock: 5 },
    submitText: isEdit ? 'Save' : 'Add Part',
    onSubmit: (data, close) => {
      if (isEdit) { store.update('parts', part.id, data); toast('Part updated', 'success'); }
      else { store.insert('parts', { ...data, used: 0 }, { prefix: 'PRT-', padLen: 3 }); toast('Part added', 'success'); }
      close();
    },
  });
}

function restock(part) {
  formModal({
    title: 'Restock Part', subtitle: part.name, size: '',
    fields: [{ name: 'add', label: 'Quantity to Add', type: 'number', min: 1, required: true }],
    values: { add: part.minStock }, submitText: 'Restock',
    onSubmit: (data, close) => {
      store.update('parts', part.id, { qty: part.qty + (Number(data.add) || 0) });
      store.logActivity('parts', 'restocked', `Restocked ${data.add} × ${part.name}`);
      toast('Part restocked', 'success'); close();
    },
  });
}
