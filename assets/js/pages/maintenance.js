// maintenance.js — preventive/corrective scheduling with calendar & history.
import { icon } from '../icons.js';
import { $, $$, esc, fmtDate, fmtMoney, badge, toast, confirmDialog } from '../ui.js';
import * as store from '../store.js';
import { pageHead, statRow, dataTable, formModal, card, exportExcel } from './_shared.js';

const TYPES = ['Preventive', 'Corrective'];
const STATUSES = ['Scheduled', 'In Progress', 'Completed', 'Overdue'];

export default function render(view) {
  const m = store.all('maintenance');
  view.innerHTML = `<div class="page">
    ${pageHead({ title: 'Maintenance', subtitle: 'Schedule preventive and corrective maintenance with technician assignment.', actions: `
      <button class="btn btn-ghost" data-export>${icon('sheet')} Export</button>
      <button class="btn btn-primary" data-add>${icon('plus')} Schedule Maintenance</button>` })}
    ${statRow([
      { label: 'Scheduled', value: m.filter((x) => x.status === 'Scheduled').length, icon: 'calendar', color: '#3b82f6' },
      { label: 'Overdue', value: m.filter((x) => x.status === 'Overdue').length, icon: 'clock', color: '#ef4444' },
      { label: 'Completed', value: m.filter((x) => x.status === 'Completed').length, icon: 'checkCircle', color: '#10b981' },
      { label: 'Total Cost', value: fmtMoney(m.reduce((a, x) => a + x.cost, 0)), icon: 'dollar', color: '#a855f7' },
    ])}
    <div class="tabs">
      <div class="tab active" data-tab="list">List</div>
      <div class="tab" data-tab="calendar">Calendar</div>
    </div>
    <div data-panel></div>
  </div>`;

  const panel = $('[data-panel]', view);
  const tabs = { list: () => listTab(panel), calendar: () => calendarTab(panel) };
  $$('[data-tab]', view).forEach((t) => t.addEventListener('click', () => { $$('[data-tab]', view).forEach((x) => x.classList.remove('active')); t.classList.add('active'); panel.innerHTML = ''; tabs[t.dataset.tab](); }));
  listTab(panel);
  $('[data-add]', view).addEventListener('click', () => openForm());
  $('[data-export]', view).addEventListener('click', () => exportExcel('maintenance', m.map((x) => ({ ID: x.id, Asset: x.asset, Type: x.type, Technician: x.technician, Scheduled: fmtDate(x.scheduled), Status: x.status, Cost: x.cost, Notes: x.notes }))));
}

function listTab(panel) {
  dataTable({
    mount: panel, getData: () => store.all('maintenance'),
    columns: [
      { key: 'id', label: 'ID', sortable: true, render: (m) => `<span class="cell-mono">${esc(m.id)}</span>` },
      { key: 'asset', label: 'Asset', sortable: true, render: (m) => `<div><div class="cell-strong">${esc(m.asset)}</div><div class="text-xs text-muted">${esc(m.assetId)}</div></div>` },
      { key: 'type', label: 'Type', sortable: true, render: (m) => `<span class="badge badge-${m.type === 'Preventive' ? 'blue' : 'purple'} no-dot">${esc(m.type)}</span>` },
      { key: 'technician', label: 'Technician', render: (m) => esc(m.technician) },
      { key: 'scheduled', label: 'Scheduled', sortable: true, value: (m) => new Date(m.scheduled).getTime(), render: (m) => fmtDate(m.scheduled) },
      { key: 'cost', label: 'Cost', sortable: true, value: (m) => m.cost, render: (m) => m.cost ? fmtMoney(m.cost) : '—' },
      { key: 'status', label: 'Status', render: (m) => badge(m.status) },
    ],
    searchFields: ['id', 'asset', 'assetId', 'technician', 'notes'],
    filters: [{ name: 'type', label: 'Type', get: (m) => m.type, options: TYPES }, { name: 'status', label: 'Status', get: (m) => m.status, options: STATUSES }],
    rowActions: (m) => `${m.status !== 'Completed' ? `<button class="mini-btn" data-act="complete" title="Complete">${icon('checkCircle')}</button>` : ''}<button class="mini-btn" data-act="edit" title="Edit">${icon('edit')}</button><button class="mini-btn danger" data-act="delete" title="Delete">${icon('trash')}</button>`,
    onAction: (act, m) => {
      if (act === 'edit') openForm(m);
      if (act === 'complete') completeMaint(m);
      if (act === 'delete') confirmDialog({ title: 'Delete record?', message: `Maintenance ${m.id} will be removed.`, onConfirm: () => { store.remove('maintenance', m.id); toast('Deleted', 'success'); } });
    },
  });
}

function calendarTab(panel) {
  const now = new Date(); let month = now.getMonth(), year = now.getFullYear();
  panel.appendChild(document.createElement('div'));
  const host = panel.lastChild;
  const draw = () => {
    const first = new Date(year, month, 1); const startDow = first.getDay(); const days = new Date(year, month + 1, 0).getDate();
    const items = store.all('maintenance');
    const typeColor = { Preventive: 'var(--info)', Corrective: 'var(--purple)' };
    let cells = '';
    for (let i = 0; i < startDow; i++) cells += `<div class="cal-cell muted"></div>`;
    for (let d = 1; d <= days; d++) {
      const dateStr = new Date(year, month, d).toDateString();
      const evs = items.filter((m) => new Date(m.scheduled).toDateString() === dateStr);
      const isToday = new Date().toDateString() === dateStr;
      cells += `<div class="cal-cell ${isToday ? 'today' : ''}"><div class="cal-num">${d}</div>${evs.slice(0, 3).map((e) => `<div class="cal-ev" style="background:color-mix(in srgb,${typeColor[e.type]} 18%,transparent);color:${typeColor[e.type]}" title="${esc(e.asset)}">${esc(e.asset.slice(0, 12))}</div>`).join('')}${evs.length > 3 ? `<div class="text-xs text-muted">+${evs.length - 3} more</div>` : ''}</div>`;
    }
    host.innerHTML = card(`${first.toLocaleString('en-US', { month: 'long' })} ${year}`, `
      <div class="cal">${['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => `<div class="cal-dow">${d}</div>`).join('')}${cells}</div>
      <div class="legend mt-16"><div class="legend-item"><span class="legend-dot" style="background:var(--info)"></span>Preventive</div><div class="legend-item"><span class="legend-dot" style="background:var(--purple)"></span>Corrective</div></div>`,
      { actions: `<div class="flex gap-8"><button class="mini-btn" data-prev>${icon('chevronLeft')}</button><button class="mini-btn" data-next>${icon('chevronRight')}</button></div>` });
    $('[data-prev]', host).addEventListener('click', () => { month--; if (month < 0) { month = 11; year--; } draw(); });
    $('[data-next]', host).addEventListener('click', () => { month++; if (month > 11) { month = 0; year++; } draw(); });
  };
  draw();
}

function openForm(m) {
  const isEdit = !!m;
  const assets = store.all('assets');
  const techs = store.all('users').filter((u) => u.role === 'Technician' || u.role === 'IT Manager');
  formModal({
    title: isEdit ? 'Edit Maintenance' : 'Schedule Maintenance', subtitle: isEdit ? m.id : 'Plan a maintenance task', size: 'lg',
    fields: [
      { name: 'assetId', label: 'Asset', type: 'select', options: assets.map((a) => ({ value: a.id, label: `${a.name} (${a.id})` })), required: true },
      { name: 'type', label: 'Type', type: 'select', options: TYPES },
      { name: 'technician', label: 'Technician', type: 'select', options: techs.map((t) => t.name) },
      { name: 'scheduled', label: 'Scheduled Date', type: 'date', required: true },
      { name: 'status', label: 'Status', type: 'select', options: STATUSES },
      { name: 'cost', label: 'Estimated Cost ($)', type: 'number', min: 0 },
      { name: 'notes', label: 'Notes', type: 'textarea', span: true },
    ],
    values: m ? { ...m, scheduled: m.scheduled?.slice(0, 10) } : { type: 'Preventive', status: 'Scheduled', scheduled: new Date().toISOString().slice(0, 10) },
    submitText: isEdit ? 'Save' : 'Schedule',
    onSubmit: (data, close) => {
      const a = store.byId('assets', data.assetId); data.asset = a?.name || data.assetId; data.cost = Number(data.cost) || 0;
      if (isEdit) { store.update('maintenance', m.id, data); toast('Maintenance updated', 'success'); }
      else { store.insert('maintenance', { ...data, completedOn: null }, { prefix: 'MNT-', padLen: 4 }); store.logActivity('maintenance', 'scheduled', `Scheduled ${data.type} maintenance for ${data.asset}`, data.assetId); toast('Maintenance scheduled', 'success'); }
      close();
    },
  });
}

function completeMaint(m) {
  formModal({
    title: 'Complete Maintenance', subtitle: m.asset, size: '',
    fields: [{ name: 'cost', label: 'Actual Cost ($)', type: 'number', min: 0 }, { name: 'notes', label: 'Service Report', type: 'textarea', span: true, placeholder: 'Work performed…' }],
    values: { cost: m.cost, notes: m.notes }, submitText: 'Mark Completed',
    onSubmit: (data, close) => {
      store.update('maintenance', m.id, { status: 'Completed', completedOn: new Date().toISOString(), cost: Number(data.cost) || 0, notes: data.notes || m.notes });
      store.logActivity('maintenance', 'completed', `Completed maintenance for ${m.asset}`, m.assetId);
      toast('Maintenance completed', 'success'); close();
    },
  });
}
