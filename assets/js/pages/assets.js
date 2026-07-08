// assets.js — IT Asset Management (list + detail + CRUD + QR/barcode).
import { icon } from '../icons.js';
import { $, $$, esc, fmtMoney, fmtDate, daysUntil, badge, avatar, qrSVG, barcodeSVG, toast, confirmDialog, openModal } from '../ui.js';
import * as store from '../store.js';
import { navigate } from '../router.js';
import { pageHead, statRow, dataTable, actBtns, formModal, detailList, card, exportCSV, exportExcel, exportPDF } from './_shared.js';

const LOCATIONS = ['HQ - Floor 1', 'HQ - Floor 2', 'HQ - Floor 3', 'Data Center A', 'Data Center B', 'Warehouse', 'Branch - North', 'Branch - South', 'Remote'];
const STATUSES = ['Available', 'Issued', 'Under Repair', 'Maintenance', 'Retired'];
const CONDITIONS = ['Excellent', 'Good', 'Fair', 'Poor'];

export default function render(view, params) {
  if (params && params.id) return renderDetail(view, params.id);
  renderList(view);
}

function renderList(view) {
  const s = store.stats();
  view.innerHTML = `<div class="page">
    ${pageHead({ title: 'IT Assets', subtitle: 'Register, track, and manage every hardware asset across its lifecycle.', actions: `
      <button class="btn btn-ghost" data-export-pdf>${icon('file')} PDF</button>
      <button class="btn btn-ghost" data-export-xls>${icon('sheet')} Excel</button>
      <button class="btn btn-primary" data-add>${icon('plus')} Register Asset</button>` })}
    ${statRow([
      { label: 'Total Assets', value: s.totalAssets, icon: 'assets', color: '#6366f1' },
      { label: 'Available', value: s.available, icon: 'checkCircle', color: '#10b981' },
      { label: 'Issued', value: s.issued, icon: 'issue', color: '#3b82f6' },
      { label: 'Under Repair / Maint.', value: s.underRepair + s.maintenance, icon: 'repair', color: '#f59e0b' },
    ])}
    <div data-table></div>
  </div>`;

  const cats = store.all('categories').map((c) => c.name);
  const columns = [
    { key: 'id', label: 'Asset ID', sortable: true, render: (a) => `<span class="cell-mono">${esc(a.id)}</span>` },
    { key: 'name', label: 'Asset', sortable: true, render: (a) => `<div><div class="cell-strong">${esc(a.name)}</div><div class="text-xs text-muted">${esc(a.category)} · ${esc(a.serial)}</div></div>` },
    { key: 'status', label: 'Status', sortable: true, value: (a) => a.status, render: (a) => badge(a.status) },
    { key: 'assignedTo', label: 'Assigned To', render: (a) => a.assignedTo ? `<div class="cell-user">${avatar(a.assignedTo, 26)}<span>${esc(a.assignedTo)}</span></div>` : '<span class="text-muted">—</span>' },
    { key: 'location', label: 'Location', sortable: true, render: (a) => `<span class="chip">${icon('pin')}${esc(a.location)}</span>` },
    { key: 'warrantyExpiry', label: 'Warranty', sortable: true, value: (a) => new Date(a.warrantyExpiry).getTime(), render: (a) => warrantyCell(a) },
    { key: 'currentValue', label: 'Value', sortable: true, value: (a) => a.currentValue, render: (a) => `<span class="fw-600">${fmtMoney(a.currentValue)}</span>` },
  ];

  const dt = dataTable({
    mount: $('[data-table]', view), getData: () => store.all('assets'),
    columns, searchFields: ['id', 'name', 'serial', 'assignedTo', 'brand', 'model'],
    filters: [
      { name: 'status', label: 'Status', get: (a) => a.status, options: STATUSES },
      { name: 'category', label: 'Category', get: (a) => a.category, options: cats },
      { name: 'location', label: 'Location', get: (a) => a.location },
    ],
    rowActions: (a) => actBtns(a), onRow: (a) => navigate('/assets/' + a.id),
    onAction: (act, a) => {
      if (act === 'view') navigate('/assets/' + a.id);
      if (act === 'edit') openForm(a);
      if (act === 'delete') confirmDialog({ title: 'Delete asset?', message: `${a.name} (${a.id}) will be permanently removed.`, confirmText: 'Delete', onConfirm: () => { store.remove('assets', a.id); store.logActivity('assets', 'delete', `Deleted asset ${a.id}`, a.id); toast('Asset deleted', 'success'); } });
    },
  });

  $('[data-add]', view).addEventListener('click', () => openForm());
  $('[data-export-pdf]', view).addEventListener('click', () => {
    const rows = store.all('assets');
    exportPDF('IT Asset Register', `<table><thead><tr><th>ID</th><th>Asset</th><th>Category</th><th>Status</th><th>Assigned</th><th>Location</th><th>Value</th></tr></thead><tbody>${rows.map((a) => `<tr><td>${a.id}</td><td>${esc(a.name)}</td><td>${a.category}</td><td>${a.status}</td><td>${esc(a.assignedTo || '-')}</td><td>${a.location}</td><td>${fmtMoney(a.currentValue)}</td></tr>`).join('')}</tbody></table>`);
  });
  $('[data-export-xls]', view).addEventListener('click', () => {
    exportExcel('assets', store.all('assets').map((a) => ({ ID: a.id, Name: a.name, Category: a.category, Brand: a.brand, Model: a.model, Serial: a.serial, Status: a.status, AssignedTo: a.assignedTo || '', Location: a.location, Cost: a.cost, CurrentValue: a.currentValue, PurchaseDate: fmtDate(a.purchaseDate), WarrantyExpiry: fmtDate(a.warrantyExpiry) })));
  });
}

function warrantyCell(a) {
  const d = daysUntil(a.warrantyExpiry);
  if (d < 0) return `<span class="badge badge-gray no-dot">Expired</span>`;
  if (d < 60) return `<span class="badge badge-amber no-dot">${d}d left</span>`;
  return `<span class="text-sm text-soft">${fmtDate(a.warrantyExpiry)}</span>`;
}

function openForm(asset) {
  const isEdit = !!asset;
  const cats = store.all('categories').map((c) => c.name);
  const fields = [
    { name: 'name', label: 'Asset Name', required: true, placeholder: 'e.g. Dell Latitude 7440' },
    { name: 'category', label: 'Category', type: 'select', options: cats, required: true },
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
    { name: 'notes', label: 'Notes', type: 'textarea', span: true, placeholder: 'Additional details…' },
  ];
  const values = asset ? { ...asset, purchaseDate: asset.purchaseDate?.slice(0, 10), warrantyExpiry: asset.warrantyExpiry?.slice(0, 10) } : { status: 'Available', condition: 'Good', purchaseDate: new Date().toISOString().slice(0, 10) };
  formModal({
    title: isEdit ? 'Edit Asset' : 'Register New Asset', subtitle: isEdit ? asset.id : 'Add a new hardware asset to the register', fields, values,
    submitText: isEdit ? 'Save Changes' : 'Register Asset',
    onSubmit: (data, close) => {
      data.cost = Number(data.cost) || 0;
      data.currentValue = isEdit ? asset.currentValue : Math.round(data.cost * 0.95);
      data.depreciation = isEdit ? asset.depreciation : 5;
      if (isEdit) { store.update('assets', asset.id, data); store.logActivity('assets', 'update', `Updated asset ${asset.id}`, asset.id); toast('Asset updated', 'success'); }
      else { const a = store.insert('assets', { ...data, assignedTo: data.assignedTo || null }, { prefix: 'AST-', padLen: 4 }); store.logActivity('assets', 'added', `Registered ${a.name}`, a.id); toast('Asset registered', 'success', 'Success'); }
      close();
    },
  });
}

function renderDetail(view, id) {
  const a = store.byId('assets', id);
  if (!a) { view.innerHTML = `<div class="page"><div class="empty">${icon('alert')}<h4>Asset not found</h4><a href="#/assets" class="btn btn-primary mt-16">Back to assets</a></div></div>`; return; }
  const relIssues = store.all('issues').filter((i) => i.assetId === id);
  const relRepairs = store.all('repairs').filter((r) => r.assetId === id);
  const relMaint = store.all('maintenance').filter((m) => m.assetId === id);

  view.innerHTML = `<div class="page">
    <div class="flex items-center gap-12" style="margin-bottom:18px">
      <a href="#/assets" class="btn btn-ghost btn-sm">${icon('chevronLeft')} Back</a>
      <div class="breadcrumb"><span>Assets</span> ${icon('chevronRight')} <b>${esc(a.id)}</b></div>
    </div>
    ${pageHead({ title: a.name, subtitle: `${a.category} · ${a.brand} ${a.model}`, actions: `
      <button class="btn btn-ghost" data-label>${icon('qr')} Print Label</button>
      <button class="btn btn-ghost" data-edit>${icon('edit')} Edit</button>
      ${a.status === 'Available' ? `<button class="btn btn-primary" data-issue>${icon('issue')} Issue Device</button>` : ''}` })}

    <div class="grid g-2-1">
      <div class="grid" style="gap:16px">
        ${card('Overview', `
          <div class="flex items-center gap-16" style="margin-bottom:18px;flex-wrap:wrap">
            ${badge(a.status)} <span class="chip">${icon('pin')}${esc(a.location)}</span>
            <span class="chip">${icon('tag')}${esc(a.condition)} condition</span>
            ${a.assignedTo ? `<span class="chip">${icon('users')}${esc(a.assignedTo)}</span>` : ''}
          </div>
          ${detailList([
            ['Asset ID', `<span class="mono">${esc(a.id)}</span>`],
            ['Serial Number', `<span class="mono">${esc(a.serial)}</span>`],
            ['Brand / Model', `${esc(a.brand)} ${esc(a.model)}`],
            ['Category', esc(a.category)],
            ['Purchase Date', fmtDate(a.purchaseDate)],
            ['Warranty Expiry', `${fmtDate(a.warrantyExpiry)} ${warrantyCell(a)}`],
            ['Purchase Cost', fmtMoney(a.cost)],
            ['Current Value', `${fmtMoney(a.currentValue)} <span class="text-muted text-xs">(${a.depreciation}% depreciated)</span>`],
          ])}
          <div class="mt-16">
            <div class="text-xs text-muted fw-600" style="text-transform:uppercase;margin-bottom:6px">Depreciation</div>
            <div class="progress" style="height:9px"><span style="width:${a.depreciation}%;background:linear-gradient(90deg,#f59e0b,#ef4444)"></span></div>
          </div>
          ${a.notes ? `<div class="mt-16 text-soft text-sm">${esc(a.notes)}</div>` : ''}
        `)}
        ${card('Service History', historyTimeline(relIssues, relRepairs, relMaint))}
      </div>
      <div class="grid" style="gap:16px;align-content:start">
        ${card('Asset Label', `
          <div style="text-align:center">
            <div style="display:inline-block;padding:12px;background:var(--surface-2);border-radius:14px;border:1px solid var(--border)">${qrSVG(a.id + '|' + a.serial, 150)}</div>
            <div style="margin-top:14px">${barcodeSVG(a.serial, 220, 60)}</div>
            <div class="text-xs text-muted mt-8">Scan to view asset details</div>
          </div>`)}
        ${card('Quick Stats', `
          <div class="grid" style="gap:10px">
            ${miniStat('Times Issued', relIssues.length, 'issue')}
            ${miniStat('Repairs', relRepairs.length, 'repair')}
            ${miniStat('Maintenance', relMaint.length, 'maintenance')}
          </div>`)}
      </div>
    </div>
  </div>`;

  $('[data-edit]', view).addEventListener('click', () => openForm(a));
  $('[data-label]', view).addEventListener('click', () => printLabel(a));
  const issueBtn = $('[data-issue]', view);
  if (issueBtn) issueBtn.addEventListener('click', () => issueAsset(a, view, id));
}

function miniStat(label, value, ico) {
  return `<div class="flex items-center gap-12" style="padding:10px;background:var(--surface-2);border-radius:10px">
    <div class="list-ico" style="background:var(--primary-soft);color:var(--primary);width:34px;height:34px">${icon(ico)}</div>
    <div><div style="font-size:1.2rem;font-weight:800">${value}</div><div class="text-xs text-muted">${esc(label)}</div></div>
  </div>`;
}

function historyTimeline(issues, repairs, maint) {
  const events = [];
  issues.forEach((i) => events.push({ t: i.issuedOn, title: `Issued to ${i.employee}`, desc: `${i.dept} · ${i.status}`, ico: 'issue' }));
  repairs.forEach((r) => events.push({ t: r.created, title: `Repair: ${r.issue}`, desc: `${r.status} · ${r.assignee}`, ico: 'repair' }));
  maint.forEach((m) => events.push({ t: m.scheduled, title: `${m.type} maintenance`, desc: `${m.status} · ${m.technician}`, ico: 'maintenance' }));
  events.sort((a, b) => new Date(b.t) - new Date(a.t));
  if (!events.length) return `<div class="empty" style="padding:24px">${icon('history')}<div class="mt-8">No service history yet</div></div>`;
  return `<div class="timeline">${events.slice(0, 8).map((e) => `<div class="tl-item"><b>${esc(e.title)}</b><p>${esc(e.desc)}</p><time>${fmtDate(e.t)}</time></div>`).join('')}</div>`;
}

function issueAsset(a, view, id) {
  const emps = store.all('users');
  formModal({
    title: 'Issue Device', subtitle: a.name, size: '',
    fields: [
      { name: 'employee', label: 'Assign To', type: 'select', options: emps.map((e) => e.name), required: true },
      { name: 'dueDate', label: 'Return Due Date', type: 'date', required: true },
      { name: 'condition', label: 'Condition at Issue', type: 'select', options: ['Excellent', 'Good', 'Fair'] },
      `<div class="field col-span"><label style="display:flex;align-items:center;gap:8px"><input type="checkbox" name="ackSigned" checked style="width:auto;height:auto"> Digital acknowledgement signed by recipient</label></div>`,
    ],
    values: { dueDate: new Date(Date.now() + 90 * 86400000).toISOString().slice(0, 10) },
    submitText: 'Issue Device',
    onSubmit: (data, close) => {
      const emp = emps.find((e) => e.name === data.employee);
      store.update('assets', a.id, { status: 'Issued', assignedTo: data.employee });
      store.insert('issues', { assetId: a.id, asset: a.name, employee: data.employee, dept: emp?.dept || '—', issuedOn: new Date().toISOString(), dueDate: data.dueDate, status: 'Issued', ackSigned: !!data.ackSigned, condition: data.condition, returnedOn: null }, { prefix: 'ISS-', padLen: 4 });
      store.logActivity('issue', 'issued', `Issued ${a.name} to ${data.employee}`, a.id);
      store.pushNotification({ type: 'info', icon: 'issue', title: 'Device issued', text: `${a.name} issued to ${data.employee}` });
      toast('Device issued successfully', 'success');
      close(); renderDetail(view, id);
    },
  });
}

function printLabel(a) {
  const w = window.open('', '_blank', 'width=420,height=320');
  if (!w) { toast('Allow popups to print labels', 'error'); return; }
  w.document.write(`<html><head><title>Label ${a.id}</title></head><body style="font-family:sans-serif;text-align:center;padding:20px">
    <div style="border:2px solid #6366f1;border-radius:12px;padding:16px;display:inline-block">
      <div style="font-weight:800;color:#6366f1">AssetIQ</div>
      <div style="margin:8px 0">${qrSVG(a.id + '|' + a.serial, 130)}</div>
      <div style="font-weight:700">${esc(a.name)}</div>
      <div style="font-family:monospace;font-size:12px">${esc(a.id)} · ${esc(a.serial)}</div>
    </div>
    <script>setTimeout(()=>window.print(),300)<\/script></body></html>`);
  w.document.close();
}
