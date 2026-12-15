import { useMemo, useState } from 'react';
import {
  ArrowRight,
  Award,
  BookOpen,
  Coins,
  GraduationCap,
  Medal,
  Star,
  Trophy,
} from 'lucide-react';
import { useSkillSwap } from '../context/SkillSwapContext';
import { LeaderboardCategory } from '../types/skillswap';
import { getCommunityLeaderboard } from '../utils/skillSwapEngine';

interface CategoryOption {
  id: LeaderboardCategory;
  label: string;
  shortLabel: string;
  description: string;
  icon: typeof GraduationCap;
}

const LEADERBOARD_CATEGORIES: CategoryOption[] = [
  {
    id: 'teaching-sessions',
    label: 'Teaching Sessions',
    shortLabel: 'Taught',
    description: 'Ranked by most completed peer teaching sessions',
    icon: GraduationCap,
  },
  {
    id: 'learning-sessions',
    label: 'Learning Sessions',
    shortLabel: 'Learned',
    description: 'Ranked by most completed learning sessions',
    icon: BookOpen,
  },
  {
    id: 'mentor-ratings',
    label: 'Mentor Ratings',
    shortLabel: 'Ratings',
    description: 'Ranked by highest average mentor rating',
    icon: Star,
  },
  {
    id: 'teaching-credits',
    label: 'Teaching Credits',
    shortLabel: 'Credits',
    description: 'Ranked by most time credits earned from teaching',
    icon: Coins,
  },
];

interface CommunityLeaderboardProps {
  compact?: boolean;
  onViewFullLeaderboard?: () => void;
}

export function CommunityLeaderboard({
  compact = false,
  onViewFullLeaderboard,
}: CommunityLeaderboardProps) {
  const { state, currentMember, gamificationMap } = useSkillSwap();
  const [category, setCategory] =
    useState<LeaderboardCategory>('teaching-sessions');

  const entries = useMemo(
    () => getCommunityLeaderboard(state, category, gamificationMap),
    [state, category, gamificationMap],
  );

  const displayedEntries = compact ? entries.slice(0, 5) : entries;
  const activeOption =
    LEADERBOARD_CATEGORIES.find((c) => c.id === category) ??
    LEADERBOARD_CATEGORIES[0];

  const renderPrimaryMetric = (entry: (typeof entries)[number]) => {
    switch (category) {
      case 'teaching-sessions':
        return (
          <div className="text-right">
            <p className="font-mono text-sm sm:text-base font-bold text-[#4F46E5] dark:text-indigo-400 tabular-nums">
              {entry.completedTeachingCount}
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 whitespace-nowrap">
              {entry.completedTeachingCount === 1 ? 'session' : 'sessions'}
            </p>
          </div>
        );
      case 'learning-sessions':
        return (
          <div className="text-right">
            <p className="font-mono text-sm sm:text-base font-bold text-[#4F46E5] dark:text-indigo-400 tabular-nums">
              {entry.completedLearningCount}
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 whitespace-nowrap">
              {entry.completedLearningCount === 1 ? 'session' : 'sessions'}
            </p>
          </div>
        );
      case 'mentor-ratings':
        return (
          <div className="text-right">
            <p className="inline-flex items-center justify-end gap-1 font-mono text-sm sm:text-base font-bold text-slate-900 dark:text-white tabular-nums">
              <Star
                className={`h-3.5 w-3.5 ${
                  entry.mentorRatingCount > 0
                    ? 'fill-amber-400 text-amber-400'
                    : 'text-slate-300 dark:text-slate-600'
                }`}
                aria-hidden="true"
              />
              <span>
                {entry.mentorRatingCount > 0
                  ? entry.mentorAverageRating.toFixed(1)
                  : 'New'}
              </span>
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap">
              {entry.mentorRatingCount}{' '}
              {entry.mentorRatingCount === 1 ? 'rating' : 'ratings'}
            </p>
          </div>
        );
      case 'teaching-credits':
        return (
          <div className="text-right">
            <p className="font-mono text-sm sm:text-base font-bold text-[#10B981] dark:text-emerald-400 tabular-nums">
              +{entry.teachingCreditsEarned}
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 whitespace-nowrap">
              {entry.teachingCreditsEarned === 1 ? 'credit' : 'credits'}
            </p>
          </div>
        );
    }
  };

  return (
    <section
      data-testid={compact ? 'leaderboard-preview' : 'community-leaderboard'}
      aria-label="Community Leaderboard"
      className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden"
    >
      <div className="px-5 sm:px-6 py-4 sm:py-5 border-b border-slate-100 dark:border-slate-800 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-50 dark:bg-[#6366F1]/15 text-[#6366F1] dark:text-indigo-400">
              <Trophy className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                Community Leaderboard
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {activeOption.description} · Calculated live from stored bookings, ratings, and ledger earnings.
              </p>
            </div>
          </div>

          {compact && onViewFullLeaderboard && (
            <button
              type="button"
              onClick={onViewFullLeaderboard}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#4F46E5] dark:text-indigo-400 hover:underline whitespace-nowrap shrink-0"
            >
              <span>Full Rankings</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>

        <div
          role="tablist"
          aria-label="Leaderboard ranking criteria"
          className="flex flex-wrap items-center gap-1.5"
        >
          {LEADERBOARD_CATEGORIES.map((option) => {
            const Icon = option.icon;
            const active = category === option.id;
            return (
              <button
                key={option.id}
                type="button"
                role="tab"
                data-testid={`leaderboard-tab-${option.id}`}
                aria-selected={active}
                onClick={() => setCategory(option.id)}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[#6366F1] text-white'
                    : 'border border-slate-200 dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-950/60 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span className="hidden sm:inline">{option.label}</span>
                <span className="sm:hidden">{option.shortLabel}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="divide-y divide-slate-100 dark:divide-slate-800">
        {displayedEntries.map((entry) => {
          const isCurrent = entry.member.id === currentMember.id;
          const rankColor =
            entry.rank === 1
              ? 'text-amber-500 dark:text-amber-400'
              : entry.rank === 2
                ? 'text-slate-400 dark:text-slate-300'
                : entry.rank === 3
                  ? 'text-orange-500 dark:text-orange-400'
                  : 'text-slate-400 dark:text-slate-500';

          return (
            <div
              key={entry.member.id}
              data-testid={`leaderboard-row-${entry.member.id}`}
              className={`px-5 sm:px-6 py-3.5 flex items-center justify-between gap-4 transition-colors ${
                isCurrent
                  ? 'bg-indigo-50/60 dark:bg-[#6366F1]/10'
                  : 'hover:bg-slate-50/80 dark:hover:bg-slate-800/40'
              }`}
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="w-7 flex items-center justify-center shrink-0">
                  {entry.rank <= 3 ? (
                    <Medal
                      className={`h-4 w-4 ${rankColor}`}
                      aria-hidden="true"
                    />
                  ) : (
                    <span className="font-mono text-xs font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
                      #{entry.rank}
                    </span>
                  )}
                </div>

                <span
                  className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold ${entry.member.avatarColor}`}
                  aria-hidden="true"
                >
                  {entry.member.initials}
                </span>

                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                      {entry.member.name}
                    </p>
                    {isCurrent && (
                      <span className="font-mono text-[11px] font-semibold text-[#4F46E5] dark:text-indigo-400 whitespace-nowrap">
                        (You)
                      </span>
                    )}
                  </div>
                  <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-slate-500 dark:text-slate-400">
                    <span className="truncate">{entry.member.roleTitle}</span>
                    {!compact && (
                      <span className="inline-flex items-center gap-1 font-mono text-[11px] tabular-nums">
                        <Award className="h-3 w-3 text-[#6366F1] dark:text-indigo-400" aria-hidden="true" />
                        {entry.unlockedAchievementsCount}/9 badges
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-6 shrink-0">
                {!compact && (
                  <div className="hidden md:flex items-center gap-5 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    <span>
                      Taught:{' '}
                      <strong className="font-mono text-slate-800 dark:text-slate-200">
                        {entry.completedTeachingCount}
                      </strong>
                    </span>
                    <span>
                      Learned:{' '}
                      <strong className="font-mono text-slate-800 dark:text-slate-200">
                        {entry.completedLearningCount}
                      </strong>
                    </span>
                    <span>
                      Rating:{' '}
                      <strong className="font-mono text-slate-800 dark:text-slate-200">
                        {entry.mentorRatingCount > 0
                          ? entry.mentorAverageRating.toFixed(1)
                          : '—'}
                      </strong>
                    </span>
                    <span>
                      Earned:{' '}
                      <strong className="font-mono text-slate-800 dark:text-slate-200">
                        +{entry.teachingCreditsEarned}
                      </strong>
                    </span>
                  </div>
                )}
                {renderPrimaryMetric(entry)}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
