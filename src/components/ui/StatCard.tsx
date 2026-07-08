import type { LucideIcon } from 'lucide-react';
import { motion } from 'framer-motion';
import { TrendingUp, TrendingDown, Activity } from 'lucide-react';
import { useCountUp } from '@/hooks/useCountUp';
import { cn } from '@/lib/utils';

interface StatCardProps {
  label: string;
  value: number | string;
  icon: LucideIcon;
  color?: string;
  delta?: number;
  index?: number;
  onClick?: () => void;
}

export function StatCard({ label, value, icon: Icon, color = '#6366f1', delta, index = 0, onClick }: StatCardProps) {
  const numeric = typeof value === 'number';
  const counted = useCountUp(numeric ? value : 0);
  const display = numeric ? counted.toLocaleString('en-US') : value;
  const DeltaIcon = delta == null ? Activity : delta > 0 ? TrendingUp : delta < 0 ? TrendingDown : Activity;

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05, ease: [0.16, 1, 0.3, 1] }}
      whileHover={{ y: -4 }}
      onClick={onClick}
      className={cn(
        'relative overflow-hidden card-base p-[18px] transition-shadow hover:shadow-lift hover:border-borderStrong',
        onClick && 'cursor-pointer',
      )}
    >
      <div className="absolute -right-8 -top-8 w-28 h-28 rounded-full blur-md opacity-10" style={{ background: color }} />
      <div className="flex items-center justify-between mb-3.5">
        <div className="w-11 h-11 rounded-xl grid place-items-center text-white shadow-lg" style={{ background: color, boxShadow: `0 6px 16px -4px ${color}` }}>
          <Icon size={22} />
        </div>
        {delta != null && (
          <span className={cn('text-xs font-bold inline-flex items-center gap-1 px-2 py-0.5 rounded-full', delta > 0 ? 'text-success bg-success/15' : delta < 0 ? 'text-danger bg-danger/15' : 'text-muted bg-surface3')}>
            <DeltaIcon size={12} /> {Math.abs(delta)}%
          </span>
        )}
      </div>
      <div className="text-[2rem] font-extrabold tracking-tight leading-none">{display}</div>
      <div className="text-soft text-sm mt-1.5">{label}</div>
    </motion.div>
  );
}
