// repairs.js — repair requests, status workflow, parts usage, vendor/internal.
import { icon } from '../icons.js';
import { $, $$, esc, fmtDate, fmtMoney, badge, toast, openModal, confirmDialog } from '../ui.js';
import * as store from '../store.js';
import { pageHead, statRow, dataTable, formModal, exportExcel, detailList, card } from './_shared.js';

const STATUSES = ['Open', 'In Progress', 'Completed', 'Cancelled'];
const PRIORITIES = ['Low', 'Medium', 'High', 'Critical'];

export default function render(view) {
  const reps = store.all('repairs');
  view.innerHTML = `<div class="page">
    ${pageHead({ title: 'Repairs', subtitle: 'Track repair requests through their full workflow with cost and parts tracking.', actions: `
      <button class="btn btn-ghost" data-export>${icon('sheet')} Export</button>
      <button class="btn btn-primary" data-add>${icon('plus')} New Repair</button>` })}
    ${statRow([
      { label: 'Open', value: reps.filter((r) => r.status === 'Open').length, icon: 'repair', color: '#3b82f6' },
      { label: 'In Progress', value: reps.filter((r) => r.status === 'In Progress').length, icon: 'wrench', color: '#f59e0b' },
      { label: 'Completed', value: reps.filter((r) => r.status === 'Completed').length, icon: 'checkCircle', color: '#10b981' },
      { label: 'Repair Costs', value: fmtMoney(reps.reduce((a, r) => a + r.cost, 0)), icon: 'dollar', color: '#a855f7' },
    ])}
    <div class="seg" style="margin-bottom:16px" data-view-seg>
      <button class="active" data-vs="table">Table</button>
      <button data-vs="board">Kanban Board</button>
    </div>
    <div data-panel></div>
  </div>`;

  const panel = $('[data-panel]', view);
  const draw = { table: () => tableView(panel), board: () => boardView(panel) };
  $$('[data-vs]', view).forEach((b) => b.addEventListener('click', () => { $$('[data-vs]', view).forEach((x) => x.classList.remove('active')); b.classList.add('active'); panel.innerHTML = ''; draw[b.dataset.vs](); }));
  tableView(panel);
  $('[data-add]', view).addEventListener('click', () => openForm());
  $('[data-export]', view).addEventListener('click', () => exportExcel('repairs', reps.map((r) => ({ ID: r.id, Asset: r.asset, Issue: r.issue, Status: r.status, Priority: r.priority, Type: r.type, Assignee: r.assignee, Created: fmtDate(r.created), Cost: r.cost }))));
}

function tableView(panel) {
  dataTable({
    mount: panel, getData: () => store.all('repairs'),
    columns: [
      { key: 'id', label: 'Ticket', sortable: true, render: (r) => `<span class="cell-mono">${esc(r.id)}</span>` },
      { key: 'asset', label: 'Asset', sortable: true, render: (r) => `<div><div class="cell-strong">${esc(r.asset)}</div><div class="text-xs text-muted">${esc(r.issue)}</div></div>` },
      { key: 'priority', label: 'Priority', sortable: true, render: (r) => prioBadge(r.priority) },
      { key: 'type', label: 'Type', render: (r) => `<span class="chip">${icon(r.type === 'Internal' ? 'users' : 'truck')}${esc(r.type)}</span>` },
      { key: 'assignee', label: 'Assignee', render: (r) => esc(r.assignee) },
      { key: 'created', label: 'Created', sortable: true, value: (r) => new Date(r.created).getTime(), render: (r) => fmtDate(r.created) },
      { key: 'cost', label: 'Cost', sortable: true, value: (r) => r.cost, render: (r) => r.cost ? fmtMoney(r.cost) : '—' },
      { key: 'status', label: 'Status', render: (r) => badge(r.status) },
    ],
    searchFields: ['id', 'asset', 'issue', 'assignee'],
    filters: [{ name: 'status', label: 'Status', get: (r) => r.status, options: STATUSES }, { name: 'priority', label: 'Priority', get: (r) => r.priority, options: PRIORITIES }, { name: 'type', label: 'Type', get: (r) => r.type, options: ['Internal', 'External Vendor'] }],
    rowActions: (r) => `<button class="mini-btn" data-act="view">${icon('eye')}</button><button class="mini-btn" data-act="edit">${icon('edit')}</button><button class="mini-btn danger" data-act="delete">${icon('trash')}</button>`,
    onRow: (r) => viewRepair(r),
    onAction: (act, r) => {
      if (act === 'view') viewRepair(r);
      if (act === 'edit') openForm(r);
      if (act === 'delete') confirmDialog({ title: 'Delete ticket?', message: `${r.id} will be removed.`, onConfirm: () => { store.remove('repairs', r.id); toast('Deleted', 'success'); } });
    },
  });
}

function boardView(panel) {
  const cols = ['Open', 'In Progress', 'Completed', 'Cancelled'];
  const reps = store.all('repairs');
  panel.innerHTML = `<div class="grid" style="grid-template-columns:repeat(4,1fr);gap:14px;align-items:start">
    ${cols.map((c) => {
      const items = reps.filter((r) => r.status === c);
      return `<div class="card" style="background:var(--surface-2)"><div class="card-head" style="padding:14px 16px"><h3 style="font-size:.9rem">${c} <span class="chip" style="margin-left:6px">${items.length}</span></h3></div>
        <div style="padding:10px;display:flex;flex-direction:column;gap:10px;min-height:80px">
        ${items.map((r) => `<div class="card card-pad" data-rep="${r.id}" style="cursor:pointer;padding:12px">
          <div class="flex items-center justify-between" style="margin-bottom:6px"><span class="cell-mono text-xs">${esc(r.id)}</span>${prioBadge(r.priority)}</div>
          <div class="fw-600 text-sm">${esc(r.asset)}</div>
          <div class="text-xs text-muted" style="margin:4px 0">${esc(r.issue)}</div>
          <div class="flex items-center gap-8 text-xs text-muted">${icon(r.type === 'Internal' ? 'users' : 'truck')} ${esc(r.assignee)}</div>
        </div>`).join('') || `<div class="text-xs text-muted" style="text-align:center;padding:16px">No tickets</div>`}
        </div></div>`;
    }).join('')}
  </div>`;
  $$('[data-rep]', panel).forEach((c) => c.addEventListener('click', () => viewRepair(store.byId('repairs', c.dataset.rep))));
}

function prioBadge(p) {
  const map = { Low: 'gray', Medium: 'blue', High: 'amber', Critical: 'red' };
  return `<span class="badge badge-${map[p]} no-dot">${esc(p)}</span>`;
}

function openForm(r) {
  const isEdit = !!r;
  const assets = store.all('assets');
  const techs = store.all('users').filter((u) => u.role === 'Technician' || u.role === 'IT Manager').map((t) => t.name);
  const vendors = store.all('suppliers').map((s) => s.name);
  formModal({
    title: isEdit ? 'Edit Repair' : 'New Repair Request', subtitle: isEdit ? r.id : 'Log a new repair ticket', size: 'lg',
    fields: [
      { name: 'assetId', label: 'Asset', type: 'select', options: assets.map((a) => ({ value: a.id, label: `${a.name} (${a.id})` })), required: true },
      { name: 'issue', label: 'Issue', required: true, placeholder: 'Describe the problem' },
      { name: 'priority', label: 'Priority', type: 'select', options: PRIORITIES },
      { name: 'status', label: 'Status', type: 'select', options: STATUSES },
      { name: 'type', label: 'Handled By', type: 'select', options: ['Internal', 'External Vendor'] },
      { name: 'assignee', label: 'Assignee / Vendor', type: 'select', options: [...techs, ...vendors] },
      { name: 'cost', label: 'Cost ($)', type: 'number', min: 0 },
    ],
    values: r || { priority: 'Medium', status: 'Open', type: 'Internal' },
    submitText: isEdit ? 'Save' : 'Create Ticket',
    onSubmit: (data, close) => {
      const a = store.byId('assets', data.assetId); data.asset = a?.name || data.assetId; data.cost = Number(data.cost) || 0;
      if (isEdit) { store.update('repairs', r.id, data); if (data.status === 'Completed' && a) store.update('assets', a.id, { status: 'Available' }); toast('Repair updated', 'success'); }
      else { store.insert('repairs', { ...data, created: new Date().toISOString(), parts: [], resolvedOn: null }, { prefix: 'REP-', padLen: 4 }); if (a) store.update('assets', a.id, { status: 'Under Repair' }); store.logActivity('repair', 'created', `Repair request for ${data.asset}: ${data.issue}`, data.assetId); toast('Repair ticket created', 'success'); }
      close();
    },
  });
}

function viewRepair(r) {
  const parts = store.all('parts');
  openModal({
    title: r.asset, subtitle: `${r.id} · ${r.issue}`, size: 'lg',
    body: `<div style="padding:6px 0 12px">
      <div class="flex items-center gap-12" style="margin-bottom:16px">${badge(r.status)}${prioBadge(r.priority)}<span class="chip">${icon(r.type === 'Internal' ? 'users' : 'truck')}${esc(r.type)}</span></div>
      ${detailList([
        ['Ticket', `<span class="mono">${esc(r.id)}</span>`], ['Asset', esc(r.asset)],
        ['Issue', esc(r.issue)], ['Assignee', esc(r.assignee)],
        ['Created', fmtDate(r.created)], ['Resolved', r.resolvedOn ? fmtDate(r.resolvedOn) : '—'],
        ['Cost', r.cost ? fmtMoney(r.cost) : '—'], ['Parts Used', r.parts && r.parts.length ? r.parts.map((p) => `<span class="chip">${esc(p)}</span>`).join(' ') : '—'],
      ])}
      <div class="divider"></div>
      <div class="text-xs text-muted fw-600" style="text-transform:uppercase;margin-bottom:8px">Update Status</div>
      <div class="flex gap-8" style="flex-wrap:wrap">${STATUSES.map((s) => `<button class="btn btn-sm ${s === r.status ? 'btn-primary' : 'btn-ghost'}" data-status="${s}">${s}</button>`).join('')}</div>
      <div class="mt-16"><div class="text-xs text-muted fw-600" style="text-transform:uppercase;margin-bottom:8px">Assign Part (deducts stock)</div>
      <div class="flex gap-8"><select class="select" data-part style="flex:1">${parts.filter((p) => p.qty > 0).map((p) => `<option value="${p.id}">${esc(p.name)} (${p.qty} in stock)</option>`).join('')}</select><button class="btn btn-ghost" data-add-part>${icon('plus')} Add</button></div></div>
    </div>`,
    footer: `<button class="btn btn-ghost" data-close>Close</button>`,
    onMount(el, close) {
      $$('[data-status]', el).forEach((b) => b.addEventListener('click', () => {
        const patch = { status: b.dataset.status };
        if (b.dataset.status === 'Completed') { patch.resolvedOn = new Date().toISOString(); const a = store.byId('assets', r.assetId); if (a) store.update('assets', a.id, { status: 'Available' }); }
        store.update('repairs', r.id, patch); store.logActivity('repair', 'updated', `${r.id} → ${b.dataset.status}`, r.assetId); toast('Status updated', 'success'); close();
      }));
      const ap = $('[data-add-part]', el);
      if (ap) ap.addEventListener('click', () => {
        const pid = $('[data-part]', el).value; const part = store.byId('parts', pid); if (!part || part.qty <= 0) return;
        store.update('parts', pid, { qty: part.qty - 1, used: part.used + 1 });
        const parts2 = (r.parts || []).concat(part.name);
        store.update('repairs', r.id, { parts: parts2, cost: r.cost + part.cost });
        store.logActivity('parts', 'used', `Used ${part.name} on ${r.id}`, r.assetId);
        toast(`${part.name} assigned · stock deducted`, 'success'); close(); viewRepair(store.byId('repairs', r.id));
      });
    },
  });
}
