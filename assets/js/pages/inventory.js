// inventory.js — stock management, transactions, valuation, low-stock alerts.
import { icon } from '../icons.js';
import { $, $$, esc, fmtMoney, fmtDate, fmtDateTime, badge, toast, confirmDialog } from '../ui.js';
import { barChart, donutChart } from '../charts.js';
import * as store from '../store.js';
import { pageHead, statRow, dataTable, actBtns, formModal, card, exportExcel, exportPDF } from './_shared.js';

const CATS = ['Peripherals', 'Cables', 'Storage', 'Memory', 'Consumables', 'Networking', 'Power'];
const UNITS = ['pcs', 'm', 'packs', 'kits', 'tubes'];
const LOCS = ['Store Room A', 'Store Room B', 'Warehouse'];

export default function render(view) {
  const inv = store.all('inventory');
  const totalValue = inv.reduce((s, i) => s + i.value, 0);
  const low = inv.filter((i) => i.qty <= i.minStock).length;
  const out = inv.filter((i) => i.qty === 0).length;

  view.innerHTML = `<div class="page">
    ${pageHead({ title: 'Inventory', subtitle: 'Track consumables and stock levels with automated reorder alerts.', actions: `
      <button class="btn btn-ghost" data-export>${icon('sheet')} Export</button>
      <button class="btn btn-ghost" data-tx>${icon('refresh')} Stock In/Out</button>
      <button class="btn btn-primary" data-add>${icon('plus')} Add Item</button>` })}
    ${statRow([
      { label: 'Total SKUs', value: inv.length, icon: 'inventory', color: '#06b6d4' },
      { label: 'Inventory Value', value: fmtMoney(totalValue), icon: 'dollar', color: '#a855f7' },
      { label: 'Low Stock', value: low, icon: 'alert', color: '#f59e0b' },
      { label: 'Out of Stock', value: out, icon: 'box', color: '#ef4444' },
    ])}
    <div class="tabs" data-tabs>
      <div class="tab active" data-tab="items">Stock Items</div>
      <div class="tab" data-tab="tx">Transactions</div>
      <div class="tab" data-tab="analytics">Analytics</div>
    </div>
    <div data-panel></div>
  </div>`;

  const panel = $('[data-panel]', view);
  const tabs = { items: () => itemsTab(panel), tx: () => txTab(panel), analytics: () => analyticsTab(panel) };
  $$('[data-tab]', view).forEach((t) => t.addEventListener('click', () => {
    $$('[data-tab]', view).forEach((x) => x.classList.remove('active')); t.classList.add('active');
    panel.innerHTML = ''; tabs[t.dataset.tab]();
  }));
  tabs.items();

  $('[data-add]', view).addEventListener('click', () => openForm());
  $('[data-tx]', view).addEventListener('click', () => openTx());
  $('[data-export]', view).addEventListener('click', () => exportExcel('inventory', inv.map((i) => ({ ID: i.id, Item: i.name, Category: i.category, Qty: i.qty, Unit: i.unit, MinStock: i.minStock, UnitCost: i.unitCost, Value: i.value, Supplier: i.supplier, Location: i.location }))));
}

function itemsTab(panel) {
  dataTable({
    mount: panel, getData: () => store.all('inventory'),
    columns: [
      { key: 'name', label: 'Item', sortable: true, render: (i) => `<div><div class="cell-strong">${esc(i.name)}</div><div class="text-xs text-muted">${esc(i.id)} · ${esc(i.location)}</div></div>` },
      { key: 'category', label: 'Category', sortable: true, render: (i) => `<span class="chip">${esc(i.category)}</span>` },
      { key: 'qty', label: 'Stock Level', sortable: true, render: (i) => stockCell(i) },
      { key: 'unitCost', label: 'Unit Cost', sortable: true, value: (i) => i.unitCost, render: (i) => fmtMoney(i.unitCost) },
      { key: 'value', label: 'Total Value', sortable: true, value: (i) => i.value, render: (i) => `<b>${fmtMoney(i.value)}</b>` },
      { key: 'supplier', label: 'Supplier', render: (i) => `<span class="text-sm">${esc(i.supplier)}</span>` },
    ],
    searchFields: ['name', 'id', 'category', 'supplier'],
    filters: [{ name: 'category', label: 'Category', get: (i) => i.category }, { name: 'stock', label: 'Stock', get: (i) => i.qty === 0 ? 'Out of Stock' : i.qty <= i.minStock ? 'Low Stock' : 'In Stock', options: ['In Stock', 'Low Stock', 'Out of Stock'] }],
    rowActions: (i) => `<button class="mini-btn" data-act="in" title="Stock In">${icon('arrowDown')}</button><button class="mini-btn" data-act="out" title="Stock Out">${icon('arrowUp')}</button>` + actBtns(i, { view: false }),
    onAction: (act, i) => {
      if (act === 'edit') openForm(i);
      if (act === 'in') openTx(i, 'IN');
      if (act === 'out') openTx(i, 'OUT');
      if (act === 'delete') confirmDialog({ title: 'Delete item?', message: `${i.name} will be removed from inventory.`, onConfirm: () => { store.remove('inventory', i.id); toast('Item deleted', 'success'); } });
    },
  });
}

function stockCell(i) {
  const pct = Math.min(100, (i.qty / (i.minStock * 2.5)) * 100);
  const color = i.qty === 0 ? '#ef4444' : i.qty <= i.minStock ? '#f59e0b' : '#10b981';
  return `<div style="min-width:150px">
    <div class="flex items-center justify-between" style="margin-bottom:4px"><b>${i.qty} ${esc(i.unit)}</b>${i.qty <= i.minStock ? badge(i.qty === 0 ? 'Out of Stock' : 'Low Stock') : ''}</div>
    <div class="progress"><span style="width:${pct}%;background:${color}"></span></div>
    <div class="text-xs text-muted" style="margin-top:3px">Min: ${i.minStock}</div>
  </div>`;
}

function txTab(panel) {
  dataTable({
    mount: panel, getData: () => store.all('invTx'),
    columns: [
      { key: 'date', label: 'Date', sortable: true, value: (t) => new Date(t.date).getTime(), render: (t) => fmtDateTime(t.date) },
      { key: 'item', label: 'Item', sortable: true, render: (t) => esc(t.item) },
      { key: 'type', label: 'Type', render: (t) => `<span class="badge badge-${t.type === 'IN' ? 'green' : 'blue'} no-dot">${t.type === 'IN' ? icon('arrowDown') : icon('arrowUp')} ${t.type}</span>` },
      { key: 'qty', label: 'Quantity', sortable: true, render: (t) => `<b style="color:${t.type === 'IN' ? 'var(--success)' : 'var(--info)'}">${t.type === 'IN' ? '+' : '-'}${t.qty}</b>` },
      { key: 'ref', label: 'Reference', render: (t) => `<span class="cell-mono">${esc(t.ref)}</span>` },
      { key: 'by', label: 'By', render: (t) => esc(t.by) },
      { key: 'note', label: 'Note', render: (t) => `<span class="text-sm text-soft">${esc(t.note)}</span>` },
    ],
    searchFields: ['item', 'ref', 'by', 'note'],
    filters: [{ name: 'type', label: 'Type', get: (t) => t.type, options: ['IN', 'OUT'] }],
  });
}

function analyticsTab(panel) {
  const inv = store.all('inventory');
  const byCat = {};
  inv.forEach((i) => (byCat[i.category] = (byCat[i.category] || 0) + i.value));
  const catData = Object.entries(byCat).map(([label, value]) => ({ label, value: Math.round(value) }));
  const topValue = inv.slice().sort((a, b) => b.value - a.value).slice(0, 8);
  panel.innerHTML = `<div class="grid grid-2">
    ${card('Inventory Value by Category', `<div data-c1></div>`, { sub: 'Distribution of stock value' })}
    ${card('Top Items by Value', `<div data-c2></div>`, { sub: 'Highest value stock lines' })}
  </div>`;
  donutChart($('[data-c1]', panel), { data: catData, size: 220, thickness: 26, centerValue: fmtMoney(inv.reduce((s, i) => s + i.value, 0)).replace('$', '$'), centerLabel: 'Total' });
  barChart($('[data-c2]', panel), { data: topValue.map((i) => ({ label: i.name.slice(0, 8), value: i.value })), height: 260, color: '#a855f7' });
}

function openForm(item) {
  const isEdit = !!item;
  formModal({
    title: isEdit ? 'Edit Item' : 'Add Inventory Item', subtitle: isEdit ? item.id : 'Create a new stock line', size: 'lg',
    fields: [
      { name: 'name', label: 'Item Name', required: true },
      { name: 'category', label: 'Category', type: 'select', options: CATS },
      { name: 'qty', label: 'Current Quantity', type: 'number', min: 0, required: true },
      { name: 'unit', label: 'Unit', type: 'select', options: UNITS },
      { name: 'minStock', label: 'Minimum Stock', type: 'number', min: 0, required: true },
      { name: 'unitCost', label: 'Unit Cost ($)', type: 'number', min: 0, step: '0.01', required: true },
      { name: 'supplier', label: 'Supplier', type: 'select', options: store.all('suppliers').map((s) => s.name) },
      { name: 'location', label: 'Location', type: 'select', options: LOCS },
    ],
    values: item || { unit: 'pcs', category: 'Peripherals' },
    submitText: isEdit ? 'Save' : 'Add Item',
    onSubmit: (data, close) => {
      data.value = (Number(data.qty) || 0) * (Number(data.unitCost) || 0);
      if (isEdit) { store.update('inventory', item.id, data); toast('Item updated', 'success'); }
      else { data.lastRestock = new Date().toISOString(); store.insert('inventory', data, { prefix: 'INV-', padLen: 3 }); store.logActivity('inventory', 'added', `Added ${data.name}`); toast('Item added', 'success'); }
      close();
    },
  });
}

function openTx(item, type = 'IN') {
  const items = store.all('inventory');
  formModal({
    title: 'Stock Transaction', subtitle: 'Record stock movement', size: '',
    fields: [
      { name: 'itemId', label: 'Item', type: 'select', options: items.map((i) => ({ value: i.id, label: `${i.name} (${i.qty} ${i.unit})` })), required: true },
      { name: 'type', label: 'Type', type: 'select', options: [{ value: 'IN', label: 'Stock In (+)' }, { value: 'OUT', label: 'Stock Out (-)' }] },
      { name: 'qty', label: 'Quantity', type: 'number', min: 1, required: true },
      { name: 'ref', label: 'Reference', placeholder: 'PO / Request no.' },
      { name: 'note', label: 'Note', type: 'textarea', span: true },
    ],
    values: { itemId: item?.id, type },
    submitText: 'Record Transaction',
    onSubmit: (data, close) => {
      const it = store.byId('inventory', data.itemId);
      if (!it) return close();
      const q = Number(data.qty) || 0;
      const newQty = data.type === 'IN' ? it.qty + q : Math.max(0, it.qty - q);
      store.update('inventory', it.id, { qty: newQty, value: newQty * it.unitCost, lastRestock: data.type === 'IN' ? new Date().toISOString() : it.lastRestock });
      store.insert('invTx', { item: it.name, itemId: it.id, type: data.type, qty: q, by: (store.session()?.name || 'System'), date: new Date().toISOString(), ref: data.ref || (data.type === 'IN' ? 'PO-' + Date.now().toString().slice(-4) : 'REQ-' + Date.now().toString().slice(-4)), note: data.note || '' }, { prefix: 'TX-', padLen: 4 });
      store.logActivity('inventory', data.type === 'IN' ? 'restocked' : 'issued', `${data.type} ${q} ${it.unit} of ${it.name}`);
      if (newQty <= it.minStock) store.pushNotification({ type: 'error', icon: 'inventory', title: 'Low stock alert', text: `${it.name} is at ${newQty} ${it.unit}` });
      toast('Transaction recorded', 'success');
      close();
    },
  });
}
