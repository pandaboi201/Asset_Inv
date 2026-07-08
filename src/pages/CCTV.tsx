import { useState } from 'react';
import { Plus, Sheet, Eye, Pencil, Trash2, Video, CheckCircle2, AlertTriangle, Wrench, Layers, Camera as CameraIcon, MapPin } from 'lucide-react';
import { useStore } from '@/lib/store';
import type { Camera } from '@/types';
import { PageHeader } from '@/components/ui/PageHeader';
import { StatCard } from '@/components/ui/StatCard';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader, CardBody } from '@/components/ui/Card';
import { DataTable, RowAction, type Column } from '@/components/ui/DataTable';
import { StatusBadge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { FormModal } from '@/components/ui/FormModal';
import type { FieldConfig } from '@/components/ui/Field';
import { confirm } from '@/components/ui/confirm';
import { toast } from '@/components/ui/toast';
import { Gauge } from '@/components/charts/Charts';
import { date, isoDate } from '@/lib/format';
import { exportExcel } from '@/lib/export';
import { cn } from '@/lib/utils';

const BRANDS = ['Hikvision', 'Dahua', 'Axis', 'Bosch'];
const RES = ['4MP', '5MP', '8MP (4K)'];
const STATUSES = ['Online', 'Offline', 'Faulty'];

export function CCTV() {
  const db = useStore((s) => s.db);
  const insert = useStore((s) => s.insert);
  const update = useStore((s) => s.update);
  const remove = useStore((s) => s.remove);
  const logActivity = useStore((s) => s.logActivity);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Camera | null>(null);
  const [detail, setDetail] = useState<Camera | null>(null);

  const cams = db.cctv;
  const nvrs = db.nvrs;
  const online = cams.filter((c) => c.status === 'Online').length;
  const avgHealth = Math.round(cams.reduce((a, c) => a + c.health, 0) / (cams.length || 1));

  const columns: Column<Camera>[] = [
    { key: 'id', label: 'Camera', sortable: true, render: (c) => (
      <div className="flex items-center gap-3">
        <span className={cn('w-9 h-9 rounded-lg grid place-items-center shrink-0', c.status === 'Online' ? 'bg-success/15 text-success' : c.status === 'Faulty' ? 'bg-danger/15 text-danger' : 'bg-surface3 text-muted')}><CameraIcon size={18} /></span>
        <div><div className="font-semibold">{c.name}</div><div className="text-xs text-muted">{c.id}</div></div>
      </div>
    ) },
    { key: 'location', label: 'Location', sortable: true, render: (c) => <span className="chip"><MapPin size={12} />{c.location}</span> },
    { key: 'brand', label: 'Brand', render: (c) => `${c.brand} · ${c.resolution}` },
    { key: 'nvr', label: 'NVR', render: (c) => <span className="text-sm">{c.nvr}</span> },
    { key: 'health', label: 'Health', sortable: true, render: (c) => <HealthCell cam={c} /> },
    { key: 'status', label: 'Status', render: (c) => <StatusBadge status={c.status} /> },
  ];

  const fields: FieldConfig[] = [
    { name: 'name', label: 'Camera Name', required: true },
    { name: 'location', label: 'Location', required: true },
    { name: 'brand', label: 'Brand', type: 'select', options: BRANDS },
    { name: 'resolution', label: 'Resolution', type: 'select', options: RES },
    { name: 'nvr', label: 'NVR', type: 'select', options: nvrs.map((n) => n.name) },
    { name: 'status', label: 'Status', type: 'select', options: STATUSES },
    { name: 'health', label: 'Health (%)', type: 'number', min: 0 },
    { name: 'installed', label: 'Install Date', type: 'date' },
  ];

  return (
    <div className="p-6 lg:p-8 max-w-[1560px] mx-auto pb-16">
      <PageHeader
        title="CCTV Management"
        subtitle="Monitor camera health, manage NVRs, and schedule surveillance maintenance."
        actions={
          <>
            <Button variant="ghost" onClick={() => { exportExcel('cctv', cams.map((c) => ({ ID: c.id, Name: c.name, Location: c.location, Brand: c.brand, Resolution: c.resolution, NVR: c.nvr, Health: c.health, Status: c.status, Installed: date(c.installed) }))); toast('Exported to Excel', 'success'); }}><Sheet size={16} /> Export</Button>
            <Button onClick={() => { setEditing(null); setFormOpen(true); }}><Plus size={16} /> Add Camera</Button>
          </>
        }
      />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-5">
        <StatCard label="Total Cameras" value={cams.length} icon={Video} color="#6366f1" index={0} />
        <StatCard label="Online" value={online} icon={CheckCircle2} color="#10b981" index={1} />
        <StatCard label="Offline" value={cams.filter((c) => c.status === 'Offline').length} icon={AlertTriangle} color="#f59e0b" index={2} />
        <StatCard label="Faulty" value={cams.filter((c) => c.status === 'Faulty').length} icon={Wrench} color="#ef4444" index={3} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-5">
        <Card className="lg:col-span-2">
          <CardHeader title="NVR Systems" subtitle="Network video recorders" />
          <CardBody className="grid gap-3">
            {nvrs.map((n) => (
              <div key={n.id} className="flex items-center gap-3 p-3 bg-surface2 rounded-xl">
                <span className="w-9 h-9 rounded-lg bg-primary/10 text-primary grid place-items-center shrink-0"><Layers size={18} /></span>
                <div className="flex-1 min-w-0">
                  <div className="font-semibold">{n.name}</div>
                  <div className="text-xs text-muted">{n.location} · {n.used}/{n.channels} channels</div>
                  <div className="h-1.5 rounded-full bg-surface3 overflow-hidden mt-1.5"><div className="h-full rounded-full bg-gradient-to-r from-primary to-accent" style={{ width: `${(n.used / n.channels) * 100}%` }} /></div>
                </div>
                <div className="text-right"><div className="text-xs text-muted">Storage</div><div className="font-bold">{n.storage}%</div></div>
              </div>
            ))}
          </CardBody>
        </Card>
        <Card>
          <CardHeader title="Fleet Health" subtitle="Overall status" />
          <CardBody>
            <Gauge value={avgHealth} color={avgHealth > 75 ? '#10b981' : avgHealth > 50 ? '#f59e0b' : '#ef4444'} label="Fleet Health" height={190} />
            <div className="text-center text-sm text-soft">Avg. camera health score</div>
          </CardBody>
        </Card>
      </div>

      <DataTable
        data={cams}
        columns={columns}
        searchable={['id', 'name', 'location', 'brand', 'nvr']}
        filters={[{ name: 'status', label: 'Status', get: (c) => c.status, options: STATUSES }, { name: 'brand', label: 'Brand', get: (c) => c.brand }, { name: 'location', label: 'Location', get: (c) => c.location }]}
        onRowClick={(c) => setDetail(c)}
        rowActions={(c) => (
          <>
            <RowAction title="View" onClick={() => setDetail(c)}><Eye size={16} /></RowAction>
            <RowAction title="Edit" onClick={() => { setEditing(c); setFormOpen(true); }}><Pencil size={16} /></RowAction>
            <RowAction title="Delete" danger onClick={() => confirm({ title: 'Remove camera?', message: `${c.name} will be removed.`, onConfirm: () => { remove('cctv', c.id); toast('Camera removed', 'success'); } })}><Trash2 size={16} /></RowAction>
          </>
        )}
      />

      {formOpen && (
        <FormModal
          open={formOpen}
          onClose={() => setFormOpen(false)}
          title={editing ? 'Edit Camera' : 'Add Camera'}
          subtitle={editing ? editing.id : 'Register a surveillance camera'}
          fields={fields}
          initial={editing ? { ...editing, installed: editing.installed?.slice(0, 10) } : { status: 'Online', health: 100, brand: 'Hikvision', resolution: '5MP', installed: isoDate() }}
          submitText={editing ? 'Save' : 'Add Camera'}
          onSubmit={(v) => {
            const payload = { ...v, health: Number(v.health) || 0 };
            if (editing) { update('cctv', editing.id, payload); toast('Camera updated', 'success'); }
            else { insert('cctv', { ...(payload as object), lastMaint: new Date().toISOString() } as Omit<Camera, 'id'>, { prefix: 'CAM-', padLen: 3 }); logActivity('cctv', 'added', `Added camera ${v.name}`); toast('Camera added', 'success'); }
            setFormOpen(false);
          }}
        />
      )}

      {detail && (
        <Modal
          open
          onClose={() => setDetail(null)}
          title={detail.name}
          subtitle={`${detail.id} · ${detail.location}`}
          size="lg"
          footer={
            <>
              <Button variant="ghost" onClick={() => setDetail(null)}>Close</Button>
              <Button onClick={() => { update('cctv', detail.id, { lastMaint: new Date().toISOString(), health: Math.min(100, detail.health + 15), status: detail.status === 'Faulty' ? 'Online' : detail.status }); logActivity('cctv', 'maintenance', `Maintenance logged for ${detail.name}`, detail.id); toast('Maintenance logged', 'success'); setDetail(null); }}><Wrench size={16} /> Log Maintenance</Button>
            </>
          }
        >
          <div className="py-1.5 pb-3">
            <div className="rounded-xl aspect-video grid place-items-center relative overflow-hidden mb-4 bg-gradient-to-br from-[#0b0f1a] to-[#1a2036]">
              <div className="text-center text-slate-500"><CameraIcon size={40} className="mx-auto" /><div className="text-xs mt-1.5">{detail.status === 'Online' ? 'LIVE FEED' : detail.status.toUpperCase()}</div></div>
              {detail.status === 'Online' && <div className="absolute top-2.5 left-3 text-danger text-xs font-bold">● REC</div>}
              <div className="absolute bottom-2 right-3 text-slate-500 font-mono text-[10px]">{new Date().toLocaleString()}</div>
            </div>
            <div className="flex items-center gap-3 mb-4"><StatusBadge status={detail.status} /><span className="chip">Health {detail.health}%</span></div>
            <dl className="grid grid-cols-2 gap-x-6 gap-y-3.5">
              <DL k="Brand" v={detail.brand} />
              <DL k="Resolution" v={detail.resolution} />
              <DL k="NVR" v={detail.nvr} />
              <DL k="Location" v={detail.location} />
              <DL k="Installed" v={date(detail.installed)} />
              <DL k="Last Maintenance" v={date(detail.lastMaint)} />
            </dl>
          </div>
        </Modal>
      )}
    </div>
  );
}

function HealthCell({ cam }: { cam: Camera }) {
  const color = cam.health > 75 ? '#10b981' : cam.health > 40 ? '#f59e0b' : '#ef4444';
  return (
    <div className="min-w-[110px]">
      <b>{cam.health}%</b>
      <div className="h-1.5 rounded-full bg-surface3 overflow-hidden mt-0.5"><div className="h-full rounded-full" style={{ width: `${cam.health}%`, background: color }} /></div>
    </div>
  );
}

function DL({ k, v }: { k: string; v: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5">
      <dt className="text-xs uppercase tracking-wide text-muted font-semibold">{k}</dt>
      <dd className="text-[0.92rem] font-medium">{v}</dd>
    </div>
  );
}
