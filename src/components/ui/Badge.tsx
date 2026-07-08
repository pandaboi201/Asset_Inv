import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

type Tone = 'green' | 'amber' | 'red' | 'blue' | 'purple' | 'gray' | 'cyan';

const TONES: Record<Tone, string> = {
  green: 'text-success bg-success/15',
  amber: 'text-warning bg-warning/15',
  red: 'text-danger bg-danger/15',
  blue: 'text-info bg-info/15',
  purple: 'text-purple bg-purple/15',
  gray: 'text-soft bg-surface3',
  cyan: 'text-accent bg-accent/15',
};

const STATUS_TONE: Record<string, Tone> = {
  available: 'green', 'in stock': 'green', active: 'green', online: 'green', completed: 'green', returned: 'green', resolved: 'green', paid: 'green', healthy: 'green', signed: 'green',
  issued: 'blue', assigned: 'blue', 'in use': 'blue', scheduled: 'blue', 'in progress': 'blue', open: 'blue', preventive: 'blue',
  pending: 'amber', repair: 'amber', 'under repair': 'amber', maintenance: 'amber', 'low stock': 'amber', warning: 'amber', due: 'amber', corrective: 'purple',
  overdue: 'red', offline: 'red', faulty: 'red', 'out of stock': 'red', critical: 'red', expired: 'red', damaged: 'red', cancelled: 'red',
  retired: 'gray', disposed: 'gray', inactive: 'gray',
};

export function Badge({
  children,
  tone,
  dot = false,
  className,
}: {
  children: ReactNode;
  tone?: Tone;
  dot?: boolean;
  className?: string;
}) {
  const t = tone ?? 'gray';
  return (
    <span className={cn('inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full whitespace-nowrap leading-tight', TONES[t], className)}>
      {dot && <span className="w-1.5 h-1.5 rounded-full bg-current" />}
      {children}
    </span>
  );
}

export function StatusBadge({ status, dot = true }: { status: string; dot?: boolean }) {
  const tone = STATUS_TONE[status.toLowerCase()] ?? 'gray';
  return (
    <Badge tone={tone} dot={dot}>
      {status}
    </Badge>
  );
}
