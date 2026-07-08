// dashboard.js — executive overview with animated stats, charts, alerts, activity.
import { icon } from '../icons.js';
import { $, $$, esc, fmtMoney, fmtNum, animateCount, timeAgo, fmtDate, daysUntil, avatar, badge } from '../ui.js';
import { areaChart, barChart, donutChart, gauge } from '../charts.js';
import * as store from '../store.js';
import { navigate } from '../router.js';
import { pageHead, card } from './_shared.js';

export default function renderDashboard(view) {
  const s = store.stats();
  const trend = store.assetTrend(8);
  const statusDist = store.statusDistribution();
  const catDist = store.categoryDistribution().sort((a, b) => b.value - a.value);
  const u = store.session() || { name: 'there' };
  const firstName = (u.name || 'there').split(' ')[0];
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';

  const statCards = [
    { key: 'totalAssets', label: 'Total IT Assets', value: s.totalAssets, icon: 'assets', color: '#6366f1', delta: 8 },
    { key: 'available', label: 'Available Devices', value: s.available, icon: 'checkCircle', color: '#10b981', delta: 3 },
    { key: 'issued', label: 'Issued Devices', value: s.issued, icon: 'issue', color: '#3b82f6', delta: 5 },
    { key: 'underRepair', label: 'Under Repair', value: s.underRepair, icon: 'repair', color: '#f59e0b', delta: -2 },
  ];

  view.innerHTML = `<div class="page">
    ${pageHead({
      title: `${greeting}, ${esc(firstName)} 👋`,
      subtitle: "Here's what's happening across your IT estate today.",
      actions: `<button class="btn btn-ghost" data-refresh>${icon('refresh')} Refresh</button>
        <button class="btn btn-primary" data-quick>${icon('plus')} Quick Action</button>`,
    })}

    <div class="stat-grid stagger">
      ${statCards.map((c) => `
        <div class="stat" style="--_glow:${c.color}" data-nav="${c.key}">
          <div class="stat-top">
            <div class="stat-ico" style="--_glow:${c.color}">${icon(c.icon)}</div>
            <span class="stat-delta ${c.delta > 0 ? 'up' : 'down'}">${icon(c.delta > 0 ? 'trendUp' : 'trendDown')} ${Math.abs(c.delta)}%</span>
          </div>
          <div class="stat-value" data-count="${c.value}">0</div>
          <div class="stat-label">${c.label}</div>
        </div>`).join('')}
    </div>

    <!-- secondary KPIs -->
    <div class="grid grid-3 stagger" style="margin-bottom:22px">
      ${kpi('Inventory Value', fmtMoney(s.inventoryValue), 'inventory', '#06b6d4', `${s.lowStock} items low on stock`)}
      ${kpi('Asset Portfolio Value', fmtMoney(s.totalValue), 'dollar', '#a855f7', `Acquisition cost ${fmtMoney(s.assetCost)}`)}
      ${kpi('CCTV Coverage', `${s.camsOnline}/${s.camsTotal}`, 'cctv', '#10b981', `${s.camsOffline} offline · ${s.camsFaulty} faulty`)}
    </div>

    <div class="grid g-2-1" style="margin-bottom:22px">
      ${card('Asset Acquisition Trend', `<div data-chart="trend"></div>`, { sub: 'Devices registered over the last 8 months', actions: `<div class="seg"><button class="active" data-trend="count">Count</button><button data-trend="cost">Spend</button></div>` })}
      ${card('Asset Status', `<div class="flex" style="justify-content:center;padding:6px 0"><div data-chart="status"></div></div>
        <div class="legend" style="justify-content:center">${statusDist.map((d) => `<div class="legend-item"><span class="legend-dot" style="background:${d.color}"></span>${d.label} <b style="margin-left:2px">${d.value}</b></div>`).join('')}</div>`, { sub: 'Current distribution' })}
    </div>

    <div class="grid g-1-2" style="margin-bottom:22px">
      ${card('Category Breakdown', `<div data-chart="cats"></div>`, { sub: 'Assets by category' })}
      ${card('Recent Activity', `<div data-activity></div>`, { sub: 'Latest actions across the system', actions: `<a href="#/history" class="btn btn-sm btn-ghost">View all</a>` })}
    </div>

    <div class="grid grid-3 stagger">
      ${card('Warranty Expiration Alerts', `<div data-warranty></div>`, { sub: `${s.warrantyExpiring} expiring within 60 days` })}
      ${card('Low Stock Alerts', `<div data-lowstock></div>`, { sub: `${s.lowStock} items need reordering` })}
      ${card('Upcoming Maintenance', `<div data-maint></div>`, { sub: `${s.upcomingMaint} scheduled` })}
    </div>
  </div>`;

  // animate counters
  $$('[data-count]', view).forEach((el) => animateCount(el, Number(el.dataset.count)));
  $$('[data-kpi-count]', view).forEach((el) => { el.textContent = el.dataset.kpiCount; });

  // nav on stat click
  const navMap = { totalAssets: '/assets', available: '/assets', issued: '/issues', underRepair: '/repairs' };
  $$('[data-nav]', view).forEach((c) => { c.style.cursor = 'pointer'; c.addEventListener('click', () => navigate(navMap[c.dataset.nav] || '/assets')); });

  // charts
  const drawTrend = (mode) => {
    const vals = trend.map((b) => mode === 'cost' ? Math.round(b.cost) : b.added);
    areaChart($('[data-chart="trend"]', view), { labels: trend.map((b) => b.key), series: [{ name: mode === 'cost' ? 'Spend' : 'Assets', color: '#6366f1', values: vals }], height: 250 });
  };
  drawTrend('count');
  donutChart($('[data-chart="status"]', view), { data: statusDist, size: 190, thickness: 24, centerValue: String(s.totalAssets), centerLabel: 'Assets' });
  barChart($('[data-chart="cats"]', view), { data: catDist.map((c) => ({ label: c.label.slice(0, 6), value: c.value })), height: 240, color: '#06b6d4' });

  $$('[data-trend]', view).forEach((b) => b.addEventListener('click', () => {
    $$('[data-trend]', view).forEach((x) => x.classList.remove('active')); b.classList.add('active'); drawTrend(b.dataset.trend);
  }));

  // activity feed
  const acts = store.all('activities').slice(0, 7);
  const actColors = { issue: '#3b82f6', repair: '#f59e0b', assets: '#6366f1', inventory: '#06b6d4', maintenance: '#10b981', cctv: '#a855f7', auth: '#64748b' };
  $('[data-activity]', view).innerHTML = acts.map((a) => `
    <div class="list-row">
      <div class="list-ico" style="background:color-mix(in srgb, ${actColors[a.module] || '#6366f1'} 15%, transparent);color:${actColors[a.module] || '#6366f1'}">${icon(a.module === 'auth' ? 'key' : a.module === 'assets' ? 'assets' : a.module)}</div>
      <div class="list-main"><b>${esc(a.text)}</b><span>by ${esc(a.user)}${a.entity ? ' · ' + esc(a.entity) : ''}</span></div>
      <div class="list-time">${timeAgo(a.time)}</div>
    </div>`).join('') || '<div class="empty">No recent activity</div>';

  // warranty alerts
  const now = Date.now();
  const warr = store.all('assets').filter((a) => { const d = daysUntil(a.warrantyExpiry); return d > 0 && d < 60; }).sort((a, b) => new Date(a.warrantyExpiry) - new Date(b.warrantyExpiry)).slice(0, 5);
  $('[data-warranty]', view).innerHTML = warr.length ? warr.map((a) => `
    <div class="list-row" style="cursor:pointer" data-goto="/assets/${a.id}">
      <div class="list-ico" style="background:color-mix(in srgb,var(--warning) 14%,transparent);color:var(--warning)">${icon('shield')}</div>
      <div class="list-main"><b>${esc(a.name)}</b><span>${esc(a.id)}</span></div>
      <div class="list-time">${daysUntil(a.warrantyExpiry)}d left</div>
    </div>`).join('') : emptyMini('checkCircle', 'All warranties healthy');

  // low stock
  const low = store.all('inventory').filter((i) => i.qty <= i.minStock).sort((a, b) => a.qty - b.qty).slice(0, 5);
  $('[data-lowstock]', view).innerHTML = low.length ? low.map((i) => `
    <div class="list-row" style="cursor:pointer" data-goto="/inventory">
      <div class="list-ico" style="background:color-mix(in srgb,var(--danger) 14%,transparent);color:var(--danger)">${icon('inventory')}</div>
      <div class="list-main"><b>${esc(i.name)}</b><span>${i.qty} / min ${i.minStock} ${i.unit}</span></div>
      ${badge(i.qty === 0 ? 'Out of Stock' : 'Low Stock')}
    </div>`).join('') : emptyMini('checkCircle', 'Stock levels healthy');

  // upcoming maintenance
  const maint = store.all('maintenance').filter((m) => m.status === 'Scheduled').sort((a, b) => new Date(a.scheduled) - new Date(b.scheduled)).slice(0, 5);
  $('[data-maint]', view).innerHTML = maint.length ? maint.map((m) => `
    <div class="list-row" style="cursor:pointer" data-goto="/maintenance">
      <div class="list-ico" style="background:color-mix(in srgb,var(--info) 14%,transparent);color:var(--info)">${icon('maintenance')}</div>
      <div class="list-main"><b>${esc(m.asset)}</b><span>${esc(m.type)} · ${esc(m.technician)}</span></div>
      <div class="list-time">${fmtDate(m.scheduled)}</div>
    </div>`).join('') : emptyMini('calendar', 'Nothing scheduled');

  $$('[data-goto]', view).forEach((el) => el.addEventListener('click', () => navigate(el.dataset.goto)));
  $('[data-refresh]', view).addEventListener('click', () => renderDashboard(view));
  $('[data-quick]', view).addEventListener('click', () => navigate('/assets'));
}

function kpi(label, value, ico, color, sub) {
  return `<div class="card card-pad" style="display:flex;align-items:center;gap:16px">
    <div class="stat-ico" style="--_glow:${color};width:52px;height:52px;border-radius:14px">${icon(ico)}</div>
    <div><div class="text-xs text-muted fw-600" style="text-transform:uppercase;letter-spacing:.05em">${esc(label)}</div>
    <div style="font-size:1.5rem;font-weight:800;letter-spacing:-.02em" data-kpi-count="${esc(value)}">${esc(value)}</div>
    <div class="text-xs text-soft">${esc(sub)}</div></div>
  </div>`;
}
function emptyMini(ico, text) {
  return `<div style="text-align:center;padding:24px 10px;color:var(--text-muted)">${icon(ico, 'spin-none')}<div style="margin-top:8px;font-size:.86rem">${esc(text)}</div></div>`;
}
