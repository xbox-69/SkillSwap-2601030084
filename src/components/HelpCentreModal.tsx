import { useCallback, useRef } from 'react';
import { HelpCircle, X } from 'lucide-react';
import { useSkillSwap } from '../context/SkillSwapContext';
import { useAccessibleModal } from '../utils/useAccessibleModal';
import { HelpCentreSection } from './HelpCentreSection';

export function HelpCentreModal() {
  const { helpModalOpen, setHelpModalOpen } = useSkillSwap();
  const dialogRef = useRef<HTMLDivElement>(null);
  const handleClose = useCallback(() => setHelpModalOpen(false), [setHelpModalOpen]);
  useAccessibleModal(helpModalOpen, handleClose, dialogRef);

  if (!helpModalOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="help-centre-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="animate-modal-enter w-full max-w-5xl max-h-[92vh] overflow-y-auto rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl focus:outline-none"
      >
        <div className="sticky top-0 z-10 flex items-center justify-between gap-4 border-b border-slate-200/80 dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-950/90 px-6 py-4 backdrop-blur-sm">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-indigo-50 dark:bg-[#6366F1]/20 text-[#4F46E5] dark:text-indigo-300">
              <HelpCircle className="h-4 w-4" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h2
                id="help-centre-modal-title"
                className="text-base sm:text-lg font-bold text-slate-900 dark:text-white truncate"
              >
                SkillSwap Help Centre &amp; Assistant
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                Searchable FAQs &amp; rule-based guidance (no generative AI)
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClose}
            aria-label="Close Help Centre modal"
            className="rounded-lg p-1.5 text-slate-500 dark:text-slate-400 hover:bg-slate-200/70 dark:hover:bg-slate-800 hover:text-slate-700 dark:hover:text-slate-200 transition-colors"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="p-6">
          <HelpCentreSection inModal onNavigate={handleClose} />
        </div>
      </div>
    </div>
  );
}
