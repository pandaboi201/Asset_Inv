// users.js — user management & role-based access control.
import { icon } from '../icons.js';
import { $, $$, esc, fmtDate, timeAgo, badge, avatar, toast, confirmDialog, openModal } from '../ui.js';
import * as store from '../store.js';
import { pageHead, statRow, dataTable, formModal, card, exportExcel } from './_shared.js';

const ROLES = ['Admin', 'IT Manager', 'Technician', 'Inventory Officer', 'Department User', 'Viewer'];
const DEPTS = ['Engineering', 'Finance', 'Human Resources', 'Sales', 'Marketing', 'Operations', 'IT', 'Legal', 'Support', 'Design'];

const PERMS = {
  Admin: ['Full system access', 'Manage users & roles', 'All modules read/write', 'System settings', 'Audit logs'],
  'IT Manager': ['Assets read/write', 'Approve repairs', 'Reports', 'Maintenance scheduling', 'CCTV management'],
  Technician: ['Repairs read/write', 'Maintenance execution', 'Parts usage', 'Asset status updates'],
  'Inventory Officer': ['Inventory read/write', 'Stock transactions', 'Supplier management', 'Parts management'],
  'Department User': ['View assigned devices', 'Request devices', 'Report issues'],
  Viewer: ['Read-only dashboards', 'View reports'],
};
const ROLE_COLORS = { Admin: '#ef4444', 'IT Manager': '#6366f1', Technician: '#f59e0b', 'Inventory Officer': '#06b6d4', 'Department User': '#10b981', Viewer: '#94a3b8' };

export default function render(view) {
  const users = store.all('users');
  view.innerHTML = `<div class="page">
    ${pageHead({ title: 'Users & Roles', subtitle: 'Manage team members and role-based access control.', actions: `
      <button class="btn btn-ghost" data-export>${icon('sheet')} Export</button>
      <button class="btn btn-primary" data-add>${icon('plus')} Add User</button>` })}
    ${statRow([
      { label: 'Total Users', value: users.length, icon: 'users', color: '#6366f1' },
      { label: 'Active', value: users.filter((u) => u.status === 'Active').length, icon: 'checkCircle', color: '#10b981' },
      { label: 'Admins', value: users.filter((u) => u.role === 'Admin').length, icon: 'shield', color: '#ef4444' },
      { label: 'Roles', value: ROLES.length, icon: 'key', color: '#a855f7' },
    ])}
    <div class="tabs">
      <div class="tab active" data-tab="users">Team Members</div>
      <div class="tab" data-tab="roles">Roles &amp; Permissions</div>
    </div>
    <div data-panel></div>
  </div>`;
  const panel = $('[data-panel]', view);
  const tabs = { users: () => usersTab(panel), roles: () => rolesTab(panel) };
  $$('[data-tab]', view).forEach((t) => t.addEventListener('click', () => { $$('[data-tab]', view).forEach((x) => x.classList.remove('active')); t.classList.add('active'); panel.innerHTML = ''; tabs[t.dataset.tab](); }));
  usersTab(panel);
  $('[data-add]', view).addEventListener('click', () => openForm());
  $('[data-export]', view).addEventListener('click', () => exportExcel('users', users.map((u) => ({ ID: u.id, Name: u.name, Email: u.email, Role: u.role, Department: u.dept, Status: u.status, Joined: u.joined }))));
}

function usersTab(panel) {
  dataTable({
    mount: panel, getData: () => store.all('users'),
    columns: [
      { key: 'name', label: 'User', sortable: true, render: (u) => `<div class="cell-user">${avatar(u.name, 34)}<div><div class="cell-strong">${esc(u.name)}</div><div class="text-xs text-muted">${esc(u.email)}</div></div></div>` },
      { key: 'role', label: 'Role', sortable: true, render: (u) => `<span class="badge no-dot" style="color:${ROLE_COLORS[u.role]};background:color-mix(in srgb,${ROLE_COLORS[u.role]} 14%,transparent)">${icon('shield')} ${esc(u.role)}</span>` },
      { key: 'dept', label: 'Department', sortable: true, render: (u) => `<span class="chip">${esc(u.dept)}</span>` },
      { key: 'lastActive', label: 'Last Active', sortable: true, value: (u) => new Date(u.lastActive || 0).getTime(), render: (u) => `<span class="text-sm text-soft">${u.lastActive ? timeAgo(u.lastActive) : '—'}</span>` },
      { key: 'status', label: 'Status', render: (u) => badge(u.status) },
    ],
    searchFields: ['name', 'email', 'role', 'dept', 'id'],
    filters: [{ name: 'role', label: 'Role', get: (u) => u.role, options: ROLES }, { name: 'dept', label: 'Department', get: (u) => u.dept }, { name: 'status', label: 'Status', get: (u) => u.status, options: ['Active', 'Inactive'] }],
    rowActions: (u) => `<button class="mini-btn" data-act="edit">${icon('edit')}</button><button class="mini-btn danger" data-act="delete">${icon('trash')}</button>`,
    onAction: (act, u) => {
      if (act === 'edit') openForm(u);
      if (act === 'delete') confirmDialog({ title: 'Delete user?', message: `${u.name} will be removed.`, onConfirm: () => { store.remove('users', u.id); toast('User removed', 'success'); } });
    },
  });
}

function rolesTab(panel) {
  const users = store.all('users');
  panel.innerHTML = `<div class="grid grid-3 stagger">
    ${ROLES.map((r) => `<div class="card card-pad">
      <div class="flex items-center gap-12" style="margin-bottom:14px">
        <div class="stat-ico" style="--_glow:${ROLE_COLORS[r]};width:44px;height:44px">${icon('shield')}</div>
        <div><div class="fw-700">${esc(r)}</div><div class="text-xs text-muted">${users.filter((u) => u.role === r).length} users</div></div>
      </div>
      <div class="text-xs text-muted fw-600" style="text-transform:uppercase;margin-bottom:8px">Permissions</div>
      <div style="display:flex;flex-direction:column;gap:8px">
        ${PERMS[r].map((p) => `<div class="flex items-center gap-8 text-sm"><span style="color:var(--success)">${icon('check')}</span>${esc(p)}</div>`).join('')}
      </div>
    </div>`).join('')}
  </div>`;
}

function openForm(user) {
  const isEdit = !!user;
  formModal({
    title: isEdit ? 'Edit User' : 'Add User', subtitle: isEdit ? user.id : 'Invite a new team member', size: 'lg',
    fields: [
      { name: 'name', label: 'Full Name', required: true },
      { name: 'email', label: 'Email', type: 'email', required: true },
      { name: 'role', label: 'Role', type: 'select', options: ROLES },
      { name: 'dept', label: 'Department', type: 'select', options: DEPTS },
      { name: 'phone', label: 'Phone' },
      { name: 'status', label: 'Status', type: 'select', options: ['Active', 'Inactive'] },
    ],
    values: user || { role: 'Department User', dept: 'IT', status: 'Active' },
    submitText: isEdit ? 'Save' : 'Add User',
    onSubmit: (data, close) => {
      if (isEdit) { store.update('users', user.id, data); toast('User updated', 'success'); }
      else { store.insert('users', { ...data, lastActive: new Date().toISOString(), joined: new Date().toISOString().slice(0, 10) }, { prefix: 'U', padLen: 4 }); store.logActivity('users', 'added', `Added user ${data.name}`); toast('User added', 'success'); }
      close();
    },
  });
}
