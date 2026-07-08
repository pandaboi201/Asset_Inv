import type { Database } from '@/types';

export interface Stats {
  totalAssets: number;
  available: number;
  issued: number;
  underRepair: number;
  maintenance: number;
  totalValue: number;
  assetCost: number;
  inventoryValue: number;
  lowStock: number;
  outOfStock: number;
  camsOnline: number;
  camsOffline: number;
  camsFaulty: number;
  camsTotal: number;
  overdue: number;
  openRepairs: number;
  upcomingMaint: number;
  warrantyExpiring: number;
  partsLow: number;
}

export function stats(db: Database): Stats {
  const a = db.assets;
  const now = Date.now();
  return {
    totalAssets: a.length,
    available: a.filter((x) => x.status === 'Available').length,
    issued: a.filter((x) => x.status === 'Issued').length,
    underRepair: a.filter((x) => x.status === 'Under Repair').length,
    maintenance: a.filter((x) => x.status === 'Maintenance').length,
    totalValue: a.reduce((s, x) => s + (x.currentValue || 0), 0),
    assetCost: a.reduce((s, x) => s + (x.cost || 0), 0),
    inventoryValue: db.inventory.reduce((s, x) => s + x.value, 0),
    lowStock: db.inventory.filter((x) => x.qty <= x.minStock).length,
    outOfStock: db.inventory.filter((x) => x.qty === 0).length,
    camsOnline: db.cctv.filter((c) => c.status === 'Online').length,
    camsOffline: db.cctv.filter((c) => c.status === 'Offline').length,
    camsFaulty: db.cctv.filter((c) => c.status === 'Faulty').length,
    camsTotal: db.cctv.length,
    overdue: db.issues.filter((i) => i.status === 'Overdue').length,
    openRepairs: db.repairs.filter((r) => r.status === 'Open' || r.status === 'In Progress').length,
    upcomingMaint: db.maintenance.filter((m) => m.status === 'Scheduled').length,
    warrantyExpiring: a.filter((x) => {
      const d = (new Date(x.warrantyExpiry).getTime() - now) / 86400000;
      return d > 0 && d < 60;
    }).length,
    partsLow: db.parts.filter((p) => p.qty <= p.minStock).length,
  };
}

export function assetTrend(db: Database, months = 8) {
  const now = new Date();
  const buckets: { key: string; start: Date; added: number; cost: number }[] = [];
  for (let i = months - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    buckets.push({ key: d.toLocaleString('en-US', { month: 'short' }), start: d, added: 0, cost: 0 });
  }
  db.assets.forEach((a) => {
    const pd = new Date(a.purchaseDate);
    const b = buckets.find((x, idx) => pd >= x.start && (idx === buckets.length - 1 || pd < buckets[idx + 1].start));
    if (b) {
      b.added++;
      b.cost += a.cost;
    }
  });
  return buckets;
}

export function categoryDistribution(db: Database) {
  return db.categories.map((c) => ({ label: c.name, value: db.assets.filter((a) => a.category === c.name).length }));
}

export function statusDistribution(db: Database) {
  const colors: Record<string, string> = { Available: '#10b981', Issued: '#6366f1', 'Under Repair': '#f59e0b', Maintenance: '#06b6d4', Retired: '#94a3b8' };
  const map: Record<string, number> = { Available: 0, Issued: 0, 'Under Repair': 0, Maintenance: 0, Retired: 0 };
  db.assets.forEach((a) => (map[a.status] = (map[a.status] || 0) + 1));
  return Object.entries(map).map(([label, value]) => ({ label, value, color: colors[label] }));
}

export function deptDistribution(db: Database) {
  const map: Record<string, number> = {};
  db.assets.forEach((a) => {
    if (a.assignedTo) {
      const u = db.users.find((x) => x.name === a.assignedTo);
      const d = u?.dept || 'Unassigned';
      map[d] = (map[d] || 0) + 1;
    }
  });
  return Object.entries(map)
    .map(([label, value]) => ({ label, value }))
    .sort((x, y) => y.value - x.value)
    .slice(0, 6);
}
