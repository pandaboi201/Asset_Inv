import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Sun, Moon, RefreshCw, Trash2, ShieldCheck, Building2 } from 'lucide-react';
import { useStore } from '@/lib/store';
import { stats } from '@/lib/analytics';
import { PageHeader } from '@/components/ui/PageHeader';
import { Card, CardHeader, CardBody } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Avatar } from '@/components/ui/Avatar';
import { confirm } from '@/components/ui/confirm';
import { toast } from '@/components/ui/toast';
import { cn } from '@/lib/utils';

export function SettingsPage() {
  const navigate = useNavigate();
  const session = useStore((s) => s.session);
  const theme = useStore((s) => s.theme);
  const setTheme = useStore((s) => s.setTheme);
  const resetStore = useStore((s) => s.resetStore);
  const db = useStore((s) => s.db);
  const s = stats(db);

  const [toggles, setToggles] = useState<Record<string, boolean>>({
    compact: localStorage.getItem('assetiq.collapsed') === '1',
    anim: localStorage.getItem('assetiq.anim') !== '0',
    n_warranty: true,
    n_stock: true,
    n_maint: true,
    n_return: true,
  });

  const setToggle = (key: string, v: boolean) => {
    setToggles((t) => ({ ...t, [key]: v }));
    if (key === 'compact') localStorage.setItem('assetiq.collapsed', v ? '1' : '0');
    else if (key === 'anim') localStorage.setItem('assetiq.anim', v ? '1' : '0');
    else localStorage.setItem(`assetiq.${key}`, v ? '1' : '0');
  };

  return (
    <div className="p-6 lg:p-8 max-w-[1560px] mx-auto pb-16">
      <PageHeader title="Settings" subtitle="Manage your profile, appearance, and system preferences." />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="grid gap-4 content-start">
          <Card>
            <CardHeader title="Profile" />
            <CardBody>
              <div className="text-center py-2 pb-4">
                <div className="inline-block scale-[1.8] mb-5"><Avatar name={session?.name ?? 'Guest'} size={40} /></div>
                <div className="font-bold text-[1.1rem]">{session?.name ?? 'Guest'}</div>
                <div className="text-sm text-muted">{session?.email ?? '—'}</div>
                <div className="flex gap-2 justify-center mt-2.5">
                  <span className="chip"><ShieldCheck size={12} />{session?.role ?? 'Viewer'}</span>
                  <span className="chip"><Building2 size={12} />{session?.dept ?? 'IT'}</span>
                </div>
              </div>
            </CardBody>
          </Card>
          <Card>
            <CardHeader title="System Info" />
            <CardBody className="flex flex-col gap-2.5">
              <Info k="Version" v="AssetIQ v1.0.0" />
              <Info k="Total Assets" v={String(s.totalAssets)} />
              <Info k="Storage" v="Local Browser" />
              <Info k="Framework" v="React + Vite + Tailwind" />
            </CardBody>
          </Card>
        </div>

        <div className="grid gap-4 content-start lg:col-span-2">
          <Card>
            <CardHeader title="Appearance" />
            <CardBody>
              <div className="flex items-center justify-between mb-4">
                <div><div className="font-semibold">Theme</div><div className="text-sm text-muted">Choose light or dark mode</div></div>
                <div className="inline-flex bg-surface2 border border-border rounded-lg p-0.5 gap-0.5">
                  {(['light', 'dark'] as const).map((t) => (
                    <button key={t} onClick={() => { setTheme(t); toast('Theme updated', 'success'); }} className={cn('px-3 py-1.5 rounded-md text-sm font-semibold transition inline-flex items-center gap-1.5', theme === t ? 'bg-surface text-content shadow-soft' : 'text-soft')}>
                      {t === 'light' ? <Sun size={15} /> : <Moon size={15} />} {t === 'light' ? 'Light' : 'Dark'}
                    </button>
                  ))}
                </div>
              </div>
              <div className="border-t border-border pt-2">
                <ToggleRow title="Compact sidebar" sub="Collapse the navigation by default" on={toggles.compact} onChange={(v) => setToggle('compact', v)} />
                <ToggleRow title="Animations" sub="Enable page transitions and micro-animations" on={toggles.anim} onChange={(v) => setToggle('anim', v)} />
              </div>
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Notifications" />
            <CardBody>
              <ToggleRow title="Warranty alerts" sub="Notify before warranties expire" on={toggles.n_warranty} onChange={(v) => setToggle('n_warranty', v)} />
              <ToggleRow title="Low stock alerts" sub="Notify when inventory is low" on={toggles.n_stock} onChange={(v) => setToggle('n_stock', v)} />
              <ToggleRow title="Maintenance reminders" sub="Notify about upcoming maintenance" on={toggles.n_maint} onChange={(v) => setToggle('n_maint', v)} />
              <ToggleRow title="Device return reminders" sub="Notify about overdue devices" on={toggles.n_return} onChange={(v) => setToggle('n_return', v)} />
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Data Management" />
            <CardBody>
              <div className="flex items-center justify-between flex-wrap gap-3">
                <div><div className="font-semibold">Reset demo data</div><div className="text-sm text-muted">Restore the original sample dataset</div></div>
                <Button variant="ghost" onClick={() => confirm({ title: 'Reset demo data?', message: 'This restores the original sample dataset. Your changes will be lost.', confirmText: 'Reset', danger: false, onConfirm: () => { resetStore(); toast('Demo data restored', 'success'); navigate('/'); } })}><RefreshCw size={16} /> Reset Data</Button>
              </div>
              <div className="border-t border-border my-4" />
              <div className="flex items-center justify-between flex-wrap gap-3">
                <div><div className="font-semibold text-danger">Clear all data</div><div className="text-sm text-muted">Permanently delete everything and log out</div></div>
                <Button variant="danger" onClick={() => confirm({ title: 'Clear all data?', message: 'This permanently deletes all data and logs you out. This cannot be undone.', confirmText: 'Clear everything', onConfirm: () => { localStorage.clear(); location.reload(); } })}><Trash2 size={16} /> Clear All</Button>
              </div>
            </CardBody>
          </Card>
        </div>
      </div>
    </div>
  );
}

function Info({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-sm text-muted">{k}</span>
      <span className="font-semibold text-sm">{v}</span>
    </div>
  );
}

function ToggleRow({ title, sub, on, onChange }: { title: string; sub: string; on: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="flex items-center justify-between py-2">
      <div><div className="font-semibold">{title}</div><div className="text-sm text-muted">{sub}</div></div>
      <button onClick={() => onChange(!on)} className={cn('w-11 h-[25px] rounded-full relative transition-colors shrink-0', on ? 'bg-primary' : 'bg-borderStrong')} role="switch" aria-checked={on}>
        <span className={cn('absolute top-[3px] w-[19px] h-[19px] rounded-full bg-white shadow-soft transition-transform', on ? 'translate-x-[22px]' : 'translate-x-[3px]')} />
      </button>
    </div>
  );
}
