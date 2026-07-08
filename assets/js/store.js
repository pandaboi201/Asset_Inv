// store.js — in-memory data store with localStorage persistence + derived analytics.
import { generateSeed } from './seed.js';

const KEY = 'assetiq.db.v1';
const SESSION_KEY = 'assetiq.session.v1';
const THEME_KEY = 'assetiq.theme';

let db = null;
const listeners = new Set();

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw);
  } catch (e) { /* ignore */ }
  return null;
}
function persist() {
  try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) { /* quota */ }
}

export function initStore() {
  db = load();
  if (!db || !db.assets) { db = generateSeed(); persist(); }
}
export function resetStore() { db = generateSeed(); persist(); emit(); }
export function getDB() { return db; }

/* ---------- pub/sub ---------- */
export function subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); }
function emit() { listeners.forEach((fn) => fn()); }

/* ---------- generic collection access ---------- */
export const all = (coll) => db[coll] || [];
export const byId = (coll, id) => (db[coll] || []).find((x) => x.id === id);

function nextId(coll, prefix, padLen = 4) {
  const nums = (db[coll] || []).map((x) => parseInt(String(x.id).replace(/\D/g, ''), 10) || 0);
  const n = (nums.length ? Math.max(...nums) : 0) + 1;
  return prefix + String(n).padStart(padLen, '0');
}

export function insert(coll, item, { prefix, padLen } = {}) {
  if (!item.id && prefix) item.id = nextId(coll, prefix, padLen);
  db[coll].unshift(item);
  persist(); emit();
  return item;
}
export function update(coll, id, patch) {
  const item = byId(coll, id);
  if (item) { Object.assign(item, patch); persist(); emit(); }
  return item;
}
export function remove(coll, id) {
  db[coll] = (db[coll] || []).filter((x) => x.id !== id);
  persist(); emit();
}

/* ---------- activity + audit ---------- */
export function logActivity(module, action, text, entity = '') {
  const user = session()?.name || 'System';
  db.activities.unshift({ id: 'ACT-' + Date.now(), module, action, text, user, time: new Date().toISOString(), entity });
  db.activities = db.activities.slice(0, 60);
  db.audit.unshift({ id: 'LOG-' + Date.now(), action: action.toUpperCase(), module, user, time: new Date().toISOString(), detail: text, ip: '10.0.0.12' });
  db.audit = db.audit.slice(0, 200);
  persist();
}
export function pushNotification(n) {
  db.notifications.unshift({ id: 'N' + Date.now(), read: false, time: new Date().toISOString(), ...n });
  persist(); emit();
}
export function markAllRead() { db.notifications.forEach((n) => (n.read = true)); persist(); emit(); }
export function unreadCount() { return db.notifications.filter((n) => !n.read).length; }

/* ---------- session / auth ---------- */
export function session() {
  try { return JSON.parse(localStorage.getItem(SESSION_KEY)); } catch { return null; }
}
export function login(user) { localStorage.setItem(SESSION_KEY, JSON.stringify(user)); }
export function logout() { localStorage.removeItem(SESSION_KEY); }

/* ---------- theme ---------- */
export function getTheme() { return localStorage.getItem(THEME_KEY) || 'dark'; }
export function setTheme(t) { localStorage.setItem(THEME_KEY, t); document.documentElement.setAttribute('data-theme', t); }
export function toggleTheme() { const t = getTheme() === 'dark' ? 'light' : 'dark'; setTheme(t); emit(); return t; }

/* ---------- derived analytics ---------- */
export function stats() {
  const a = db.assets;
  const totalAssets = a.length;
  const available = a.filter((x) => x.status === 'Available').length;
  const issued = a.filter((x) => x.status === 'Issued').length;
  const underRepair = a.filter((x) => x.status === 'Under Repair').length;
  const maintenance = a.filter((x) => x.status === 'Maintenance').length;
  const totalValue = a.reduce((s, x) => s + (x.currentValue || 0), 0);
  const assetCost = a.reduce((s, x) => s + (x.cost || 0), 0);

  const inventoryValue = db.inventory.reduce((s, x) => s + x.value, 0);
  const lowStock = db.inventory.filter((x) => x.qty <= x.minStock).length;
  const outOfStock = db.inventory.filter((x) => x.qty === 0).length;

  const camsOnline = db.cctv.filter((c) => c.status === 'Online').length;
  const camsOffline = db.cctv.filter((c) => c.status === 'Offline').length;
  const camsFaulty = db.cctv.filter((c) => c.status === 'Faulty').length;

  const overdue = db.issues.filter((i) => i.status === 'Overdue').length;
  const openRepairs = db.repairs.filter((r) => r.status === 'Open' || r.status === 'In Progress').length;
  const upcomingMaint = db.maintenance.filter((m) => m.status === 'Scheduled').length;

  const now = Date.now();
  const warrantyExpiring = a.filter((x) => { const d = (new Date(x.warrantyExpiry) - now) / 86400000; return d > 0 && d < 60; }).length;
  const partsLow = db.parts.filter((p) => p.qty <= p.minStock).length;

  return { totalAssets, available, issued, underRepair, maintenance, totalValue, assetCost, inventoryValue, lowStock, outOfStock, camsOnline, camsOffline, camsFaulty, camsTotal: db.cctv.length, overdue, openRepairs, upcomingMaint, warrantyExpiring, partsLow };
}

/* asset trend by month (registrations) */
export function assetTrend(months = 8) {
  const now = new Date(); const buckets = [];
  for (let i = months - 1; i >= 0; i--) { const d = new Date(now.getFullYear(), now.getMonth() - i, 1); buckets.push({ key: d.toLocaleString('en-US', { month: 'short' }), start: d, added: 0, cost: 0 }); }
  db.assets.forEach((a) => {
    const pd = new Date(a.purchaseDate);
    const b = buckets.find((x, idx) => pd >= x.start && (idx === buckets.length - 1 || pd < buckets[idx + 1].start));
    if (b) { b.added++; b.cost += a.cost; }
  });
  return buckets;
}

/* category distribution */
export function categoryDistribution() {
  return db.categories.map((c) => ({ label: c.name, value: db.assets.filter((a) => a.category === c.name).length }));
}
export function statusDistribution() {
  const map = { Available: 0, Issued: 0, 'Under Repair': 0, Maintenance: 0, Retired: 0 };
  db.assets.forEach((a) => (map[a.status] = (map[a.status] || 0) + 1));
  const colors = { Available: '#10b981', Issued: '#6366f1', 'Under Repair': '#f59e0b', Maintenance: '#06b6d4', Retired: '#94a3b8' };
  return Object.entries(map).map(([label, value]) => ({ label, value, color: colors[label] }));
}
export function deptDistribution() {
  const map = {};
  db.assets.forEach((a) => { if (a.assignedTo) { const u = db.users.find((x) => x.name === a.assignedTo); const d = u?.dept || 'Unassigned'; map[d] = (map[d] || 0) + 1; } });
  return Object.entries(map).map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value).slice(0, 6);
}
