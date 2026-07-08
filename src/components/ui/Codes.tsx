import { qrMatrix, barcodeBars } from '@/lib/utils';

export function QRCode({ value, size = 140 }: { value: string; size?: number }) {
  const n = 21;
  const m = qrMatrix(value, n);
  const cell = size / n;
  const finder = (x: number, y: number) => (
    <g key={`${x}-${y}`}>
      <rect x={x} y={y} width={cell * 7} height={cell * 7} fill="currentColor" />
      <rect x={x + cell} y={y + cell} width={cell * 5} height={cell * 5} fill="rgb(var(--c-surface))" />
      <rect x={x + cell * 2} y={y + cell * 2} width={cell * 3} height={cell * 3} fill="currentColor" />
    </g>
  );
  return (
    <svg viewBox={`0 0 ${size} ${size}`} width={size} height={size} className="text-content">
      <rect width={size} height={size} fill="rgb(var(--c-surface))" />
      <g fill="currentColor">
        {m.map((row, r) =>
          row.map((on, c) => (on ? <rect key={`${r}-${c}`} x={c * cell} y={r * cell} width={cell} height={cell} /> : null)),
        )}
      </g>
      {finder(0, 0)}
      {finder(cell * (n - 7), 0)}
      {finder(0, cell * (n - 7))}
    </svg>
  );
}

export function Barcode({ value, width = 220, height = 60 }: { value: string; width?: number; height?: number }) {
  const bars = barcodeBars(value, 48);
  let x = 6;
  const rects: JSX.Element[] = [];
  bars.forEach((bw, i) => {
    if (i % 2 === 0) rects.push(<rect key={i} x={x} y={4} width={bw} height={height - 20} />);
    x += bw + 1;
  });
  return (
    <svg viewBox={`0 0 ${width} ${height}`} width={width} height={height} className="text-content">
      <rect width={width} height={height} fill="rgb(var(--c-surface))" />
      <g fill="currentColor">{rects}</g>
      <text x={width / 2} y={height - 4} textAnchor="middle" fontSize={9} fontFamily="monospace" fill="rgb(var(--c-text-soft))">
        {value}
      </text>
    </svg>
  );
}
