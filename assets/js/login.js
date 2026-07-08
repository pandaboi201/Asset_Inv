// login.js — auth screen with role selection (demo auth).
import { icon } from './icons.js';
import { $, h, esc } from './ui.js';
import * as store from './store.js';

const ROLES = ['Admin', 'IT Manager', 'Technician', 'Inventory Officer', 'Department User', 'Viewer'];

export function renderLogin(onDone) {
  const existing = $('.login'); if (existing) existing.remove();
  let role = 'Admin';
  const el = h(`<div class="login">
    <div class="login-hero">
      <div class="login-hero-content">
        <div class="flex items-center gap-12">
          <div class="sidebar-logo" style="width:44px;height:44px">${icon('layers')}</div>
          <div style="font-weight:800;font-size:1.3rem">AssetIQ</div>
        </div>
        <h1>Enterprise IT Asset &amp; Inventory Management</h1>
        <p>Track every device, part, and camera across your organization with real-time analytics, automated alerts, and complete audit trails.</p>
      </div>
      <div class="login-features">
        ${[['assets', 'Full asset lifecycle tracking'], ['gauge', 'Live dashboards & analytics'], ['shield', 'Warranty & compliance alerts'], ['cctv', 'CCTV & maintenance management']].map(([i, t]) => `
          <div class="login-feature"><div class="lf-ico">${icon(i)}</div><span>${t}</span></div>`).join('')}
      </div>
      <div class="text-sm" style="opacity:.75;position:relative;z-index:1">© ${new Date().getFullYear()} AssetIQ · Trusted by IT teams worldwide</div>
    </div>
    <div class="login-form-wrap">
      <form class="login-form">
        <h2>Welcome back</h2>
        <p class="sub">Sign in to your workspace to continue</p>
        <div class="field" style="margin-bottom:14px"><label>Email address</label><input name="email" type="email" value="alex.morgan@acme.io" required /></div>
        <div class="field" style="margin-bottom:14px"><label>Password</label><input name="password" type="password" value="demo1234" required /></div>
        <label style="display:block;font-size:.8rem;font-weight:600;color:var(--text-soft);margin-bottom:8px">Sign in as role</label>
        <div class="role-pick">
          ${ROLES.map((r, i) => `<div class="role-opt ${i === 0 ? 'active' : ''}" data-role="${r}">${r}</div>`).join('')}
        </div>
        <button type="submit" class="btn btn-primary" style="width:100%;height:46px;margin-top:6px">${icon('key')} Sign in securely</button>
        <p class="text-xs text-muted" style="text-align:center;margin-top:16px">Demo mode — any credentials work. Data is stored locally in your browser.</p>
      </form>
    </div>
  </div>`);
  document.body.appendChild(el);

  el.querySelectorAll('.role-opt').forEach((o) => o.addEventListener('click', () => {
    el.querySelectorAll('.role-opt').forEach((x) => x.classList.remove('active'));
    o.classList.add('active'); role = o.dataset.role;
  }));

  $('.login-form', el).addEventListener('submit', (e) => {
    e.preventDefault();
    const email = e.target.email.value.trim();
    const existingUser = store.all('users').find((u) => u.email.toLowerCase() === email.toLowerCase());
    const user = existingUser
      ? { ...existingUser, role }
      : { id: 'U0001', name: role === 'Admin' ? 'Alex Morgan' : email.split('@')[0].replace(/\./g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()), email, role, dept: 'IT' };
    store.login(user);
    store.logActivity('auth', 'login', `${user.name} signed in as ${role}`);
    const btn = $('.login-form button', el); btn.innerHTML = `${icon('refresh', 'spin')} Signing in…`; btn.disabled = true;
    setTimeout(() => { el.style.animation = 'fadeIn .3s reverse'; setTimeout(() => { el.remove(); onDone(); }, 280); }, 500);
  });
}
