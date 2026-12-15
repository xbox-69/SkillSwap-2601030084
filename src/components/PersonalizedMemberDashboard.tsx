import { useMemo, useState } from 'react';
import {
  Activity,
  ArrowRight,
  Award,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  Clock,
  Coins,
  Compass,
  Eye,
  Flame,
  GraduationCap,
  Heart,
  HelpCircle,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Star,
  Wallet,
} from 'lucide-react';
import { useSkillSwap } from '../context/SkillSwapContext';
import { SkillCategory, SkillLevel, SkillOffer } from '../types/skillswap';
import {
  formatDateTime,
  formatTimeRemaining,
  getMemberRecentActivity,
  getMentorAnalytics,
  getNextUpcomingSessionForMember,
  getOpenFutureSlotsForOffer,
  isOfferActive,
} from '../utils/skillSwapEngine';
import { AchievementBadgeEmblem } from './AchievementBadgeEmblem';
import { BookingModal } from './BookingModal';
import { CategoryIcon } from './CategoryIcon';
import { SkillDetailModal } from './SkillDetailModal';

const ALL_CATEGORIES: SkillCategory[] = [
  'Programming',
  'Design',
  'Music & Arts',
  'Data & Business',
  'Communication',
  'Languages',
];

const ALL_LEVELS: SkillLevel[] = ['Beginner', 'Intermediate', 'Advanced'];

function getGreetingPrefix(hour: number): string {
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export function PersonalizedMemberDashboard() {
  const {
    state,
    currentMember,
    currentBalance,
    walletSummary,
    memberProgress,
    currentPreferences,
    recommendedOffers,
    favoriteOfferIds,
    toggleFavoriteOffer,
    togglePreferredCategory,
    togglePreferredLevel,
    clearDiscoveryPreferences,
    reopenOnboarding,
    setActivePage,
    openSessionsTab,
    setHelpModalOpen,
  } = useSkillSwap();

  const [detailOffer, setDetailOffer] = useState<SkillOffer | null>(null);
  const [bookingOffer, setBookingOffer] = useState<{
    offer: SkillOffer;
    initialSlotId?: string;
  } | null>(null);
  const [showPrefsPanel, setShowPrefsPanel] = useState(false);

  const nowMs = Date.now();
  const greeting = getGreetingPrefix(new Date(nowMs).getHours());

  const upcomingSession = useMemo(
    () => getNextUpcomingSessionForMember(state, currentMember.id, nowMs),
    [state, currentMember.id, nowMs],
  );

  const mentorAnalytics = useMemo(
    () => getMentorAnalytics(state, currentMember.id, nowMs),
    [state, currentMember.id, nowMs],
  );

  const recentlyViewedOffers = useMemo(
    () =>
      currentPreferences.recentlyViewedOfferIds
        .map((id) => state.offers.find((o) => o.id === id))
        .filter((o): o is SkillOffer => Boolean(o)),
    [currentPreferences.recentlyViewedOfferIds, state.offers],
  );

  const savedOffers = useMemo(
    () =>
      favoriteOfferIds
        .map((id) => state.offers.find((o) => o.id === id))
        .filter((o): o is SkillOffer => Boolean(o)),
    [favoriteOfferIds, state.offers],
  );

  const recentActivity = useMemo(
    () => getMemberRecentActivity(state, currentMember.id, 6),
    [state, currentMember.id],
  );

  const highlightedAchievements = useMemo(() => {
    const locked = memberProgress.achievements
      .filter((a) => !a.unlocked)
      .sort((a, b) => b.progressPercent - a.progressPercent);
    const unlocked = memberProgress.achievements.filter((a) => a.unlocked);
    return [...locked.slice(0, 2), ...unlocked].slice(0, 3);
  }, [memberProgress.achievements]);

  const hasCustomPreferences =
    currentPreferences.preferredCategories.length > 0 ||
    currentPreferences.preferredLevels.length > 0;

  const openBooking = (offer: SkillOffer, initialSlotId?: string) => {
    setDetailOffer(null);
    setBookingOffer({ offer, initialSlotId });
  };

  return (
    <section
      id="member-dashboard"
      data-testid="personalized-member-dashboard"
      aria-label="Personalized member dashboard"
      className="scroll-mt-20 space-y-6"
    >
      {/* Greeting & Quick Controls Bar */}
      <div className="rounded-3xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-7 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <span
              className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-sm font-bold ${currentMember.avatarColor}`}
              aria-hidden="true"
            >
              {currentMember.initials}
            </span>
            <div>
              <p className="text-xs font-semibold text-[#4F46E5] dark:text-indigo-400">
                Personalized Workspace · {currentMember.roleTitle}
              </p>
              <h2
                data-testid="dashboard-greeting"
                className="mt-0.5 text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white"
              >
                {greeting}, {currentMember.name}
              </h2>
              <p className="mt-1 text-xs sm:text-sm text-slate-600 dark:text-slate-300">
                {currentMember.bio}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              data-testid="dashboard-toggle-preferences"
              onClick={() => setShowPrefsPanel((prev) => !prev)}
              aria-expanded={showPrefsPanel}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                showPrefsPanel || hasCustomPreferences
                  ? 'border-[#6366F1]/50 bg-indigo-50/70 dark:bg-[#6366F1]/15 text-[#4F46E5] dark:text-indigo-300'
                  : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700'
              }`}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                Interests
                {hasCustomPreferences
                  ? ` (${
                      currentPreferences.preferredCategories.length +
                      currentPreferences.preferredLevels.length
                    })`
                  : ''}
              </span>
            </button>

            {currentPreferences.onboardingCompleted && (
              <button
                type="button"
                data-testid="dashboard-replay-onboarding"
                onClick={reopenOnboarding}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors whitespace-nowrap shrink-0"
              >
                <Sparkles className="h-3.5 w-3.5 text-[#6366F1]" aria-hidden="true" />
                <span>Quick Tour</span>
              </button>
            )}

            <button
              type="button"
              data-testid="dashboard-open-assistant"
              onClick={() => setHelpModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-[#6366F1]/50 hover:text-[#4F46E5] dark:hover:text-indigo-300 transition-colors whitespace-nowrap shrink-0"
            >
              <HelpCircle className="h-3.5 w-3.5 text-[#6366F1]" aria-hidden="true" />
              <span>SkillSwap Assistant</span>
            </button>
          </div>
        </div>

        {/* Collapsible Per-Member Discovery Preferences Editor */}
        {showPrefsPanel && (
          <div
            data-testid="member-preferences-panel"
            className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-950/60 p-4 sm:p-5 space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Personalize Skill Discovery for {currentMember.name}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Saved separately per member in localStorage. Updates recommendations instantly.
                </p>
              </div>
              {hasCustomPreferences && (
                <button
                  type="button"
                  onClick={clearDiscoveryPreferences}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#4F46E5] dark:text-indigo-400 hover:underline"
                >
                  <RotateCcw className="h-3 w-3" aria-hidden="true" />
                  <span>Reset Preferences</span>
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              <div className="lg:col-span-8 space-y-2">
                <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Preferred Categories
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {ALL_CATEGORIES.map((category) => {
                    const active =
                      currentPreferences.preferredCategories.includes(category);
                    return (
                      <button
                        key={category}
                        type="button"
                        data-testid={`pref-cat-${category.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`}
                        aria-pressed={active}
                        onClick={() => togglePreferredCategory(category)}
                        className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                          active
                            ? 'bg-[#6366F1] text-white'
                            : 'border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                        }`}
                      >
                        {category}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="lg:col-span-4 space-y-2">
                <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Preferred Difficulty
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {ALL_LEVELS.map((level) => {
                    const active =
                      currentPreferences.preferredLevels.includes(level);
                    return (
                      <button
                        key={level}
                        type="button"
                        data-testid={`pref-level-${level.toLowerCase()}`}
                        aria-pressed={active}
                        onClick={() => togglePreferredLevel(level)}
                        className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                          active
                            ? 'bg-[#10B981] text-white'
                            : 'border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                        }`}
                      >
                        {level}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Top 4 Member KPIs: Credit Balance, Upcoming Session, Learning Progress, Teaching Progress */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {/* 1. Credit Balance */}
          <div
            data-testid="dashboard-credit-balance"
            className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-950/60 p-4 flex flex-col justify-between gap-3"
          >
            <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
              <span>Credit Balance</span>
              <Wallet className="h-4 w-4 text-[#6366F1] dark:text-indigo-400" aria-hidden="true" />
            </div>
            <div>
              <p className="text-2xl font-bold font-mono text-[#4F46E5] dark:text-indigo-400 tabular-nums">
                {currentBalance}{' '}
                <span className="text-sm font-sans font-semibold text-slate-600 dark:text-slate-300">
                  {currentBalance === 1 ? 'credit' : 'credits'}
                </span>
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                +{walletSummary.totalEarned} earned · -{walletSummary.totalSpent}{' '}
                spent
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActivePage('wallet')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#4F46E5] dark:text-indigo-400 hover:underline w-fit"
            >
              <span>Inspect Wallet</span>
              <ArrowRight className="h-3 w-3" aria-hidden="true" />
            </button>
          </div>

          {/* 2. Upcoming Session */}
          <div
            data-testid="dashboard-upcoming-session"
            className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-950/60 p-4 flex flex-col justify-between gap-3"
          >
            <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
              <span>Upcoming Session</span>
              <CalendarClock
                className="h-4 w-4 text-[#8B5CF6] dark:text-violet-400"
                aria-hidden="true"
              />
            </div>

            {upcomingSession ? (
              <>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
                    {upcomingSession.booking.skillTitle}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300 truncate">
                    {upcomingSession.role === 'learner'
                      ? `Learning with ${upcomingSession.booking.mentorName}`
                      : `Teaching ${upcomingSession.booking.learnerName}`}
                  </p>
                  <p className="mt-1 font-mono text-[11px] text-[#4F46E5] dark:text-indigo-400 tabular-nums">
                    {formatDateTime(upcomingSession.booking.startTime)} ·{' '}
                    {formatTimeRemaining(upcomingSession.booking.startTime, nowMs)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    upcomingSession.role === 'mentor'
                      ? setActivePage('mentor')
                      : openSessionsTab('sessions')
                  }
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#4F46E5] dark:text-indigo-400 hover:underline w-fit"
                >
                  <span>
                    {upcomingSession.role === 'mentor'
                      ? 'Open Mentor Schedule'
                      : 'Manage Booking'}
                  </span>
                  <ArrowRight className="h-3 w-3" aria-hidden="true" />
                </button>
              </>
            ) : (
              <>
                <div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">
                    No upcoming sessions
                  </p>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    Pick a recommended session below to reserve a slot.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActivePage('marketplace')}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#4F46E5] dark:text-indigo-400 hover:underline w-fit"
                >
                  <span>Browse Marketplace</span>
                  <ArrowRight className="h-3 w-3" aria-hidden="true" />
                </button>
              </>
            )}
          </div>

          {/* 3. Learning Progress */}
          <div
            data-testid="dashboard-learning-progress"
            className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-950/60 p-4 flex flex-col justify-between gap-3"
          >
            <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
              <span>Learning Progress</span>
              <BookOpen
                className="h-4 w-4 text-[#10B981] dark:text-emerald-400"
                aria-hidden="true"
              />
            </div>
            <div>
              <p className="text-2xl font-bold font-mono text-slate-900 dark:text-white tabular-nums">
                {memberProgress.completedLearningCount}{' '}
                <span className="text-sm font-sans font-semibold text-slate-500 dark:text-slate-400">
                  completed
                </span>
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                {memberProgress.learningHours} hrs ·{' '}
                {memberProgress.streak.currentStreakDays}-day streak ·{' '}
                {memberProgress.upcomingLearningCount} upcoming
              </p>
            </div>
            <button
              type="button"
              onClick={() => openSessionsTab('progress')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#10B981] dark:text-emerald-400 hover:underline w-fit"
            >
              <span>Learning History</span>
              <ArrowRight className="h-3 w-3" aria-hidden="true" />
            </button>
          </div>

          {/* 4. Teaching Progress */}
          <div
            data-testid="dashboard-teaching-progress"
            className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-950/60 p-4 flex flex-col justify-between gap-3"
          >
            <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
              <span>Teaching Progress</span>
              <GraduationCap
                className="h-4 w-4 text-[#6366F1] dark:text-indigo-400"
                aria-hidden="true"
              />
            </div>
            <div>
              <p className="text-2xl font-bold font-mono text-slate-900 dark:text-white tabular-nums">
                {memberProgress.completedTeachingCount}{' '}
                <span className="text-sm font-sans font-semibold text-slate-500 dark:text-slate-400">
                  taught
                </span>
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                {mentorAnalytics.activeOffersCount} active offers ·{' '}
                {mentorAnalytics.totalRatingsCount > 0
                  ? `${mentorAnalytics.averageRating.toFixed(1)}★ avg`
                  : 'No ratings yet'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActivePage('mentor')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#4F46E5] dark:text-indigo-400 hover:underline w-fit"
            >
              <span>Open Mentor Desk</span>
              <ArrowRight className="h-3 w-3" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      {/* Recommended Skills Row */}
      <div
        data-testid="dashboard-recommended-skills"
        className="rounded-3xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-4"
      >
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Sparkles
                className="h-4 w-4 text-[#6366F1] dark:text-indigo-400"
                aria-hidden="true"
              />
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                Recommended Skills for {currentMember.name}
              </h3>
            </div>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Ranked using your completed sessions, saved wishlist, category &amp; difficulty preferences, {currentBalance}{' '}
              {currentBalance === 1 ? 'credit' : 'credits'}, ratings, and open future slots. Self-owned &amp; fully booked skills are excluded.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setActivePage('marketplace')}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#4F46E5] dark:text-indigo-400 hover:underline whitespace-nowrap shrink-0 w-fit"
          >
            <span>Browse All Offers</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>

        {recommendedOffers.length === 0 ? (
          <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-950/60 p-8 text-center">
            <p className="text-sm font-semibold text-slate-900 dark:text-white">
              No bookable recommendations available right now
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Explore the full Skill Marketplace or adjust your discovery preferences.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
            {recommendedOffers.map(({ offer, reason }) => {
              const openSlots = getOpenFutureSlotsForOffer(
                offer.id,
                state.slots,
                nowMs,
              );
              const isSaved = favoriteOfferIds.includes(offer.id);

              return (
                <article
                  key={`dash-rec-${offer.id}`}
                  data-testid={`dashboard-rec-card-${offer.id}`}
                  className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-950/60 p-4 flex flex-col justify-between gap-3.5 hover:border-[#6366F1]/50 transition-colors"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-[11px] font-semibold text-[#4F46E5] dark:text-indigo-300 leading-snug">
                        {reason}
                      </span>
                      <button
                        type="button"
                        onClick={() => toggleFavoriteOffer(offer.id)}
                        aria-pressed={isSaved}
                        aria-label={
                          isSaved
                            ? `Remove ${offer.title} from saved skills`
                            : `Save ${offer.title}`
                        }
                        className={`rounded-lg p-1 transition-colors shrink-0 ${
                          isSaved
                            ? 'text-rose-600 dark:text-rose-400'
                            : 'text-slate-400 hover:text-rose-600 dark:hover:text-rose-400'
                        }`}
                      >
                        <Heart
                          className={`h-4 w-4 ${isSaved ? 'fill-current' : ''}`}
                          aria-hidden="true"
                        />
                      </button>
                    </div>

                    <div className="flex items-center gap-2.5">
                      <CategoryIcon category={offer.category} size="sm" />
                      <div className="min-w-0">
                        <button
                          type="button"
                          onClick={() => setDetailOffer(offer)}
                          className="text-sm font-bold text-slate-900 dark:text-white hover:text-[#4F46E5] dark:hover:text-indigo-400 text-left truncate block max-w-full"
                        >
                          {offer.title}
                        </button>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                          {offer.mentorName} · {offer.level}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-200/80 dark:border-slate-800 space-y-2.5">
                    <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-300 tabular-nums">
                      <span className="inline-flex items-center gap-1 font-mono font-semibold text-[#4F46E5] dark:text-indigo-400">
                        <Coins className="h-3.5 w-3.5 text-[#8B5CF6]" aria-hidden="true" />
                        {offer.creditCost}{' '}
                        {offer.creditCost === 1 ? 'credit' : 'credits'}
                      </span>
                      <span className="inline-flex items-center gap-1 font-mono text-slate-700 dark:text-slate-300">
                        <Star
                          className={`h-3.5 w-3.5 ${
                            offer.ratingCount > 0
                              ? 'fill-amber-400 text-amber-400'
                              : 'text-slate-300 dark:text-slate-600'
                          }`}
                          aria-hidden="true"
                        />
                        {offer.ratingCount > 0
                          ? offer.averageRating.toFixed(1)
                          : 'New'}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => setDetailOffer(offer)}
                        className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
                      >
                        Details ({openSlots.length} open)
                      </button>
                      <button
                        type="button"
                        onClick={() => openBooking(offer)}
                        className="rounded-lg bg-[#6366F1] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#4F46E5] transition-colors whitespace-nowrap shrink-0"
                      >
                        Book
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* 2-Column Grid: Saved Skills & Recently Viewed + Achievement Progress & Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left: Saved Skills + Recently Viewed Skills */}
        <div className="lg:col-span-6 space-y-6 flex flex-col">
          {/* Saved Skills */}
          <div
            data-testid="dashboard-saved-skills"
            className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3.5 flex-1"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Heart
                  className={`h-4 w-4 ${
                    savedOffers.length > 0
                      ? 'fill-rose-500 text-rose-500'
                      : 'text-slate-400'
                  }`}
                  aria-hidden="true"
                />
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Saved Skills
                </h3>
                <span className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  ({savedOffers.length})
                </span>
              </div>
              <button
                type="button"
                onClick={() => setActivePage('marketplace')}
                className="text-xs font-semibold text-[#4F46E5] dark:text-indigo-400 hover:underline whitespace-nowrap"
              >
                Explore Skills
              </button>
            </div>

            {savedOffers.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                No saved skills yet. Click the heart icon on any skill offer in the Marketplace or recommendations to save it for {currentMember.name}.
              </p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {savedOffers.slice(0, 4).map((offer) => {
                  const openSlots = getOpenFutureSlotsForOffer(
                    offer.id,
                    state.slots,
                    nowMs,
                  );
                  const isOwner = offer.mentorId === currentMember.id;
                  const canBook =
                    !isOwner && isOfferActive(offer) && openSlots.length > 0;
                  return (
                    <div
                      key={`dash-saved-${offer.id}`}
                      className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <CategoryIcon category={offer.category} size="sm" />
                        <div className="min-w-0">
                          <button
                            type="button"
                            onClick={() => setDetailOffer(offer)}
                            className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-white hover:text-[#4F46E5] dark:hover:text-indigo-400 truncate block max-w-full text-left"
                          >
                            {offer.title}
                          </button>
                          <p className="font-mono text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                            {offer.mentorName} · {offer.creditCost}{' '}
                            {offer.creditCost === 1 ? 'credit' : 'credits'} ·{' '}
                            {openSlots.length} open
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          disabled={!canBook}
                          onClick={() => openBooking(offer)}
                          className={`rounded-lg px-2.5 py-1 text-xs font-semibold whitespace-nowrap transition-colors ${
                            canBook
                              ? 'bg-[#6366F1] text-white hover:bg-[#4F46E5]'
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-400 cursor-not-allowed'
                          }`}
                        >
                          {isOwner ? 'Yours' : openSlots.length === 0 ? 'Full' : 'Book'}
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleFavoriteOffer(offer.id)}
                          aria-label={`Remove ${offer.title} from saved skills`}
                          className="rounded-lg p-1 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/15"
                        >
                          <Heart className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Recently Viewed Skills */}
          <div
            data-testid="dashboard-recently-viewed"
            className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3.5 flex-1"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Eye className="h-4 w-4 text-[#6366F1] dark:text-indigo-400" aria-hidden="true" />
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Recently Viewed Skills
                </h3>
                <span className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  ({recentlyViewedOffers.length})
                </span>
              </div>
              <Compass className="h-4 w-4 text-slate-400" aria-hidden="true" />
            </div>

            {recentlyViewedOffers.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                Open any skill&apos;s Details modal in the Marketplace or dashboard to build {currentMember.name}&apos;s recently viewed list.
              </p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {recentlyViewedOffers.slice(0, 4).map((offer) => {
                  const openSlots = getOpenFutureSlotsForOffer(
                    offer.id,
                    state.slots,
                    nowMs,
                  );
                  return (
                    <div
                      key={`dash-viewed-${offer.id}`}
                      className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <CategoryIcon category={offer.category} size="sm" />
                        <div className="min-w-0">
                          <button
                            type="button"
                            onClick={() => setDetailOffer(offer)}
                            className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-white hover:text-[#4F46E5] dark:hover:text-indigo-400 truncate block max-w-full text-left"
                          >
                            {offer.title}
                          </button>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate tabular-nums">
                            {offer.category} · {offer.level} · {offer.creditCost}{' '}
                            {offer.creditCost === 1 ? 'credit' : 'credits'}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setDetailOffer(offer)}
                        className="rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
                      >
                        View ({openSlots.length})
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Right: Achievement Progress + Recent Activity */}
        <div className="lg:col-span-6 space-y-6 flex flex-col">
          {/* Achievement Progress */}
          <div
            data-testid="dashboard-achievement-progress"
            className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3.5 flex-1"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Award className="h-4 w-4 text-[#8B5CF6] dark:text-violet-400" aria-hidden="true" />
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Achievement Progress
                </h3>
                <span className="font-mono text-xs font-semibold text-[#4F46E5] dark:text-indigo-400 tabular-nums">
                  {memberProgress.unlockedCount}/{memberProgress.totalAchievements}
                </span>
              </div>
              <button
                type="button"
                onClick={() => openSessionsTab('progress')}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#4F46E5] dark:text-indigo-400 hover:underline whitespace-nowrap"
              >
                <span>All Badges</span>
                <ArrowRight className="h-3 w-3" aria-hidden="true" />
              </button>
            </div>

            <div className="space-y-2.5">
              {highlightedAchievements.map((ach) => (
                <div
                  key={ach.id}
                  className="flex items-center gap-3 rounded-xl border border-slate-200/70 dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-950/60 p-3"
                >
                  <AchievementBadgeEmblem
                    id={ach.id}
                    unlocked={ach.unlocked}
                    size="sm"
                  />
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-slate-900 dark:text-white truncate">
                        {ach.title}
                      </span>
                      <span
                        className={`font-mono text-[11px] font-semibold tabular-nums shrink-0 ${
                          ach.unlocked
                            ? 'text-[#10B981] dark:text-emerald-400'
                            : 'text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        {ach.unlocked ? 'Unlocked' : ach.progressLabel}
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          ach.unlocked ? 'bg-[#10B981]' : 'bg-[#6366F1]'
                        }`}
                        style={{
                          width: `${
                            ach.progressPercent > 0
                              ? Math.max(5, ach.progressPercent)
                              : 0
                          }%`,
                        }}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 pt-1">
              <span className="inline-flex items-center gap-1.5 tabular-nums">
                <Flame className="h-3.5 w-3.5 text-orange-500" aria-hidden="true" />
                Longest learning streak: {memberProgress.streak.longestStreakDays}{' '}
                {memberProgress.streak.longestStreakDays === 1 ? 'day' : 'days'}
              </span>
              <span>No bonus credits awarded</span>
            </div>
          </div>

          {/* Recent Activity */}
          <div
            data-testid="dashboard-recent-activity"
            className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3.5 flex-1"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Activity className="h-4 w-4 text-[#10B981] dark:text-emerald-400" aria-hidden="true" />
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Recent Activity
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActivePage('wallet')}
                className="text-xs font-semibold text-[#4F46E5] dark:text-indigo-400 hover:underline whitespace-nowrap"
              >
                Full Ledger
              </button>
            </div>

            {recentActivity.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                No transactions, completions, or ratings recorded for {currentMember.name} yet. Your starting balance is {currentBalance} credits.
              </p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {recentActivity.slice(0, 5).map((item) => (
                  <div
                    key={item.id}
                    className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="flex items-start gap-2.5 min-w-0">
                      <span className="mt-0.5 text-slate-400 shrink-0">
                        {item.kind === 'completion' ? (
                          <CheckCircle2 className="h-3.5 w-3.5 text-[#10B981]" aria-hidden="true" />
                        ) : item.kind === 'rating' ? (
                          <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" aria-hidden="true" />
                        ) : (
                          <Clock className="h-3.5 w-3.5 text-[#6366F1]" aria-hidden="true" />
                        )}
                      </span>
                      <div className="min-w-0">
                        <p className="font-semibold text-slate-900 dark:text-white truncate">
                          {item.title}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate tabular-nums">
                          {formatDateTime(item.timestamp)}
                        </p>
                      </div>
                    </div>

                    {typeof item.creditDelta === 'number' && (
                      <span
                        className={`font-mono font-semibold tabular-nums whitespace-nowrap shrink-0 ${
                          item.creditDelta < 0
                            ? 'text-red-600 dark:text-red-400'
                            : 'text-[#10B981] dark:text-emerald-400'
                        }`}
                      >
                        {item.creditDelta > 0
                          ? `+${item.creditDelta}`
                          : item.creditDelta}{' '}
                        {Math.abs(item.creditDelta) === 1 ? 'credit' : 'credits'}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {detailOffer && (
        <SkillDetailModal
          offer={detailOffer}
          onClose={() => setDetailOffer(null)}
          onStartBooking={openBooking}
        />
      )}

      {bookingOffer && (
        <BookingModal
          offer={bookingOffer.offer}
          initialSlotId={bookingOffer.initialSlotId}
          onClose={() => setBookingOffer(null)}
        />
      )}
    </section>
  );
}
