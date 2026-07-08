import { useState } from 'react';
import { Plus, Sheet, Pencil, Trash2, Users as UsersIcon, CheckCircle2, ShieldCheck, KeyRound, Check } from 'lucide-react';
import { useStore } from '@/lib/store';
import type { User, Role } from '@/types';
import { PageHeader } from '@/components/ui/PageHeader';
import { StatCard } from '@/components/ui/StatCard';
import { Button } from '@/components/ui/Button';
import { Card, CardBody } from '@/components/ui/Card';
import { DataTable, RowAction, type Column } from '@/components/ui/DataTable';
import { StatusBadge, Badge } from '@/components/ui/Badge';
import { Avatar } from '@/components/ui/Avatar';
import { FormModal } from '@/components/ui/FormModal';
import type { FieldConfig } from '@/components/ui/Field';
import { confirm } from '@/components/ui/confirm';
import { toast } from '@/components/ui/toast';
import { Tabs } from './Inventory';
import { timeAgo, isoDate } from '@/lib/format';
import { exportExcel } from '@/lib/export';

const ROLES: Role[] = ['Admin', 'IT Manager', 'Technician', 'Inventory Officer', 'Department User', 'Viewer'];
const DEPTS = ['Engineering', 'Finance', 'Human Resources', 'Sales', 'Marketing', 'Operations', 'IT', 'Legal', 'Support', 'Design'];
const ROLE_COLORS: Record<Role, string> = { Admin: '#ef4444', 'IT Manager': '#6366f1', Technician: '#f59e0b', 'Inventory Officer': '#06b6d4', 'Department User': '#10b981', Viewer: '#94a3b8' };
const PERMS: Record<Role, string[]> = {
  Admin: ['Full system access', 'Manage users & roles', 'All modules read/write', 'System settings', 'Audit logs'],
  'IT Manager': ['Assets read/write', 'Approve repairs', 'Reports', 'Maintenance scheduling', 'CCTV management'],
  Technician: ['Repairs read/write', 'Maintenance execution', 'Parts usage', 'Asset status updates'],
  'Inventory Officer': ['Inventory read/write', 'Stock transactions', 'Supplier management', 'Parts management'],
  'Department User': ['View assigned devices', 'Request devices', 'Report issues'],
  Viewer: ['Read-only dashboards', 'View reports'],
};

export function UsersPage() {
  const db = useStore((s) => s.db);
  const insert = useStore((s) => s.insert);
  const update = useStore((s) => s.update);
  const remove = useStore((s) => s.remove);
  const logActivity = useStore((s) => s.logActivity);

  const [tab, setTab] = useState<'users' | 'roles'>('users');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<User | null>(null);
  const users = db.users;

  const columns: Column<User>[] = [
    { key: 'name', label: 'User', sortable: true, render: (u) => (<div className="flex items-center gap-2.5"><Avatar name={u.name} size={34} /><div><div className="font-semibold">{u.name}</div><div className="text-xs text-muted">{u.email}</div></div></div>) },
    { key: 'role', label: 'Role', sortable: true, render: (u) => (<span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full" style={{ color: ROLE_COLORS[u.role], background: `${ROLE_COLORS[u.role]}22` }}><ShieldCheck size={12} /> {u.role}</span>) },
    { key: 'dept', label: 'Department', sortable: true, render: (u) => <span className="chip">{u.dept}</span> },
    { key: 'lastActive', label: 'Last Active', sortable: true, sortValue: (u) => +new Date(u.lastActive ?? 0), render: (u) => <span className="text-sm text-soft">{u.lastActive ? timeAgo(u.lastActive) : '—'}</span> },
    { key: 'status', label: 'Status', render: (u) => <StatusBadge status={u.status} /> },
  ];

  const fields: FieldConfig[] = [
    { name: 'name', label: 'Full Name', required: true },
    { name: 'email', label: 'Email', type: 'email', required: true },
    { name: 'role', label: 'Role', type: 'select', options: ROLES },
    { name: 'dept', label: 'Department', type: 'select', options: DEPTS },
    { name: 'phone', label: 'Phone' },
    { name: 'status', label: 'Status', type: 'select', options: ['Active', 'Inactive'] },
  ];

  return (
    <div className="p-6 lg:p-8 max-w-[1560px] mx-auto pb-16">
      <PageHeader
        title="Users & Roles"
        subtitle="Manage team members and role-based access control."
        actions={
          <>
            <Button variant="ghost" onClick={() => { exportExcel('users', users.map((u) => ({ ID: u.id, Name: u.name, Email: u.email, Role: u.role, Department: u.dept, Status: u.status, Joined: u.joined ?? '' }))); toast('Exported to Excel', 'success'); }}><Sheet size={16} /> Export</Button>
            <Button onClick={() => { setEditing(null); setFormOpen(true); }}><Plus size={16} /> Add User</Button>
          </>
        }
      />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-5">
        <StatCard label="Total Users" value={users.length} icon={UsersIcon} color="#6366f1" index={0} />
        <StatCard label="Active" value={users.filter((u) => u.status === 'Active').length} icon={CheckCircle2} color="#10b981" index={1} />
        <StatCard label="Admins" value={users.filter((u) => u.role === 'Admin').length} icon={ShieldCheck} color="#ef4444" index={2} />
        <StatCard label="Roles" value={ROLES.length} icon={KeyRound} color="#a855f7" index={3} />
      </div>

      <Tabs tab={tab} onChange={(t) => setTab(t as 'users' | 'roles')} tabs={[['users', 'Team Members'], ['roles', 'Roles & Permissions']]} />

      {tab === 'users' ? (
        <DataTable
          data={users}
          columns={columns}
          searchable={['name', 'email', 'role', 'dept', 'id']}
          filters={[{ name: 'role', label: 'Role', get: (u) => u.role, options: ROLES }, { name: 'dept', label: 'Department', get: (u) => u.dept }, { name: 'status', label: 'Status', get: (u) => u.status, options: ['Active', 'Inactive'] }]}
          rowActions={(u) => (
            <>
              <RowAction title="Edit" onClick={() => { setEditing(u); setFormOpen(true); }}><Pencil size={16} /></RowAction>
              <RowAction title="Delete" danger onClick={() => confirm({ title: 'Delete user?', message: `${u.name} will be removed.`, onConfirm: () => { remove('users', u.id); toast('User removed', 'success'); } })}><Trash2 size={16} /></RowAction>
            </>
          )}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {ROLES.map((r) => (
            <Card key={r}>
              <CardBody>
                <div className="flex items-center gap-3 mb-3.5">
                  <div className="w-11 h-11 rounded-xl grid place-items-center text-white" style={{ background: ROLE_COLORS[r], boxShadow: `0 6px 16px -4px ${ROLE_COLORS[r]}` }}><ShieldCheck size={22} /></div>
                  <div><div className="font-bold">{r}</div><div className="text-xs text-muted">{users.filter((u) => u.role === r).length} users</div></div>
                </div>
                <div className="text-xs text-muted font-semibold uppercase mb-2">Permissions</div>
                <div className="flex flex-col gap-2">
                  {PERMS[r].map((p) => (<div key={p} className="flex items-center gap-2 text-sm"><Check size={14} className="text-success" />{p}</div>))}
                </div>
              </CardBody>
            </Card>
          ))}
        </div>
      )}

      {formOpen && (
        <FormModal
          open={formOpen}
          onClose={() => setFormOpen(false)}
          title={editing ? 'Edit User' : 'Add User'}
          subtitle={editing ? editing.id : 'Invite a new team member'}
          fields={fields}
          initial={editing ?? { role: 'Department User', dept: 'IT', status: 'Active' }}
          submitText={editing ? 'Save' : 'Add User'}
          onSubmit={(v) => {
            if (editing) { update('users', editing.id, v); toast('User updated', 'success'); }
            else { insert('users', { ...(v as object), lastActive: new Date().toISOString(), joined: isoDate() } as Omit<User, 'id'>, { prefix: 'U', padLen: 4 }); logActivity('users', 'added', `Added user ${v.name}`); toast('User added', 'success'); }
            setFormOpen(false);
          }}
        />
      )}
    </div>
  );
}
