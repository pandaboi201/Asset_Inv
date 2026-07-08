// suppliers.js — supplier / vendor management.
import { icon } from '../icons.js';
import { $, esc, fmtMoney, badge, avatar, toast, confirmDialog } from '../ui.js';
import * as store from '../store.js';
import { pageHead, statRow, dataTable, actBtns, formModal, exportExcel } from './_shared.js';

const CATS = ['Hardware', 'Networking', 'Peripherals', 'Components', 'Services'];

export default function render(view) {
  const sups = store.all('suppliers');
  view.innerHTML = `<div class="page">
    ${pageHead({ title: 'Suppliers', subtitle: 'Manage vendors, purchase relationships, and procurement records.', actions: `
      <button class="btn btn-ghost" data-export>${icon('sheet')} Export</button>
      <button class="btn btn-primary" data-add>${icon('plus')} Add Supplier</button>` })}
    ${statRow([
      { label: 'Total Suppliers', value: sups.length, icon: 'truck', color: '#6366f1' },
      { label: 'Active', value: sups.filter((s) => s.status === 'Active').length, icon: 'checkCircle', color: '#10b981' },
      { label: 'Total Spend', value: fmtMoney(sups.reduce((a, s) => a + s.totalSpend, 0)), icon: 'dollar', color: '#a855f7' },
      { label: 'Total Orders', value: sups.reduce((a, s) => a + s.orders, 0), icon: 'box', color: '#06b6d4' },
    ])}
    <div data-table></div>
  </div>`;

  dataTable({
    mount: $('[data-table]', view), getData: () => store.all('suppliers'),
    columns: [
      { key: 'name', label: 'Supplier', sortable: true, render: (s) => `<div class="cell-user">${avatar(s.name, 32)}<div><div class="cell-strong">${esc(s.name)}</div><div class="text-xs text-muted">${esc(s.id)}</div></div></div>` },
      { key: 'contact', label: 'Contact', render: (s) => `<div><div>${esc(s.contact)}</div><div class="text-xs text-muted">${esc(s.email)}</div></div>` },
      { key: 'category', label: 'Category', sortable: true, render: (s) => `<span class="chip">${esc(s.category)}</span>` },
      { key: 'rating', label: 'Rating', sortable: true, value: (s) => Number(s.rating), render: (s) => `<span class="fw-600">${icon('star')} ${s.rating}</span>` },
      { key: 'orders', label: 'Orders', sortable: true, render: (s) => s.orders },
      { key: 'totalSpend', label: 'Total Spend', sortable: true, value: (s) => s.totalSpend, render: (s) => `<b>${fmtMoney(s.totalSpend)}</b>` },
      { key: 'status', label: 'Status', render: (s) => badge(s.status) },
    ],
    searchFields: ['name', 'contact', 'email', 'category', 'id'],
    filters: [{ name: 'category', label: 'Category', get: (s) => s.category }, { name: 'status', label: 'Status', get: (s) => s.status, options: ['Active', 'Inactive'] }],
    rowActions: (s) => actBtns(s, { view: false }),
    onAction: (act, s) => {
      if (act === 'edit') openForm(s);
      if (act === 'delete') confirmDialog({ title: 'Delete supplier?', message: `${s.name} will be removed.`, onConfirm: () => { store.remove('suppliers', s.id); toast('Supplier deleted', 'success'); } });
    },
  });
  $('[data-add]', view).addEventListener('click', () => openForm());
  $('[data-export]', view).addEventListener('click', () => exportExcel('suppliers', sups.map((s) => ({ ID: s.id, Name: s.name, Contact: s.contact, Email: s.email, Phone: s.phone, Category: s.category, Rating: s.rating, Orders: s.orders, TotalSpend: s.totalSpend, Status: s.status }))));
}

function openForm(sup) {
  const isEdit = !!sup;
  formModal({
    title: isEdit ? 'Edit Supplier' : 'Add Supplier', subtitle: isEdit ? sup.id : 'Register a new vendor', size: 'lg',
    fields: [
      { name: 'name', label: 'Company Name', required: true },
      { name: 'category', label: 'Category', type: 'select', options: CATS },
      { name: 'contact', label: 'Contact Person' },
      { name: 'email', label: 'Email', type: 'email' },
      { name: 'phone', label: 'Phone' },
      { name: 'rating', label: 'Rating (1-5)', type: 'number', min: 1, step: '0.1' },
      { name: 'status', label: 'Status', type: 'select', options: ['Active', 'Inactive'] },
    ],
    values: sup || { status: 'Active', rating: 4.5, category: 'Hardware' },
    submitText: isEdit ? 'Save' : 'Add Supplier',
    onSubmit: (data, close) => {
      if (isEdit) { store.update('suppliers', sup.id, data); toast('Supplier updated', 'success'); }
      else { store.insert('suppliers', { ...data, orders: 0, totalSpend: 0 }, { prefix: 'SUP-', padLen: 3 }); toast('Supplier added', 'success'); }
      close();
    },
  });
}
