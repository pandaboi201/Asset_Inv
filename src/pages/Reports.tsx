import { useState } from 'react';
import {
  Boxes, Package, UserCheck, CalendarClock, Hammer, Video, ShieldCheck, DollarSign,
  Building2, Users, FileText, Sheet, Download, ChevronRight, type LucideIcon,
} from 'lucide-react';
import { useStore } from '@/lib/store';
import type { Database } from '@/types';
import { categoryDistribution, deptDistribution } from '@/lib/analytics';
import { PageHeader } from '@/components/ui/PageHeader';
import { Card, CardHeader, CardBody } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { BarStat, DonutStat } from '@/components/charts/Charts';
import { toast } from '@/components/ui/toast';
import { money, date } from '@/lib/format';
import { exportExcel, exportPDF, rowsToHTMLTable } from '@/lib/export';
import { cn } from '@/lib/utils';

type ReportId = 'assets' | 'inventory' | 'issues' | 'maintenance' | 'repairs' | 'cctv' | 'warranty' | 'cost' | 'department' | 'userdevices';

const REPORTS: { id: ReportId; name: string; icon: LucideIcon; color: string; desc: string }[] = [
  { id: 'assets', name: 'Asset Report', icon: Boxes, color: '#6366f1', desc: 'Complete inventory of all IT assets' },
  { id: 'inventory', name: 'Inventory Report', icon: Package, color: '#06b6d4', desc: 'Stock levels and valuation' },
  { id: 'issues', name: 'Device Issue Report', icon: UserCheck, color: '#3b82f6', desc: 'Assignments and returns' },
  { id: 'maintenance', name: 'Maintenance Report', icon: CalendarClock, color: '#10b981', desc: 'Scheduled and completed work' },
  { id: 'repairs', name: 'Repair Report', icon: Hammer, color: '#f59e0b', desc: 'Repair tickets and costs' },
  { id: 'cctv', name: 'CCTV Report', icon: Video, color: '#a855f7', desc: 'Camera health and status' },
  { id: 'warranty', name: 'Warranty Report', icon: ShieldCheck, color: '#ec4899', desc: 'Expiring warranties' },
  { id: 'cost', name: 'Cost Analysis', icon: DollarSign, color: '#14b8a6', desc: 'Spend across categories' },
  { id: 'department', name: 'Department Assets', icon: Building2, color: '#f97316', desc: 'Assets by department' },
  { id: 'userdevices', name: 'User Devices', icon: Users, color: '#8b5cf6', desc: 'Devices per employee' },
];

type Report = { title: string; headers: string[]; rows: Record<string, string | number>[] };

function buildReport(id: ReportId, db: Database): Report {
  const A = db.assets;
  const now = Date.now();
  switch (id) {
    case 'assets':
      return { title: 'IT Asset Report', headers: ['ID', 'Asset', 'Category', 'Status', 'Assigned', 'Location', 'Cost', 'Value'], rows: A.map((a) => ({ ID: a.id, Asset: a.name, Category: a.category, Status: a.status, Assigned: a.assignedTo ?? '—', Location: a.location, Cost: money(a.cost), Value: money(a.currentValue) })) };
    case 'inventory':
      return { title: 'Inventory Report', headers: ['ID', 'Item', 'Category', 'Qty', 'Unit', 'MinStock', 'Value', 'Status'], rows: db.inventory.map((i) => ({ ID: i.id, Item: i.name, Category: i.category, Qty: i.qty, Unit: i.unit, MinStock: i.minStock, Value: money(i.value), Status: i.qty === 0 ? 'Out of Stock' : i.qty <= i.minStock ? 'Low' : 'OK' })) };
    case 'issues':
      return { title: 'Device Issue Report', headers: ['ID', 'Device', 'Employee', 'Department', 'Issued', 'Due', 'Status'], rows: db.issues.map((i) => ({ ID: i.id, Device: i.asset, Employee: i.employee, Department: i.dept, Issued: date(i.issuedOn), Due: date(i.dueDate), Status: i.status })) };
    case 'maintenance':
      return { title: 'Maintenance Report', headers: ['ID', 'Asset', 'Type', 'Technician', 'Scheduled', 'Status', 'Cost'], rows: db.maintenance.map((m) => ({ ID: m.id, Asset: m.asset, Type: m.type, Technician: m.technician, Scheduled: date(m.scheduled), Status: m.status, Cost: money(m.cost) })) };
    case 'repairs':
      return { title: 'Repair Report', headers: ['ID', 'Asset', 'Issue', 'Priority', 'Assignee', 'Status', 'Cost'], rows: db.repairs.map((r) => ({ ID: r.id, Asset: r.asset, Issue: r.issue, Priority: r.priority, Assignee: r.assignee, Status: r.status, Cost: money(r.cost) })) };
    case 'cctv':
      return { title: 'CCTV Report', headers: ['ID', 'Name', 'Location', 'Brand', 'Resolution', 'Health', 'Status'], rows: db.cctv.map((c) => ({ ID: c.id, Name: c.name, Location: c.location, Brand: c.brand, Resolution: c.resolution, Health: `${c.health}%`, Status: c.status })) };
    case 'warranty':
      return { title: 'Warranty Expiration Report', headers: ['ID', 'Asset', 'Category', 'WarrantyExpiry', 'DaysLeft', 'Status'], rows: A.map((a) => { const d = Math.ceil((new Date(a.warrantyExpiry).getTime() - now) / 86400000); return { ID: a.id, Asset: a.name, Category: a.category, WarrantyExpiry: date(a.warrantyExpiry), DaysLeft: d, Status: d < 0 ? 'Expired' : d < 60 ? 'Expiring Soon' : 'Valid' }; }).sort((x, y) => (x.DaysLeft as number) - (y.DaysLeft as number)) };
    case 'cost': {
      const byCat: Record<string, { cost: number; value: number; count: number }> = {};
      A.forEach((a) => { byCat[a.category] = byCat[a.category] || { cost: 0, value: 0, count: 0 }; byCat[a.category].cost += a.cost; byCat[a.category].value += a.currentValue; byCat[a.category].count++; });
      return { title: 'Cost Analysis Report', headers: ['Category', 'Assets', 'AcquisitionCost', 'CurrentValue', 'Depreciation'], rows: Object.entries(byCat).map(([k, v]) => ({ Category: k, Assets: v.count, AcquisitionCost: money(v.cost), CurrentValue: money(v.value), Depreciation: money(v.cost - v.value) })) };
    }
    case 'department': {
      const byDept: Record<string, { count: number; value: number }> = {};
      A.forEach((a) => { if (a.assignedTo) { const u = db.users.find((x) => x.name === a.assignedTo); const d = u?.dept ?? 'Unassigned'; byDept[d] = byDept[d] || { count: 0, value: 0 }; byDept[d].count++; byDept[d].value += a.currentValue; } });
      return { title: 'Department Assets Report', headers: ['Department', 'AssetCount', 'TotalValue'], rows: Object.entries(byDept).map(([k, v]) => ({ Department: k, AssetCount: v.count, TotalValue: money(v.value) })).sort((a, b) => (b.AssetCount as number) - (a.AssetCount as number)) };
    }
    case 'userdevices': {
      const byUser: Record<string, { count: number; dept: string; devices: string[] }> = {};
      db.issues.filter((i) => i.status !== 'Returned').forEach((i) => { byUser[i.employee] = byUser[i.employee] || { count: 0, dept: i.dept, devices: [] }; byUser[i.employee].count++; byUser[i.employee].devices.push(i.asset); });
      return { title: 'User Devices Report', headers: ['Employee', 'Department', 'DeviceCount', 'Devices'], rows: Object.entries(byUser).map(([k, v]) => ({ Employee: k, Department: v.dept, DeviceCount: v.count, Devices: v.devices.join(', ') })).sort((a, b) => (b.DeviceCount as number) - (a.DeviceCount as number)) };
    }
  }
}

export function Reports() {
  const db = useStore((s) => s.db);
  const [selected, setSelected] = useState<ReportId>('assets');
  const report = buildReport(selected, db);

  const doPDF = (r: Report) => { if (!exportPDF(r.title, rowsToHTMLTable(r.rows, r.headers))) toast('Allow popups to export PDF', 'error'); else toast('Report opened in new tab', 'info', 'PDF ready'); };
  const doXLS = (id: ReportId, r: Report) => { exportExcel(`${id}-report`, r.rows, r.headers); toast('Exported to Excel', 'success'); };

  return (
    <div className="p-6 lg:p-8 max-w-[1560px] mx-auto pb-16">
      <PageHeader title="Reports" subtitle="Generate and export professional reports to PDF and Excel." />

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 mb-6">
        {REPORTS.map((r) => (
          <button
            key={r.id}
            onClick={() => setSelected(r.id)}
            className={cn('card-base p-5 text-left transition hover:-translate-y-1 hover:shadow-lift', selected === r.id && 'ring-2 ring-primary')}
          >
            <div className="flex items-center justify-between mb-3">
              <div className="w-[46px] h-[46px] rounded-xl grid place-items-center text-white" style={{ background: r.color, boxShadow: `0 6px 16px -4px ${r.color}` }}><r.icon size={22} /></div>
              <ChevronRight size={18} className="text-muted" />
            </div>
            <div className="font-bold text-[1.02rem]">{r.name}</div>
            <div className="text-sm text-muted mt-0.5">{r.desc}</div>
            <div className="flex gap-2 mt-4" onClick={(e) => e.stopPropagation()}>
              <Button size="sm" variant="ghost" onClick={() => doPDF(buildReport(r.id, db))}><FileText size={15} /> PDF</Button>
              <Button size="sm" variant="ghost" onClick={() => doXLS(r.id, buildReport(r.id, db))}><Sheet size={15} /> Excel</Button>
            </div>
          </button>
        ))}
      </div>

      <Card>
        <CardHeader
          title={`${report.title} — Preview`}
          subtitle={`${report.rows.length} records`}
          actions={
            <div className="flex gap-2">
              <Button size="sm" variant="ghost" onClick={() => doPDF(report)}><FileText size={15} /> PDF</Button>
              <Button size="sm" onClick={() => doXLS(selected, report)}><Download size={15} /> Excel</Button>
            </div>
          }
        />
        <CardBody>
          <ReportChart id={selected} db={db} />
          <div className="overflow-auto max-h-[420px] rounded-xl border border-border">
            <table className="w-full text-sm">
              <thead className="sticky top-0">
                <tr>{report.headers.map((h) => (<th key={h} className="text-left font-semibold text-[0.72rem] uppercase tracking-wide text-muted px-4 py-3 border-b border-border bg-surface2 whitespace-nowrap">{h}</th>))}</tr>
              </thead>
              <tbody>
                {report.rows.slice(0, 40).map((row, i) => (
                  <tr key={i} className="border-b border-border last:border-0 hover:bg-surface3/50">
                    {report.headers.map((h) => (<td key={h} className="px-4 py-3">{row[h] ?? '—'}</td>))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {report.rows.length > 40 && <div className="text-xs text-muted text-center mt-2">Showing 40 of {report.rows.length} rows — export for the full report</div>}
        </CardBody>
      </Card>
    </div>
  );
}

function ReportChart({ id, db }: { id: ReportId; db: Database }) {
  if (id === 'assets') return <div className="mb-4"><BarStat data={categoryDistribution(db).map((c) => ({ label: c.label.slice(0, 7), value: c.value }))} color="#6366f1" height={220} /></div>;
  if (id === 'department') return <div className="mb-4"><BarStat data={deptDistribution(db).map((d) => ({ label: d.label.slice(0, 7), value: d.value }))} color="#f97316" height={220} /></div>;
  if (id === 'cctv') {
    const data = [
      { label: 'Online', value: db.cctv.filter((c) => c.status === 'Online').length, color: '#10b981' },
      { label: 'Offline', value: db.cctv.filter((c) => c.status === 'Offline').length, color: '#f59e0b' },
      { label: 'Faulty', value: db.cctv.filter((c) => c.status === 'Faulty').length, color: '#ef4444' },
    ];
    return <div className="mb-4"><DonutStat data={data} height={200} /></div>;
  }
  if (id === 'inventory') {
    const byCat: Record<string, number> = {};
    db.inventory.forEach((i) => (byCat[i.category] = (byCat[i.category] || 0) + i.value));
    return <div className="mb-4"><DonutStat data={Object.entries(byCat).map(([label, value]) => ({ label, value: Math.round(value) }))} height={200} /></div>;
  }
  return null;
}
