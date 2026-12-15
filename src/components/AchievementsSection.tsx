import { useMemo, useState } from 'react';
import { Award, CheckCircle2, Lock } from 'lucide-react';
import { AchievementStatus, formatDateTime } from '../utils/skillSwapEngine';
import { AchievementBadgeEmblem } from './AchievementBadgeEmblem';

type BadgeFilter = 'all' | 'unlocked' | 'locked';

interface AchievementsSectionProps {
  memberName: string;
  achievements: AchievementStatus[];
  unlockedCount: number;
  totalAchievements: number;
}

export function AchievementsSection({
  memberName,
  achievements,
  unlockedCount,
  totalAchievements,
}: AchievementsSectionProps) {
  const [filter, setFilter] = useState<BadgeFilter>('all');

  const filteredAchievements = useMemo(() => {
    if (filter === 'unlocked') return achievements.filter((a) => a.unlocked);
    if (filter === 'locked') return achievements.filter((a) => !a.unlocked);
    return achievements;
  }, [achievements, filter]);

  const completionPct =
    totalAchievements > 0
      ? Math.round((unlockedCount / totalAchievements) * 100)
      : 0;

  return (
    <section
      id="achievements-section"
      data-testid="achievements-section"
      aria-label="Member achievements"
      className="space-y-4"
    >
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Award
              className="h-4 w-4 text-[#6366F1] dark:text-indigo-400 shrink-0"
              aria-hidden="true"
            />
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Achievements
            </h2>
            <span className="font-mono text-xs font-semibold text-[#4F46E5] dark:text-indigo-400 tabular-nums">
              {unlockedCount} / {totalAchievements} unlocked ({completionPct}%)
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Earned automatically from {memberName}&apos;s completed learning &amp; teaching milestones. Badges recognize progress without adding extra wallet credits.
          </p>
        </div>

        <div
          role="group"
          aria-label="Filter achievements by unlock status"
          className="inline-flex items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-1 w-fit"
        >
          {(
            [
              { id: 'all', label: 'All', count: totalAchievements },
              { id: 'unlocked', label: 'Unlocked', count: unlockedCount },
              {
                id: 'locked',
                label: 'Locked',
                count: totalAchievements - unlockedCount,
              },
            ] as const
          ).map((tab) => {
            const active = filter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                aria-pressed={active}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[#6366F1] text-white'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`font-mono text-[11px] tabular-nums ${
                    active ? 'text-indigo-100' : 'text-slate-400'
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {filteredAchievements.length === 0 ? (
        <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-10 text-center">
          <p className="text-sm font-semibold text-slate-900 dark:text-white">
            No {filter} achievements yet
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {filter === 'unlocked'
              ? 'Complete your first learning or teaching session to unlock your first badge.'
              : 'All 9 SkillSwap milestone badges have been unlocked!'}
          </p>
          <button
            type="button"
            onClick={() => setFilter('all')}
            className="mt-3 rounded-xl border border-slate-200 dark:border-slate-700 px-3.5 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            Show All Badges
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredAchievements.map((ach) => (
            <article
              key={ach.id}
              data-testid={`achievement-card-${ach.id}`}
              data-unlocked={ach.unlocked ? 'true' : 'false'}
              className={`rounded-2xl border p-5 flex flex-col justify-between gap-4 transition-colors ${
                ach.unlocked
                  ? 'border-indigo-200/90 dark:border-[#6366F1]/40 bg-white dark:bg-slate-900'
                  : 'border-slate-200/80 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/50'
              }`}
            >
              <div className="flex items-start gap-3.5">
                <AchievementBadgeEmblem
                  id={ach.id}
                  unlocked={ach.unlocked}
                  size="md"
                />
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="text-slate-500 dark:text-slate-400">
                      {ach.category}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 font-semibold whitespace-nowrap ${
                        ach.unlocked
                          ? 'text-[#10B981] dark:text-emerald-400'
                          : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {ach.unlocked ? (
                        <>
                          <CheckCircle2
                            className="h-3.5 w-3.5"
                            aria-hidden="true"
                          />
                          <span>Unlocked</span>
                        </>
                      ) : (
                        <>
                          <Lock className="h-3 w-3" aria-hidden="true" />
                          <span>Locked</span>
                        </>
                      )}
                    </span>
                  </div>

                  <h3
                    className={`text-base font-bold leading-snug ${
                      ach.unlocked
                        ? 'text-slate-900 dark:text-white'
                        : 'text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {ach.title}
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    {ach.description}
                  </p>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="font-mono font-semibold text-slate-700 dark:text-slate-300 tabular-nums">
                    {ach.progressLabel}
                  </span>
                  <span className="font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                    {ach.unlocked && ach.unlockedAt
                      ? formatDateTime(ach.unlockedAt)
                      : `${ach.progressPercent}%`}
                  </span>
                </div>

                <div
                  className="h-2 w-full rounded-full bg-slate-200/80 dark:bg-slate-800 overflow-hidden"
                  role="progressbar"
                  aria-valuenow={ach.progressPercent}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label={`${ach.title} progress: ${ach.progressLabel}`}
                >
                  <div
                    className={`h-full rounded-full transition-all duration-200 ${
                      ach.unlocked
                        ? 'bg-[#10B981]'
                        : ach.progressPercent > 0
                          ? 'bg-[#6366F1]'
                          : 'bg-slate-300 dark:bg-slate-700'
                    }`}
                    style={{
                      width: `${
                        ach.progressPercent > 0
                          ? Math.max(4, ach.progressPercent)
                          : 0
                      }%`,
                    }}
                  />
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
