type Row = Record<string, unknown>;

function esc(s: unknown): string {
  return String(s ?? '').replace(/[&<>"']/g, (c) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] as string
  ));
}

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportCSV(filename: string, rows: Row[], headers?: string[]) {
  const keys = headers ?? Object.keys(rows[0] ?? {});
  const csv = [
    keys.join(','),
    ...rows.map((r) =>
      keys
        .map((k) => {
          const s = String(r[k] ?? '').replace(/"/g, '""');
          return /[",\n]/.test(s) ? `"${s}"` : s;
        })
        .join(','),
    ),
  ].join('\n');
  triggerDownload(new Blob([csv], { type: 'text/csv;charset=utf-8;' }), filename.endsWith('.csv') ? filename : filename + '.csv');
}

/** Excel-compatible .xls (HTML table) — opens in Excel/Sheets. */
export function exportExcel(filename: string, rows: Row[], headers?: string[]) {
  const keys = headers ?? Object.keys(rows[0] ?? {});
  const html = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel"><head><meta charset="utf-8"></head><body>
    <table border="1"><thead><tr>${keys.map((k) => `<th style="background:#6366f1;color:#fff">${esc(k)}</th>`).join('')}</tr></thead>
    <tbody>${rows.map((r) => `<tr>${keys.map((k) => `<td>${esc(r[k])}</td>`).join('')}</tr>`).join('')}</tbody></table></body></html>`;
  triggerDownload(new Blob([html], { type: 'application/vnd.ms-excel' }), filename.endsWith('.xls') ? filename : filename + '.xls');
}

/** Print-to-PDF via a styled print window. */
export function exportPDF(title: string, htmlBody: string): boolean {
  const w = window.open('', '_blank');
  if (!w) return false;
  w.document.write(`<!DOCTYPE html><html><head><title>${esc(title)}</title><style>
    body{font-family:Inter,Arial,sans-serif;color:#0f172a;padding:32px;max-width:900px;margin:0 auto}
    h1{font-size:22px;margin:0 0 4px}.meta{color:#64748b;font-size:12px;margin-bottom:20px}
    table{width:100%;border-collapse:collapse;font-size:12px;margin:12px 0}
    th{background:#6366f1;color:#fff;text-align:left;padding:8px 10px}
    td{padding:7px 10px;border-bottom:1px solid #e2e8f0}
    .brand{display:flex;align-items:center;gap:8px;margin-bottom:16px;font-weight:800;color:#6366f1;font-size:16px}
    @media print{.noprint{display:none}}
  </style></head><body>
    <div class="brand">◆ AssetIQ</div><h1>${esc(title)}</h1>
    <div class="meta">Generated ${new Date().toLocaleString()} · Confidential</div>
    ${htmlBody}
    <div class="noprint" style="margin-top:24px"><button onclick="window.print()" style="padding:10px 18px;background:#6366f1;color:#fff;border:none;border-radius:8px;font-weight:600;cursor:pointer">Print / Save as PDF</button></div>
  </body></html>`);
  w.document.close();
  setTimeout(() => w.print(), 400);
  return true;
}

export function rowsToHTMLTable(rows: Row[], headers: string[]): string {
  return `<table><thead><tr>${headers.map((h) => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows
    .map((r) => `<tr>${headers.map((h) => `<td>${esc(r[h])}</td>`).join('')}</tr>`)
    .join('')}</tbody></table>`;
}
