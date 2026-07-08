// reports.js — professional reports with PDF/Excel export.
import { icon } from '../icons.js';
import { $, $$, esc, fmtMoney, fmtDate, badge } from '../ui.js';
import { barChart, donutChart, areaChart } from '../charts.js';
import * as store from '../store.js';
import { pageHead, card, exportExcel, exportPDF } from './_shared.js';

const REPORTS = [
  { id: 'assets', name: 'Asset Report', icon: 'assets', color: '#6366f1', desc: 'Complete inventory of all IT assets' },
  { id: 'inventory', name: 'Inventory Report', icon: 'inventory', color: '#06b6d4', desc: 'Stock levels and valuation' },
  { id: 'issues', name: 'Device Issue Report', icon: 'issue', color: '#3b82f6', desc: 'Assignments and returns' },
  { id: 'maintenance', name: 'Maintenance Report', icon: 'maintenance', color: '#10b981', desc: 'Scheduled and completed work' },
  { id: 'repairs', name: 'Repair Report', icon: 'repair', color: '#f59e0b', desc: 'Repair tickets and costs' },
  { id: 'cctv', name: 'CCTV Report', icon: 'cctv', color: '#a855f7', desc: 'Camera health and status' },
  { id: 'warranty', name: 'Warranty Report', icon: 'shield', color: '#ec4899', desc: 'Expiring warranties' },
  { id: 'cost', name: 'Cost Analysis', icon: 'dollar', color: '#14b8a6', desc: 'Spend across categories' },
  { id: 'department', name: 'Department Assets', icon: 'building', color: '#f97316', desc: 'Assets by department' },
  { id: 'userdevices', name: 'User Devices', icon: 'users', color: '#8b5cf6', desc: 'Devices per employee' },
];

export default function render(view) {
  view.innerHTML = `<div class="page">
    ${pageHead({ title: 'Reports', subtitle: 'Generate and export professional reports to PDF and Excel.' })}
    <div class="grid grid-3 stagger" style="margin-bottom:24px">
      ${REPORTS.map((r) => `
        <div class="card card-pad" data-report="${r.id}" style="cursor:pointer;transition:transform .2s,box-shadow .2s" onmouseover="this.style.transform='translateY(-4px)';this.style.boxShadow='var(--shadow-lg)'" onmouseout="this.style.transform='';this.style.boxShadow=''">
          <div class="flex items-center justify-between" style="margin-bottom:12px">
            <div class="stat-ico" style="--_glow:${r.color};width:46px;height:46px">${icon(r.icon)}</div>
            ${icon('chevronRight', 'text-muted')}
          </div>
          <div class="fw-700" style="font-size:1.02rem">${esc(r.name)}</div>
          <div class="text-sm text-muted" style="margin-top:2px">${esc(r.desc)}</div>
          <div class="flex gap-8 mt-16">
            <button class="btn btn-sm btn-ghost" data-fmt="pdf" data-r="${r.id}">${icon('file')} PDF</button>
            <button class="btn btn-sm btn-ghost" data-fmt="xls" data-r="${r.id}">${icon('sheet')} Excel</button>
          </div>
        </div>`).join('')}
    </div>
    <div data-preview></div>
  </div>`;

  $$('[data-report]', view).forEach((c) => c.addEventListener('click', (e) => { if (e.target.closest('[data-fmt]')) return; preview(c.dataset.report); }));
  $$('[data-fmt]', view).forEach((b) => b.addEventListener('click', (e) => { e.stopPropagation(); const { rows, headers, title } = buildReport(b.dataset.r); if (b.dataset.fmt === 'pdf') exportPDF(title, tableHTML(rows, headers)); else exportExcel(b.dataset.r + '-report', rows, headers); }));

  preview('assets');

  function preview(id) {
    const { rows, headers, title } = buildReport(id);
    const host = $('[data-preview]', view);
    host.innerHTML = card(title + ' — Preview', `
      ${analyticsFor(id)}
      <div class="table-wrap" style="max-height:420px;overflow:auto"><table class="data"><thead><tr>${headers.map((hd) => `<th>${esc(hd)}</th>`).join('')}</tr></thead>
      <tbody>${rows.slice(0, 40).map((r) => `<tr>${headers.map((hd) => `<td>${fmtCell(r[hd])}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
      ${rows.length > 40 ? `<div class="text-xs text-muted mt-8" style="text-align:center">Showing 40 of ${rows.length} rows — export for the full report</div>` : ''}`,
      { sub: `${rows.length} records`, actions: `<div class="flex gap-8"><button class="btn btn-sm btn-ghost" data-pfmt="pdf">${icon('file')} PDF</button><button class="btn btn-sm btn-primary" data-pfmt="xls">${icon('download')} Excel</button></div>` });
    $$('[data-pfmt]', host).forEach((b) => b.addEventListener('click', () => { if (b.dataset.pfmt === 'pdf') exportPDF(title, tableHTML(rows, headers)); else exportExcel(id + '-report', rows, headers); }));
    // draw analytics chart if present
    const chartEl = $('[data-rchart]', host);
    if (chartEl) drawAnalyticsChart(id, chartEl);
  }
}

function fmtCell(v) { return v == null ? '—' : esc(v); }
function tableHTML(rows, headers) { return `<table><thead><tr>${headers.map((h) => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${headers.map((h) => `<td>${esc(r[h] ?? '')}</td>`).join('')}</tr>`).join('')}</tbody></table>`; }

function analyticsFor(id) {
  if (['assets', 'inventory', 'cost', 'department', 'cctv'].includes(id)) return `<div data-rchart style="margin-bottom:16px"></div>`;
  return '';
}
function drawAnalyticsChart(id, el) {
  if (id === 'assets') barChart(el, { data: store.categoryDistribution().map((c) => ({ label: c.label.slice(0, 7), value: c.value })), height: 220, color: '#6366f1' });
  else if (id === 'cctv') donutChart(el, { data: store.statusDistribution ? [{ label: 'Online', value: store.all('cctv').filter((c) => c.status === 'Online').length, color: '#10b981' }, { label: 'Offline', value: store.all('cctv').filter((c) => c.status === 'Offline').length, color: '#f59e0b' }, { label: 'Faulty', value: store.all('cctv').filter((c) => c.status === 'Faulty').length, color: '#ef4444' }] : [], size: 200, thickness: 24 });
  else if (id === 'department') { const d = store.deptDistribution(); barChart(el, { data: d.map((x) => ({ label: x.label.slice(0, 7), value: x.value })), height: 220, color: '#f97316' }); }
  else if (id === 'inventory') { const inv = store.all('inventory'); const byCat = {}; inv.forEach((i) => (byCat[i.category] = (byCat[i.category] || 0) + i.value)); donutChart(el, { data: Object.entries(byCat).map(([label, value]) => ({ label, value: Math.round(value) })), size: 200, thickness: 24 }); }
  else if (id === 'cost') { const t = store.assetTrend(8); areaChart(el, { labels: t.map((b) => b.key), series: [{ name: 'Spend', color: '#14b8a6', values: t.map((b) => Math.round(b.cost)) }], height: 220 }); }
}

function buildReport(id) {
  const A = store.all('assets'), now = Date.now();
  switch (id) {
    case 'assets': return { title: 'IT Asset Report', headers: ['ID', 'Name', 'Category', 'Status', 'Assigned', 'Location', 'Cost', 'Value'], rows: A.map((a) => ({ ID: a.id, Name: a.name, Category: a.category, Status: a.status, Assigned: a.assignedTo || '—', Location: a.location, Cost: fmtMoney(a.cost), Value: fmtMoney(a.currentValue) })) };
    case 'inventory': return { title: 'Inventory Report', headers: ['ID', 'Item', 'Category', 'Qty', 'Unit', 'MinStock', 'Value', 'Status'], rows: store.all('inventory').map((i) => ({ ID: i.id, Item: i.name, Category: i.category, Qty: i.qty, Unit: i.unit, MinStock: i.minStock, Value: fmtMoney(i.value), Status: i.qty === 0 ? 'Out of Stock' : i.qty <= i.minStock ? 'Low' : 'OK' })) };
    case 'issues': return { title: 'Device Issue Report', headers: ['ID', 'Device', 'Employee', 'Department', 'Issued', 'Due', 'Status'], rows: store.all('issues').map((i) => ({ ID: i.id, Device: i.asset, Employee: i.employee, Department: i.dept, Issued: fmtDate(i.issuedOn), Due: fmtDate(i.dueDate), Status: i.status })) };
    case 'maintenance': return { title: 'Maintenance Report', headers: ['ID', 'Asset', 'Type', 'Technician', 'Scheduled', 'Status', 'Cost'], rows: store.all('maintenance').map((m) => ({ ID: m.id, Asset: m.asset, Type: m.type, Technician: m.technician, Scheduled: fmtDate(m.scheduled), Status: m.status, Cost: fmtMoney(m.cost) })) };
    case 'repairs': return { title: 'Repair Report', headers: ['ID', 'Asset', 'Issue', 'Priority', 'Assignee', 'Status', 'Cost'], rows: store.all('repairs').map((r) => ({ ID: r.id, Asset: r.asset, Issue: r.issue, Priority: r.priority, Assignee: r.assignee, Status: r.status, Cost: fmtMoney(r.cost) })) };
    case 'cctv': return { title: 'CCTV Report', headers: ['ID', 'Name', 'Location', 'Brand', 'Resolution', 'Health', 'Status'], rows: store.all('cctv').map((c) => ({ ID: c.id, Name: c.name, Location: c.location, Brand: c.brand, Resolution: c.resolution, Health: c.health + '%', Status: c.status })) };
    case 'warranty': return { title: 'Warranty Expiration Report', headers: ['ID', 'Asset', 'Category', 'WarrantyExpiry', 'DaysLeft', 'Status'], rows: A.map((a) => { const d = Math.ceil((new Date(a.warrantyExpiry) - now) / 86400000); return { ID: a.id, Asset: a.name, Category: a.category, WarrantyExpiry: fmtDate(a.warrantyExpiry), DaysLeft: d, Status: d < 0 ? 'Expired' : d < 60 ? 'Expiring Soon' : 'Valid' }; }).sort((x, y) => x.DaysLeft - y.DaysLeft) };
    case 'cost': { const byCat = {}; A.forEach((a) => { byCat[a.category] = byCat[a.category] || { cost: 0, value: 0, count: 0 }; byCat[a.category].cost += a.cost; byCat[a.category].value += a.currentValue; byCat[a.category].count++; }); return { title: 'Cost Analysis Report', headers: ['Category', 'Assets', 'AcquisitionCost', 'CurrentValue', 'Depreciation'], rows: Object.entries(byCat).map(([k, v]) => ({ Category: k, Assets: v.count, AcquisitionCost: fmtMoney(v.cost), CurrentValue: fmtMoney(v.value), Depreciation: fmtMoney(v.cost - v.value) })) }; }
    case 'department': { const byDept = {}; A.forEach((a) => { if (a.assignedTo) { const u = store.all('users').find((x) => x.name === a.assignedTo); const d = u?.dept || 'Unassigned'; byDept[d] = byDept[d] || { count: 0, value: 0 }; byDept[d].count++; byDept[d].value += a.currentValue; } }); return { title: 'Department Assets Report', headers: ['Department', 'AssetCount', 'TotalValue'], rows: Object.entries(byDept).map(([k, v]) => ({ Department: k, AssetCount: v.count, TotalValue: fmtMoney(v.value) })).sort((a, b) => b.AssetCount - a.AssetCount) }; }
    case 'userdevices': { const byUser = {}; store.all('issues').filter((i) => i.status !== 'Returned').forEach((i) => { byUser[i.employee] = byUser[i.employee] || { count: 0, dept: i.dept, devices: [] }; byUser[i.employee].count++; byUser[i.employee].devices.push(i.asset); }); return { title: 'User Devices Report', headers: ['Employee', 'Department', 'DeviceCount', 'Devices'], rows: Object.entries(byUser).map(([k, v]) => ({ Employee: k, Department: v.dept, DeviceCount: v.count, Devices: v.devices.join(', ') })).sort((a, b) => b.DeviceCount - a.DeviceCount) }; }
    default: return { title: 'Report', headers: ['ID'], rows: [] };
  }
}
