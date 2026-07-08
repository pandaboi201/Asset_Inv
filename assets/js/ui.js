// ui.js — DOM utilities, formatters, and reusable UI primitives.
import { icon } from './icons.js';

/* ---------- DOM helpers ---------- */
export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
export function h(html) {
  const t = document.createElement('template');
  t.innerHTML = html.trim();
  return t.content.firstElementChild;
}
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => (
  { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
));

/* ---------- Formatters ---------- */
export const fmtMoney = (n, cur = '$') => cur + Number(n || 0).toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 });
export const fmtMoney2 = (n, cur = '$') => cur + Number(n || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const fmtNum = (n) => Number(n || 0).toLocaleString('en-US');
export function fmtDate(d) {
  if (!d) return '—';
  const dt = new Date(d);
  if (isNaN(dt)) return '—';
  return dt.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
}
export function fmtDateTime(d) {
  if (!d) return '—';
  const dt = new Date(d);
  return dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) + ', ' +
    dt.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
}
export function timeAgo(d) {
  const s = Math.floor((Date.now() - new Date(d)) / 1000);
  if (s < 60) return 'just now';
  const m = Math.floor(s / 60); if (m < 60) return `${m}m ago`;
  const hr = Math.floor(m / 60); if (hr < 24) return `${hr}h ago`;
  const dy = Math.floor(hr / 24); if (dy < 30) return `${dy}d ago`;
  const mo = Math.floor(dy / 30); if (mo < 12) return `${mo}mo ago`;
  return `${Math.floor(mo / 12)}y ago`;
}
export function daysUntil(d) {
  return Math.ceil((new Date(d) - new Date()) / 86400000);
}
export const initials = (name = '') => name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase();

/* Deterministic color from a string (for avatars) */
const AV = ['#6366f1', '#06b6d4', '#10b981', '#f59e0b', '#ef4444', '#a855f7', '#ec4899', '#3b82f6', '#14b8a6', '#f97316'];
export function colorFor(str = '') {
  let hash = 0;
  for (let i = 0; i < str.length; i++) hash = str.charCodeAt(i) + ((hash << 5) - hash);
  return AV[Math.abs(hash) % AV.length];
}
export function avatar(name, size = 34) {
  const c = colorFor(name);
  return `<span class="avatar" style="width:${size}px;height:${size}px;background:linear-gradient(135deg, ${c}, ${shade(c, -18)})">${esc(initials(name))}</span>`;
}
function shade(hex, pct) {
  const n = parseInt(hex.slice(1), 16);
  let r = (n >> 16) + Math.round(2.55 * pct); r = Math.max(0, Math.min(255, r));
  let g = ((n >> 8) & 255) + Math.round(2.55 * pct); g = Math.max(0, Math.min(255, g));
  let b = (n & 255) + Math.round(2.55 * pct); b = Math.max(0, Math.min(255, b));
  return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
}

/* ---------- Badge helper ---------- */
const STATUS_MAP = {
  // statuses -> css class
  available: 'green', 'in stock': 'green', active: 'green', online: 'green', operational: 'green', completed: 'green', returned: 'green', resolved: 'green', paid: 'green', healthy: 'green', done: 'green',
  issued: 'blue', assigned: 'blue', 'in use': 'blue', scheduled: 'blue', 'in progress': 'blue', 'in transit': 'blue', open: 'blue', pending: 'amber',
  repair: 'amber', 'under repair': 'amber', maintenance: 'amber', 'low stock': 'amber', warning: 'amber', due: 'amber', overdue: 'red', offline: 'red', faulty: 'red', 'out of stock': 'red', critical: 'red', expired: 'red', damaged: 'red', cancelled: 'red', retired: 'gray', disposed: 'gray', inactive: 'gray',
};
export function badge(status, dot = true) {
  const key = String(status || '').toLowerCase();
  const cls = STATUS_MAP[key] || 'gray';
  return `<span class="badge badge-${cls}${dot ? '' : ' no-dot'}">${esc(status)}</span>`;
}

/* ---------- Toast ---------- */
export function toast(msg, type = 'success', title = '') {
  const root = $('#toast-root');
  const ico = { success: 'checkCircle', error: 'alert', warn: 'alert', info: 'info' }[type] || 'info';
  const t = h(`<div class="toast ${type}">
    <span class="toast-ico">${icon(ico)}</span>
    <div class="toast-msg">${title ? `<b>${esc(title)}</b>` : ''}${esc(msg)}</div>
  </div>`);
  root.appendChild(t);
  setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 300); }, 3400);
}

/* ---------- Modal ---------- */
export function openModal({ title, subtitle = '', body, footer = '', size = '', onMount } = {}) {
  const root = $('#modal-root');
  const back = h(`<div class="modal-backdrop">
    <div class="modal ${size}" role="dialog" aria-modal="true">
      <div class="modal-head">
        <div><h3>${esc(title)}</h3>${subtitle ? `<p>${esc(subtitle)}</p>` : ''}</div>
        <button class="icon-btn" data-close aria-label="Close">${icon('x')}</button>
      </div>
      <div class="modal-body"></div>
      ${footer ? `<div class="modal-foot">${footer}</div>` : ''}
    </div>
  </div>`);
  const bodyEl = $('.modal-body', back);
  if (typeof body === 'string') bodyEl.innerHTML = body; else if (body) bodyEl.appendChild(body);
  root.appendChild(back);
  const close = () => { back.style.animation = 'fadeIn .2s reverse'; setTimeout(() => back.remove(), 180); };
  back.addEventListener('click', (e) => { if (e.target === back || e.target.closest('[data-close]')) close(); });
  document.addEventListener('keydown', function esc(e) { if (e.key === 'Escape') { close(); document.removeEventListener('keydown', esc); } });
  if (onMount) onMount(back, close);
  return { el: back, close };
}

export function confirmДialog() {} // placeholder guard (unused)
export function confirmDialog({ title = 'Are you sure?', message = '', confirmText = 'Confirm', danger = true, onConfirm } = {}) {
  const footer = `<button class="btn btn-ghost" data-close>Cancel</button>
    <button class="btn ${danger ? 'btn-danger' : 'btn-primary'}" data-confirm>${esc(confirmText)}</button>`;
  const m = openModal({ title, size: '', body: `<p class="text-soft" style="padding:4px 0 12px">${esc(message)}</p>`, footer });
  $('[data-confirm]', m.el).addEventListener('click', () => { m.close(); onConfirm && onConfirm(); });
}

/* ---------- Form serialization ---------- */
export function serializeForm(formEl) {
  const data = {};
  $$('[name]', formEl).forEach((el) => {
    if (el.type === 'checkbox') data[el.name] = el.checked;
    else if (el.type === 'number') data[el.name] = el.value === '' ? null : Number(el.value);
    else data[el.name] = el.value;
  });
  return data;
}

/* ---------- Field builders for modals ---------- */
export function field({ name, label, type = 'text', value = '', required = false, options, placeholder = '', span = false, min, step, rows }) {
  const req = required ? '<span class="req">*</span>' : '';
  let control;
  if (type === 'select') {
    control = `<select name="${name}" ${required ? 'required' : ''}>${options.map((o) => {
      const val = typeof o === 'string' ? o : o.value; const lab = typeof o === 'string' ? o : o.label;
      return `<option value="${esc(val)}" ${String(val) === String(value) ? 'selected' : ''}>${esc(lab)}</option>`;
    }).join('')}</select>`;
  } else if (type === 'textarea') {
    control = `<textarea name="${name}" rows="${rows || 3}" placeholder="${esc(placeholder)}">${esc(value)}</textarea>`;
  } else {
    control = `<input name="${name}" type="${type}" value="${esc(value)}" placeholder="${esc(placeholder)}" ${required ? 'required' : ''} ${min != null ? `min="${min}"` : ''} ${step != null ? `step="${step}"` : ''} />`;
  }
  return `<div class="field ${span ? 'col-span' : ''}"><label>${esc(label)} ${req}</label>${control}</div>`;
}

/* ---------- Skeleton table ---------- */
export function skeletonRows(cols = 5, rows = 6) {
  let out = '';
  for (let r = 0; r < rows; r++) {
    out += '<tr>' + Array.from({ length: cols }).map(() => `<td><div class="skeleton" style="height:14px;width:${60 + Math.random() * 30}%"></div></td>`).join('') + '</tr>';
  }
  return out;
}

/* ---------- Animated counter ---------- */
export function animateCount(el, to, opts = {}) {
  const dur = opts.duration || 900; const prefix = opts.prefix || ''; const suffix = opts.suffix || '';
  const start = performance.now(); const from = 0;
  function step(now) {
    const p = Math.min(1, (now - start) / dur);
    const eased = 1 - Math.pow(1 - p, 3);
    const val = Math.round((from + (to - from) * eased));
    el.textContent = prefix + val.toLocaleString('en-US') + suffix;
    if (p < 1) requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}

/* ---------- Debounce ---------- */
export function debounce(fn, ms = 250) {
  let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); };
}

/* ---------- QR / Barcode (visual, deterministic) ---------- */
export function qrSVG(text, size = 120) {
  // Deterministic pseudo-QR pattern (visual only) from a string hash.
  const n = 21; let seed = 0;
  for (let i = 0; i < text.length; i++) seed = (seed * 31 + text.charCodeAt(i)) >>> 0;
  const rand = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
  const cell = size / n; let rects = '';
  const isFinder = (r, c) => (r < 7 && c < 7) || (r < 7 && c >= n - 7) || (r >= n - 7 && c < 7);
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
    if (isFinder(r, c)) continue;
    if (rand() > 0.5) rects += `<rect x="${(c * cell).toFixed(2)}" y="${(r * cell).toFixed(2)}" width="${cell.toFixed(2)}" height="${cell.toFixed(2)}"/>`;
  }
  const finder = (x, y) => `<rect x="${x}" y="${y}" width="${cell * 7}" height="${cell * 7}" fill="currentColor"/><rect x="${x + cell}" y="${y + cell}" width="${cell * 5}" height="${cell * 5}" fill="var(--surface)"/><rect x="${x + cell * 2}" y="${y + cell * 2}" width="${cell * 3}" height="${cell * 3}" fill="currentColor"/>`;
  return `<svg viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" style="color:var(--text)"><rect width="${size}" height="${size}" fill="var(--surface)"/><g fill="currentColor">${rects}</g>${finder(0, 0)}${finder(cell * (n - 7), 0)}${finder(0, cell * (n - 7))}</svg>`;
}
export function barcodeSVG(text, w = 200, hgt = 56) {
  let seed = 0; for (let i = 0; i < text.length; i++) seed = (seed * 31 + text.charCodeAt(i)) >>> 0;
  const rand = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
  let x = 4; let bars = '';
  while (x < w - 4) { const bw = 1 + Math.floor(rand() * 4); if (rand() > 0.4) bars += `<rect x="${x}" y="4" width="${bw}" height="${hgt - 20}" />`; x += bw + (1 + Math.floor(rand() * 2)); }
  return `<svg viewBox="0 0 ${w} ${hgt}" width="${w}" height="${hgt}" style="color:var(--text)"><rect width="${w}" height="${hgt}" fill="var(--surface)"/><g fill="currentColor">${bars}</g><text x="${w / 2}" y="${hgt - 4}" text-anchor="middle" font-size="9" font-family="monospace" fill="var(--text-soft)">${esc(text)}</text></svg>`;
}
