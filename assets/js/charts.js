// charts.js — dependency-free animated SVG charts.
import { esc } from './ui.js';

const PALETTE = ['#6366f1', '#06b6d4', '#10b981', '#f59e0b', '#ef4444', '#a855f7', '#ec4899', '#3b82f6'];

/* Area / line chart with gradient fill and animated stroke.
   series: [{ name, color, values: [n,...] }], labels: [str,...] */
export function areaChart(container, { series, labels, height = 260, area = true, curve = true } = {}) {
  const w = container.clientWidth || 640; const h = height;
  const padL = 40, padR = 16, padT = 16, padB = 28;
  const iw = w - padL - padR, ih = h - padT - padB;
  const all = series.flatMap((s) => s.values);
  const max = Math.max(1, ...all) * 1.12; const min = 0;
  const n = labels.length;
  const xAt = (i) => padL + (n <= 1 ? iw / 2 : (i / (n - 1)) * iw);
  const yAt = (v) => padT + ih - ((v - min) / (max - min)) * ih;

  const gridLines = 4; let grid = '';
  for (let g = 0; g <= gridLines; g++) {
    const y = padT + (g / gridLines) * ih; const val = Math.round(max - (g / gridLines) * (max - min));
    grid += `<line x1="${padL}" y1="${y.toFixed(1)}" x2="${w - padR}" y2="${y.toFixed(1)}" stroke="var(--chart-grid)" stroke-width="1"/>`;
    grid += `<text x="${padL - 8}" y="${(y + 4).toFixed(1)}" text-anchor="end" font-size="10" fill="var(--text-muted)">${val}</text>`;
  }
  let xlabels = '';
  labels.forEach((l, i) => { xlabels += `<text x="${xAt(i).toFixed(1)}" y="${h - 8}" text-anchor="middle" font-size="10" fill="var(--text-muted)">${esc(l)}</text>`; });

  const pathFor = (vals) => {
    let d = '';
    vals.forEach((v, i) => {
      const x = xAt(i), y = yAt(v);
      if (i === 0) d += `M ${x.toFixed(1)} ${y.toFixed(1)}`;
      else if (curve) { const px = xAt(i - 1), py = yAt(vals[i - 1]); const cx = (px + x) / 2; d += ` C ${cx.toFixed(1)} ${py.toFixed(1)} ${cx.toFixed(1)} ${y.toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)}`; }
      else d += ` L ${x.toFixed(1)} ${y.toFixed(1)}`;
    });
    return d;
  };

  let defs = '', paths = '', dots = '', uid = 'g' + Math.random().toString(36).slice(2, 7);
  series.forEach((s, si) => {
    const color = s.color || PALETTE[si % PALETTE.length];
    const line = pathFor(s.values);
    if (area) {
      const areaD = line + ` L ${xAt(n - 1).toFixed(1)} ${(padT + ih).toFixed(1)} L ${xAt(0).toFixed(1)} ${(padT + ih).toFixed(1)} Z`;
      defs += `<linearGradient id="${uid}-${si}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${color}" stop-opacity="0.28"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></linearGradient>`;
      paths += `<path d="${areaD}" fill="url(#${uid}-${si})" opacity="0" style="animation: fadeIn .8s .3s forwards"/>`;
    }
    paths += `<path class="chart-line" d="${line}" fill="none" stroke="${color}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" pathLength="1" style="stroke-dasharray:1;stroke-dashoffset:1;animation:dashGrow 1.1s var(--ease-out) forwards"/>`;
    s.values.forEach((v, i) => { dots += `<circle cx="${xAt(i).toFixed(1)}" cy="${yAt(v).toFixed(1)}" r="3.2" fill="var(--surface)" stroke="${color}" stroke-width="2" opacity="0" style="animation:fadeIn .3s ${0.9 + i * 0.03}s forwards"><title>${esc(s.name)}: ${v}</title></circle>`; });
  });

  container.innerHTML = `<svg viewBox="0 0 ${w} ${h}" width="100%" height="${h}" style="overflow:visible">
    <style>.chart-line{--len:1}@keyframes dashGrow{to{stroke-dashoffset:0}}</style>
    <defs>${defs}</defs>${grid}${paths}${dots}${xlabels}
  </svg>`;
}

/* Vertical bar chart. data: [{label, value, color?}] or grouped via series */
export function barChart(container, { data, height = 260, color = '#6366f1', horizontal = false } = {}) {
  const w = container.clientWidth || 640; const h = height;
  const padL = 40, padR = 12, padT = 12, padB = 30;
  const iw = w - padL - padR, ih = h - padT - padB;
  const max = Math.max(1, ...data.map((d) => d.value)) * 1.14;
  const gap = 0.34; const bw = iw / data.length; const barW = bw * (1 - gap);

  let grid = '';
  for (let g = 0; g <= 4; g++) { const y = padT + (g / 4) * ih; const val = Math.round(max - (g / 4) * max); grid += `<line x1="${padL}" y1="${y}" x2="${w - padR}" y2="${y}" stroke="var(--chart-grid)"/><text x="${padL - 8}" y="${y + 4}" text-anchor="end" font-size="10" fill="var(--text-muted)">${val}</text>`; }

  let bars = '';
  data.forEach((d, i) => {
    const bh = (d.value / max) * ih; const x = padL + i * bw + (bw - barW) / 2; const y = padT + ih - bh;
    const c = d.color || color;
    bars += `<g style="transform-origin:${(x + barW / 2).toFixed(1)}px ${(padT + ih).toFixed(1)}px;animation:barGrow .8s ${(i * 0.05).toFixed(2)}s var(--ease-out) both">
      <rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${barW.toFixed(1)}" height="${Math.max(0, bh).toFixed(1)}" rx="6" fill="${c}"><title>${esc(d.label)}: ${d.value}</title></rect>
    </g>`;
    bars += `<text x="${(x + barW / 2).toFixed(1)}" y="${h - 10}" text-anchor="middle" font-size="10" fill="var(--text-muted)">${esc(d.label)}</text>`;
  });
  container.innerHTML = `<svg viewBox="0 0 ${w} ${h}" width="100%" height="${h}"><style>@keyframes barGrow{from{transform:scaleY(0)}to{transform:scaleY(1)}}</style>${grid}${bars}</svg>`;
}

/* Donut / ring chart. data: [{label, value, color}] */
export function donutChart(container, { data, size = 200, thickness = 26, centerLabel = '', centerValue = '' } = {}) {
  const total = data.reduce((a, d) => a + d.value, 0) || 1;
  const r = (size - thickness) / 2; const cx = size / 2, cy = size / 2; const circ = 2 * Math.PI * r;
  let offset = 0; let arcs = '';
  data.forEach((d, i) => {
    const frac = d.value / total; const len = frac * circ; const color = d.color || PALETTE[i % PALETTE.length];
    arcs += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${color}" stroke-width="${thickness}" stroke-linecap="round"
      stroke-dasharray="${len.toFixed(2)} ${(circ - len).toFixed(2)}" stroke-dashoffset="${(-offset).toFixed(2)}" transform="rotate(-90 ${cx} ${cy})"
      style="--circ:${circ.toFixed(2)};animation:ringGrow 1s ${(i * 0.08).toFixed(2)}s var(--ease-out) both"><title>${esc(d.label)}: ${d.value}</title></circle>`;
    offset += len;
  });
  const center = centerValue ? `<text x="${cx}" y="${cy - 2}" text-anchor="middle" font-size="26" font-weight="800" fill="var(--text)">${esc(centerValue)}</text><text x="${cx}" y="${cy + 18}" text-anchor="middle" font-size="11" fill="var(--text-muted)">${esc(centerLabel)}</text>` : '';
  container.innerHTML = `<svg viewBox="0 0 ${size} ${size}" width="${size}" height="${size}"><style>@keyframes ringGrow{from{stroke-dashoffset:${circ.toFixed(0)}}}</style><circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="var(--chart-grid)" stroke-width="${thickness}"/>${arcs}${center}</svg>`;
}

/* Radial gauge 0..100 */
export function gauge(container, { value = 0, size = 160, color = '#6366f1', label = '' } = {}) {
  const r = size / 2 - 16; const cx = size / 2, cy = size / 2; const circ = Math.PI * r; // half circle
  const pct = Math.max(0, Math.min(100, value)); const len = (pct / 100) * circ;
  container.innerHTML = `<svg viewBox="0 0 ${size} ${size / 1.7}" width="100%">
    <path d="M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}" fill="none" stroke="var(--chart-grid)" stroke-width="14" stroke-linecap="round"/>
    <path d="M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}" fill="none" stroke="${color}" stroke-width="14" stroke-linecap="round" stroke-dasharray="${len.toFixed(1)} ${circ.toFixed(1)}" style="animation:dashGrow 1s var(--ease-out) both;--len:${circ.toFixed(1)}"/>
    <text x="${cx}" y="${cy - 4}" text-anchor="middle" font-size="26" font-weight="800" fill="var(--text)">${pct}%</text>
    <text x="${cx}" y="${cy + 14}" text-anchor="middle" font-size="10" fill="var(--text-muted)">${esc(label)}</text>
  </svg>`;
}

/* Small sparkline */
export function sparkline(values, { width = 90, height = 30, color = '#6366f1', fill = true } = {}) {
  const max = Math.max(...values), min = Math.min(...values); const range = max - min || 1;
  const step = width / (values.length - 1);
  const pts = values.map((v, i) => `${(i * step).toFixed(1)},${(height - ((v - min) / range) * (height - 4) - 2).toFixed(1)}`);
  const line = `M ${pts.join(' L ')}`;
  const areaD = `${line} L ${width},${height} L 0,${height} Z`;
  const uid = 's' + Math.random().toString(36).slice(2, 6);
  return `<svg viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" preserveAspectRatio="none">
    ${fill ? `<defs><linearGradient id="${uid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${color}" stop-opacity=".3"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></linearGradient></defs><path d="${areaD}" fill="url(#${uid})"/>` : ''}
    <path d="${line}" fill="none" stroke="${color}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
  </svg>`;
}

export { PALETTE };
