// issues.js — device issue/return workflow, current assignments, overdue alerts.
import { icon } from '../icons.js';
import { $, $$, esc, fmtDate, daysUntil, badge, avatar, toast, openModal, confirmDialog } from '../ui.js';
import * as store from '../store.js';
import { pageHead, statRow, dataTable, formModal, exportExcel, detailList } from './_shared.js';

export default function render(view) {
  const issues = store.all('issues');
  const active = issues.filter((i) => i.status !== 'Returned');
  const overdue = issues.filter((i) => i.status === 'Overdue');

  view.innerHTML = `<div class="page">
    ${pageHead({ title: 'Device Issues', subtitle: 'Assign devices to employees with acknowledgement and return tracking.', actions: `
      <button class="btn btn-ghost" data-export>${icon('sheet')} Export</button>
      <button class="btn btn-primary" data-add>${icon('plus')} Issue Device</button>` })}
    ${statRow([
      { label: 'Active Assignments', value: active.length, icon: 'issue', color: '#3b82f6' },
      { label: 'Overdue', value: overdue.length, icon: 'clock', color: '#ef4444' },
      { label: 'Returned', value: issues.filter((i) => i.status === 'Returned').length, icon: 'checkCircle', color: '#10b981' },
      { label: 'Acknowledged', value: issues.filter((i) => i.ackSigned).length, icon: 'check', color: '#6366f1' },
    ])}
    <div data-table></div>
  </div>`;

  dataTable({
    mount: $('[data-table]', view), getData: () => store.all('issues'),
    columns: [
      { key: 'id', label: 'Issue ID', sortable: true, render: (i) => `<span class="cell-mono">${esc(i.id)}</span>` },
      { key: 'asset', label: 'Device', sortable: true, render: (i) => `<div><div class="cell-strong">${esc(i.asset)}</div><div class="text-xs text-muted">${esc(i.assetId)}</div></div>` },
      { key: 'employee', label: 'Assigned To', sortable: true, render: (i) => `<div class="cell-user">${avatar(i.employee, 28)}<div><div>${esc(i.employee)}</div><div class="text-xs text-muted">${esc(i.dept)}</div></div></div>` },
      { key: 'issuedOn', label: 'Issued', sortable: true, value: (i) => new Date(i.issuedOn).getTime(), render: (i) => fmtDate(i.issuedOn) },
      { key: 'dueDate', label: 'Due', sortable: true, value: (i) => new Date(i.dueDate).getTime(), render: (i) => dueCell(i) },
      { key: 'ackSigned', label: 'Ack.', render: (i) => i.ackSigned ? `<span class="badge badge-green no-dot">${icon('check')} Signed</span>` : `<span class="badge badge-amber no-dot">Pending</span>` },
      { key: 'status', label: 'Status', render: (i) => badge(i.status) },
    ],
    searchFields: ['id', 'asset', 'assetId', 'employee', 'dept'],
    filters: [{ name: 'status', label: 'Status', get: (i) => i.status, options: ['Issued', 'Overdue', 'Returned'] }, { name: 'dept', label: 'Department', get: (i) => i.dept }],
    rowActions: (i) => `${i.status !== 'Returned' ? `<button class="mini-btn" data-act="return" title="Return">${icon('checkCircle')}</button>` : ''}<button class="mini-btn" data-act="view" title="View">${icon('eye')}</button>`,
    onRow: (i) => viewIssue(i),
    onAction: (act, i) => { if (act === 'view') viewIssue(i); if (act === 'return') returnDevice(i); },
  });

  $('[data-add]', view).addEventListener('click', () => issueForm());
  $('[data-export]', view).addEventListener('click', () => exportExcel('device-issues', issues.map((i) => ({ ID: i.id, Device: i.asset, AssetID: i.assetId, Employee: i.employee, Department: i.dept, IssuedOn: fmtDate(i.issuedOn), DueDate: fmtDate(i.dueDate), Status: i.status, Acknowledged: i.ackSigned ? 'Yes' : 'No', ReturnedOn: i.returnedOn ? fmtDate(i.returnedOn) : '' }))));
}

function dueCell(i) {
  if (i.status === 'Returned') return `<span class="text-muted text-sm">Returned</span>`;
  const d = daysUntil(i.dueDate);
  if (d < 0) return `<span class="badge badge-red no-dot">${Math.abs(d)}d overdue</span>`;
  if (d < 7) return `<span class="badge badge-amber no-dot">${d}d left</span>`;
  return `<span class="text-sm">${fmtDate(i.dueDate)}</span>`;
}

function issueForm() {
  const avail = store.all('assets').filter((a) => a.status === 'Available');
  const emps = store.all('users');
  if (!avail.length) { toast('No available devices to issue', 'warn'); return; }
  formModal({
    title: 'Issue Device', subtitle: 'Assign an available device to an employee', size: 'lg',
    fields: [
      { name: 'assetId', label: 'Device', type: 'select', options: avail.map((a) => ({ value: a.id, label: `${a.name} (${a.id})` })), required: true },
      { name: 'employee', label: 'Employee', type: 'select', options: emps.map((e) => e.name), required: true },
      { name: 'issuedOn', label: 'Issue Date', type: 'date' },
      { name: 'dueDate', label: 'Return Due', type: 'date', required: true },
      { name: 'condition', label: 'Condition', type: 'select', options: ['Excellent', 'Good', 'Fair'] },
      `<div class="field col-span"><label style="display:flex;align-items:center;gap:8px"><input type="checkbox" name="ackSigned" checked style="width:auto"> Digital acknowledgement signed</label></div>`,
    ],
    values: { issuedOn: new Date().toISOString().slice(0, 10), dueDate: new Date(Date.now() + 90 * 86400000).toISOString().slice(0, 10) },
    submitText: 'Issue Device',
    onSubmit: (data, close) => {
      const a = store.byId('assets', data.assetId); const emp = emps.find((e) => e.name === data.employee);
      store.update('assets', a.id, { status: 'Issued', assignedTo: data.employee });
      store.insert('issues', { assetId: a.id, asset: a.name, employee: data.employee, dept: emp?.dept || '—', issuedOn: new Date(data.issuedOn).toISOString(), dueDate: data.dueDate, status: 'Issued', ackSigned: !!data.ackSigned, condition: data.condition, returnedOn: null }, { prefix: 'ISS-', padLen: 4 });
      store.logActivity('issue', 'issued', `Issued ${a.name} to ${data.employee}`, a.id);
      toast('Device issued', 'success'); close();
    },
  });
}

function returnDevice(i) {
  formModal({
    title: 'Return Device', subtitle: `${i.asset} · ${i.employee}`, size: '',
    fields: [
      { name: 'returnCondition', label: 'Return Condition', type: 'select', options: ['Excellent', 'Good', 'Fair', 'Damaged'] },
      { name: 'notes', label: 'Notes', type: 'textarea', span: true, placeholder: 'Any damage or observations…' },
    ],
    values: { returnCondition: 'Good' }, submitText: 'Confirm Return',
    onSubmit: (data, close) => {
      store.update('issues', i.id, { status: 'Returned', returnedOn: new Date().toISOString(), condition: data.returnCondition });
      const a = store.byId('assets', i.assetId);
      if (a) store.update('assets', a.id, { status: data.returnCondition === 'Damaged' ? 'Under Repair' : 'Available', assignedTo: null });
      store.logActivity('issue', 'returned', `${i.asset} returned by ${i.employee}`, i.assetId);
      toast('Device returned', 'success'); close();
    },
  });
}

function viewIssue(i) {
  openModal({
    title: i.asset, subtitle: i.id, size: 'lg',
    body: `<div style="padding:8px 0 16px">
      <div class="flex items-center gap-12" style="margin-bottom:16px">${badge(i.status)}${i.ackSigned ? `<span class="badge badge-green no-dot">${icon('check')} Acknowledged</span>` : `<span class="badge badge-amber no-dot">Ack. pending</span>`}</div>
      ${detailList([
        ['Device', esc(i.asset)], ['Asset ID', `<span class="mono">${esc(i.assetId)}</span>`],
        ['Employee', `<div class="cell-user">${avatar(i.employee, 26)}<span>${esc(i.employee)}</span></div>`], ['Department', esc(i.dept)],
        ['Issued On', fmtDate(i.issuedOn)], ['Due Date', fmtDate(i.dueDate)],
        ['Condition', esc(i.condition)], ['Returned On', i.returnedOn ? fmtDate(i.returnedOn) : '—'],
      ])}
    </div>`,
    footer: `<button class="btn btn-ghost" data-close>Close</button>${i.status !== 'Returned' ? `<button class="btn btn-primary" data-ret>${icon('checkCircle')} Process Return</button>` : ''}`,
    onMount(el, close) { const b = $('[data-ret]', el); if (b) b.addEventListener('click', () => { close(); returnDevice(i); }); },
  });
}
