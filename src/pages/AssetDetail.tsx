import { useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Pencil, UserCheck, QrCode, Boxes, Hammer, CalendarClock, History as HistoryIcon, AlertTriangle } from 'lucide-react';
import { useStore } from '@/lib/store';
import type { Asset } from '@/types';
import { Card, CardHeader, CardBody } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { PageHeader } from '@/components/ui/PageHeader';
import { StatusBadge } from '@/components/ui/Badge';
import { QRCode, Barcode } from '@/components/ui/Codes';
import { FormModal } from '@/components/ui/FormModal';
import type { FieldConfig } from '@/components/ui/Field';
import { toast } from '@/components/ui/toast';
import { money, date, isoDate } from '@/lib/format';
import { WarrantyCell } from './Assets';

const LOCATIONS = ['HQ - Floor 1', 'HQ - Floor 2', 'HQ - Floor 3', 'Data Center A', 'Data Center B', 'Warehouse', 'Branch - North', 'Branch - South', 'Remote'];
const STATUSES = ['Available', 'Issued', 'Under Repair', 'Maintenance', 'Retired'];
const CONDITIONS = ['Excellent', 'Good', 'Fair', 'Poor'];

export function AssetDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const db = useStore((s) => s.db);
  const update = useStore((s) => s.update);
  const insert = useStore((s) => s.insert);
  const logActivity = useStore((s) => s.logActivity);
  const pushNotification = useStore((s) => s.pushNotification);

  const [editOpen, setEditOpen] = useState(false);
  const [issueOpen, setIssueOpen] = useState(false);

  const asset = db.assets.find((a) => a.id === id);
  if (!asset) {
    return (
      <div className="p-8 grid place-items-center min-h-[70vh]">
        <div className="text-center text-muted">
          <AlertTriangle size={48} className="mx-auto mb-4 opacity-50" />
          <h4 className="text-content text-lg font-semibold">Asset not found</h4>
          <Link to="/assets" className="inline-flex h-10 items-center px-4 rounded-lg bg-primary text-white font-semibold mt-4">Back to assets</Link>
        </div>
      </div>
    );
  }

  const relIssues = db.issues.filter((i) => i.assetId === asset.id);
  const relRepairs = db.repairs.filter((r) => r.assetId === asset.id);
  const relMaint = db.maintenance.filter((m) => m.assetId === asset.id);

  const events = [
    ...relIssues.map((i) => ({ t: i.issuedOn, title: `Issued to ${i.employee}`, desc: `${i.dept} · ${i.status}` })),
    ...relRepairs.map((r) => ({ t: r.created, title: `Repair: ${r.issue}`, desc: `${r.status} · ${r.assignee}` })),
    ...relMaint.map((m) => ({ t: m.scheduled, title: `${m.type} maintenance`, desc: `${m.status} · ${m.technician}` })),
  ].sort((a, b) => +new Date(b.t) - +new Date(a.t));

  const editFields: FieldConfig[] = [
    { name: 'name', label: 'Asset Name', required: true },
    { name: 'category', label: 'Category', type: 'select', options: db.categories.map((c) => c.name) },
    { name: 'brand', label: 'Brand' },
    { name: 'model', label: 'Model' },
    { name: 'serial', label: 'Serial Number' },
    { name: 'status', label: 'Status', type: 'select', options: STATUSES },
    { name: 'location', label: 'Location', type: 'select', options: LOCATIONS },
    { name: 'condition', label: 'Condition', type: 'select', options: CONDITIONS },
    { name: 'cost', label: 'Purchase Cost ($)', type: 'number', min: 0 },
    { name: 'warrantyExpiry', label: 'Warranty Expiry', type: 'date' },
    { name: 'notes', label: 'Notes', type: 'textarea', colSpan: true },
  ];

  const issueFields: FieldConfig[] = [
    { name: 'employee', label: 'Assign To', type: 'select', options: db.users.map((u) => u.name), required: true },
    { name: 'dueDate', label: 'Return Due Date', type: 'date', required: true },
    { name: 'condition', label: 'Condition at Issue', type: 'select', options: ['Excellent', 'Good', 'Fair'] },
    { name: 'ackSigned', label: 'Digital acknowledgement signed by recipient', type: 'checkbox', colSpan: true },
  ];

  const printLabel = () => {
    const w = window.open('', '_blank', 'width=420,height=360');
    if (!w) { toast('Allow popups to print labels', 'error'); return; }
    w.document.write(`<html><head><title>Label ${asset.id}</title></head><body style="font-family:sans-serif;text-align:center;padding:20px"><div style="border:2px solid #6366f1;border-radius:12px;padding:16px;display:inline-block"><div style="font-weight:800;color:#6366f1">AssetIQ</div><div style="font-weight:700;margin-top:8px">${asset.name}</div><div style="font-family:monospace;font-size:12px">${asset.id} · ${asset.serial}</div></div><script>setTimeout(()=>window.print(),300)<\/script></body></html>`);
    w.document.close();
  };

  return (
    <div className="p-6 lg:p-8 max-w-[1560px] mx-auto pb-16">
      <div className="flex items-center gap-3 mb-4">
        <Button variant="ghost" size="sm" onClick={() => navigate('/assets')}><ChevronLeft size={16} /> Back</Button>
        <div className="flex items-center gap-2 text-sm text-muted"><span>Assets</span><ChevronRight size={14} className="opacity-50" /><b className="text-content">{asset.id}</b></div>
      </div>

      <PageHeader
        title={asset.name}
        subtitle={`${asset.category} · ${asset.brand} ${asset.model}`}
        actions={
          <>
            <Button variant="ghost" onClick={printLabel}><QrCode size={16} /> Print Label</Button>
            <Button variant="ghost" onClick={() => setEditOpen(true)}><Pencil size={16} /> Edit</Button>
            {asset.status === 'Available' && <Button onClick={() => setIssueOpen(true)}><UserCheck size={16} /> Issue Device</Button>}
          </>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 grid gap-4 content-start">
          <Card>
            <CardHeader title="Overview" />
            <CardBody>
              <div className="flex items-center gap-3 mb-4 flex-wrap">
                <StatusBadge status={asset.status} />
                <span className="chip">{asset.location}</span>
                <span className="chip">{asset.condition} condition</span>
                {asset.assignedTo && <span className="chip">{asset.assignedTo}</span>}
              </div>
              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3.5">
                <DL k="Asset ID" v={<span className="font-mono">{asset.id}</span>} />
                <DL k="Serial Number" v={<span className="font-mono">{asset.serial}</span>} />
                <DL k="Brand / Model" v={`${asset.brand} ${asset.model}`} />
                <DL k="Category" v={asset.category} />
                <DL k="Purchase Date" v={date(asset.purchaseDate)} />
                <DL k="Warranty Expiry" v={<span className="flex items-center gap-2">{date(asset.warrantyExpiry)} <WarrantyCell asset={asset} /></span>} />
                <DL k="Purchase Cost" v={money(asset.cost)} />
                <DL k="Current Value" v={<span>{money(asset.currentValue)} <span className="text-muted text-xs">({asset.depreciation}% dep.)</span></span>} />
              </dl>
              <div className="mt-4">
                <div className="text-xs text-muted font-semibold uppercase mb-1.5">Depreciation</div>
                <div className="h-2 rounded-full bg-surface3 overflow-hidden">
                  <div className="h-full rounded-full bg-gradient-to-r from-warning to-danger transition-all duration-700" style={{ width: `${asset.depreciation}%` }} />
                </div>
              </div>
              {asset.notes && <p className="mt-4 text-soft text-sm">{asset.notes}</p>}
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Service History" />
            <CardBody>
              {events.length ? (
                <div className="relative pl-6 before:absolute before:left-[7px] before:top-1.5 before:bottom-1.5 before:w-0.5 before:bg-border">
                  {events.slice(0, 8).map((e, i) => (
                    <div key={i} className="relative pb-4 last:pb-0">
                      <span className="absolute -left-[23px] top-1 w-3 h-3 rounded-full bg-primary ring-2 ring-surface shadow-[0_0_0_3px_rgb(99_102_241/0.2)]" />
                      <b className="text-sm">{e.title}</b>
                      <p className="text-sm text-soft">{e.desc}</p>
                      <time className="text-xs text-muted">{date(e.t)}</time>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-6 text-muted"><HistoryIcon size={32} className="mx-auto mb-2 opacity-50" />No service history yet</div>
              )}
            </CardBody>
          </Card>
        </div>

        <div className="grid gap-4 content-start">
          <Card>
            <CardHeader title="Asset Label" />
            <CardBody>
              <div className="text-center">
                <div className="inline-block p-3 bg-surface2 rounded-2xl border border-border">
                  <QRCode value={`${asset.id}|${asset.serial}`} size={150} />
                </div>
                <div className="mt-3.5 flex justify-center"><Barcode value={asset.serial} width={220} height={60} /></div>
                <div className="text-xs text-muted mt-2">Scan to view asset details</div>
              </div>
            </CardBody>
          </Card>
          <Card>
            <CardHeader title="Quick Stats" />
            <CardBody className="grid gap-2.5">
              <MiniStat label="Times Issued" value={relIssues.length} icon={UserCheck} />
              <MiniStat label="Repairs" value={relRepairs.length} icon={Hammer} />
              <MiniStat label="Maintenance" value={relMaint.length} icon={CalendarClock} />
            </CardBody>
          </Card>
        </div>
      </div>

      {editOpen && (
        <FormModal
          open={editOpen}
          onClose={() => setEditOpen(false)}
          title="Edit Asset"
          subtitle={asset.id}
          fields={editFields}
          initial={{ ...asset, warrantyExpiry: asset.warrantyExpiry?.slice(0, 10) }}
          submitText="Save Changes"
          onSubmit={(v) => { update('assets', asset.id, v); logActivity('assets', 'update', `Updated ${asset.id}`, asset.id); toast('Asset updated', 'success'); setEditOpen(false); }}
        />
      )}

      {issueOpen && (
        <FormModal
          open={issueOpen}
          onClose={() => setIssueOpen(false)}
          title="Issue Device"
          subtitle={asset.name}
          size="md"
          fields={issueFields}
          initial={{ ackSigned: true, condition: 'Good', dueDate: isoDate(new Date(Date.now() + 90 * 86400000)) }}
          submitText="Issue Device"
          onSubmit={(v) => {
            const emp = db.users.find((u) => u.name === v.employee);
            update('assets', asset.id, { status: 'Issued', assignedTo: v.employee });
            insert('issues', { assetId: asset.id, asset: asset.name, employee: v.employee as string, dept: emp?.dept ?? '—', issuedOn: new Date().toISOString(), dueDate: v.dueDate as string, status: 'Issued', ackSigned: !!v.ackSigned, condition: v.condition as string, returnedOn: null }, { prefix: 'ISS-', padLen: 4 });
            logActivity('issue', 'issued', `Issued ${asset.name} to ${v.employee}`, asset.id);
            pushNotification({ type: 'info', icon: 'UserCheck', title: 'Device issued', text: `${asset.name} issued to ${v.employee}` });
            toast('Device issued successfully', 'success');
            setIssueOpen(false);
          }}
        />
      )}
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

function MiniStat({ label, value, icon: Icon }: { label: string; value: number; icon: typeof UserCheck }) {
  return (
    <div className="flex items-center gap-3 p-2.5 bg-surface2 rounded-xl">
      <span className="w-9 h-9 rounded-lg bg-primary/10 text-primary grid place-items-center"><Icon size={18} /></span>
      <div><div className="text-xl font-extrabold leading-none">{value}</div><div className="text-xs text-muted mt-0.5">{label}</div></div>
    </div>
  );
}
