// app.js — application bootstrap & route registration.
import * as store from './store.js';
import { route, setNotFound, startRouter } from './router.js';
import { renderShell, refreshNav, viewEl } from './layout.js';
import { renderLogin } from './login.js';
import { $, h } from './ui.js';
import { icon } from './icons.js';

// Apply theme immediately (before paint)
document.documentElement.setAttribute('data-theme', store.getTheme());
store.initStore();

function mountPage(loader, params) {
  const view = viewEl();
  if (!view) return;
  view.classList.remove('page-enter');
  // force reflow to restart animation
  void view.offsetWidth;
  view.classList.add('page-enter');
  view.scrollTop = 0;
  refreshNav();
  loader().then((mod) => {
    const fn = mod.default || Object.values(mod).find((v) => typeof v === 'function');
    view.innerHTML = '';
    fn(view, params);
  }).catch((err) => {
    console.error(err);
    view.innerHTML = `<div class="page"><div class="empty">${icon('alert')}<h4>Failed to load page</h4><p>${err.message}</p></div></div>`;
  });
}

function registerRoutes() {
  route('/', () => mountPage(() => import('./pages/dashboard.js')));
  route('/assets', (p) => mountPage(() => import('./pages/assets.js'), p));
  route('/assets/:id', (p) => mountPage(() => import('./pages/assets.js'), p));
  route('/inventory', (p) => mountPage(() => import('./pages/inventory.js'), p));
  route('/suppliers', (p) => mountPage(() => import('./pages/suppliers.js'), p));
  route('/issues', (p) => mountPage(() => import('./pages/issues.js'), p));
  route('/maintenance', (p) => mountPage(() => import('./pages/maintenance.js'), p));
  route('/repairs', (p) => mountPage(() => import('./pages/repairs.js'), p));
  route('/parts', (p) => mountPage(() => import('./pages/parts.js'), p));
  route('/cctv', (p) => mountPage(() => import('./pages/cctv.js'), p));
  route('/reports', (p) => mountPage(() => import('./pages/reports.js'), p));
  route('/history', (p) => mountPage(() => import('./pages/history.js'), p));
  route('/users', (p) => mountPage(() => import('./pages/users.js'), p));
  route('/notifications', (p) => mountPage(() => import('./pages/notifications.js'), p));
  route('/settings', (p) => mountPage(() => import('./pages/settings.js'), p));
  setNotFound(() => {
    const view = viewEl();
    if (view) view.innerHTML = `<div class="page"><div class="empty">${icon('search')}<h4>Page not found</h4><p>The page you're looking for doesn't exist.</p><a href="#/" class="btn btn-primary mt-16">Back to dashboard</a></div></div>`;
  });
}

function startApp() {
  renderShell();
  registerRoutes();
  startRouter();
}

function boot() {
  const bootEl = $('#boot');
  const finish = () => { bootEl.classList.add('hide'); setTimeout(() => (bootEl.style.display = 'none'), 500); };
  if (store.session()) {
    startApp();
    setTimeout(finish, 550);
  } else {
    finish();
    renderLogin(() => { startApp(); });
  }
}

// small artificial delay to show the premium splash
setTimeout(boot, 650);
