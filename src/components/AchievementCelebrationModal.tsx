import { useRef } from 'react';
import { Award, CheckCircle2, X } from 'lucide-react';
import { useSkillSwap } from '../context/SkillSwapContext';
import { formatDateTime } from '../utils/skillSwapEngine';
import { useAccessibleModal } from '../utils/useAccessibleModal';
import { AchievementBadgeEmblem } from './AchievementBadgeEmblem';

export function AchievementCelebrationModal() {
  const {
    celebratingAchievements,
    dismissCelebration,
    currentMember,
    openSessionsTab,
  } = useSkillSwap();

  const dialogRef = useRef<HTMLDivElement>(null);
  useAccessibleModal(
    celebratingAchievements.length > 0,
    dismissCelebration,
    dialogRef,
  );

  if (celebratingAchievements.length === 0) return null;

  return (
    <div
      data-testid="achievement-celebration-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="achievement-celebration-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) dismissCelebration();
      }}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="animate-modal-enter relative w-full max-w-md overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl focus:outline-none"
      >
        {/* Subtle Confetti Sparkle Accent Header */}
        <div className="relative overflow-hidden border-b border-slate-200/80 dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-950/80 px-6 py-5">
          {/* Geometric celebration particles (compositor-only transform + opacity) */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 overflow-hidden"
          >
            <svg
              viewBox="0 0 360 100"
              className="h-full w-full animate-confetti-sparkle"
            >
              <circle cx="42" cy="36" r="4" fill="#6366F1" fillOpacity="0.65" />
              <rect
                x="88"
                y="22"
                width="7"
                height="7"
                rx="1.5"
                transform="rotate(24 91 25)"
                fill="#10B981"
                fillOpacity="0.7"
              />
              <circle cx="272" cy="28" r="3.5" fill="#F59E0B" fillOpacity="0.75" />
              <rect
                x="310"
                y="48"
                width="6"
                height="6"
                rx="1.5"
                transform="rotate(-18 313 51)"
                fill="#8B5CF6"
                fillOpacity="0.65"
              />
              <polygon
                points="146,18 150,26 142,26"
                fill="#10B981"
                fillOpacity="0.6"
              />
              <polygon
                points="232,68 236,76 228,76"
                fill="#6366F1"
                fillOpacity="0.6"
              />
            </svg>
          </div>

          <div className="relative flex items-start justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#6366F1]/10 text-[#4F46E5] dark:bg-[#6366F1]/20 dark:text-indigo-300">
                <Award className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <p className="text-xs font-semibold text-[#047857] dark:text-emerald-400">
                  Milestone Unlocked · {currentMember.name}
                </p>
                <h2
                  id="achievement-celebration-title"
                  className="text-lg font-bold text-slate-900 dark:text-white"
                >
                  {celebratingAchievements.length === 1
                    ? 'New Achievement Earned'
                    : `${celebratingAchievements.length} Achievements Earned`}
                </h2>
              </div>
            </div>

            <button
              type="button"
              onClick={dismissCelebration}
              aria-label="Close achievement celebration"
              className="rounded-lg p-1.5 text-slate-500 dark:text-slate-400 hover:bg-slate-200/70 dark:hover:bg-slate-800 hover:text-slate-700 dark:hover:text-slate-200 transition-colors"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="p-6 space-y-4">
          <div className="space-y-3">
            {celebratingAchievements.map((ach) => (
              <div
                key={ach.id}
                className="animate-badge-celebrate flex items-center gap-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-950/60 p-4"
              >
                <AchievementBadgeEmblem id={ach.id} unlocked={true} size="lg" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-[#047857] dark:text-emerald-400">
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{ach.category} Badge</span>
                  </div>
                  <h3 className="mt-0.5 text-base font-bold text-slate-900 dark:text-white">
                    {ach.title}
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
                    {ach.description}
                  </p>
                  {ach.unlockedAt && (
                    <p className="mt-1.5 font-mono text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                      Unlocked {formatDateTime(ach.unlockedAt)}
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>

          <p className="text-[11px] text-slate-500 dark:text-slate-400 text-center">
            Achievements recognize learning &amp; mentoring milestones and do not modify your time-credit ledger.
          </p>

          <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={() => {
                dismissCelebration();
                openSessionsTab('progress');
              }}
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
            >
              View All Badges
            </button>
            <button
              type="button"
              onClick={dismissCelebration}
              className="rounded-xl bg-[#4F46E5] px-4 py-2 text-xs font-semibold text-white hover:bg-[#4338CA] transition-colors"
            >
              Continue
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
