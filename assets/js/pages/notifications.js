// notifications.js — notification center.
import { icon } from '../icons.js';
import { $, $$, esc, timeAgo, toast } from '../ui.js';
import * as store from '../store.js';
import { pageHead, statRow, card } from './_shared.js';

const TYPE_META = { error: ['danger', 'Alerts'], warning: ['warning', 'Warnings'], info: ['info', 'Info'], success: ['success', 'Success'] };

export default function render(view) {
  draw(view);
}

function draw(view) {
  const notifs = store.all('notifications');
  const unread = notifs.filter((n) => !n.read).length;
  view.innerHTML = `<div class="page">
    ${pageHead({ title: 'Notifications', subtitle: 'System alerts, reminders, and updates across all modules.', actions: `
      <button class="btn btn-ghost" data-read-all>${icon('check')} Mark all read</button>
      <button class="btn btn-ghost" data-clear>${icon('trash')} Clear all</button>` })}
    ${statRow([
      { label: 'Total', value: notifs.length, icon: 'bell', color: '#6366f1' },
      { label: 'Unread', value: unread, icon: 'alert', color: '#ef4444' },
      { label: 'Alerts', value: notifs.filter((n) => n.type === 'error').length, icon: 'inventory', color: '#f59e0b' },
      { label: 'Reminders', value: notifs.filter((n) => n.type === 'info' || n.type === 'warning').length, icon: 'clock', color: '#06b6d4' },
    ])}
    <div class="seg" style="margin-bottom:16px" data-filter-seg>
      <button class="active" data-f="all">All</button>
      <button data-f="unread">Unread</button>
      <button data-f="error">Alerts</button>
      <button data-f="warning">Warnings</button>
      <button data-f="info">Info</button>
    </div>
    <div data-list></div>
  </div>`;

  let filter = 'all';
  const list = $('[data-list]', view);
  const renderList = () => {
    let items = store.all('notifications');
    if (filter === 'unread') items = items.filter((n) => !n.read);
    else if (filter !== 'all') items = items.filter((n) => n.type === filter);
    list.innerHTML = card('', items.length ? `<div>${items.map((n) => {
      const [color] = TYPE_META[n.type] || ['info'];
      return `<div class="list-row" data-id="${n.id}" style="${n.read ? 'opacity:.65' : ''}">
        <div class="list-ico" style="background:color-mix(in srgb,var(--${color}) 14%,transparent);color:var(--${color})">${icon(n.icon || 'bell')}</div>
        <div class="list-main"><b>${esc(n.title)} ${n.read ? '' : '<span class="badge badge-blue no-dot" style="margin-left:6px">New</span>'}</b><span>${esc(n.text)}</span></div>
        <div class="flex items-center gap-8"><span class="list-time">${timeAgo(n.time)}</span><button class="mini-btn danger" data-del="${n.id}">${icon('x')}</button></div>
      </div>`;
    }).join('')}</div>` : `<div class="empty">${icon('bell')}<h4>No notifications</h4><p>You're all caught up!</p></div>`, { pad: true });
    $$('[data-del]', list).forEach((b) => b.addEventListener('click', (e) => { e.stopPropagation(); store.remove('notifications', b.dataset.del); toast('Notification dismissed', 'info'); draw(view); }));
    $$('[data-id]', list).forEach((row) => row.addEventListener('click', () => { store.update('notifications', row.dataset.id, { read: true }); renderList(); }));
  };
  renderList();

  $$('[data-f]', view).forEach((b) => b.addEventListener('click', () => { $$('[data-f]', view).forEach((x) => x.classList.remove('active')); b.classList.add('active'); filter = b.dataset.f; renderList(); }));
  $('[data-read-all]', view).addEventListener('click', () => { store.markAllRead(); toast('All marked as read', 'success'); draw(view); });
  $('[data-clear]', view).addEventListener('click', () => { store.getDB().notifications = []; store.markAllRead(); toast('Notifications cleared', 'info'); draw(view); });
}
