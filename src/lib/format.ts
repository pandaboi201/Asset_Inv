export const money = (n: number | null | undefined, cur = '$'): string =>
  cur + Number(n || 0).toLocaleString('en-US', { maximumFractionDigits: 0 });

export const money2 = (n: number | null | undefined, cur = '$'): string =>
  cur + Number(n || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export const num = (n: number | null | undefined): string => Number(n || 0).toLocaleString('en-US');

export function date(d?: string | number | Date | null): string {
  if (!d) return '—';
  const dt = new Date(d);
  if (isNaN(dt.getTime())) return '—';
  return dt.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
}

export function dateTime(d?: string | number | Date | null): string {
  if (!d) return '—';
  const dt = new Date(d);
  if (isNaN(dt.getTime())) return '—';
  return (
    dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) +
    ', ' +
    dt.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
  );
}

export function timeAgo(d?: string | number | Date | null): string {
  if (!d) return '—';
  const s = Math.floor((Date.now() - new Date(d).getTime()) / 1000);
  if (s < 60) return 'just now';
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ago`;
  const hr = Math.floor(m / 60);
  if (hr < 24) return `${hr}h ago`;
  const dy = Math.floor(hr / 24);
  if (dy < 30) return `${dy}d ago`;
  const mo = Math.floor(dy / 30);
  if (mo < 12) return `${mo}mo ago`;
  return `${Math.floor(mo / 12)}y ago`;
}

export function daysUntil(d?: string | number | Date | null): number {
  if (!d) return 0;
  return Math.ceil((new Date(d).getTime() - Date.now()) / 86400000);
}

export const isoDate = (d: Date = new Date()): string => d.toISOString().slice(0, 10);
