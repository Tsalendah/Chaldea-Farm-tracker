'use client';

import { CheckCircle2, Info, AlertCircle, X } from 'lucide-react';
import { ToastMessage } from '@/types/fgo';
import { AnimatePresence, motion } from 'motion/react';

interface ToastContainerProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}

export function ToastContainer({ toasts, onDismiss }: ToastContainerProps) {
  return (
    <div
      className="fixed bottom-20 sm:bottom-5 right-4 z-50 flex flex-col gap-2 max-w-[calc(100vw-2rem)] sm:max-w-sm pointer-events-none"
      aria-live="polite"
    >
      <AnimatePresence initial={false}>
        {toasts.map((toast) => {
          const Icon =
            toast.type === 'success'
              ? CheckCircle2
              : toast.type === 'error'
                ? AlertCircle
                : Info;

          const tone =
            toast.type === 'success'
              ? 'border-ok/45 text-white'
              : toast.type === 'error'
                ? 'border-danger/50 text-white'
                : 'border-hairline-strong text-white';

          const iconColor =
            toast.type === 'success'
              ? 'text-ok'
              : toast.type === 'error'
                ? 'text-danger'
                : 'text-ink-secondary';

          return (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 6 }}
              transition={{ duration: 0.16 }}
              className={`pointer-events-auto flex items-start gap-2.5 rounded-[10px] border bg-surface px-3.5 py-2.5 shadow-[0_8px_24px_rgba(0,0,0,0.65)] ${tone}`}
            >
              <Icon
                className={`w-4 h-4 mt-0.5 shrink-0 ${iconColor}`}
                aria-hidden="true"
              />
              <p className="text-xs leading-relaxed flex-1">{toast.message}</p>
              <button
                type="button"
                onClick={() => onDismiss(toast.id)}
                className="text-ink-muted hover:text-white transition-colors p-1 -m-1 rounded min-w-[28px] min-h-[28px] flex items-center justify-center"
                aria-label="Dismiss notification"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
