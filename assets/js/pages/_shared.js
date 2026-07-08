// _shared.js — reusable page building blocks (headers, stat rows, data tables, CRUD).
import { icon } from '../icons.js';
import { $, $$, h, esc, debounce, openModal, confirmDialog, serializeForm, field, toast, skeletonRows } from '../ui.js';
import * as store from '../store.js';

/* Page header with title + actions */
export function pageHead({ title, subtitle, actions = '' }) {
  return `<div class="page-head">
    <div><h1 class="page-title">${esc(title)}</h1>${subtitle ? `<p class="page-sub">${esc(subtitle)}</p>` : ''}</div>
    <div class="page-actions">${actions}</div>
  </div>`;
}

/* Mini stat cards row */
export function statRow(cards) {
  return `<div class="stat-grid stagger">${cards.map((c) => `
    <div class="stat" style="--_glow:${c.color || 'var(--primary)'}">
      <div class="stat-top">
        <div class="stat-ico" style="--_glow:${c.color || 'var(--primary)'}">${icon(c.icon)}</div>
        ${c.delta != null ? `<span class="stat-delta ${c.delta > 0 ? 'up' : c.delta < 0 ? 'down' : 'flat'}">${icon(c.delta > 0 ? 'trendUp' : c.delta < 0 ? 'trendDown' : 'activity')} ${Math.abs(c.delta)}%</span>` : ''}
      </div>
      <div class="stat-value">${c.value}</div>
      <div class="stat-label">${esc(c.label)}</div>
    </div>`).join('')}</div>`;
}

/*
  DataTable — full-featured list with search, filters, sort, pagination, row actions.
  opts: { mount, collection|data, columns, searchFields, filters, rowActions, onRow, pageSize, emptyText, toolbarExtra }
  columns: [{ key, label, sortable, render:(item)=>html, value:(item)=>sortKey, th:'' }]
  filters: [{ name, label, get:(item)=>val, options?:[...] }]  (options derived if omitted)
  rowActions: (item)=> html string of .mini-btn buttons (wire via delegation with data-act)
*/
export function dataTable(opts) {
  const {
    mount, columns, searchFields = [], filters = [], rowActions, onRow,
    pageSize = 10, emptyText = 'No records found', toolbarExtra = '', getData,
  } = opts;

  let state = { q: '', page: 1, sort: null, dir: 1, filterVals: {} };
  filters.forEach((f) => (state.filterVals[f.name] = 'All'));

  const wrap = h(`<div>
    <div class="toolbar">
      <div class="search-inline">${icon('search')}<input type="search" placeholder="Search…" data-q /></div>
      ${filters.map((f) => `<select class="select" data-filter="${f.name}"></select>`).join('')}
      ${toolbarExtra}
    </div>
    <div class="card"><div class="table-wrap"><table class="data">
      <thead><tr>${columns.map((c) => `<th class="${c.sortable ? 'sortable' : ''}" data-sort="${c.sortable ? c.key : ''}">${esc(c.label)}${c.sortable ? ` <span data-sarrow="${c.key}"></span>` : ''}</th>`).join('')}${rowActions ? '<th style="text-align:right">Actions</th>' : ''}</tr></thead>
      <tbody data-body>${skeletonRows(columns.length + (rowActions ? 1 : 0), 6)}</tbody>
    </table></div>
    <div class="pagination" data-pager></div></div>
  </div>`);
  mount.appendChild(wrap);

  // populate filter options
  filters.forEach((f) => {
    const sel = $(`[data-filter="${f.name}"]`, wrap);
    const opts = f.options || Array.from(new Set(getData().map(f.get).filter((v) => v != null))).sort();
    sel.innerHTML = `<option>All</option>` + opts.map((o) => `<option>${esc(o)}</option>`).join('');
    sel.addEventListener('change', () => { state.filterVals[f.name] = sel.value; state.page = 1; render(); });
  });

  $('[data-q]', wrap).addEventListener('input', debounce((e) => { state.q = e.target.value.toLowerCase(); state.page = 1; render(); }, 180));
  $$('[data-sort]', wrap).forEach((th) => { if (th.dataset.sort) th.addEventListener('click', () => { const k = th.dataset.sort; if (state.sort === k) state.dir *= -1; else { state.sort = k; state.dir = 1; } render(); }); });

  function compute() {
    let rows = getData();
    if (state.q) rows = rows.filter((r) => searchFields.some((f) => String(r[f] ?? '').toLowerCase().includes(state.q)));
    filters.forEach((f) => { const v = state.filterVals[f.name]; if (v && v !== 'All') rows = rows.filter((r) => String(f.get(r)) === v); });
    if (state.sort) {
      const col = columns.find((c) => c.key === state.sort);
      const val = col?.value || ((r) => r[state.sort]);
      rows = rows.slice().sort((a, b) => { const av = val(a), bv = val(b); if (av < bv) return -1 * state.dir; if (av > bv) return 1 * state.dir; return 0; });
    }
    return rows;
  }

  function render() {
    const rows = compute();
    const total = rows.length; const pages = Math.max(1, Math.ceil(total / pageSize));
    state.page = Math.min(state.page, pages);
    const slice = rows.slice((state.page - 1) * pageSize, state.page * pageSize);
    const body = $('[data-body]', wrap);
    if (!slice.length) {
      body.innerHTML = `<tr><td colspan="${columns.length + (rowActions ? 1 : 0)}"><div class="empty">${icon('box')}<h4>${esc(emptyText)}</h4><p>Try adjusting your search or filters.</p></div></td></tr>`;
    } else {
      body.innerHTML = slice.map((item) => `<tr data-id="${esc(item.id)}" ${onRow ? 'style="cursor:pointer"' : ''}>
        ${columns.map((c) => `<td>${c.render ? c.render(item) : esc(item[c.key] ?? '—')}</td>`).join('')}
        ${rowActions ? `<td><div class="row-actions">${rowActions(item)}</div></td>` : ''}
      </tr>`).join('');
    }
    // sort arrows
    $$('[data-sarrow]', wrap).forEach((s) => { s.textContent = state.sort === s.dataset.sarrow ? (state.dir === 1 ? '↑' : '↓') : ''; });
    // pager
    const pager = $('[data-pager]', wrap);
    const from = total ? (state.page - 1) * pageSize + 1 : 0; const to = Math.min(total, state.page * pageSize);
    let btns = '';
    for (let p = 1; p <= pages; p++) { if (p === 1 || p === pages || Math.abs(p - state.page) <= 1) btns += `<button class="${p === state.page ? 'active' : ''}" data-page="${p}">${p}</button>`; else if (Math.abs(p - state.page) === 2) btns += `<span style="padding:0 4px">…</span>`; }
    pager.innerHTML = `<span>Showing <b>${from}-${to}</b> of <b>${total}</b></span><div class="pages">
      <button data-page="${Math.max(1, state.page - 1)}">${icon('chevronLeft')}</button>${btns}<button data-page="${Math.min(pages, state.page + 1)}">${icon('chevronRight')}</button></div>`;
    $$('[data-page]', pager).forEach((b) => b.addEventListener('click', () => { state.page = Number(b.dataset.page); render(); }));

    // row events
    if (onRow) $$('tr[data-id]', body).forEach((tr) => tr.addEventListener('click', (e) => { if (e.target.closest('.row-actions')) return; onRow(rows.find((r) => String(r.id) === tr.dataset.id)); }));
    if (opts.onAction) $$('[data-act]', body).forEach((btn) => btn.addEventListener('click', (e) => { e.stopPropagation(); const tr = btn.closest('tr[data-id]'); opts.onAction(btn.dataset.act, rows.find((r) => String(r.id) === tr.dataset.id), btn); }));
  }

  render();
  const unsub = store.subscribe(() => render());
  return { render, destroy: unsub };
}

/* Standard row action buttons */
export function actBtns(item, { view = true, edit = true, del = true } = {}) {
  return `${view ? `<button class="mini-btn" data-act="view" title="View">${icon('eye')}</button>` : ''}
    ${edit ? `<button class="mini-btn" data-act="edit" title="Edit">${icon('edit')}</button>` : ''}
    ${del ? `<button class="mini-btn danger" data-act="delete" title="Delete">${icon('trash')}</button>` : ''}`;
}

/* Generic form modal from field config. fields: array of field-config or html strings. */
export function formModal({ title, subtitle, fields, values = {}, submitText = 'Save', size = 'lg', onSubmit }) {
  const body = `<form data-form><div class="form-grid">${fields.map((f) => typeof f === 'string' ? f : field({ ...f, value: values[f.name] ?? f.value ?? '' })).join('')}</div></form>`;
  const footer = `<button class="btn btn-ghost" data-close>Cancel</button><button class="btn btn-primary" data-submit>${icon('save')} ${esc(submitText)}</button>`;
  const m = openModal({ title, subtitle, body, footer, size, onMount(el, close) {
    const form = $('[data-form]', el);
    const submit = () => {
      if (!form.reportValidity()) return;
      const data = serializeForm(form);
      onSubmit(data, close);
    };
    $('[data-submit]', el).addEventListener('click', submit);
    form.addEventListener('submit', (e) => { e.preventDefault(); submit(); });
  }});
  return m;
}

/* Detail rows (definition list) */
export function detailList(pairs) {
  return `<dl class="dl">${pairs.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${v}</dd></div>`).join('')}</dl>`;
}

/* Export helpers (CSV/Excel-compatible + printable PDF) */
export function exportCSV(filename, rows, headers) {
  const keys = headers || Object.keys(rows[0] || {});
  const csv = [keys.join(','), ...rows.map((r) => keys.map((k) => {
    const v = r[k] ?? ''; const s = String(v).replace(/"/g, '""');
    return /[",\n]/.test(s) ? `"${s}"` : s;
  }).join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  triggerDownload(blob, filename.endsWith('.csv') ? filename : filename + '.csv');
  toast(`Exported ${rows.length} rows to ${filename}`, 'success', 'Export complete');
}

/* Export an Excel-compatible .xls (HTML table) so it opens in Excel/Sheets */
export function exportExcel(filename, rows, headers, sheetTitle = 'Report') {
  const keys = headers || Object.keys(rows[0] || {});
  const html = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel"><head><meta charset="utf-8"></head><body>
    <table border="1"><thead><tr>${keys.map((k) => `<th style="background:#6366f1;color:#fff">${esc(k)}</th>`).join('')}</tr></thead>
    <tbody>${rows.map((r) => `<tr>${keys.map((k) => `<td>${esc(r[k] ?? '')}</td>`).join('')}</tr>`).join('')}</tbody></table></body></html>`;
  const blob = new Blob([html], { type: 'application/vnd.ms-excel' });
  triggerDownload(blob, filename.endsWith('.xls') ? filename : filename + '.xls');
  toast(`Exported ${rows.length} rows to Excel`, 'success', 'Export complete');
}

/* Print-to-PDF via a styled print window */
export function exportPDF(title, htmlBody) {
  const w = window.open('', '_blank');
  if (!w) { toast('Popup blocked. Allow popups to export PDF.', 'error'); return; }
  w.document.write(`<!DOCTYPE html><html><head><title>${esc(title)}</title><style>
    body{font-family:Inter,Arial,sans-serif;color:#0f172a;padding:32px;max-width:900px;margin:0 auto}
    h1{font-size:22px;margin:0 0 4px} .meta{color:#64748b;font-size:12px;margin-bottom:20px}
    table{width:100%;border-collapse:collapse;font-size:12px;margin:12px 0}
    th{background:#6366f1;color:#fff;text-align:left;padding:8px 10px}
    td{padding:7px 10px;border-bottom:1px solid #e2e8f0}
    .brand{display:flex;align-items:center;gap:8px;margin-bottom:16px;font-weight:800;color:#6366f1;font-size:16px}
    .badge{display:inline-block;padding:2px 8px;border-radius:99px;font-size:11px;background:#eef2ff;color:#4338ca}
    @media print{.noprint{display:none}}
  </style></head><body>
    <div class="brand">◆ AssetIQ</div>
    <h1>${esc(title)}</h1>
    <div class="meta">Generated ${new Date().toLocaleString()} · Confidential</div>
    ${htmlBody}
    <div class="noprint" style="margin-top:24px"><button onclick="window.print()" style="padding:10px 18px;background:#6366f1;color:#fff;border:none;border-radius:8px;font-weight:600;cursor:pointer">Print / Save as PDF</button></div>
  </body></html>`);
  w.document.close();
  setTimeout(() => w.print(), 400);
  toast('Report opened in new tab', 'info', 'PDF ready');
}

function triggerDownload(blob, filename) {
  const url = URL.createObjectURL(blob); const a = document.createElement('a');
  a.href = url; a.download = filename; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/* Section card wrapper */
export function card(title, bodyHtml, { sub = '', actions = '', pad = true } = {}) {
  return `<div class="card">
    ${title ? `<div class="card-head"><div><h3>${esc(title)}</h3>${sub ? `<div class="card-sub">${esc(sub)}</div>` : ''}</div>${actions}</div>` : ''}
    <div class="${pad ? 'card-pad' : ''}">${bodyHtml}</div>
  </div>`;
}

export { field, confirmDialog, toast, icon };
