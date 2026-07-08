import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type {
  Database, Collection, SessionUser, Activity, AppNotification,
} from '@/types';
import { generateSeed } from './seed';

type Theme = 'light' | 'dark';

interface AnyRecord {
  id: string;
  [k: string]: unknown;
}

interface StoreState {
  db: Database;
  session: SessionUser | null;
  theme: Theme;

  setTheme: (t: Theme) => void;
  toggleTheme: () => void;
  login: (u: SessionUser) => void;
  logout: () => void;

  // Loosely typed on purpose: call sites pass typed payloads and cast the result.
  insert: (coll: Collection, item: Record<string, any>, opts?: { prefix?: string; padLen?: number }) => any;
  update: (coll: Collection, id: string, patch: Record<string, any>) => void;
  remove: (coll: Collection, id: string) => void;

  logActivity: (module: string, action: string, text: string, entity?: string) => void;
  pushNotification: (n: Partial<AppNotification> & Pick<AppNotification, 'type' | 'title' | 'text'>) => void;
  markAllRead: () => void;
  dismissNotification: (id: string) => void;
  clearNotifications: () => void;

  resetStore: () => void;
}

function nextId(list: AnyRecord[], prefix: string, padLen = 4): string {
  const nums = list.map((x) => parseInt(String(x.id).replace(/\D/g, ''), 10) || 0);
  const n = (nums.length ? Math.max(...nums) : 0) + 1;
  return prefix + String(n).padStart(padLen, '0');
}

export const useStore = create<StoreState>()(
  persist(
    (set, get) => ({
      db: generateSeed(),
      session: null,
      theme: 'dark',

      setTheme: (t) => {
        document.documentElement.setAttribute('data-theme', t);
        set({ theme: t });
      },
      toggleTheme: () => {
        const t = get().theme === 'dark' ? 'light' : 'dark';
        document.documentElement.setAttribute('data-theme', t);
        set({ theme: t });
      },
      login: (u) => set({ session: u }),
      logout: () => set({ session: null }),

      insert: (coll, item, opts) => {
        const list = get().db[coll] as unknown as AnyRecord[];
        const withId = { ...item } as AnyRecord;
        if (!withId.id && opts?.prefix) withId.id = nextId(list, opts.prefix, opts.padLen);
        set((s) => ({ db: { ...s.db, [coll]: [withId, ...(s.db[coll] as unknown as AnyRecord[])] } }));
        return withId;
      },
      update: (coll, id, patch) => {
        set((s) => ({
          db: {
            ...s.db,
            [coll]: (s.db[coll] as unknown as AnyRecord[]).map((x) => (x.id === id ? { ...x, ...patch } : x)),
          },
        }));
      },
      remove: (coll, id) => {
        set((s) => ({ db: { ...s.db, [coll]: (s.db[coll] as unknown as AnyRecord[]).filter((x) => x.id !== id) } }));
      },

      logActivity: (module, action, text, entity = '') => {
        const user = get().session?.name ?? 'System';
        const now = new Date().toISOString();
        const act: Activity = { id: 'ACT-' + Date.now(), module, action, text, user, time: now, entity };
        set((s) => ({
          db: {
            ...s.db,
            activities: [act, ...s.db.activities].slice(0, 60),
            audit: [{ id: 'LOG-' + Date.now(), action: action.toUpperCase(), module, user, time: now, detail: text, ip: '10.0.0.12' }, ...s.db.audit].slice(0, 200),
          },
        }));
      },
      pushNotification: (n) => {
        const notif: AppNotification = {
          id: 'N' + Date.now(),
          icon: n.icon ?? 'Bell',
          read: false,
          time: new Date().toISOString(),
          type: n.type,
          title: n.title,
          text: n.text,
        };
        set((s) => ({ db: { ...s.db, notifications: [notif, ...s.db.notifications] } }));
      },
      markAllRead: () => set((s) => ({ db: { ...s.db, notifications: s.db.notifications.map((n) => ({ ...n, read: true })) } })),
      dismissNotification: (id) => set((s) => ({ db: { ...s.db, notifications: s.db.notifications.filter((n) => n.id !== id) } })),
      clearNotifications: () => set((s) => ({ db: { ...s.db, notifications: [] } })),

      resetStore: () => set({ db: generateSeed() }),
    }),
    {
      name: 'assetiq.store.v1',
      partialize: (s) => ({ db: s.db, session: s.session, theme: s.theme }),
      onRehydrateStorage: () => (state) => {
        if (state?.theme) document.documentElement.setAttribute('data-theme', state.theme);
      },
    },
  ),
);

/* Convenience selectors */
export const useSession = () => useStore((s) => s.session);
export const useUnreadCount = () => useStore((s) => s.db.notifications.filter((n) => !n.read).length);
