import { useMemo, useState } from 'react';
import {
  Award,
  BookOpen,
  Calendar,
  CheckCircle2,
  Coins,
  Flame,
  GraduationCap,
} from 'lucide-react';
import { useSkillSwap } from '../context/SkillSwapContext';
import { Booking } from '../types/skillswap';
import { formatDateTime } from '../utils/skillSwapEngine';
import { AchievementsSection } from './AchievementsSection';
import { CategoryIcon } from './CategoryIcon';

type HistoryMode = 'learning' | 'teaching';

export function MemberProgressDashboard() {
  const { memberProgress, setActivePage } = useSkillSwap();
  const [historyMode, setHistoryMode] = useState<HistoryMode>('learning');

  const activeHistory: Booking[] = useMemo(
    () =>
      historyMode === 'learning'
        ? memberProgress.learningHistory
        : memberProgress.teachingHistory,
    [historyMode, memberProgress.learningHistory, memberProgress.teachingHistory],
  );

  const streakDaysToMilestone = Math.max(
    0,
    7 - memberProgress.streak.longestStreakDays,
  );

  return (
    <div data-testid="member-progress-dashboard" className="space-y-6">
      {/* 4 Summary KPIs */}
      <section
        aria-label="Member progress summary"
        className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4"
      >
        <div
          data-testid="progress-kpi-streak"
          className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5"
        >
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Learning Streak</span>
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-orange-50 dark:bg-orange-500/15 text-orange-600 dark:text-orange-400">
              <Flame className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          <p className="mt-2.5 text-2xl font-bold font-mono text-slate-900 dark:text-white tabular-nums">
            {memberProgress.streak.currentStreakDays}{' '}
            <span className="text-sm font-sans font-semibold text-slate-500 dark:text-slate-400">
              {memberProgress.streak.currentStreakDays === 1 ? 'day' : 'days'}
            </span>
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            Longest: {memberProgress.streak.longestStreakDays}{' '}
            {memberProgress.streak.longestStreakDays === 1 ? 'day' : 'days'} ·{' '}
            {memberProgress.streak.activeLearningDaysCount} active
          </p>
        </div>

        <div
          data-testid="progress-kpi-learning"
          className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5"
        >
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Completed Learning</span>
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 dark:bg-[#6366F1]/15 text-[#6366F1] dark:text-indigo-400">
              <BookOpen className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          <p className="mt-2.5 text-2xl font-bold font-mono text-slate-900 dark:text-white tabular-nums">
            {memberProgress.completedLearningCount}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {memberProgress.learningHours} hrs ·{' '}
            {memberProgress.uniqueLearningCategories}{' '}
            {memberProgress.uniqueLearningCategories === 1
              ? 'category'
              : 'categories'}
          </p>
        </div>

        <div
          data-testid="progress-kpi-teaching"
          className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5"
        >
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Completed Teaching</span>
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 dark:bg-emerald-500/15 text-[#10B981] dark:text-emerald-400">
              <GraduationCap className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          <p className="mt-2.5 text-2xl font-bold font-mono text-slate-900 dark:text-white tabular-nums">
            {memberProgress.completedTeachingCount}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {memberProgress.teachingHours} hrs · +
            {memberProgress.teachingCreditsEarned} credits earned
          </p>
        </div>

        <div
          data-testid="progress-kpi-badges"
          className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5"
        >
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Achievements</span>
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-violet-50 dark:bg-[#8B5CF6]/15 text-[#8B5CF6] dark:text-violet-400">
              <Award className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          <p className="mt-2.5 text-2xl font-bold font-mono text-[#4F46E5] dark:text-indigo-400 tabular-nums">
            {memberProgress.unlockedCount} / {memberProgress.totalAchievements}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {memberProgress.uniqueSkillsCompleted}{' '}
            {memberProgress.uniqueSkillsCompleted === 1
              ? 'unique skill'
              : 'unique skills'}{' '}
            completed
          </p>
        </div>
      </section>

      {/* Learning Streaks Panel (14-Day Activity Tracker) */}
      <section
        data-testid="learning-streak-panel"
        aria-label="14-day learning streak tracker"
        className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-4"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Flame
                className="h-4 w-4 text-orange-500 dark:text-orange-400 shrink-0"
                aria-hidden="true"
              />
              <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
                14-Day Learning Streak
              </h2>
            </div>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Complete at least one learning session per calendar day for 7 consecutive days to unlock the{' '}
              <strong className="font-semibold text-slate-700 dark:text-slate-200">
                Learning Streak
              </strong>{' '}
              badge.
            </p>
          </div>

          <div className="flex items-center gap-4 text-xs shrink-0">
            <span className="font-mono font-semibold text-slate-700 dark:text-slate-300 tabular-nums">
              {streakDaysToMilestone === 0 ? (
                <span className="inline-flex items-center gap-1 text-[#10B981] dark:text-emerald-400">
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  7-day goal achieved
                </span>
              ) : (
                `${memberProgress.streak.longestStreakDays} / 7 consecutive days`
              )}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-7 sm:grid-cols-14 gap-2">
          {memberProgress.streak.recent14Days.map((day) => {
            const active = day.count > 0;
            return (
              <div
                key={day.dateKey}
                title={`${day.label}: ${day.count} completed learning ${
                  day.count === 1 ? 'session' : 'sessions'
                }`}
                className={`rounded-xl border p-2 flex flex-col items-center justify-between gap-1.5 text-center transition-colors ${
                  active
                    ? 'border-orange-300 dark:border-orange-500/40 bg-orange-50 dark:bg-orange-500/15'
                    : day.isToday
                      ? 'border-indigo-300 dark:border-[#6366F1]/50 bg-indigo-50/50 dark:bg-[#6366F1]/10'
                      : 'border-slate-200/80 dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-950/60'
                }`}
              >
                <span className="text-[10px] font-medium text-slate-500 dark:text-slate-400">
                  {day.shortDay}
                </span>
                <span
                  className={`flex h-6 w-6 items-center justify-center rounded-lg font-mono text-[11px] font-bold tabular-nums ${
                    active
                      ? 'bg-orange-500 text-white'
                      : 'text-slate-400 dark:text-slate-600'
                  }`}
                >
                  {active ? day.count : '·'}
                </span>
                <span className="font-mono text-[10px] text-slate-500 dark:text-slate-400 tabular-nums">
                  {day.isToday ? 'Today' : day.label.split(' ')[1]}
                </span>
              </div>
            );
          })}
        </div>
      </section>

      {/* Achievements Section (All 9 Badges) */}
      <AchievementsSection
        memberName={memberProgress.member.name}
        achievements={memberProgress.achievements}
        unlockedCount={memberProgress.unlockedCount}
        totalAchievements={memberProgress.totalAchievements}
      />

      {/* Learning & Teaching History */}
      <section
        data-testid="member-history-panel"
        aria-label="Learning and teaching history"
        className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden"
      >
        <div className="px-5 sm:px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
              Session History
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Complete record of {memberProgress.member.name}&apos;s learning and teaching activity.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Switch between learning and teaching history"
            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-950/60 p-1 w-fit"
          >
            <button
              type="button"
              role="tab"
              data-testid="history-tab-learning"
              aria-selected={historyMode === 'learning'}
              onClick={() => setHistoryMode('learning')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                historyMode === 'learning'
                  ? 'bg-[#6366F1] text-white'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <span>Learning History</span>
              <span
                className={`font-mono text-[11px] tabular-nums ${
                  historyMode === 'learning' ? 'text-indigo-100' : 'text-slate-400'
                }`}
              >
                {memberProgress.learningHistory.length}
              </span>
            </button>
            <button
              type="button"
              role="tab"
              data-testid="history-tab-teaching"
              aria-selected={historyMode === 'teaching'}
              onClick={() => setHistoryMode('teaching')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                historyMode === 'teaching'
                  ? 'bg-[#6366F1] text-white'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <span>Teaching History</span>
              <span
                className={`font-mono text-[11px] tabular-nums ${
                  historyMode === 'teaching' ? 'text-indigo-100' : 'text-slate-400'
                }`}
              >
                {memberProgress.teachingHistory.length}
              </span>
            </button>
          </div>
        </div>

        {activeHistory.length === 0 ? (
          <div className="p-10 text-center">
            <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-indigo-50 dark:bg-[#6366F1]/15 text-[#6366F1] dark:text-indigo-400">
              <Calendar className="h-5 w-5" aria-hidden="true" />
            </div>
            <p className="mt-3 text-sm font-semibold text-slate-900 dark:text-white">
              No {historyMode} history for {memberProgress.member.name} yet
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
              {historyMode === 'learning'
                ? 'Book a session in the Skill Marketplace to start your learning history and streak.'
                : 'Publish a skill offer in Mentor Desk and mark sessions completed once they start.'}
            </p>
            <button
              type="button"
              onClick={() =>
                setActivePage(
                  historyMode === 'learning' ? 'marketplace' : 'mentor',
                )
              }
              className="mt-4 rounded-xl bg-[#6366F1] px-4 py-2 text-xs font-semibold text-white hover:bg-[#4F46E5] transition-colors"
            >
              {historyMode === 'learning'
                ? 'Explore Marketplace'
                : 'Open Mentor Desk'}
            </button>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {activeHistory.map((booking) => {
              const peerLabel =
                historyMode === 'learning'
                  ? `Mentor: ${booking.mentorName}`
                  : `Learner: ${booking.learnerName}`;

              const statusClass =
                booking.status === 'Completed'
                  ? 'text-[#10B981] dark:text-emerald-400'
                  : booking.status === 'Booked'
                    ? 'text-[#4F46E5] dark:text-indigo-400'
                    : 'text-red-600 dark:text-red-400';

              return (
                <div
                  key={booking.id}
                  className="px-5 sm:px-6 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                >
                  <div className="flex items-start sm:items-center gap-3 min-w-0">
                    <CategoryIcon category={booking.category} size="sm" />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                        {booking.skillTitle}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        {booking.category} · {peerLabel} ·{' '}
                        <span className="tabular-nums">
                          {formatDateTime(booking.startTime)}
                        </span>{' '}
                        · {booking.durationMinutes} min
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0 text-xs">
                    <span className="inline-flex items-center gap-1 font-mono font-semibold text-slate-700 dark:text-slate-300 tabular-nums">
                      <Coins
                        className="h-3.5 w-3.5 text-[#8B5CF6] dark:text-violet-400"
                        aria-hidden="true"
                      />
                      {historyMode === 'teaching' && booking.status === 'Completed'
                        ? `+${booking.creditCost}`
                        : booking.creditCost}{' '}
                      {booking.creditCost === 1 ? 'credit' : 'credits'}
                    </span>
                    <span className={`font-semibold whitespace-nowrap ${statusClass}`}>
                      {booking.status}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
