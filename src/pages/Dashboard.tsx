import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Boxes, CheckCircle2, UserCheck, Hammer, Package, DollarSign, Video,
  RefreshCw, Plus, ShieldCheck, CalendarClock, type LucideIcon,
} from 'lucide-react';
import { useStore } from '@/lib/store';
import { stats, assetTrend, statusDistribution, categoryDistribution } from '@/lib/analytics';
import { PageHeader } from '@/components/ui/PageHeader';
import { StatCard } from '@/components/ui/StatCard';
import { Card, CardHeader, CardBody } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { AreaTrend, DonutStat, BarStat } from '@/components/charts/Charts';
import { Avatar } from '@/components/ui/Avatar';
import { StatusBadge } from '@/components/ui/Badge';
import { money, timeAgo, date, daysUntil } from '@/lib/format';
import { cn } from '@/lib/utils';

const ACT_ICON: Record<string, LucideIcon> = { issue: UserCheck, repair: Hammer, assets: Boxes, inventory: Package, maintenance: CalendarClock, cctv: Video };
const ACT_COLOR: Record<string, string> = { issue: '#3b82f6', repair: '#f59e0b', assets: '#6366f1', inventory: '#06b6d4', maintenance: '#10b981', cctv: '#a855f7', auth: '#64748b' };

export function Dashboard() {
  const navigate = useNavigate();
  const db = useStore((s) => s.db);
  const session = useStore((s) => s.session);
  const s = stats(db);
  const [trendMode, setTrendMode] = useState<'count' | 'cost'>('count');

  const trend = assetTrend(db, 8);
  const statusDist = statusDistribution(db);
  const catDist = categoryDistribution(db).sort((a, b) => b.value - a.value);
  const firstName = (session?.name ?? 'there').split(' ')[0];
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';

  const statCards: { label: string; value: number; icon: LucideIcon; color: string; delta: number; to: string }[] = [
    { label: 'Total IT Assets', value: s.totalAssets, icon: Boxes, color: '#6366f1', delta: 8, to: '/assets' },
    { label: 'Available Devices', value: s.available, icon: CheckCircle2, color: '#10b981', delta: 3, to: '/assets' },
    { label: 'Issued Devices', value: s.issued, icon: UserCheck, color: '#3b82f6', delta: 5, to: '/issues' },
    { label: 'Under Repair', value: s.underRepair, icon: Hammer, color: '#f59e0b', delta: -2, to: '/repairs' },
  ];

  const trendData = trend.map((b) => ({ label: b.key, value: trendMode === 'cost' ? Math.round(b.cost) : b.added }));
  const warranties = db.assets.filter((a) => { const d = daysUntil(a.warrantyExpiry); return d > 0 && d < 60; }).sort((a, b) => +new Date(a.warrantyExpiry) - +new Date(b.warrantyExpiry)).slice(0, 5);
  const lowStock = db.inventory.filter((i) => i.qty <= i.minStock).sort((a, b) => a.qty - b.qty).slice(0, 5);
  const upcoming = db.maintenance.filter((m) => m.status === 'Scheduled').sort((a, b) => +new Date(a.scheduled) - +new Date(b.scheduled)).slice(0, 5);
  const activity = db.activities.slice(0, 7);

  return (
    <div className="p-6 lg:p-8 max-w-[1560px] mx-auto pb-16">
      <PageHeader
        title={`${greeting}, ${firstName} 👋`}
        subtitle="Here's what's happening across your IT estate today."
        actions={
          <>
            <Button variant="ghost" onClick={() => navigate(0)}>
              <RefreshCw size={16} /> Refresh
            </Button>
            <Button onClick={() => navigate('/assets')}>
              <Plus size={16} /> Quick Action
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-5">
        {statCards.map((c, i) => (
          <StatCard key={c.label} label={c.label} value={c.value} icon={c.icon} color={c.color} delta={c.delta} index={i} onClick={() => navigate(c.to)} />
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-5">
        <Kpi label="Inventory Value" value={money(s.inventoryValue)} icon={Package} color="#06b6d4" sub={`${s.lowStock} items low on stock`} />
        <Kpi label="Asset Portfolio Value" value={money(s.totalValue)} icon={DollarSign} color="#a855f7" sub={`Acquisition cost ${money(s.assetCost)}`} />
        <Kpi label="CCTV Coverage" value={`${s.camsOnline}/${s.camsTotal}`} icon={Video} color="#10b981" sub={`${s.camsOffline} offline · ${s.camsFaulty} faulty`} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-5">
        <Card className="lg:col-span-2">
          <CardHeader
            title="Asset Acquisition Trend"
            subtitle="Devices registered over the last 8 months"
            actions={
              <div className="inline-flex bg-surface2 border border-border rounded-lg p-0.5 gap-0.5">
                {(['count', 'cost'] as const).map((m) => (
                  <button key={m} onClick={() => setTrendMode(m)} className={cn('px-3 py-1.5 rounded-md text-xs font-semibold transition', trendMode === m ? 'bg-surface text-content shadow-soft' : 'text-soft')}>
                    {m === 'count' ? 'Count' : 'Spend'}
                  </button>
                ))}
              </div>
            }
          />
          <CardBody>
            <AreaTrend data={trendData} name={trendMode === 'cost' ? 'Spend' : 'Assets'} />
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Asset Status" subtitle="Current distribution" />
          <CardBody>
            <DonutStat data={statusDist} centerValue={String(s.totalAssets)} centerLabel="Assets" />
            <div className="flex flex-wrap gap-3 justify-center mt-3">
              {statusDist.map((d) => (
                <span key={d.label} className="flex items-center gap-1.5 text-xs text-soft">
                  <span className="w-2.5 h-2.5 rounded" style={{ background: d.color }} /> {d.label} <b>{d.value}</b>
                </span>
              ))}
            </div>
          </CardBody>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-5">
        <Card>
          <CardHeader title="Category Breakdown" subtitle="Assets by category" />
          <CardBody>
            <BarStat data={catDist.map((c) => ({ label: c.label.slice(0, 6), value: c.value }))} color="#06b6d4" height={240} />
          </CardBody>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader title="Recent Activity" subtitle="Latest actions across the system" actions={<Button variant="ghost" size="sm" onClick={() => navigate('/history')}>View all</Button>} />
          <CardBody className="py-1">
            {activity.map((a) => {
              const Icon = ACT_ICON[a.module] ?? Boxes;
              const color = ACT_COLOR[a.module] ?? '#6366f1';
              return (
                <div key={a.id} className="flex items-center gap-3 py-3 border-b border-border last:border-0">
                  <span className="w-9 h-9 rounded-lg grid place-items-center shrink-0" style={{ background: `${color}22`, color }}>
                    <Icon size={18} />
                  </span>
                  <div className="flex-1 min-w-0">
                    <b className="text-sm block">{a.text}</b>
                    <span className="text-xs text-muted">by {a.user}{a.entity && ` · ${a.entity}`}</span>
                  </div>
                  <span className="text-xs text-muted whitespace-nowrap">{timeAgo(a.time)}</span>
                </div>
              );
            })}
          </CardBody>
        </Card>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader title="Warranty Alerts" subtitle={`${s.warrantyExpiring} expiring within 60 days`} />
          <CardBody className="py-1">
            {warranties.length ? warranties.map((a) => (
              <button key={a.id} onClick={() => navigate(`/assets/${a.id}`)} className="w-full flex items-center gap-3 py-3 border-b border-border last:border-0 text-left">
                <span className="w-9 h-9 rounded-lg grid place-items-center shrink-0 bg-warning/15 text-warning"><ShieldCheck size={18} /></span>
                <div className="flex-1 min-w-0"><b className="text-sm block truncate">{a.name}</b><span className="text-xs text-muted">{a.id}</span></div>
                <span className="text-xs text-muted whitespace-nowrap">{daysUntil(a.warrantyExpiry)}d left</span>
              </button>
            )) : <Empty text="All warranties healthy" />}
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Low Stock Alerts" subtitle={`${s.lowStock} items need reordering`} />
          <CardBody className="py-1">
            {lowStock.length ? lowStock.map((i) => (
              <button key={i.id} onClick={() => navigate('/inventory')} className="w-full flex items-center gap-3 py-3 border-b border-border last:border-0 text-left">
                <span className="w-9 h-9 rounded-lg grid place-items-center shrink-0 bg-danger/15 text-danger"><Package size={18} /></span>
                <div className="flex-1 min-w-0"><b className="text-sm block truncate">{i.name}</b><span className="text-xs text-muted">{i.qty} / min {i.minStock} {i.unit}</span></div>
                <StatusBadge status={i.qty === 0 ? 'Out of Stock' : 'Low Stock'} dot={false} />
              </button>
            )) : <Empty text="Stock levels healthy" />}
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Upcoming Maintenance" subtitle={`${s.upcomingMaint} scheduled`} />
          <CardBody className="py-1">
            {upcoming.length ? upcoming.map((m) => (
              <button key={m.id} onClick={() => navigate('/maintenance')} className="w-full flex items-center gap-3 py-3 border-b border-border last:border-0 text-left">
                <span className="w-9 h-9 rounded-lg grid place-items-center shrink-0 bg-info/15 text-info"><CalendarClock size={18} /></span>
                <div className="flex-1 min-w-0"><b className="text-sm block truncate">{m.asset}</b><span className="text-xs text-muted">{m.type} · {m.technician}</span></div>
                <span className="text-xs text-muted whitespace-nowrap">{date(m.scheduled)}</span>
              </button>
            )) : <Empty text="Nothing scheduled" />}
          </CardBody>
        </Card>
      </div>
    </div>
  );
}

function Kpi({ label, value, icon: Icon, color, sub }: { label: string; value: string; icon: LucideIcon; color: string; sub: string }) {
  return (
    <Card className="p-5 flex items-center gap-4">
      <div className="w-[52px] h-[52px] rounded-2xl grid place-items-center text-white shrink-0" style={{ background: color, boxShadow: `0 6px 16px -4px ${color}` }}>
        <Icon size={24} />
      </div>
      <div className="min-w-0">
        <div className="text-xs text-muted font-semibold uppercase tracking-wide">{label}</div>
        <div className="text-2xl font-extrabold tracking-tight truncate">{value}</div>
        <div className="text-xs text-soft truncate">{sub}</div>
      </div>
    </Card>
  );
}

function Empty({ text }: { text: string }) {
  return <div className="text-center py-6 text-muted text-sm">{text}</div>;
}
