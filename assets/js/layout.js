// layout.js — app shell: sidebar, topbar, theme, notifications, command search.
import { icon } from './icons.js';
import { $, $$, h, avatar, esc, timeAgo, debounce, toast } from './ui.js';
import * as store from './store.js';
import { navigate, currentPath } from './router.js';

export const NAV = [
  { group: 'Overview', items: [
    { path: '/', label: 'Dashboard', icon: 'dashboard' },
  ]},
  { group: 'Assets', items: [
    { path: '/assets', label: 'IT Assets', icon: 'assets' },
    { path: '/inventory', label: 'Inventory', icon: 'inventory' },
    { path: '/suppliers', label: 'Suppliers', icon: 'truck' },
  ]},
  { group: 'Operations', items: [
    { path: '/issues', label: 'Device Issues', icon: 'issue' },
    { path: '/maintenance', label: 'Maintenance', icon: 'maintenance' },
    { path: '/repairs', label: 'Repairs', icon: 'repair' },
    { path: '/parts', label: 'Parts', icon: 'parts' },
    { path: '/cctv', label: 'CCTV', icon: 'cctv' },
  ]},
  { group: 'Insights', items: [
    { path: '/reports', label: 'Reports', icon: 'reports' },
    { path: '/history', label: 'History & Audit', icon: 'history' },
  ]},
  { group: 'Administration', items: [
    { path: '/users', label: 'Users & Roles', icon: 'users' },
    { path: '/notifications', label: 'Notifications', icon: 'bell', badge: true },
    { path: '/settings', label: 'Settings', icon: 'settings' },
  ]},
];

const PAGE_META = {
  '/': ['Dashboard', 'Overview'],
  '/assets': ['IT Assets', 'Assets'],
  '/inventory': ['Inventory', 'Assets'],
  '/suppliers': ['Suppliers', 'Assets'],
  '/issues': ['Device Issues', 'Operations'],
  '/maintenance': ['Maintenance', 'Operations'],
  '/repairs': ['Repairs', 'Operations'],
  '/parts': ['Parts', 'Operations'],
  '/cctv': ['CCTV', 'Operations'],
  '/reports': ['Reports', 'Insights'],
  '/history': ['History & Audit', 'Insights'],
  '/users': ['Users & Roles', 'Administration'],
  '/notifications': ['Notifications', 'Administration'],
  '/settings': ['Settings', 'Administration'],
};

export function renderShell() {
  const app = $('#app');
  const u = store.session() || { name: 'Guest', role: 'Viewer' };
  const collapsed = localStorage.getItem('assetiq.collapsed') === '1';
  app.className = 'app' + (collapsed ? ' collapsed' : '');
  app.hidden = false;

  app.innerHTML = `
    <div class="mobile-backdrop" data-mobile-close></div>
    <aside class="sidebar">
      <div class="sidebar-head">
        <div class="sidebar-logo">${icon('layers')}</div>
        <div class="sidebar-brand">AssetIQ<small>IT Asset Suite</small></div>
      </div>
      <nav class="nav">
        ${NAV.map((g) => `
          <div class="nav-group-label">${g.group}</div>
          ${g.items.map((it) => `
            <a class="nav-item" href="#${it.path}" data-path="${it.path}">
              ${icon(it.icon)}<span class="nav-label">${it.label}</span>
              ${it.badge ? `<span class="nav-badge" data-notif-badge hidden>0</span>` : ''}
            </a>`).join('')}
        `).join('')}
      </nav>
      <div class="sidebar-foot">
        <div class="user-chip" data-goto-settings>
          ${avatar(u.name, 34)}
          <div class="user-meta"><b>${esc(u.name)}</b><span>${esc(u.role)}</span></div>
        </div>
      </div>
    </aside>
    <div class="main">
      <header class="topbar">
        <button class="icon-btn hamburger" data-mobile-toggle aria-label="Menu">${icon('menu')}</button>
        <button class="icon-btn" data-collapse aria-label="Collapse sidebar">${icon('menu')}</button>
        <div class="topbar-search">
          ${icon('search')}
          <input type="search" placeholder="Search assets, people, tickets…" data-global-search aria-label="Search" />
          <kbd>/</kbd>
        </div>
        <div class="topbar-spacer"></div>
        <div class="breadcrumb" data-breadcrumb></div>
        <button class="icon-btn" data-theme-toggle aria-label="Toggle theme">${icon(store.getTheme() === 'dark' ? 'sun' : 'moon')}</button>
        <button class="icon-btn" data-notif-toggle aria-label="Notifications">${icon('bell')}<span class="dot" data-notif-dot hidden></span></button>
        <button class="icon-btn" data-logout aria-label="Log out">${icon('logout')}</button>
      </header>
      <main class="content" id="view"></main>
    </div>`;

  wireShell(app);
  refreshNav();
  updateNotifBadge();
  store.subscribe(() => { updateNotifBadge(); });
}

function wireShell(app) {
  $$('.nav-item', app).forEach((a) => a.addEventListener('click', () => { app.classList.remove('mobile-open'); }));
  $('[data-collapse]', app).addEventListener('click', () => {
    app.classList.toggle('collapsed');
    localStorage.setItem('assetiq.collapsed', app.classList.contains('collapsed') ? '1' : '0');
  });
  $('[data-mobile-toggle]', app).addEventListener('click', () => app.classList.toggle('mobile-open'));
  $('[data-mobile-close]', app).addEventListener('click', () => app.classList.remove('mobile-open'));
  $('[data-goto-settings]', app).addEventListener('click', () => navigate('/settings'));

  $('[data-theme-toggle]', app).addEventListener('click', (e) => {
    const t = store.toggleTheme();
    e.currentTarget.innerHTML = icon(t === 'dark' ? 'sun' : 'moon');
  });
  $('[data-logout]', app).addEventListener('click', () => {
    store.logout(); location.reload();
  });
  $('[data-notif-toggle]', app).addEventListener('click', () => openNotifPanel());

  const search = $('[data-global-search]', app);
  search.addEventListener('input', debounce((e) => runSearch(e.target.value), 200));
  search.addEventListener('keydown', (e) => { if (e.key === 'Enter') { const first = $('.cmd-item'); if (first) first.click(); } });
  document.addEventListener('keydown', (e) => {
    if (e.key === '/' && document.activeElement.tagName !== 'INPUT' && document.activeElement.tagName !== 'TEXTAREA') { e.preventDefault(); search.focus(); }
  });
}

export function refreshNav() {
  const path = currentPath();
  $$('.nav-item').forEach((a) => a.classList.toggle('active', a.dataset.path === path || (a.dataset.path !== '/' && path.startsWith(a.dataset.path))));
  const meta = PAGE_META[path] || PAGE_META['/' + path.split('/')[1]] || ['', ''];
  const bc = $('[data-breadcrumb]');
  if (bc) bc.innerHTML = `<span>${esc(meta[1])}</span> ${icon('chevronRight', 'bc-sep')} <b>${esc(meta[0])}</b>`;
}

function updateNotifBadge() {
  const n = store.unreadCount();
  const dot = $('[data-notif-dot]'); if (dot) dot.hidden = n === 0;
  const badge = $('[data-notif-badge]'); if (badge) { badge.hidden = n === 0; badge.textContent = n; }
}

/* ---------- Notification panel ---------- */
function openNotifPanel() {
  const existing = $('.notif-panel'); if (existing) { existing.remove(); return; }
  const notifs = store.all('notifications');
  const panel = h(`<div class="notif-panel card" style="position:absolute;top:${'60px'};right:76px;width:360px;max-height:70vh;z-index:60;box-shadow:var(--shadow-xl);overflow:hidden;display:flex;flex-direction:column;animation:fadeUp .25s var(--ease-out)">
    <div class="card-head"><h3>Notifications</h3><button class="btn btn-sm btn-ghost" data-read-all>Mark all read</button></div>
    <div style="overflow-y:auto;padding:6px 0">
      ${notifs.length ? notifs.map((n) => `
        <div class="list-row" style="padding:12px 18px;${n.read ? 'opacity:.6' : ''}">
          <div class="list-ico" style="background:color-mix(in srgb, var(--${n.type === 'error' ? 'danger' : n.type === 'warning' ? 'warning' : 'info'}) 14%, transparent);color:var(--${n.type === 'error' ? 'danger' : n.type === 'warning' ? 'warning' : 'info'})">${icon(n.icon || 'bell')}</div>
          <div class="list-main"><b>${esc(n.title)}</b><span>${esc(n.text)}</span></div>
          <div class="list-time">${timeAgo(n.time)}</div>
        </div>`).join('') : '<div class="empty" style="padding:32px">No notifications</div>'}
    </div>
    <div style="padding:12px 18px;border-top:1px solid var(--border)"><a href="#/notifications" class="btn btn-ghost btn-sm" style="width:100%" data-view-all>View all notifications</a></div>
  </div>`);
  $('.topbar').appendChild(panel);
  $('[data-read-all]', panel).addEventListener('click', () => { store.markAllRead(); panel.remove(); toast('All notifications marked as read', 'success'); });
  $('[data-view-all]', panel).addEventListener('click', () => panel.remove());
  setTimeout(() => {
    const close = (e) => { if (!panel.contains(e.target) && !e.target.closest('[data-notif-toggle]')) { panel.remove(); document.removeEventListener('click', close); } };
    document.addEventListener('click', close);
  }, 0);
}

/* ---------- Global command search ---------- */
function runSearch(q) {
  let dd = $('.cmd-dropdown');
  if (!q || q.length < 1) { if (dd) dd.remove(); return; }
  const query = q.toLowerCase();
  const results = [];
  store.all('assets').forEach((a) => { if ((a.name + a.id + a.serial + (a.assignedTo || '')).toLowerCase().includes(query)) results.push({ type: 'Asset', label: a.name, sub: a.id + ' · ' + a.status, path: '/assets/' + a.id, icon: 'assets' }); });
  store.all('users').forEach((u) => { if ((u.name + u.email + u.role).toLowerCase().includes(query)) results.push({ type: 'User', label: u.name, sub: u.role + ' · ' + u.dept, path: '/users', icon: 'users' }); });
  store.all('repairs').forEach((r) => { if ((r.id + r.asset + r.issue).toLowerCase().includes(query)) results.push({ type: 'Repair', label: r.issue, sub: r.id + ' · ' + r.status, path: '/repairs', icon: 'repair' }); });
  store.all('inventory').forEach((i) => { if (i.name.toLowerCase().includes(query)) results.push({ type: 'Inventory', label: i.name, sub: i.qty + ' ' + i.unit + ' in stock', path: '/inventory', icon: 'inventory' }); });
  const top = results.slice(0, 8);

  if (!dd) { dd = h(`<div class="cmd-dropdown card" style="position:absolute;top:56px;left:0;right:0;z-index:60;box-shadow:var(--shadow-xl);overflow:hidden;animation:fadeUp .2s var(--ease-out)"></div>`); $('.topbar-search').appendChild(dd); }
  dd.innerHTML = top.length ? top.map((r) => `
    <a class="cmd-item list-row" href="#${r.path}" style="padding:11px 16px;text-decoration:none">
      <div class="list-ico" style="background:var(--primary-soft);color:var(--primary);width:34px;height:34px">${icon(r.icon)}</div>
      <div class="list-main"><b>${esc(r.label)}</b><span>${esc(r.sub)}</span></div>
      <span class="chip">${r.type}</span>
    </a>`).join('') : `<div class="empty" style="padding:26px">No results for "${esc(q)}"</div>`;
  $$('.cmd-item', dd).forEach((a) => a.addEventListener('click', () => { dd.remove(); $('[data-global-search]').value = ''; }));
  setTimeout(() => {
    const close = (e) => { if (!dd.contains(e.target) && e.target !== $('[data-global-search]')) { dd.remove(); document.removeEventListener('click', close); } };
    document.addEventListener('click', close);
  }, 0);
}

export function viewEl() { return $('#view'); }
