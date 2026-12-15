import { useEffect, useState } from 'react';
import {
  ArrowRight,
  CalendarCheck2,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Compass,
  GraduationCap,
  Sparkles,
  Wallet,
  X,
} from 'lucide-react';
import { useSkillSwap } from '../context/SkillSwapContext';
import { AppPage } from '../types/skillswap';

interface OnboardingStep {
  number: number;
  title: string;
  summary: string;
  detail: string;
  ctaLabel: string;
  targetPage: AppPage;
  sessionsTab?: 'sessions' | 'progress' | 'leaderboard';
  icon: typeof Wallet;
}

const ONBOARDING_STEPS: OnboardingStep[] = [
  {
    number: 1,
    title: 'Every member starts with 10 credits',
    summary: 'Zero money required—your ledger starts with 10 free time credits.',
    detail:
      'Your wallet balance is always derived directly from your verifiable ledger: 10 starter credits plus all bookings, refunds, and teaching earnings.',
    ctaLabel: 'Inspect Credit Wallet',
    targetPage: 'wallet',
    icon: Wallet,
  },
  {
    number: 2,
    title: 'Use credits to book learning sessions',
    summary: 'Reserve 30- or 60-minute 1-on-1 peer sessions for 1 to 5 credits.',
    detail:
      'Browse the Skill Marketplace by category, level, or personalized recommendations. Scheduling rules prevent double-booking and guarantee fair 2-hour refunds.',
    ctaLabel: 'Explore Marketplace',
    targetPage: 'marketplace',
    icon: Compass,
  },
  {
    number: 3,
    title: 'Teach skills to earn credits',
    summary: 'Publish skill offers in Mentor Desk to replenish your balance.',
    detail:
      'Add future availability slots, manage active or paused offers without affecting existing bookings, and mark started sessions completed to earn credits.',
    ctaLabel: 'Open Mentor Desk',
    targetPage: 'mentor',
    icon: GraduationCap,
  },
  {
    number: 4,
    title: 'Manage sessions and track progress',
    summary: 'Follow your calendar, ratings, learning streaks, and 9 badges.',
    detail:
      'Export .ics calendar events, submit 1–5 star ratings after completed sessions, unlock achievement badges, and view live community rankings.',
    ctaLabel: 'Open My Sessions',
    targetPage: 'sessions',
    sessionsTab: 'progress',
    icon: CalendarCheck2,
  },
];

export function GuidedOnboardingSection() {
  const {
    currentMember,
    currentBalance,
    currentPreferences,
    completeOnboarding,
    setActivePage,
    openSessionsTab,
  } = useSkillSwap();

  const [stepIndex, setStepIndex] = useState(0);

  useEffect(() => {
    setStepIndex(0);
  }, [currentMember.id]);

  if (currentPreferences.onboardingCompleted) {
    return null;
  }

  const activeStep = ONBOARDING_STEPS[stepIndex] ?? ONBOARDING_STEPS[0];
  const StepIcon = activeStep.icon;
  const isLastStep = stepIndex === ONBOARDING_STEPS.length - 1;

  const handleStepAction = () => {
    if (activeStep.sessionsTab) {
      openSessionsTab(activeStep.sessionsTab);
    } else {
      setActivePage(activeStep.targetPage);
    }
  };

  return (
    <section
      data-testid="guided-onboarding-section"
      aria-label="Guided onboarding walkthrough"
      className="rounded-3xl border border-indigo-200/90 dark:border-[#6366F1]/40 bg-white dark:bg-slate-900 p-5 sm:p-7 space-y-5 transition-colors"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
        <div className="flex items-start gap-3">
          <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-50 dark:bg-[#6366F1]/20 text-[#4F46E5] dark:text-indigo-300">
            <Sparkles className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <p className="text-xs font-semibold text-[#4F46E5] dark:text-indigo-400">
              Getting Started Guide · {currentMember.name} ({currentBalance}{' '}
              {currentBalance === 1 ? 'credit' : 'credits'})
            </p>
            <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
              Welcome to SkillSwap — 4-Step Quick Tour
            </h2>
          </div>
        </div>

        <button
          type="button"
          data-testid="onboarding-skip-btn"
          onClick={completeOnboarding}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors whitespace-nowrap shrink-0 w-fit"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Dismiss Tour</span>
        </button>
      </div>

      {/* 4 Interactive Step Pills / Selector Row */}
      <div
        role="tablist"
        aria-label="Onboarding steps"
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5"
      >
        {ONBOARDING_STEPS.map((step, idx) => {
          const isCurrent = idx === stepIndex;
          const isVisited = idx < stepIndex;
          return (
            <button
              key={step.number}
              type="button"
              role="tab"
              data-testid={`onboarding-step-tab-${step.number}`}
              aria-selected={isCurrent}
              onClick={() => setStepIndex(idx)}
              className={`rounded-2xl border p-3.5 text-left transition-colors flex items-start gap-2.5 ${
                isCurrent
                  ? 'border-[#6366F1] bg-indigo-50/70 dark:bg-[#6366F1]/15'
                  : isVisited
                    ? 'border-emerald-200/80 dark:border-emerald-500/30 bg-emerald-50/40 dark:bg-emerald-500/10'
                    : 'border-slate-200/80 dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-950/50 hover:border-slate-300 dark:hover:border-slate-700'
              }`}
            >
              <span
                className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg font-mono text-xs font-bold tabular-nums ${
                  isCurrent
                    ? 'bg-[#6366F1] text-white'
                    : isVisited
                      ? 'bg-[#10B981] text-white'
                      : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                }`}
              >
                {isVisited ? '✓' : step.number}
              </span>
              <div className="min-w-0">
                <p className="text-xs font-bold text-slate-900 dark:text-white leading-snug">
                  {step.title}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Active Step Explanation Panel */}
      <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-950/60 p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5 max-w-3xl">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[#4F46E5] dark:text-indigo-400">
            <StepIcon className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="space-y-1">
            <p className="font-mono text-[11px] font-semibold text-[#4F46E5] dark:text-indigo-400 tabular-nums">
              Step {activeStep.number} of {ONBOARDING_STEPS.length}
            </p>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              {activeStep.title}
            </h3>
            <p className="text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-200">
              {activeStep.summary}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              {activeStep.detail}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleStepAction}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-[#6366F1]/50 hover:text-[#4F46E5] dark:hover:text-indigo-300 transition-colors whitespace-nowrap shrink-0"
          >
            <span>{activeStep.ctaLabel}</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>

          {stepIndex > 0 && (
            <button
              type="button"
              onClick={() => setStepIndex((prev) => Math.max(0, prev - 1))}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
            >
              <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Back</span>
            </button>
          )}

          {!isLastStep ? (
            <button
              type="button"
              data-testid="onboarding-next-btn"
              onClick={() =>
                setStepIndex((prev) =>
                  Math.min(ONBOARDING_STEPS.length - 1, prev + 1),
                )
              }
              className="inline-flex items-center gap-1 rounded-xl bg-[#6366F1] px-4 py-2 text-xs font-semibold text-white hover:bg-[#4F46E5] transition-colors whitespace-nowrap shrink-0"
            >
              <span>Next Step</span>
              <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          ) : (
            <button
              type="button"
              data-testid="onboarding-complete-btn"
              onClick={completeOnboarding}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#10B981] px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-600 transition-colors whitespace-nowrap shrink-0"
            >
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Complete Guide</span>
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
