import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Layers, KeyRound, Boxes, Gauge, ShieldCheck, Video, Loader2 } from 'lucide-react';
import { useStore } from '@/lib/store';
import type { Role } from '@/types';
import { cn } from '@/lib/utils';

const ROLES: Role[] = ['Admin', 'IT Manager', 'Technician', 'Inventory Officer', 'Department User', 'Viewer'];
const FEATURES: [typeof Boxes, string][] = [
  [Boxes, 'Full asset lifecycle tracking'],
  [Gauge, 'Live dashboards & analytics'],
  [ShieldCheck, 'Warranty & compliance alerts'],
  [Video, 'CCTV & maintenance management'],
];

export function Login() {
  const navigate = useNavigate();
  const login = useStore((s) => s.login);
  const logActivity = useStore((s) => s.logActivity);
  const users = useStore((s) => s.db.users);
  const [email, setEmail] = useState('alex.morgan@acme.io');
  const [password, setPassword] = useState('demo1234');
  const [role, setRole] = useState<Role>('Admin');
  const [loading, setLoading] = useState(false);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const existing = users.find((u) => u.email.toLowerCase() === email.toLowerCase());
    const user = existing
      ? { id: existing.id, name: existing.name, email: existing.email, role, dept: existing.dept }
      : {
          id: 'U0001',
          name: role === 'Admin' ? 'Alex Morgan' : email.split('@')[0].replace(/\./g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
          email,
          role,
          dept: 'IT',
        };
    setTimeout(() => {
      login(user);
      logActivity('auth', 'login', `${user.name} signed in as ${role}`);
      navigate('/');
    }, 550);
  };

  return (
    <div className="fixed inset-0 grid md:grid-cols-[1.1fr_1fr] bg-bg">
      {/* Hero */}
      <div className="relative overflow-hidden hidden md:flex flex-col justify-between p-14 text-white bg-gradient-to-br from-primary-700 via-primary to-accent">
        <div className="absolute inset-0 bg-[radial-gradient(600px_400px_at_80%_20%,rgba(255,255,255,.18),transparent_60%),radial-gradient(500px_500px_at_10%_90%,rgba(255,255,255,.12),transparent_55%)]" />
        <div className="relative z-10">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-white/15 grid place-items-center">
              <Layers size={24} />
            </div>
            <div className="font-extrabold text-xl">AssetIQ</div>
          </div>
          <motion.h1 initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="text-[2.6rem] font-extrabold tracking-tight leading-[1.1] mt-6 mb-3.5 max-w-[460px]">
            Enterprise IT Asset &amp; Inventory Management
          </motion.h1>
          <p className="text-[1.02rem] opacity-90 max-w-[420px]">
            Track every device, part, and camera across your organization with real-time analytics, automated alerts, and complete audit trails.
          </p>
        </div>
        <div className="relative z-10 grid gap-3.5">
          {FEATURES.map(([Icon, text], i) => (
            <motion.div key={text} initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.2 + i * 0.08 }} className="flex items-center gap-3 text-[0.95rem]">
              <div className="w-10 h-10 rounded-xl bg-white/15 grid place-items-center">
                <Icon size={20} />
              </div>
              {text}
            </motion.div>
          ))}
        </div>
        <div className="relative z-10 text-sm opacity-75">© {new Date().getFullYear()} AssetIQ · Trusted by IT teams worldwide</div>
      </div>

      {/* Form */}
      <div className="grid place-items-center p-10">
        <motion.form initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} onSubmit={submit} className="w-full max-w-[380px]">
          <h2 className="text-[1.7rem] font-extrabold tracking-tight">Welcome back</h2>
          <p className="text-soft mt-1.5 mb-6">Sign in to your workspace to continue</p>

          <div className="flex flex-col gap-1.5 mb-3.5">
            <label className="text-sm font-semibold text-soft">Email address</label>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required className="input-base h-[42px]" />
          </div>
          <div className="flex flex-col gap-1.5 mb-3.5">
            <label className="text-sm font-semibold text-soft">Password</label>
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required className="input-base h-[42px]" />
          </div>

          <label className="block text-sm font-semibold text-soft mb-2">Sign in as role</label>
          <div className="grid grid-cols-2 gap-2 mb-4">
            {ROLES.map((r) => (
              <button
                type="button"
                key={r}
                onClick={() => setRole(r)}
                className={cn(
                  'p-2.5 rounded-lg text-sm font-semibold text-center border transition',
                  role === r ? 'border-primary bg-primary/10 text-primary' : 'border-border hover:border-borderStrong',
                )}
              >
                {r}
              </button>
            ))}
          </div>

          <button type="submit" disabled={loading} className="w-full h-[46px] rounded-lg font-semibold text-white bg-gradient-to-br from-primary to-primary-600 shadow-[0_6px_16px_-4px_rgb(99_102_241/0.5)] transition active:scale-[.98] disabled:opacity-70 flex items-center justify-center gap-2">
            {loading ? <Loader2 size={18} className="animate-spin" /> : <KeyRound size={18} />}
            {loading ? 'Signing in…' : 'Sign in securely'}
          </button>
          <p className="text-xs text-muted text-center mt-4">Demo mode — any credentials work. Data is stored locally in your browser.</p>
        </motion.form>
      </div>
    </div>
  );
}
