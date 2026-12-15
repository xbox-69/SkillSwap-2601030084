import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { ToastMessage } from '../context/SkillSwapContext';

interface ToastContainerProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}

export function ToastContainer({ toasts, onDismiss }: ToastContainerProps) {
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      aria-label="Notifications"
      className="fixed bottom-20 md:bottom-6 right-4 z-50 flex flex-col gap-2.5 w-[calc(100vw-2rem)] max-w-sm pointer-events-none"
    >
      {toasts.map((toast) => {
        const isError = toast.type === 'error';
        const isInfo = toast.type === 'info';

        return (
          <div
            key={toast.id}
            role="status"
            className={`animate-toast-enter pointer-events-auto flex items-start gap-3 rounded-2xl border p-3.5 shadow-lg bg-white/95 dark:bg-slate-900/95 backdrop-blur-md transition-all duration-150 ${
              isError
                ? 'border-red-200 dark:border-red-900/60 shadow-red-950/5 dark:shadow-black/30'
                : isInfo
                  ? 'border-indigo-200 dark:border-indigo-900/60 shadow-indigo-950/5 dark:shadow-black/30'
                  : 'border-emerald-200 dark:border-emerald-900/60 shadow-emerald-950/5 dark:shadow-black/30'
            }`}
          >
            <div
              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${
                isError
                  ? 'bg-red-50 text-red-600 dark:bg-red-500/15 dark:text-red-400'
                  : isInfo
                    ? 'bg-indigo-50 text-[#4F46E5] dark:bg-[#6366F1]/15 dark:text-indigo-400'
                    : 'bg-emerald-50 text-[#10B981] dark:bg-[#10B981]/15 dark:text-emerald-400'
              }`}
            >
              {isError ? (
                <AlertCircle className="h-4 w-4" aria-hidden="true" />
              ) : isInfo ? (
                <Info className="h-4 w-4" aria-hidden="true" />
              ) : (
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              )}
            </div>
            <div className="min-w-0 flex-1 pt-0.5">
              <p className="text-sm font-semibold text-slate-900 dark:text-white">
                {toast.title}
              </p>
              {toast.description && (
                <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  {toast.description}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              aria-label={`Dismiss ${toast.title}`}
              className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-700 dark:hover:text-slate-200 transition-colors shrink-0"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
