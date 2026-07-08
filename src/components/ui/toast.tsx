import { create } from 'zustand';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, AlertTriangle, Info, X } from 'lucide-react';
import { cn } from '@/lib/utils';

export type ToastType = 'success' | 'error' | 'warn' | 'info';
interface ToastItem {
  id: number;
  type: ToastType;
  title?: string;
  message: string;
}

interface ToastStore {
  items: ToastItem[];
  push: (t: Omit<ToastItem, 'id'>) => void;
  dismiss: (id: number) => void;
}

const useToastStore = create<ToastStore>((set) => ({
  items: [],
  push: (t) => {
    const id = Date.now() + Math.random();
    set((s) => ({ items: [...s.items, { ...t, id }] }));
    setTimeout(() => set((s) => ({ items: s.items.filter((i) => i.id !== id) })), 3600);
  },
  dismiss: (id) => set((s) => ({ items: s.items.filter((i) => i.id !== id) })),
}));

/** Imperative toast helper usable anywhere. */
export function toast(message: string, type: ToastType = 'success', title?: string) {
  useToastStore.getState().push({ message, type, title });
}

const ICONS = { success: CheckCircle2, error: AlertTriangle, warn: AlertTriangle, info: Info };
const BAR = {
  success: 'border-l-success text-success',
  error: 'border-l-danger text-danger',
  warn: 'border-l-warning text-warning',
  info: 'border-l-info text-info',
};

export function Toaster() {
  const items = useToastStore((s) => s.items);
  const dismiss = useToastStore((s) => s.dismiss);
  return (
    <div className="fixed bottom-6 right-6 z-[300] flex flex-col gap-2.5 pointer-events-none">
      <AnimatePresence>
        {items.map((t) => {
          const Icon = ICONS[t.type];
          return (
            <motion.div
              key={t.id}
              layout
              initial={{ opacity: 0, x: 40, scale: 0.9 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, x: 40, scale: 0.9 }}
              transition={{ type: 'spring', stiffness: 380, damping: 30 }}
              className={cn(
                'pointer-events-auto flex items-center gap-3 min-w-[280px] max-w-[380px] px-4 py-3',
                'bg-surface border border-border border-l-4 rounded-lg shadow-lift',
                BAR[t.type],
              )}
            >
              <Icon size={20} className="shrink-0" />
              <div className="flex-1 text-sm text-content">
                {t.title && <b className="block font-bold">{t.title}</b>}
                {t.message}
              </div>
              <button onClick={() => dismiss(t.id)} className="text-muted hover:text-content transition">
                <X size={16} />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
