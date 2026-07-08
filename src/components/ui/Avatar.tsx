import { colorFor, initials } from '@/lib/utils';

export function Avatar({ name, size = 34 }: { name: string; size?: number }) {
  const c = colorFor(name);
  return (
    <span
      className="inline-grid place-items-center rounded-full font-bold text-white shrink-0"
      style={{
        width: size,
        height: size,
        fontSize: size * 0.38,
        background: `linear-gradient(135deg, ${c}, ${shade(c, -18)})`,
      }}
    >
      {initials(name)}
    </span>
  );
}

function shade(hex: string, pct: number): string {
  const n = parseInt(hex.slice(1), 16);
  const clamp = (v: number) => Math.max(0, Math.min(255, v));
  const r = clamp((n >> 16) + Math.round(2.55 * pct));
  const g = clamp(((n >> 8) & 255) + Math.round(2.55 * pct));
  const b = clamp((n & 255) + Math.round(2.55 * pct));
  return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
}
