import { create } from 'zustand';
import { Modal } from './Modal';
import { Button } from './Button';

interface ConfirmOptions {
  title?: string;
  message?: string;
  confirmText?: string;
  danger?: boolean;
  onConfirm: () => void;
}

interface ConfirmStore {
  open: boolean;
  opts: ConfirmOptions | null;
  show: (o: ConfirmOptions) => void;
  close: () => void;
}

const useConfirmStore = create<ConfirmStore>((set) => ({
  open: false,
  opts: null,
  show: (opts) => set({ open: true, opts }),
  close: () => set({ open: false }),
}));

/** Imperative confirm dialog. */
export function confirm(opts: ConfirmOptions) {
  useConfirmStore.getState().show(opts);
}

export function ConfirmHost() {
  const { open, opts, close } = useConfirmStore();
  if (!opts) return null;
  return (
    <Modal open={open} onClose={close} title={opts.title ?? 'Are you sure?'} size="sm">
      <p className="text-soft py-1 pb-3">{opts.message}</p>
      <div className="flex justify-end gap-2.5 pt-2">
        <Button variant="ghost" onClick={close}>
          Cancel
        </Button>
        <Button
          variant={opts.danger === false ? 'primary' : 'danger'}
          onClick={() => {
            opts.onConfirm();
            close();
          }}
        >
          {opts.confirmText ?? 'Confirm'}
        </Button>
      </div>
    </Modal>
  );
}
