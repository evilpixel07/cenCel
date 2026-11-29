import { AnimatePresence, motion } from 'framer-motion';
import { create } from 'zustand';
import { motionSpec } from '@/design/motion';

export type ToastTone = 'brand' | 'success' | 'warn' | 'danger' | 'you';

export interface ToastItem {
  id: string;
  title: string;
  body?: string;
  tone: ToastTone;
}

interface ToastStore {
  toasts: ToastItem[];
  push: (toast: Omit<ToastItem, 'id'>) => void;
  dismiss: (id: string) => void;
}

export const useToastStore = create<ToastStore>((set) => ({
  toasts: [],
  push: (toast) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    set((state) => ({
      toasts: [...state.toasts.slice(-1), { ...toast, id }],
    }));
    window.setTimeout(() => {
      set((state) => ({
        toasts: state.toasts.filter((t) => t.id !== id),
      }));
    }, 4000);
  },
  dismiss: (id) =>
    set((state) => ({
      toasts: state.toasts.filter((t) => t.id !== id),
    })),
}));

export function ToastStack() {
  const toasts = useToastStore((s) => s.toasts);
  const dismiss = useToastStore((s) => s.dismiss);

  return (
    <div className="toast-stack" aria-live="polite">
      <AnimatePresence>
        {toasts.map((t) => (
          <motion.div
            key={t.id}
            className="toast-card"
            data-tone={t.tone}
            initial={motionSpec.toastIn.initial}
            animate={motionSpec.toastIn.animate}
            exit={motionSpec.toastIn.exit}
            transition={motionSpec.toastIn.transition}
            onClick={() => dismiss(t.id)}
          >
            <span className="t-body-strong" style={{ fontSize: '15px', lineHeight: '20px' }}>
              {t.title}
            </span>
            {t.body && (
              <span className="t-caption" style={{ color: 'var(--ink-soft)' }}>
                {t.body}
              </span>
            )}
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
