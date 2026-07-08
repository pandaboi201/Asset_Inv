import {
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip,
  BarChart, Bar, Cell, PieChart, Pie, RadialBarChart, RadialBar, PolarAngleAxis,
} from 'recharts';

const GRID = 'rgba(148,163,184,0.16)';
const AXIS = '#94a3b8';
export const PALETTE = ['#6366f1', '#06b6d4', '#10b981', '#f59e0b', '#ef4444', '#a855f7', '#ec4899', '#3b82f6'];

const tooltipStyle = {
  background: 'rgb(var(--c-surface))',
  border: '1px solid rgb(var(--c-border))',
  borderRadius: 12,
  boxShadow: '0 12px 24px -8px rgba(15,23,42,.25)',
  fontSize: 12,
  color: 'rgb(var(--c-text))',
} as const;

interface Point {
  label: string;
  value: number;
}

export function AreaTrend({ data, color = '#6366f1', height = 250, name = 'Value' }: { data: Point[]; color?: string; height?: number; name?: string }) {
  const gid = 'grad-' + color.replace(/[^a-zA-Z0-9]/g, '');
  return (
    <ResponsiveContainer width="100%" height={height}>
      <AreaChart data={data} margin={{ top: 10, right: 8, left: -12, bottom: 0 }}>
        <defs>
          <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity={0.3} />
            <stop offset="100%" stopColor={color} stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke={GRID} vertical={false} />
        <XAxis dataKey="label" tick={{ fill: AXIS, fontSize: 11 }} axisLine={false} tickLine={false} />
        <YAxis tick={{ fill: AXIS, fontSize: 11 }} axisLine={false} tickLine={false} width={40} />
        <Tooltip contentStyle={tooltipStyle} cursor={{ stroke: color, strokeWidth: 1, strokeOpacity: 0.3 }} />
        <Area type="monotone" dataKey="value" name={name} stroke={color} strokeWidth={2.5} fill={`url(#${gid})`} animationDuration={900} dot={false} activeDot={{ r: 4 }} />
      </AreaChart>
    </ResponsiveContainer>
  );
}

export function BarStat({ data, color = '#6366f1', height = 250 }: { data: (Point & { color?: string })[]; color?: string; height?: number }) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} margin={{ top: 10, right: 8, left: -12, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke={GRID} vertical={false} />
        <XAxis dataKey="label" tick={{ fill: AXIS, fontSize: 11 }} axisLine={false} tickLine={false} />
        <YAxis tick={{ fill: AXIS, fontSize: 11 }} axisLine={false} tickLine={false} width={40} />
        <Tooltip contentStyle={tooltipStyle} cursor={{ fill: 'rgba(148,163,184,0.08)' }} />
        <Bar dataKey="value" radius={[6, 6, 0, 0]} animationDuration={800}>
          {data.map((d, i) => (
            <Cell key={i} fill={d.color ?? color} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

export function DonutStat({
  data,
  height = 220,
  centerValue,
  centerLabel,
}: {
  data: { label: string; value: number; color?: string }[];
  height?: number;
  centerValue?: string;
  centerLabel?: string;
}) {
  return (
    <div className="relative" style={{ height }}>
      <ResponsiveContainer width="100%" height={height}>
        <PieChart>
          <Tooltip contentStyle={tooltipStyle} />
          <Pie data={data} dataKey="value" nameKey="label" innerRadius="62%" outerRadius="92%" paddingAngle={2} stroke="none" animationDuration={900}>
            {data.map((d, i) => (
              <Cell key={i} fill={d.color ?? PALETTE[i % PALETTE.length]} />
            ))}
          </Pie>
        </PieChart>
      </ResponsiveContainer>
      {centerValue !== undefined && (
        <div className="absolute inset-0 grid place-items-center pointer-events-none">
          <div className="text-center">
            <div className="text-2xl font-extrabold leading-none">{centerValue}</div>
            {centerLabel && <div className="text-xs text-muted mt-1">{centerLabel}</div>}
          </div>
        </div>
      )}
    </div>
  );
}

export function Gauge({ value, color = '#6366f1', height = 170, label }: { value: number; color?: string; height?: number; label?: string }) {
  const data = [{ name: 'v', value: Math.max(0, Math.min(100, value)) }];
  return (
    <div className="relative" style={{ height }}>
      <ResponsiveContainer width="100%" height={height}>
        <RadialBarChart innerRadius="72%" outerRadius="100%" data={data} startAngle={180} endAngle={0} barSize={16}>
          <PolarAngleAxis type="number" domain={[0, 100]} tick={false} />
          <RadialBar dataKey="value" cornerRadius={10} fill={color} background={{ fill: 'rgba(148,163,184,0.15)' }} animationDuration={900} />
        </RadialBarChart>
      </ResponsiveContainer>
      <div className="absolute inset-x-0 bottom-1/4 grid place-items-center pointer-events-none">
        <div className="text-center">
          <div className="text-2xl font-extrabold leading-none">{Math.round(value)}%</div>
          {label && <div className="text-[0.7rem] text-muted mt-1">{label}</div>}
        </div>
      </div>
    </div>
  );
}
