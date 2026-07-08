// settings.js — profile, appearance, preferences, data management.
import { icon } from '../icons.js';
import { $, $$, esc, avatar, toast, confirmDialog } from '../ui.js';
import * as store from '../store.js';
import { pageHead, card } from './_shared.js';

export default function render(view) {
  const u = store.session() || { name: 'Guest', email: '', role: 'Viewer', dept: 'IT' };
  const theme = store.getTheme();
  const s = store.stats();

  view.innerHTML = `<div class="page">
    ${pageHead({ title: 'Settings', subtitle: 'Manage your profile, appearance, and system preferences.' })}
    <div class="grid g-1-2">
      <div class="grid" style="gap:16px;align-content:start">
        ${card('Profile', `
          <div style="text-align:center;padding:8px 0 16px">
            <div style="display:inline-block;transform:scale(1.8);margin-bottom:22px">${avatar(u.name, 40)}</div>
            <div class="fw-700" style="font-size:1.1rem">${esc(u.name)}</div>
            <div class="text-sm text-muted">${esc(u.email || '—')}</div>
            <div class="flex gap-8" style="justify-content:center;margin-top:10px"><span class="chip">${icon('shield')}${esc(u.role)}</span><span class="chip">${icon('building')}${esc(u.dept || 'IT')}</span></div>
          </div>`)}
        ${card('System Info', `
          <div style="display:flex;flex-direction:column;gap:10px">
            ${infoRow('Version', 'AssetIQ v1.0.0')}
            ${infoRow('Total Assets', s.totalAssets)}
            ${infoRow('Storage', 'Local Browser (localStorage)')}
            ${infoRow('Data Records', store.all('assets').length + store.all('inventory').length + store.all('issues').length + '+')}
          </div>`)}
      </div>
      <div class="grid" style="gap:16px;align-content:start">
        ${card('Appearance', `
          <div class="flex items-center justify-between" style="margin-bottom:16px">
            <div><div class="fw-600">Theme</div><div class="text-sm text-muted">Choose light or dark mode</div></div>
            <div class="seg" data-theme-seg>
              <button class="${theme === 'light' ? 'active' : ''}" data-th="light">${icon('sun')} Light</button>
              <button class="${theme === 'dark' ? 'active' : ''}" data-th="dark">${icon('moon')} Dark</button>
            </div>
          </div>
          <div class="divider"></div>
          ${toggleRow('Compact sidebar', 'Collapse the navigation by default', localStorage.getItem('assetiq.collapsed') === '1', 'collapsed')}
          ${toggleRow('Animations', 'Enable page transitions and micro-animations', localStorage.getItem('assetiq.anim') !== '0', 'anim')}
        `)}
        ${card('Notifications', `
          ${toggleRow('Warranty alerts', 'Notify before warranties expire', true, 'n_warranty')}
          ${toggleRow('Low stock alerts', 'Notify when inventory is low', true, 'n_stock')}
          ${toggleRow('Maintenance reminders', 'Notify about upcoming maintenance', true, 'n_maint')}
          ${toggleRow('Device return reminders', 'Notify about overdue devices', true, 'n_return')}
        `)}
        ${card('Data Management', `
          <div class="flex items-center justify-between" style="flex-wrap:wrap;gap:12px">
            <div><div class="fw-600">Reset demo data</div><div class="text-sm text-muted">Restore the original sample dataset</div></div>
            <button class="btn btn-ghost" data-reset>${icon('refresh')} Reset Data</button>
          </div>
          <div class="divider"></div>
          <div class="flex items-center justify-between" style="flex-wrap:wrap;gap:12px">
            <div><div class="fw-600" style="color:var(--danger)">Clear all data</div><div class="text-sm text-muted">Permanently delete everything and log out</div></div>
            <button class="btn btn-danger" data-clear>${icon('trash')} Clear All</button>
          </div>
        `)}
      </div>
    </div>
  </div>`;

  $$('[data-th]', view).forEach((b) => b.addEventListener('click', () => {
    store.setTheme(b.dataset.th);
    $$('[data-th]', view).forEach((x) => x.classList.remove('active')); b.classList.add('active');
    const tb = document.querySelector('[data-theme-toggle]'); if (tb) tb.innerHTML = icon(b.dataset.th === 'dark' ? 'sun' : 'moon');
    toast('Theme updated', 'success');
  }));

  $$('[data-toggle]', view).forEach((t) => t.addEventListener('click', () => {
    const on = !t.classList.contains('on'); t.classList.toggle('on', on);
    const key = t.dataset.toggle;
    if (key === 'collapsed') { localStorage.setItem('assetiq.collapsed', on ? '1' : '0'); document.getElementById('app').classList.toggle('collapsed', on); }
    else if (key === 'anim') localStorage.setItem('assetiq.anim', on ? '1' : '0');
    else localStorage.setItem('assetiq.' + key, on ? '1' : '0');
  }));

  $('[data-reset]', view).addEventListener('click', () => confirmDialog({ title: 'Reset demo data?', message: 'This restores the original sample dataset. Your changes will be lost.', confirmText: 'Reset', danger: false, onConfirm: () => { store.resetStore(); toast('Demo data restored', 'success'); location.hash = '#/'; } }));
  $('[data-clear]', view).addEventListener('click', () => confirmDialog({ title: 'Clear all data?', message: 'This permanently deletes all data and logs you out. This cannot be undone.', confirmText: 'Clear everything', onConfirm: () => { localStorage.clear(); location.reload(); } }));
}

function infoRow(k, v) { return `<div class="flex items-center justify-between"><span class="text-sm text-muted">${esc(k)}</span><span class="fw-600 text-sm">${esc(v)}</span></div>`; }
function toggleRow(title, sub, on, key) {
  return `<div class="flex items-center justify-between" style="padding:8px 0">
    <div><div class="fw-600">${esc(title)}</div><div class="text-sm text-muted">${esc(sub)}</div></div>
    <button class="switch ${on ? 'on' : ''}" data-toggle="${key}" aria-label="${esc(title)}"><span></span></button>
  </div>`;
}
