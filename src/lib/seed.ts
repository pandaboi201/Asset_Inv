import type {
  Database, User, Asset, Category, Supplier, InventoryItem, InvTransaction,
  Issue, Maintenance, Part, Repair, Camera, NVR, Activity, AuditEntry, AppNotification,
  Role, AssetStatus, Condition,
} from '@/types';

// Seeded RNG for reproducible data
let _s = 987654321;
const rnd = () => {
  _s = (_s * 1664525 + 1013904223) & 0xffffffff;
  return (_s >>> 0) / 0xffffffff;
};
const pick = <T>(arr: T[]): T => arr[Math.floor(rnd() * arr.length)];
const int = (a: number, b: number) => a + Math.floor(rnd() * (b - a + 1));
const chance = (p: number) => rnd() < p;
const daysFromNow = (d: number) => new Date(Date.now() + d * 86400000).toISOString();
const pad = (n: number, l = 4) => String(n).padStart(l, '0');

const FIRST = ['James', 'Mary', 'Robert', 'Patricia', 'John', 'Jennifer', 'Michael', 'Linda', 'David', 'Elizabeth', 'Priya', 'Arjun', 'Sofia', 'Chen', 'Aisha', 'Omar', 'Lucas', 'Emma', 'Noah', 'Olivia', 'Liam', 'Ava', 'Ethan', 'Mia', 'Raj', 'Neha', 'Kenji', 'Yuki', 'Diego', 'Carmen'];
const LAST = ['Smith', 'Johnson', 'Williams', 'Brown', 'Jones', 'Garcia', 'Miller', 'Davis', 'Rodriguez', 'Martinez', 'Sharma', 'Patel', 'Kim', 'Wang', 'Khan', 'Nguyen', 'Silva', 'Rossi', 'Mueller', 'Andersen', 'Reddy', 'Iyer', 'Tanaka', 'Costa', 'Lopez'];
const DEPTS = ['Engineering', 'Finance', 'Human Resources', 'Sales', 'Marketing', 'Operations', 'IT', 'Legal', 'Support', 'Design'];
const LOCATIONS = ['HQ - Floor 1', 'HQ - Floor 2', 'HQ - Floor 3', 'Data Center A', 'Data Center B', 'Warehouse', 'Branch - North', 'Branch - South', 'Remote'];

const fullName = () => `${pick(FIRST)} ${pick(LAST)}`;
const emailOf = (n: string) => n.toLowerCase().replace(/[^a-z ]/g, '').replace(/ /g, '.') + '@acme.io';

export function generateSeed(): Database {
  _s = 987654321;
  const now = Date.now();

  /* Users */
  const users: User[] = [];
  users.push({ id: 'U0001', name: 'Alex Morgan', email: 'alex.morgan@acme.io', role: 'Admin', dept: 'IT', status: 'Active', lastActive: daysFromNow(-0.01), phone: '+1 415 555 0110', joined: '2021-03-14' });
  for (let i = 2; i <= 22; i++) {
    const nm = fullName();
    const role: Role = i <= 4 ? 'IT Manager' : i <= 9 ? 'Technician' : i <= 12 ? 'Inventory Officer' : i <= 18 ? 'Department User' : 'Viewer';
    users.push({ id: 'U' + pad(i), name: nm, email: emailOf(nm), role, dept: pick(DEPTS), status: chance(0.9) ? 'Active' : 'Inactive', lastActive: daysFromNow(-rnd() * 20), phone: `+1 ${int(200, 999)} 555 ${pad(int(0, 9999))}`, joined: `20${int(20, 24)}-${pad(int(1, 12), 2)}-${pad(int(1, 28), 2)}` });
  }
  const techs = users.filter((u) => u.role === 'Technician');

  /* Categories */
  const categories: Category[] = [
    { id: 'C01', name: 'Laptops', icon: 'Laptop', count: 0 },
    { id: 'C02', name: 'Desktops', icon: 'Monitor', count: 0 },
    { id: 'C03', name: 'Monitors', icon: 'Monitor', count: 0 },
    { id: 'C04', name: 'Servers', icon: 'Server', count: 0 },
    { id: 'C05', name: 'Networking', icon: 'Wifi', count: 0 },
    { id: 'C06', name: 'Printers', icon: 'Printer', count: 0 },
    { id: 'C07', name: 'Mobile Devices', icon: 'Smartphone', count: 0 },
    { id: 'C08', name: 'Peripherals', icon: 'Mouse', count: 0 },
  ];
  const brandsByCat: Record<string, [string, string][]> = {
    Laptops: [['Dell', 'Latitude 7440'], ['Apple', 'MacBook Pro 14'], ['Lenovo', 'ThinkPad X1'], ['HP', 'EliteBook 840']],
    Desktops: [['Dell', 'OptiPlex 7010'], ['HP', 'ProDesk 600'], ['Apple', 'Mac Mini M2']],
    Monitors: [['Dell', 'UltraSharp U2723'], ['LG', 'UltraFine 27'], ['Samsung', 'ViewFinity S8']],
    Servers: [['Dell', 'PowerEdge R760'], ['HPE', 'ProLiant DL380'], ['Cisco', 'UCS C220']],
    Networking: [['Cisco', 'Catalyst 9300'], ['Ubiquiti', 'UDM Pro'], ['Juniper', 'EX4400']],
    Printers: [['HP', 'LaserJet M480'], ['Canon', 'imageRUNNER'], ['Brother', 'MFC-L8900']],
    'Mobile Devices': [['Apple', 'iPhone 15'], ['Samsung', 'Galaxy S24'], ['Apple', 'iPad Air']],
    Peripherals: [['Logitech', 'MX Master 3S'], ['Dell', 'KB522'], ['Jabra', 'Evolve2 65']],
  };

  /* Assets */
  const assets: Asset[] = [];
  for (let i = 1; i <= 68; i++) {
    const cat = pick(categories);
    const bm = pick(brandsByCat[cat.name]);
    const st: AssetStatus = chance(0.42) ? 'Issued' : chance(0.12) ? 'Under Repair' : chance(0.08) ? 'Maintenance' : chance(0.06) ? 'Retired' : 'Available';
    const cost = int(400, 4200);
    const purchaseAge = rnd() * 4;
    const warrantyYears = pick([1, 2, 3]);
    const dep = Math.min(0.85, purchaseAge / 5);
    const cond = pick<Condition>(['Excellent', 'Good', 'Good', 'Fair']);
    assets.push({
      id: 'AST-' + pad(1000 + i, 4), name: `${bm[0]} ${bm[1]}`, category: cat.name, brand: bm[0], model: bm[1],
      serial: bm[0].slice(0, 2).toUpperCase() + int(100000, 999999) + pick(['A', 'B', 'C', 'X']),
      status: st, location: pick(LOCATIONS), assignedTo: st === 'Issued' ? pick(users).name : null,
      cost, currentValue: Math.round(cost * (1 - dep)), depreciation: Math.round(dep * 100),
      purchaseDate: daysFromNow(-purchaseAge * 365), warrantyExpiry: daysFromNow(-purchaseAge * 365 + warrantyYears * 365),
      supplier: null, condition: cond, notes: '',
    });
  }
  categories.forEach((c) => (c.count = assets.filter((a) => a.category === c.name).length));

  /* Suppliers */
  const supNames = ['TechDistro Inc.', 'Global IT Supplies', 'Nexus Hardware', 'ByteWare Traders', 'Prime Networks', 'Vertex Components', 'CloudGear Ltd.', 'Orion Systems'];
  const suppliers: Supplier[] = supNames.map((n, i) => ({
    id: 'SUP-' + pad(i + 1, 3), name: n, contact: fullName(), email: 'sales@' + n.toLowerCase().replace(/[^a-z]/g, '').slice(0, 10) + '.com',
    phone: `+1 ${int(200, 999)} 555 ${pad(int(0, 9999))}`, rating: (3.5 + rnd() * 1.5).toFixed(1),
    category: pick(['Hardware', 'Networking', 'Peripherals', 'Components']), orders: int(4, 40), totalSpend: int(20000, 400000), status: chance(0.85) ? 'Active' : 'Inactive',
  }));

  /* Inventory */
  const invDefs: [string, string, string][] = [
    ['Laptop Chargers', 'Peripherals', 'pcs'], ['HDMI Cables', 'Cables', 'pcs'], ['SSD 1TB', 'Storage', 'pcs'],
    ['DDR4 16GB RAM', 'Memory', 'pcs'], ['USB-C Hubs', 'Peripherals', 'pcs'], ['Ethernet Cables Cat6', 'Cables', 'm'],
    ['Wireless Mouse', 'Peripherals', 'pcs'], ['Mechanical Keyboards', 'Peripherals', 'pcs'], ['Toner Cartridges', 'Consumables', 'pcs'],
    ['Webcams HD', 'Peripherals', 'pcs'], ['Power Adapters 65W', 'Peripherals', 'pcs'], ['Network Switches 8-port', 'Networking', 'pcs'],
    ['Thermal Paste', 'Consumables', 'tubes'], ['UPS Batteries', 'Power', 'pcs'], ['Fiber Patch Cords', 'Networking', 'pcs'],
    ['Cable Ties (100pk)', 'Consumables', 'packs'], ['Cleaning Kits', 'Consumables', 'kits'], ['Docking Stations', 'Peripherals', 'pcs'],
  ];
  const inventory: InventoryItem[] = invDefs.map((d, i) => {
    const min = int(10, 40);
    const qty = chance(0.22) ? int(0, min) : int(min, min + 120);
    const unitCost = int(8, 320);
    return { id: 'INV-' + pad(i + 1, 3), name: d[0], category: d[1], unit: d[2], qty, minStock: min, unitCost, value: qty * unitCost, supplier: pick(suppliers).name, location: pick(['Store Room A', 'Store Room B', 'Warehouse']), lastRestock: daysFromNow(-int(1, 60)) };
  });

  /* Inventory transactions */
  const invTx: InvTransaction[] = [];
  for (let i = 1; i <= 40; i++) {
    const item = pick(inventory);
    const type = chance(0.5) ? 'IN' : 'OUT';
    const q = int(1, 30);
    invTx.push({ id: 'TX-' + pad(i, 4), item: item.name, itemId: item.id, type, qty: q, by: pick(users).name, date: daysFromNow(-rnd() * 45), ref: type === 'IN' ? 'PO-' + int(1000, 9999) : 'REQ-' + int(1000, 9999), note: type === 'IN' ? 'Stock replenishment' : 'Issued to ' + pick(DEPTS) });
  }
  invTx.sort((a, b) => +new Date(b.date) - +new Date(a.date));

  /* Device issues */
  const issues: Issue[] = [];
  const issuedAssets = assets.filter((a) => a.status === 'Issued');
  issuedAssets.forEach((a, i) => {
    const emp = users.find((e) => e.name === a.assignedTo) || pick(users);
    const issuedOn = daysFromNow(-int(2, 200));
    const due = chance(0.15) ? daysFromNow(-int(1, 20)) : daysFromNow(int(10, 180));
    issues.push({ id: 'ISS-' + pad(i + 1, 4), assetId: a.id, asset: a.name, employee: emp.name, dept: emp.dept, issuedOn, dueDate: due, status: new Date(due) < new Date() ? 'Overdue' : 'Issued', ackSigned: chance(0.8), condition: 'Good', returnedOn: null });
  });
  for (let i = 0; i < 14; i++) {
    const a = pick(assets);
    const emp = pick(users);
    issues.push({ id: 'ISS-' + pad(100 + i, 4), assetId: a.id, asset: a.name, employee: emp.name, dept: emp.dept, issuedOn: daysFromNow(-int(120, 400)), dueDate: daysFromNow(-int(30, 120)), status: 'Returned', ackSigned: true, condition: pick(['Good', 'Good', 'Fair', 'Damaged']), returnedOn: daysFromNow(-int(1, 60)) });
  }
  issues.sort((a, b) => +new Date(b.issuedOn) - +new Date(a.issuedOn));

  /* Maintenance */
  const maintenance: Maintenance[] = [];
  for (let i = 1; i <= 26; i++) {
    const a = pick(assets);
    const type = pick<'Preventive' | 'Corrective'>(['Preventive', 'Corrective']);
    const sched = daysFromNow(int(-30, 40));
    const done = new Date(sched) < new Date() && chance(0.6);
    maintenance.push({ id: 'MNT-' + pad(i, 4), assetId: a.id, asset: a.name, type, technician: pick(techs).name, scheduled: sched, status: done ? 'Completed' : new Date(sched) < new Date() ? 'Overdue' : 'Scheduled', cost: done ? int(40, 600) : 0, notes: pick(['Routine inspection', 'Firmware update', 'Cleaning & thermal check', 'Component replacement', 'Performance tuning']), completedOn: done ? sched : null });
  }
  maintenance.sort((a, b) => +new Date(a.scheduled) - +new Date(b.scheduled));

  /* Parts */
  const partDefs: [string, number][] = [['Laptop Screen 14"', 340], ['Keyboard Assembly', 85], ['Battery Pack', 120], ['Cooling Fan', 35], ['Motherboard', 620], ['RAM Module 8GB', 45], ['SSD 512GB', 80], ['Power Supply', 95], ['Hinge Kit', 25], ['Trackpad', 60], ['Display Cable', 18], ['Charging Port', 22]];
  const parts: Part[] = partDefs.map((d, i) => {
    const min = int(5, 15);
    const qty = chance(0.25) ? int(0, min) : int(min, 60);
    return { id: 'PRT-' + pad(i + 1, 3), name: d[0], cost: d[1], qty, minStock: min, used: int(0, 40), location: pick(['Parts Bin A', 'Parts Bin B', 'Cabinet 3']), supplier: pick(suppliers).name };
  });

  /* Repairs */
  const repairs: Repair[] = [];
  for (let i = 1; i <= 22; i++) {
    const a = pick(assets);
    const st = pick<Repair['status']>(['Open', 'In Progress', 'In Progress', 'Completed', 'Completed', 'Completed']);
    const external = chance(0.35);
    const usedParts = chance(0.5) ? [pick(parts).name] : [];
    repairs.push({ id: 'REP-' + pad(i, 4), assetId: a.id, asset: a.name, issue: pick(['Screen flickering', "Won't power on", 'Overheating', 'Keyboard not responding', 'Slow performance', 'Battery drains fast', 'No network', 'Fan noise']), status: st, priority: pick<Repair['priority']>(['Low', 'Medium', 'High', 'Critical']), assignee: external ? pick(suppliers).name : pick(techs).name, type: external ? 'External Vendor' : 'Internal', created: daysFromNow(-int(1, 60)), cost: st === 'Completed' ? int(30, 800) : 0, parts: usedParts, resolvedOn: st === 'Completed' ? daysFromNow(-int(0, 20)) : null });
  }
  repairs.sort((a, b) => +new Date(b.created) - +new Date(a.created));

  /* CCTV */
  const nvrs: NVR[] = [
    { id: 'NVR-01', name: 'NVR Core - Building A', channels: 32, used: 24, location: 'Data Center A', status: 'Online', storage: 78 },
    { id: 'NVR-02', name: 'NVR Edge - Building B', channels: 16, used: 12, location: 'Data Center B', status: 'Online', storage: 54 },
    { id: 'NVR-03', name: 'NVR Warehouse', channels: 16, used: 9, location: 'Warehouse', status: 'Online', storage: 41 },
  ];
  const cctv: Camera[] = [];
  for (let i = 1; i <= 28; i++) {
    const st: Camera['status'] = chance(0.82) ? 'Online' : chance(0.5) ? 'Offline' : 'Faulty';
    cctv.push({ id: 'CAM-' + pad(i, 3), name: `Camera ${pad(i, 2)}`, location: pick(['Main Entrance', 'Parking Lot', 'Reception', 'Server Room', 'Corridor A', 'Corridor B', 'Warehouse Dock', 'Rear Exit', 'Elevator', 'Cafeteria']), nvr: pick(nvrs).name, brand: pick(['Hikvision', 'Dahua', 'Axis', 'Bosch']), resolution: pick(['4MP', '5MP', '8MP (4K)']), status: st, health: st === 'Online' ? int(80, 100) : st === 'Faulty' ? int(20, 55) : 0, installed: daysFromNow(-int(60, 900)), lastMaint: daysFromNow(-int(10, 180)) });
  }

  /* Activities */
  const actionsPool: [string, string, string][] = [
    ['issue', 'issued', 'Device issued'], ['repair', 'created', 'Repair request created'], ['assets', 'added', 'New asset registered'],
    ['inventory', 'restocked', 'Inventory restocked'], ['maintenance', 'completed', 'Maintenance completed'], ['cctv', 'updated', 'Camera status updated'],
  ];
  const activities: Activity[] = [];
  for (let i = 0; i < 24; i++) {
    const a = pick(actionsPool);
    activities.push({ id: 'ACT-' + pad(i + 1, 4), module: a[0], action: a[1], text: a[2], user: pick(users).name, time: daysFromNow(-rnd() * 8), entity: pick(assets).id });
  }
  activities.sort((a, b) => +new Date(b.time) - +new Date(a.time));

  /* Audit */
  const audit: AuditEntry[] = [];
  const auditActions = ['CREATE', 'UPDATE', 'DELETE', 'LOGIN', 'EXPORT', 'ASSIGN'];
  const modules = ['Asset', 'Inventory', 'Issue', 'Repair', 'Maintenance', 'CCTV', 'User', 'Part'];
  for (let i = 0; i < 60; i++) {
    audit.push({ id: 'LOG-' + pad(i + 1, 5), action: pick(auditActions), module: pick(modules), user: pick(users).name, time: daysFromNow(-rnd() * 30), detail: '', ip: `10.0.${int(0, 4)}.${int(2, 254)}` });
  }
  audit.sort((a, b) => +new Date(b.time) - +new Date(a.time));

  /* Notifications */
  const notifications: AppNotification[] = [];
  assets.filter((a) => { const d = daysUntilLocal(a.warrantyExpiry, now); return d > 0 && d < 45; }).slice(0, 4).forEach((a, i) => notifications.push({ id: 'N' + pad(i + 1), type: 'warning', icon: 'ShieldCheck', title: 'Warranty expiring soon', text: `${a.name} (${a.id}) warranty expires in ${daysUntilLocal(a.warrantyExpiry, now)} days`, time: daysFromNow(-rnd() * 2), read: false }));
  inventory.filter((x) => x.qty <= x.minStock).slice(0, 3).forEach((x, i) => notifications.push({ id: 'NL' + i, type: 'error', icon: 'Package', title: 'Low stock alert', text: `${x.name} is at ${x.qty} ${x.unit} (min ${x.minStock})`, time: daysFromNow(-rnd() * 3), read: i > 0 }));
  issues.filter((x) => x.status === 'Overdue').slice(0, 3).forEach((x, i) => notifications.push({ id: 'NO' + i, type: 'warning', icon: 'Clock', title: 'Overdue device', text: `${x.asset} assigned to ${x.employee} is overdue`, time: daysFromNow(-rnd() * 2), read: false }));
  maintenance.filter((m) => m.status === 'Scheduled').slice(0, 2).forEach((m, i) => notifications.push({ id: 'NM' + i, type: 'info', icon: 'Wrench', title: 'Upcoming maintenance', text: `${m.type} maintenance for ${m.asset}`, time: daysFromNow(-rnd()), read: false }));
  notifications.sort((a, b) => +new Date(b.time) - +new Date(a.time));

  return { users, categories, suppliers, assets, inventory, invTx, issues, maintenance, parts, repairs, cctv, nvrs, activities, audit, notifications, meta: { seededAt: new Date().toISOString(), version: 1 } };
}

function daysUntilLocal(d: string, now: number): number {
  return Math.ceil((new Date(d).getTime() - now) / 86400000);
}
