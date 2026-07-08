// history.js — activity feed & audit logs across all modules.
import { icon } from '../icons.js';
import { $, $$, esc, fmtDateTime, timeAgo, avatar, badge } from '../ui.js';
import * as store from '../store.js';
import { pageHead, statRow, dataTable, card, exportExcel } from './_shared.js';

const ACT_COLOR = { issue: '#3b82f6', repair: '#f59e0b', assets: '#6366f1', inventory: '#06b6d4', maintenance: '#10b981', cctv: '#a855f7', auth: '#64748b', users: '#ec4899', parts: '#14b8a6' };
const AUDIT_BADGE = { CREATE: 'green', UPDATE: 'blue', DELETE: 'red', LOGIN: 'gray', EXPORT: 'purple', ASSIGN: 'amber', ISSUED: 'blue', RETURNED: 'green', COMPLETED: 'green', RESTOCKED: 'green', ADDED: 'green', SCHEDULED: 'blue', MAINTENANCE: 'amber', USED: 'amber' };

export default function render(view) {
  const acts = store.all('activities');
  const audit = store.all('audit');
  view.innerHTML = `<div class="page">
    ${pageHead({ title: 'History & Audit', subtitle: 'Complete historical records and audit trail of all system changes.', actions: `<button class="btn btn-ghost" data-export>${icon('sheet')} Export Audit</button>` })}
    ${statRow([
      { label: 'Total Events', value: acts.length + audit.length, icon: 'activity', color: '#6366f1' },
      { label: 'Audit Entries', value: audit.length, icon: 'history', color: '#a855f7' },
      { label: 'Today', value: audit.filter((a) => new Date(a.time).toDateString() === new Date().toDateString()).length, icon: 'clock', color: '#06b6d4' },
      { label: 'Modules Tracked', value: 9, icon: 'layers', color: '#10b981' },
    ])}
    <div class="tabs">
      <div class="tab active" data-tab="activity">Activity Feed</div>
      <div class="tab" data-tab="audit">Audit Log</div>
    </div>
    <div data-panel></div>
  </div>`;
  const panel = $('[data-panel]', view);
  const tabs = { activity: () => activityTab(panel), audit: () => auditTab(panel) };
  $$('[data-tab]', view).forEach((t) => t.addEventListener('click', () => { $$('[data-tab]', view).forEach((x) => x.classList.remove('active')); t.classList.add('active'); panel.innerHTML = ''; tabs[t.dataset.tab](); }));
  activityTab(panel);
  $('[data-export]', view).addEventListener('click', () => exportExcel('audit-log', audit.map((a) => ({ ID: a.id, Action: a.action, Module: a.module, User: a.user, Detail: a.detail, IP: a.ip, Time: fmtDateTime(a.time) }))));
}

function activityTab(panel) {
  const acts = store.all('activities');
  panel.innerHTML = card('Activity Timeline', `<div class="timeline">${acts.map((a) => `
    <div class="tl-item" style="--_c:${ACT_COLOR[a.module] || '#6366f1'}">
      <div class="flex items-center gap-8"><b>${esc(a.text)}</b>${a.entity ? `<span class="cell-mono text-xs">${esc(a.entity)}</span>` : ''}</div>
      <p>by ${esc(a.user)} · <span class="chip" style="padding:1px 8px">${esc(a.module)}</span></p>
      <time>${fmtDateTime(a.time)} · ${timeAgo(a.time)}</time>
    </div>`).join('') || '<div class="empty">No activity recorded</div>'}</div>`, { sub: `${acts.length} events` });
}

function auditTab(panel) {
  dataTable({
    mount: panel, getData: () => store.all('audit'),
    columns: [
      { key: 'time', label: 'Timestamp', sortable: true, value: (a) => new Date(a.time).getTime(), render: (a) => `<span class="text-sm">${fmtDateTime(a.time)}</span>` },
      { key: 'action', label: 'Action', render: (a) => `<span class="badge badge-${AUDIT_BADGE[a.action] || 'gray'} no-dot">${esc(a.action)}</span>` },
      { key: 'module', label: 'Module', sortable: true, render: (a) => `<span class="chip">${esc(a.module)}</span>` },
      { key: 'user', label: 'User', sortable: true, render: (a) => `<div class="cell-user">${avatar(a.user, 26)}<span>${esc(a.user)}</span></div>` },
      { key: 'detail', label: 'Detail', render: (a) => `<span class="text-sm text-soft">${esc(a.detail || '—')}</span>` },
      { key: 'ip', label: 'IP Address', render: (a) => `<span class="cell-mono text-xs">${esc(a.ip)}</span>` },
    ],
    searchFields: ['action', 'module', 'user', 'detail', 'ip'],
    filters: [{ name: 'action', label: 'Action', get: (a) => a.action }, { name: 'module', label: 'Module', get: (a) => a.module }],
    pageSize: 12,
  });
}
