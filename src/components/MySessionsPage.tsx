import { useEffect, useMemo, useState } from 'react';
import {
  Award,
  Ban,
  Calendar,
  CalendarCheck2,
  CalendarPlus,
  CheckCircle2,
  Clock,
  Coins,
  GraduationCap,
  Hourglass,
  Star,
  Trophy,
} from 'lucide-react';
import { useSkillSwap } from '../context/SkillSwapContext';
import { Booking, BookingStatus } from '../types/skillswap';
import {
  calculateCancellationRefund,
  formatDateTime,
  formatTimeRemaining,
  generateBookingIcs,
  getMemberSessionStats,
  getSlotEndTime,
  MAX_ACTIVE_BOOKINGS,
} from '../utils/skillSwapEngine';
import { CategoryIcon } from './CategoryIcon';
import { CommunityLeaderboard } from './CommunityLeaderboard';
import { ConfirmDialog } from './ConfirmDialog';
import { MemberProgressDashboard } from './MemberProgressDashboard';
import { SessionsCalendar } from './SessionsCalendar';

type SessionTab = 'All' | BookingStatus;

const TABS: { id: SessionTab; label: string }[] = [
  { id: 'All', label: 'All Sessions' },
  { id: 'Booked', label: 'Booked' },
  { id: 'Completed', label: 'Completed' },
  { id: 'Cancelled', label: 'Cancelled' },
];

function formatEndTimeOnly(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleTimeString(undefined, {
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function MySessionsPage() {
  const {
    state,
    currentMember,
    memberProgress,
    sessionsViewTab,
    setSessionsViewTab,
    cancelBooking,
    submitRating,
    setActivePage,
    notify,
  } = useSkillSwap();

  const [activeTab, setActiveTab] = useState<SessionTab>('All');
  const [bookingToCancel, setBookingToCancel] = useState<Booking | null>(null);
  const [draftStars, setDraftStars] = useState<Record<string, number>>({});
  const [hoveredStars, setHoveredStars] = useState<Record<string, number>>({});
  const [draftComments, setDraftComments] = useState<Record<string, string>>({});

  useEffect(() => {
    setBookingToCancel(null);
  }, [currentMember.id]);

  const memberById = useMemo(() => {
    const map = new Map<string, (typeof state.members)[number]>();
    for (const m of state.members) map.set(m.id, m);
    return map;
  }, [state.members]);

  const learnerBookings = useMemo(
    () =>
      state.bookings
        .filter((b) => b.learnerId === currentMember.id)
        .slice()
        .sort(
          (a, b) =>
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
        ),
    [state.bookings, currentMember.id],
  );

  const stats = useMemo(
    () => getMemberSessionStats(currentMember.id, state.bookings),
    [currentMember.id, state.bookings],
  );

  const counts = useMemo(
    () => ({
      All: stats.total,
      Booked: stats.upcoming,
      Completed: stats.completed,
      Cancelled: stats.cancelled,
    }),
    [stats],
  );

  const filteredBookings = useMemo(() => {
    if (activeTab === 'All') return learnerBookings;
    return learnerBookings.filter((b) => b.status === activeTab);
  }, [learnerBookings, activeTab]);

  const cancelPreview = useMemo(() => {
    if (!bookingToCancel) return null;
    return calculateCancellationRefund(bookingToCancel);
  }, [bookingToCancel]);

  const handleDownloadIcs = (booking: Booking) => {
    if (booking.status !== 'Booked') return;
    const icsContent = generateBookingIcs(booking);
    const blob = new Blob([icsContent], {
      type: 'text/calendar;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `skillswap-${booking.id}.ics`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    notify({
      type: 'success',
      title: 'Calendar event downloaded',
      description: `Saved ${booking.skillTitle} (${booking.id}.ics).`,
    });
  };

  const handleRatingSubmit = (bookingId: string) => {
    const stars = draftStars[bookingId] ?? 0;
    const comment = draftComments[bookingId] ?? '';
    const result = submitRating(bookingId, stars, comment);
    if (result.ok) {
      setDraftStars((prev) => {
        const next = { ...prev };
        delete next[bookingId];
        return next;
      });
      setHoveredStars((prev) => {
        const next = { ...prev };
        delete next[bookingId];
        return next;
      });
      setDraftComments((prev) => {
        const next = { ...prev };
        delete next[bookingId];
        return next;
      });
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            {sessionsViewTab === 'progress'
              ? 'Member Progress & Achievements'
              : sessionsViewTab === 'leaderboard'
                ? 'Community Leaderboard'
                : 'My Sessions'}
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            {sessionsViewTab === 'progress' ? (
              <>
                Learning &amp; teaching milestones, streaks, and badges for{' '}
                <strong className="font-semibold text-slate-900 dark:text-white">
                  {currentMember.name}
                </strong>
                .
              </>
            ) : sessionsViewTab === 'leaderboard' ? (
              <>
                Community rankings across teaching, learning, mentor ratings, and time credits earned.
              </>
            ) : (
              <>
                Learning management dashboard for{' '}
                <strong className="font-semibold text-slate-900 dark:text-white">
                  {currentMember.name}
                </strong>
                .{' '}
                <span className="font-mono text-xs text-[#4F46E5] dark:text-indigo-400 tabular-nums">
                  ({counts.Booked} / {MAX_ACTIVE_BOOKINGS} active slots)
                </span>
              </>
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div
            role="tablist"
            aria-label="Sessions workspace views"
            className="inline-flex flex-wrap items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-1 shadow-xs"
          >
            <button
              type="button"
              role="tab"
              data-testid="sessions-view-sessions"
              aria-selected={sessionsViewTab === 'sessions'}
              onClick={() => setSessionsViewTab('sessions')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                sessionsViewTab === 'sessions'
                  ? 'bg-[#6366F1] text-white'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <CalendarCheck2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Sessions</span>
            </button>
            <button
              type="button"
              role="tab"
              data-testid="sessions-view-progress"
              aria-selected={sessionsViewTab === 'progress'}
              onClick={() => setSessionsViewTab('progress')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                sessionsViewTab === 'progress'
                  ? 'bg-[#6366F1] text-white'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <Award className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Progress &amp; Badges</span>
              <span
                className={`font-mono text-[11px] tabular-nums ${
                  sessionsViewTab === 'progress'
                    ? 'text-indigo-100'
                    : 'text-slate-400 dark:text-slate-500'
                }`}
              >
                {memberProgress.unlockedCount}/{memberProgress.totalAchievements}
              </span>
            </button>
            <button
              type="button"
              role="tab"
              data-testid="sessions-view-leaderboard"
              aria-selected={sessionsViewTab === 'leaderboard'}
              onClick={() => setSessionsViewTab('leaderboard')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                sessionsViewTab === 'leaderboard'
                  ? 'bg-[#6366F1] text-white'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Leaderboard</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => setActivePage('marketplace')}
            className="rounded-xl bg-[#6366F1] px-4 py-2 text-xs sm:text-sm font-semibold text-white shadow-xs hover:bg-[#4F46E5] transition-colors whitespace-nowrap shrink-0 w-fit"
          >
            Book Another Session
          </button>
        </div>
      </div>

      {sessionsViewTab === 'progress' ? (
        <MemberProgressDashboard />
      ) : sessionsViewTab === 'leaderboard' ? (
        <CommunityLeaderboard />
      ) : (
        <>

      {/* Dynamic Summary Cards */}
      <section
        aria-label="Member learning statistics"
        className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4"
      >
        <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs hover:border-[#6366F1]/40 transition-colors">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Upcoming Sessions</span>
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 dark:bg-[#6366F1]/15 text-[#6366F1] dark:text-indigo-400">
              <CalendarCheck2 className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          <p
            data-testid="sessions-stat-upcoming"
            className="mt-2.5 text-2xl font-bold font-mono text-slate-900 dark:text-white tabular-nums"
          >
            {stats.upcoming}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {stats.upcoming} of {MAX_ACTIVE_BOOKINGS} max active booked
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs hover:border-[#10B981]/40 transition-colors">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Completed Sessions</span>
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 dark:bg-emerald-500/15 text-[#10B981] dark:text-emerald-400">
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          <p
            data-testid="sessions-stat-completed"
            className="mt-2.5 text-2xl font-bold font-mono text-[#10B981] dark:text-emerald-400 tabular-nums"
          >
            {stats.completed}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Eligible for 1–5 star rating
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs hover:border-red-400/40 transition-colors">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Cancelled Sessions</span>
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-red-50 dark:bg-red-500/15 text-red-600 dark:text-red-400">
              <Ban className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          <p
            data-testid="sessions-stat-cancelled"
            className="mt-2.5 text-2xl font-bold font-mono text-slate-900 dark:text-white tabular-nums"
          >
            {stats.cancelled}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Refunded to wallet ledger
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs hover:border-[#8B5CF6]/40 transition-colors">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Total Learning Hours</span>
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-violet-50 dark:bg-[#8B5CF6]/15 text-[#8B5CF6] dark:text-violet-400">
              <GraduationCap className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          <p
            data-testid="sessions-stat-hours"
            className="mt-2.5 text-2xl font-bold font-mono text-[#4F46E5] dark:text-indigo-400 tabular-nums"
          >
            {stats.completedHours} hrs
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {stats.upcomingHours > 0
              ? `+${stats.upcomingHours} hrs upcoming booked`
              : 'Completed mentoring duration'}
          </p>
        </div>
      </section>

      {/* Interactive Schedule Calendar (Monthly & Weekly) */}
      <SessionsCalendar
        bookings={learnerBookings}
        memberName={currentMember.name}
        onDownloadIcs={handleDownloadIcs}
        onCancelRequest={(b) => setBookingToCancel(b)}
      />

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Filter sessions by status"
          className="inline-flex flex-wrap items-center gap-1 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-1 shadow-xs"
        >
          {TABS.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                data-testid={`sessions-tab-${tab.id.toLowerCase()}`}
                aria-selected={isActive}
                onClick={() => setActiveTab(tab.id)}
                className={`rounded-lg px-3.5 py-2 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap ${
                  isActive
                    ? 'bg-[#6366F1] text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {tab.label}{' '}
                <span
                  className={`ml-1 font-mono text-xs tabular-nums ${
                    isActive
                      ? 'text-indigo-100'
                      : 'text-slate-400 dark:text-slate-500'
                  }`}
                >
                  ({counts[tab.id]})
                </span>
              </button>
            );
          })}
        </div>

        <span className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
          Showing {filteredBookings.length}{' '}
          {filteredBookings.length === 1 ? 'session' : 'sessions'}
        </span>
      </div>

      {/* Sessions List */}
      {filteredBookings.length === 0 ? (
        <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-12 text-center shadow-xs">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 dark:bg-[#6366F1]/15 text-[#6366F1] dark:text-indigo-400">
            <Calendar className="h-5 w-5" aria-hidden="true" />
          </div>
          <p className="mt-4 text-base font-semibold text-slate-900 dark:text-white">
            No {activeTab === 'All' ? '' : activeTab.toLowerCase() + ' '}
            sessions found for {currentMember.name}
          </p>
          <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto">
            Explore the Skill Marketplace to reserve an upcoming peer mentoring
            session with your time credits.
          </p>
          <button
            type="button"
            onClick={() => setActivePage('marketplace')}
            className="mt-5 rounded-xl bg-[#6366F1] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#4F46E5] transition-colors"
          >
            Explore Skill Marketplace
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {filteredBookings.map((booking) => {
            const existingRating = state.ratings.find(
              (r) => r.bookingId === booking.id,
            );
            const selectedStars = draftStars[booking.id] ?? 0;
            const previewStars = hoveredStars[booking.id] ?? selectedStars;
            const mentor = memberById.get(booking.mentorId);
            const endIso =
              booking.endTime ||
              getSlotEndTime(booking.startTime, booking.durationMinutes);

            const statusBadgeClass =
              booking.status === 'Booked'
                ? 'bg-indigo-50 dark:bg-[#6366F1]/15 text-[#4F46E5] dark:text-indigo-400 border border-indigo-200/80 dark:border-[#6366F1]/30'
                : booking.status === 'Completed'
                  ? 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border border-emerald-200/80 dark:border-emerald-500/30'
                  : 'bg-red-50 dark:bg-red-500/15 text-red-700 dark:text-red-400 border border-red-200/80 dark:border-red-500/30';

            const timeRemainingText =
              booking.status === 'Booked'
                ? formatTimeRemaining(booking.startTime)
                : booking.status === 'Completed'
                  ? 'Session completed'
                  : 'Session cancelled';

            return (
              <article
                key={booking.id}
                data-testid={`session-card-${booking.id}`}
                className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 flex flex-col justify-between gap-4 shadow-xs hover:border-[#6366F1]/40 transition-all duration-150"
              >
                <div className="space-y-3.5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <CategoryIcon category={booking.category} size="sm" />
                      <div className="min-w-0">
                        <p className="font-mono text-xs text-slate-400 dark:text-slate-500 truncate">
                          {booking.category} · {booking.id}
                        </p>
                        <h2 className="mt-0.5 text-lg font-bold text-slate-900 dark:text-white truncate">
                          {booking.skillTitle}
                        </h2>
                      </div>
                    </div>

                    <span
                      className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold whitespace-nowrap shrink-0 ${statusBadgeClass}`}
                    >
                      {booking.status}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs sm:text-sm text-slate-600 dark:text-slate-300 pt-1">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={`inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${
                          mentor?.avatarColor ?? 'bg-[#6366F1] text-white'
                        }`}
                        aria-hidden="true"
                      >
                        {mentor?.initials ??
                          booking.mentorName.slice(0, 2).toUpperCase()}
                      </span>
                      <span className="truncate">
                        Mentor:{' '}
                        <strong className="font-semibold text-slate-800 dark:text-slate-100">
                          {booking.mentorName}
                        </strong>
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <Coins
                        className="h-4 w-4 text-[#8B5CF6] dark:text-violet-400 shrink-0"
                        aria-hidden="true"
                      />
                      <span className="font-mono font-semibold text-slate-800 dark:text-slate-100 tabular-nums">
                        {booking.creditCost}{' '}
                        {booking.creditCost === 1 ? 'credit' : 'credits'} paid
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <Calendar
                        className="h-4 w-4 text-[#6366F1] dark:text-indigo-400 shrink-0"
                        aria-hidden="true"
                      />
                      <span className="tabular-nums">
                        {formatDateTime(booking.startTime)} –{' '}
                        {formatEndTimeOnly(endIso)}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <Clock
                        className="h-4 w-4 text-[#6366F1] dark:text-indigo-400 shrink-0"
                        aria-hidden="true"
                      />
                      <span className="tabular-nums">
                        {booking.durationMinutes} min
                      </span>
                    </div>
                  </div>

                  {/* Time Remaining Indicator */}
                  <div className="flex items-center gap-2 rounded-xl bg-[#F8FAFC] dark:bg-slate-950/60 border border-slate-200/70 dark:border-slate-800 px-3 py-2 text-xs">
                    <Hourglass
                      className="h-3.5 w-3.5 text-[#6366F1] dark:text-indigo-400 shrink-0"
                      aria-hidden="true"
                    />
                    <span className="text-slate-500 dark:text-slate-400">
                      Starts:
                    </span>
                    <span className="font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                      {timeRemainingText}
                    </span>
                  </div>
                </div>

                {/* Action Footer */}
                <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
                  {booking.status === 'Booked' && (
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Cancel &ge;2h before for 100% refund; &lt;2h for 50%
                        floor.
                      </p>
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          data-testid={`download-ics-${booking.id}`}
                          onClick={() => handleDownloadIcs(booking)}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-[#6366F1]/50 hover:text-[#4F46E5] dark:hover:text-indigo-300 transition-colors whitespace-nowrap shrink-0"
                        >
                          <CalendarPlus
                            className="h-3.5 w-3.5"
                            aria-hidden="true"
                          />
                          Download .ics
                        </button>
                        <button
                          type="button"
                          data-testid={`cancel-booking-${booking.id}`}
                          onClick={() => setBookingToCancel(booking)}
                          className="rounded-xl border border-red-200 dark:border-red-500/30 bg-red-50 dark:bg-red-500/15 px-3.5 py-2 text-xs font-semibold text-red-700 dark:text-red-400 hover:bg-red-100 dark:hover:bg-red-500/25 transition-colors whitespace-nowrap shrink-0"
                        >
                          Cancel Booking
                        </button>
                      </div>
                    </div>
                  )}

                  {booking.status === 'Cancelled' && (
                    <p className="text-xs text-slate-600 dark:text-slate-400">
                      Cancelled{' '}
                      {booking.cancelledAt
                        ? `on ${formatDateTime(booking.cancelledAt)}`
                        : ''}{' '}
                      · Refunded{' '}
                      <strong className="font-mono text-[#10B981] dark:text-emerald-400 tabular-nums">
                        +{booking.refundAmount ?? 0} credits
                      </strong>
                    </p>
                  )}

                  {booking.status === 'Completed' && (
                    <div className="space-y-3">
                      {existingRating ? (
                        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-emerald-50/70 dark:bg-emerald-500/10 border border-emerald-200/70 dark:border-emerald-500/25 px-3.5 py-2.5">
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-semibold text-emerald-900 dark:text-emerald-300">
                              Your Rating:
                            </span>
                            <div
                              className="flex items-center gap-0.5"
                              aria-label={`Rated ${existingRating.stars} out of 5 stars`}
                            >
                              {[1, 2, 3, 4, 5].map((star) => (
                                <Star
                                  key={star}
                                  className={`h-4 w-4 ${
                                    star <= existingRating.stars
                                      ? 'fill-amber-400 text-amber-400'
                                      : 'text-slate-300 dark:text-slate-600'
                                  }`}
                                  aria-hidden="true"
                                />
                              ))}
                            </div>
                            <span className="font-mono text-xs font-semibold text-emerald-800 dark:text-emerald-300 tabular-nums ml-1">
                              {existingRating.stars}/5
                            </span>
                          </div>
                          {existingRating.comment && (
                            <p className="text-xs text-slate-600 dark:text-slate-300 italic">
                              &ldquo;{existingRating.comment}&rdquo;
                            </p>
                          )}
                        </div>
                      ) : (
                        <div className="rounded-xl bg-[#F8FAFC] dark:bg-slate-950/50 border border-slate-200/80 dark:border-slate-800 p-3.5 space-y-2.5">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                              Rate this completed session
                            </span>
                            <div className="flex items-center gap-2">
                              <div
                                className="flex items-center gap-0.5"
                                role="group"
                                aria-label={`Select star rating for ${booking.skillTitle}`}
                                onMouseLeave={() =>
                                  setHoveredStars((prev) => {
                                    const next = { ...prev };
                                    delete next[booking.id];
                                    return next;
                                  })
                                }
                              >
                                {[1, 2, 3, 4, 5].map((star) => (
                                  <button
                                    key={star}
                                    type="button"
                                    data-testid={`rate-${booking.id}-star-${star}`}
                                    aria-label={`Rate ${star} ${star === 1 ? 'star' : 'stars'}`}
                                    onMouseEnter={() =>
                                      setHoveredStars((prev) => ({
                                        ...prev,
                                        [booking.id]: star,
                                      }))
                                    }
                                    onClick={() =>
                                      setDraftStars((prev) => ({
                                        ...prev,
                                        [booking.id]: star,
                                      }))
                                    }
                                    className="p-1 rounded-md hover:bg-white dark:hover:bg-slate-800 transition-colors"
                                  >
                                    <Star
                                      className={`h-5 w-5 transition-transform duration-100 ${
                                        star <= previewStars
                                          ? 'fill-amber-400 text-amber-400 scale-105'
                                          : 'text-slate-300 dark:text-slate-600'
                                      }`}
                                      aria-hidden="true"
                                    />
                                  </button>
                                ))}
                              </div>
                              <span
                                className={`font-mono text-xs font-semibold tabular-nums min-w-[2.4rem] text-right transition-opacity ${
                                  previewStars > 0
                                    ? 'text-[#4F46E5] dark:text-indigo-400 opacity-100'
                                    : 'text-slate-400 opacity-0'
                                }`}
                                aria-hidden={previewStars === 0}
                              >
                                {previewStars > 0 ? `${previewStars}/5` : '0/5'}
                              </span>
                            </div>
                          </div>

                          <div className="flex flex-col sm:flex-row gap-2">
                            <input
                              type="text"
                              aria-label={`Optional review comment for ${booking.skillTitle}`}
                              value={draftComments[booking.id] ?? ''}
                              onChange={(e) =>
                                setDraftComments((prev) => ({
                                  ...prev,
                                  [booking.id]: e.target.value,
                                }))
                              }
                              placeholder="Optional feedback for the mentor..."
                              className="flex-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs text-slate-800 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-[#6366F1] focus:outline-none"
                            />
                            <button
                              type="button"
                              data-testid={`submit-rating-${booking.id}`}
                              onClick={() => handleRatingSubmit(booking.id)}
                              className="rounded-lg bg-[#6366F1] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#4F46E5] transition-colors whitespace-nowrap shrink-0"
                            >
                              Submit Rating
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Cancellation Confirmation Dialog */}
      <ConfirmDialog
        open={Boolean(bookingToCancel)}
        title="Cancel Booked Session?"
        description={
          bookingToCancel
            ? `Are you sure you want to cancel "${bookingToCancel.skillTitle}" with ${bookingToCancel.mentorName}?`
            : ''
        }
        details={
          bookingToCancel && cancelPreview ? (
            <div className="space-y-1.5 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-600 dark:text-slate-400">
                  Booking ID
                </span>
                <span className="font-mono font-semibold text-slate-900 dark:text-white">
                  {bookingToCancel.id}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-600 dark:text-slate-400">
                  Scheduled Start
                </span>
                <span className="font-medium text-slate-900 dark:text-white tabular-nums">
                  {formatDateTime(bookingToCancel.startTime)}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-600 dark:text-slate-400">
                  Original Cost
                </span>
                <span className="font-mono font-semibold text-slate-900 dark:text-white tabular-nums">
                  {bookingToCancel.creditCost} credits
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-600 dark:text-slate-400">
                  Policy Applied
                </span>
                <span className="font-semibold text-slate-900 dark:text-white text-right">
                  {cancelPreview.policy === 'full'
                    ? 'At least 2 hours before start (100%)'
                    : 'Less than 2 hours before start (50% floor)'}
                </span>
              </div>
              <div className="pt-1.5 border-t border-slate-200/80 dark:border-slate-800 flex items-center justify-between">
                <span className="font-semibold text-slate-900 dark:text-white">
                  Exact Refund Amount
                </span>
                <span
                  data-testid="cancel-exact-refund"
                  className="font-mono font-bold text-[#10B981] dark:text-emerald-400 tabular-nums"
                >
                  +{cancelPreview.refundAmount}{' '}
                  {cancelPreview.refundAmount === 1 ? 'credit' : 'credits'}
                </span>
              </div>
            </div>
          ) : null
        }
        confirmLabel="Confirm Cancellation"
        cancelLabel="Keep Booking"
        tone="danger"
        onCancel={() => setBookingToCancel(null)}
        onConfirm={() => {
          if (bookingToCancel) {
            cancelBooking(bookingToCancel.id);
            setBookingToCancel(null);
          }
        }}
      />
        </>
      )}
    </div>
  );
}
