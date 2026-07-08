export type AssetStatus = 'Available' | 'Issued' | 'Under Repair' | 'Maintenance' | 'Retired';
export type Condition = 'Excellent' | 'Good' | 'Fair' | 'Poor';

export interface Asset {
  id: string;
  name: string;
  category: string;
  brand: string;
  model: string;
  serial: string;
  status: AssetStatus;
  location: string;
  assignedTo: string | null;
  cost: number;
  currentValue: number;
  depreciation: number;
  purchaseDate: string;
  warrantyExpiry: string;
  supplier?: string | null;
  condition: Condition;
  notes?: string;
}

export type Role =
  | 'Admin'
  | 'IT Manager'
  | 'Technician'
  | 'Inventory Officer'
  | 'Department User'
  | 'Viewer';

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  dept: string;
  status: 'Active' | 'Inactive';
  lastActive?: string;
  phone?: string;
  joined?: string;
}

export interface Category {
  id: string;
  name: string;
  icon: string;
  count: number;
}

export interface Supplier {
  id: string;
  name: string;
  contact: string;
  email: string;
  phone: string;
  rating: number | string;
  category: string;
  orders: number;
  totalSpend: number;
  status: 'Active' | 'Inactive';
}

export interface InventoryItem {
  id: string;
  name: string;
  category: string;
  unit: string;
  qty: number;
  minStock: number;
  unitCost: number;
  value: number;
  supplier: string;
  location: string;
  lastRestock: string;
}

export interface InvTransaction {
  id: string;
  item: string;
  itemId: string;
  type: 'IN' | 'OUT';
  qty: number;
  by: string;
  date: string;
  ref: string;
  note: string;
}

export interface Issue {
  id: string;
  assetId: string;
  asset: string;
  employee: string;
  dept: string;
  issuedOn: string;
  dueDate: string;
  status: 'Issued' | 'Overdue' | 'Returned';
  ackSigned: boolean;
  condition: string;
  returnedOn: string | null;
}

export interface Maintenance {
  id: string;
  assetId: string;
  asset: string;
  type: 'Preventive' | 'Corrective';
  technician: string;
  scheduled: string;
  status: 'Scheduled' | 'In Progress' | 'Completed' | 'Overdue';
  cost: number;
  notes: string;
  completedOn: string | null;
}

export interface Part {
  id: string;
  name: string;
  cost: number;
  qty: number;
  minStock: number;
  used: number;
  location: string;
  supplier: string;
}

export interface Repair {
  id: string;
  assetId: string;
  asset: string;
  issue: string;
  status: 'Open' | 'In Progress' | 'Completed' | 'Cancelled';
  priority: 'Low' | 'Medium' | 'High' | 'Critical';
  assignee: string;
  type: 'Internal' | 'External Vendor';
  created: string;
  cost: number;
  parts: string[];
  resolvedOn: string | null;
}

export interface NVR {
  id: string;
  name: string;
  channels: number;
  used: number;
  location: string;
  status: 'Online' | 'Offline';
  storage: number;
}

export interface Camera {
  id: string;
  name: string;
  location: string;
  nvr: string;
  brand: string;
  resolution: string;
  status: 'Online' | 'Offline' | 'Faulty';
  health: number;
  installed: string;
  lastMaint: string;
}

export interface Activity {
  id: string;
  module: string;
  action: string;
  text: string;
  user: string;
  time: string;
  entity: string;
}

export interface AuditEntry {
  id: string;
  action: string;
  module: string;
  user: string;
  time: string;
  detail: string;
  ip: string;
}

export type NotificationType = 'error' | 'warning' | 'info' | 'success';
export interface AppNotification {
  id: string;
  type: NotificationType;
  icon: string;
  title: string;
  text: string;
  time: string;
  read: boolean;
}

export interface Database {
  users: User[];
  categories: Category[];
  suppliers: Supplier[];
  assets: Asset[];
  inventory: InventoryItem[];
  invTx: InvTransaction[];
  issues: Issue[];
  maintenance: Maintenance[];
  parts: Part[];
  repairs: Repair[];
  cctv: Camera[];
  nvrs: NVR[];
  activities: Activity[];
  audit: AuditEntry[];
  notifications: AppNotification[];
  meta: { seededAt: string; version: number };
}

export type Collection = keyof Omit<Database, 'meta'>;

export interface SessionUser {
  id: string;
  name: string;
  email: string;
  role: Role;
  dept: string;
}
