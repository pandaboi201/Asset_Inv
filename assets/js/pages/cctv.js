// cctv.js — camera registry, NVR management, health monitoring, maintenance.
import { icon } from '../icons.js';
import { $, $$, esc, fmtDate, badge, toast, openModal, confirmDialog } from '../ui.js';
import { donutChart, gauge } from '../charts.js';
import * as store from '../store.js';
import { pageHead, statRow, dataTable, formModal, card, detailList, exportExcel } from './_shared.js';

const BRANDS = ['Hikvision', 'Dahua', 'Axis', 'Bosch'];
const RES = ['4MP', '5MP', '8MP (4K)'];
const STATUSES = ['Online', 'Offline', 'Faulty'];

export default function render(view) {
  const cams = store.all('cctv');
  const nvrs = store.all('nvrs');
  const online = cams.filter((c) => c.status === 'Online').length;
  view.innerHTML = `<div class="page">
    ${pageHead({ title: 'CCTV Management', subtitle: 'Monitor camera health, manage NVRs, and schedule surveillance maintenance.', actions: `
      <button class="btn btn-ghost" data-export>${icon('sheet')} Export</button>
      <button class="btn btn-primary" data-add>${icon('plus')} Add Camera</button>` })}
    ${statRow([
      { label: 'Total Cameras', value: cams.length, icon: 'cctv', color: '#6366f1' },
      { label: 'Online', value: online, icon: 'checkCircle', color: '#10b981' },
      { label: 'Offline', value: cams.filter((c) => c.status === 'Offline').length, icon: 'alert', color: '#f59e0b' },
      { label: 'Faulty', value: cams.filter((c) => c.status === 'Faulty').length, icon: 'wrench', color: '#ef4444' },
    ])}

    <div class="grid g-2-1" style="margin-bottom:22px">
      ${card('NVR Systems', `<div class="grid" style="gap:12px">${nvrs.map((n) => nvrCard(n)).join('')}</div>`, { sub: 'Network video recorders' })}
      ${card('Fleet Health', `<div class="flex" style="justify-content:center"><div data-health></div></div>
        <div class="text-center text-sm text-soft mt-8" style="text-align:center">Avg. camera health score</div>`, { sub: 'Overall status' })}
    </div>
    <div data-table></div>
  </div>`;

  const avgHealth = Math.round(cams.reduce((a, c) => a + c.health, 0) / cams.length);
  gauge($('[data-health]', view), { value: avgHealth, size: 200, color: avgHealth > 75 ? '#10b981' : avgHealth > 50 ? '#f59e0b' : '#ef4444', label: 'Fleet Health' });

  dataTable({
    mount: $('[data-table]', view), getData: () => store.all('cctv'),
    columns: [
      { key: 'id', label: 'Camera', sortable: true, render: (c) => `<div class="flex items-center gap-12"><div class="list-ico" style="width:34px;height:34px;background:${c.status === 'Online' ? 'color-mix(in srgb,var(--success) 14%,transparent)' : c.status === 'Faulty' ? 'color-mix(in srgb,var(--danger) 14%,transparent)' : 'var(--surface-3)'};color:${c.status === 'Online' ? 'var(--success)' : c.status === 'Faulty' ? 'var(--danger)' : 'var(--text-muted)'}">${icon('camera')}</div><div><div class="cell-strong">${esc(c.name)}</div><div class="text-xs text-muted">${esc(c.id)}</div></div></div>` },
      { key: 'location', label: 'Location', sortable: true, render: (c) => `<span class="chip">${icon('pin')}${esc(c.location)}</span>` },
      { key: 'brand', label: 'Brand', render: (c) => `${esc(c.brand)} · ${esc(c.resolution)}` },
      { key: 'nvr', label: 'NVR', render: (c) => `<span class="text-sm">${esc(c.nvr)}</span>` },
      { key: 'health', label: 'Health', sortable: true, render: (c) => healthCell(c) },
      { key: 'status', label: 'Status', render: (c) => badge(c.status) },
    ],
    searchFields: ['id', 'name', 'location', 'brand', 'nvr'],
    filters: [{ name: 'status', label: 'Status', get: (c) => c.status, options: STATUSES }, { name: 'brand', label: 'Brand', get: (c) => c.brand }, { name: 'location', label: 'Location', get: (c) => c.location }],
    rowActions: (c) => `<button class="mini-btn" data-act="view">${icon('eye')}</button><button class="mini-btn" data-act="edit">${icon('edit')}</button><button class="mini-btn danger" data-act="delete">${icon('trash')}</button>`,
    onRow: (c) => viewCam(c),
    onAction: (act, c) => {
      if (act === 'view') viewCam(c);
      if (act === 'edit') openForm(c);
      if (act === 'delete') confirmDialog({ title: 'Remove camera?', message: `${c.name} will be removed.`, onConfirm: () => { store.remove('cctv', c.id); toast('Camera removed', 'success'); } });
    },
  });

  $('[data-add]', view).addEventListener('click', () => openForm());
  $('[data-export]', view).addEventListener('click', () => exportExcel('cctv', cams.map((c) => ({ ID: c.id, Name: c.name, Location: c.location, Brand: c.brand, Resolution: c.resolution, NVR: c.nvr, Health: c.health, Status: c.status, Installed: fmtDate(c.installed) }))));
}

function nvrCard(n) {
  return `<div class="flex items-center gap-12" style="padding:12px;background:var(--surface-2);border-radius:12px">
    <div class="list-ico" style="background:var(--primary-soft);color:var(--primary)">${icon('layers')}</div>
    <div style="flex:1"><div class="fw-600">${esc(n.name)}</div><div class="text-xs text-muted">${esc(n.location)} · ${n.used}/${n.channels} channels</div>
    <div class="progress" style="margin-top:6px"><span style="width:${(n.used / n.channels) * 100}%"></span></div></div>
    <div style="text-align:right"><div class="text-xs text-muted">Storage</div><div class="fw-700">${n.storage}%</div></div>
  </div>`;
}
function healthCell(c) {
  const color = c.health > 75 ? 'var(--success)' : c.health > 40 ? 'var(--warning)' : 'var(--danger)';
  return `<div style="min-width:110px"><div class="flex items-center justify-between"><b>${c.health}%</b></div><div class="progress" style="margin-top:3px"><span style="width:${c.health}%;background:${color}"></span></div></div>`;
}

function viewCam(c) {
  openModal({
    title: c.name, subtitle: `${c.id} · ${c.location}`, size: 'lg',
    body: `<div style="padding:6px 0 12px">
      <div style="background:linear-gradient(135deg,#0b0f1a,#1a2036);border-radius:12px;aspect-ratio:16/9;display:flex;align-items:center;justify-content:center;position:relative;overflow:hidden;margin-bottom:16px">
        <div style="color:#475569;text-align:center">${icon('camera')}<div class="text-xs" style="margin-top:6px">${c.status === 'Online' ? 'LIVE FEED' : c.status.toUpperCase()}</div></div>
        ${c.status === 'Online' ? '<div style="position:absolute;top:10px;left:12px;color:#ef4444;font-size:11px;font-weight:700">● REC</div>' : ''}
        <div style="position:absolute;bottom:8px;right:12px;color:#64748b;font-family:monospace;font-size:10px">${new Date().toLocaleString()}</div>
      </div>
      <div class="flex items-center gap-12" style="margin-bottom:16px">${badge(c.status)}${healthChips(c)}</div>
      ${detailList([['Brand', esc(c.brand)], ['Resolution', esc(c.resolution)], ['NVR', esc(c.nvr)], ['Location', esc(c.location)], ['Installed', fmtDate(c.installed)], ['Last Maintenance', fmtDate(c.lastMaint)]])}
    </div>`,
    footer: `<button class="btn btn-ghost" data-close>Close</button><button class="btn btn-primary" data-maint>${icon('maintenance')} Log Maintenance</button>`,
    onMount(el, close) { $('[data-maint]', el).addEventListener('click', () => { store.update('cctv', c.id, { lastMaint: new Date().toISOString(), health: Math.min(100, c.health + 15), status: c.status === 'Faulty' ? 'Online' : c.status }); store.logActivity('cctv', 'maintenance', `Maintenance logged for ${c.name}`, c.id); toast('Maintenance logged', 'success'); close(); }); },
  });
}
function healthChips(c) { return `<span class="chip">${icon('activity')} Health ${c.health}%</span>`; }

function openForm(cam) {
  const isEdit = !!cam;
  formModal({
    title: isEdit ? 'Edit Camera' : 'Add Camera', subtitle: isEdit ? cam.id : 'Register a surveillance camera', size: 'lg',
    fields: [
      { name: 'name', label: 'Camera Name', required: true },
      { name: 'location', label: 'Location', required: true },
      { name: 'brand', label: 'Brand', type: 'select', options: BRANDS },
      { name: 'resolution', label: 'Resolution', type: 'select', options: RES },
      { name: 'nvr', label: 'NVR', type: 'select', options: store.all('nvrs').map((n) => n.name) },
      { name: 'status', label: 'Status', type: 'select', options: STATUSES },
      { name: 'health', label: 'Health (%)', type: 'number', min: 0 },
      { name: 'installed', label: 'Install Date', type: 'date' },
    ],
    values: cam ? { ...cam, installed: cam.installed?.slice(0, 10) } : { status: 'Online', health: 100, brand: 'Hikvision', resolution: '5MP', installed: new Date().toISOString().slice(0, 10) },
    submitText: isEdit ? 'Save' : 'Add Camera',
    onSubmit: (data, close) => {
      data.health = Number(data.health) || 0;
      if (isEdit) { store.update('cctv', cam.id, data); toast('Camera updated', 'success'); }
      else { store.insert('cctv', { ...data, lastMaint: new Date().toISOString() }, { prefix: 'CAM-', padLen: 3 }); store.logActivity('cctv', 'added', `Added camera ${data.name}`); toast('Camera added', 'success'); }
      close();
    },
  });
}
