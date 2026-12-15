import { useEffect, useMemo, useState } from 'react';
import {
  Award,
  BookOpen,
  CalendarCheck2,
  CheckCircle2,
  Clock,
  Coins,
  Plus,
  Search,
  Star,
  X,
} from 'lucide-react';
import { useSkillSwap } from '../context/SkillSwapContext';
import { BookingStatus, SkillOffer } from '../types/skillswap';
import {
  formatDateTime,
  formatTimeRemaining,
  getMentorAnalytics,
} from '../utils/skillSwapEngine';
import { MentorAnalyticsCharts } from './MentorAnalyticsCharts';
import { MentorManageSkills } from './MentorManageSkills';
import { MentorOfferFormModal } from './MentorOfferFormModal';

type ScheduleFilter = 'All' | BookingStatus;
type MentorWorkspaceSection = 'all' | 'analytics' | 'schedule' | 'skills';

export function MentorDeskPage() {
  const {
    state,
    currentMember,
    openSessionsTab,
    createOffer,
    updateOffer,
    completeBooking,
  } = useSkillSwap();

  const [nowMs, setNowMs] = useState(() => Date.now());
  const [activeSection, setActiveSection] =
    useState<MentorWorkspaceSection>('all');
  const [scheduleFilter, setScheduleFilter] = useState<ScheduleFilter>('All');
  const [scheduleQuery, setScheduleQuery] = useState('');

  const [offerModalState, setOfferModalState] = useState<{
    open: boolean;
    mode: 'create' | 'edit';
    offer: SkillOffer | null;
  }>({ open: false, mode: 'create', offer: null });

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 30_000);
    return () => window.clearInterval(id);
  }, []);

  const memberById = useMemo(() => {
    const map = new Map<string, (typeof state.members)[number]>();
    for (const m of state.members) map.set(m.id, m);
    return map;
  }, [state.members]);

  const analytics = useMemo(
    () => getMentorAnalytics(state, currentMember.id, nowMs),
    [state, currentMember.id, nowMs],
  );

  // Chronological teaching schedule sorted by start time
  const teachingSchedule = useMemo(
    () =>
      state.bookings
        .filter((b) => b.mentorId === currentMember.id)
        .slice()
        .sort(
          (a, b) =>
            new Date(a.startTime).getTime() - new Date(b.startTime).getTime(),
        ),
    [state.bookings, currentMember.id],
  );

  const scheduleCounts = useMemo(() => {
    const counts: Record<ScheduleFilter, number> = {
      All: teachingSchedule.length,
      Booked: 0,
      Completed: 0,
      Cancelled: 0,
    };
    for (const b of teachingSchedule) {
      counts[b.status] += 1;
    }
    return counts;
  }, [teachingSchedule]);

  const filteredSchedule = useMemo(() => {
    const q = scheduleQuery.trim().toLowerCase();
    return teachingSchedule.filter((b) => {
      if (scheduleFilter !== 'All' && b.status !== scheduleFilter) {
        return false;
      }
      if (!q) return true;
      return (
        b.learnerName.toLowerCase().includes(q) ||
        b.skillTitle.toLowerCase().includes(q) ||
        b.id.toLowerCase().includes(q)
      );
    });
  }, [teachingSchedule, scheduleFilter, scheduleQuery]);

  const showAnalytics =
    activeSection === 'all' || activeSection === 'analytics';
  const showSchedule =
    activeSection === 'all' || activeSection === 'schedule';
  const showSkills = activeSection === 'all' || activeSection === 'skills';

  return (
    <div className="space-y-8">
      {/* Header & Workspace Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white [text-wrap:balance]">
            Mentor Desk
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            Performance analytics, teaching schedule, and skill portfolio for{' '}
            <strong className="font-semibold text-slate-900 dark:text-white">
              {currentMember.name}
            </strong>
            .
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div
            role="group"
            aria-label="Mentor desk workspace views"
            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-1"
          >
            {(
              [
                { id: 'all', label: 'Overview' },
                { id: 'analytics', label: 'Analytics' },
                { id: 'schedule', label: 'Schedule' },
                { id: 'skills', label: 'My Skills' },
              ] as const
            ).map((tab) => {
              const active = activeSection === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveSection(tab.id)}
                  aria-pressed={active}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-[#6366F1] text-white'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            data-testid="mentor-progress-btn"
            onClick={() => openSessionsTab('progress')}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200 hover:border-[#6366F1]/50 hover:text-[#4F46E5] dark:hover:text-indigo-300 transition-colors whitespace-nowrap shrink-0"
          >
            <Award className="h-4 w-4 text-[#6366F1] dark:text-indigo-400" aria-hidden="true" />
            <span>Progress &amp; Badges</span>
          </button>

          <button
            type="button"
            data-testid="mentor-create-offer-btn"
            onClick={() =>
              setOfferModalState({ open: true, mode: 'create', offer: null })
            }
            className="inline-flex items-center gap-2 rounded-xl bg-[#6366F1] px-4 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-[#4F46E5] transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Create Skill Offer</span>
          </button>
        </div>
      </div>

      {/* 6 Summary KPI Cards */}
      <section
        aria-label="Mentor summary metrics"
        className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4"
      >
        <div
          data-testid="mentor-kpi-credits"
          className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5"
        >
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Credits Earned</span>
            <Coins
              className="h-4 w-4 text-[#10B981] dark:text-emerald-400 shrink-0"
              aria-hidden="true"
            />
          </div>
          <p className="mt-2.5 text-2xl font-bold font-mono text-[#10B981] dark:text-emerald-400 tabular-nums">
            +{analytics.totalCreditsEarned}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            From teaching
          </p>
        </div>

        <div
          data-testid="mentor-kpi-active-offers"
          className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5"
        >
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Active Offers</span>
            <BookOpen
              className="h-4 w-4 text-[#6366F1] dark:text-indigo-400 shrink-0"
              aria-hidden="true"
            />
          </div>
          <p className="mt-2.5 text-2xl font-bold font-mono text-slate-900 dark:text-white tabular-nums">
            {analytics.activeOffersCount}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            of {analytics.totalOffersCount} published
          </p>
        </div>

        <div
          data-testid="mentor-kpi-upcoming"
          className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5"
        >
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Upcoming Sessions</span>
            <CalendarCheck2
              className="h-4 w-4 text-[#8B5CF6] dark:text-violet-400 shrink-0"
              aria-hidden="true"
            />
          </div>
          <p className="mt-2.5 text-2xl font-bold font-mono text-slate-900 dark:text-white tabular-nums">
            {analytics.upcomingSessionsCount}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Booked by learners
          </p>
        </div>

        <div
          data-testid="mentor-kpi-completed"
          className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5"
        >
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Completed Sessions</span>
            <CheckCircle2
              className="h-4 w-4 text-[#10B981] dark:text-emerald-400 shrink-0"
              aria-hidden="true"
            />
          </div>
          <p className="mt-2.5 text-2xl font-bold font-mono text-slate-900 dark:text-white tabular-nums">
            {analytics.completedSessionsCount}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Verified taught
          </p>
        </div>

        <div
          data-testid="mentor-kpi-rating"
          className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5"
        >
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Average Rating</span>
            <Star
              className={`h-4 w-4 shrink-0 ${
                analytics.totalRatingsCount > 0
                  ? 'fill-amber-400 text-amber-400'
                  : 'text-slate-300 dark:text-slate-600'
              }`}
              aria-hidden="true"
            />
          </div>
          <p className="mt-2.5 text-2xl font-bold font-mono text-slate-900 dark:text-white tabular-nums">
            {analytics.totalRatingsCount > 0
              ? analytics.averageRating.toFixed(1)
              : 'New'}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {analytics.totalRatingsCount}{' '}
            {analytics.totalRatingsCount === 1 ? 'rating' : 'ratings'}
          </p>
        </div>

        <div
          data-testid="mentor-kpi-hours"
          className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5"
        >
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Teaching Hours</span>
            <Clock
              className="h-4 w-4 text-[#6366F1] dark:text-indigo-400 shrink-0"
              aria-hidden="true"
            />
          </div>
          <p className="mt-2.5 text-2xl font-bold font-mono text-slate-900 dark:text-white tabular-nums">
            {analytics.totalTeachingHours}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {analytics.totalTeachingMinutes} min logged
          </p>
        </div>
      </section>

      {/* Analytics Charts */}
      {showAnalytics && (
        <MentorAnalyticsCharts
          analytics={analytics}
          mentorName={currentMember.name}
        />
      )}

      {/* Teaching Schedule */}
      {showSchedule && (
        <section
          data-testid="mentor-teaching-schedule"
          aria-label="Teaching schedule"
          className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden"
        >
          <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                  Teaching Schedule
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Sorted chronologically by start time. Sessions can be completed only by you, only while Booked, and only after their start time.
                </p>
              </div>
              <span className="font-mono text-xs text-slate-600 dark:text-slate-400 tabular-nums">
                Showing {filteredSchedule.length} of {teachingSchedule.length}
              </span>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div
                role="group"
                aria-label="Filter teaching schedule by status"
                className="flex flex-wrap items-center gap-1.5"
              >
                {(
                  [
                    { id: 'All', label: 'All' },
                    { id: 'Booked', label: 'Upcoming' },
                    { id: 'Completed', label: 'Completed' },
                    { id: 'Cancelled', label: 'Cancelled' },
                  ] as const
                ).map((tab) => {
                  const active = scheduleFilter === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setScheduleFilter(tab.id)}
                      aria-pressed={active}
                      className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                        active
                          ? 'bg-[#6366F1] text-white'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200/80 dark:hover:bg-slate-700'
                      }`}
                    >
                      <span>{tab.label}</span>
                      <span
                        className={`font-mono text-[11px] tabular-nums ${
                          active
                            ? 'text-indigo-100'
                            : 'text-slate-400 dark:text-slate-500'
                        }`}
                      >
                        {scheduleCounts[tab.id]}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="relative sm:w-64">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={scheduleQuery}
                  onChange={(e) => setScheduleQuery(e.target.value)}
                  placeholder="Search learner, skill, booking ID..."
                  aria-label="Search teaching schedule"
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-950 pl-8 pr-8 py-2 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#6366F1]/40"
                />
                {scheduleQuery && (
                  <button
                    type="button"
                    onClick={() => setScheduleQuery('')}
                    aria-label="Clear schedule search"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>
            </div>
          </div>

          {teachingSchedule.length === 0 ? (
            <div className="p-12 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 dark:bg-[#6366F1]/15 text-[#6366F1] dark:text-indigo-400">
                <CalendarCheck2 className="h-5 w-5" aria-hidden="true" />
              </div>
              <p className="mt-4 text-sm font-semibold text-slate-900 dark:text-white">
                No teaching sessions scheduled for {currentMember.name} yet
              </p>
              <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                When learners reserve one of your skill slots, their booking appears here sorted by start time.
              </p>
            </div>
          ) : filteredSchedule.length === 0 ? (
            <div className="p-10 text-center">
              <p className="text-sm font-semibold text-slate-900 dark:text-white">
                No sessions match your schedule filter
              </p>
              <button
                type="button"
                onClick={() => {
                  setScheduleFilter('All');
                  setScheduleQuery('');
                }}
                className="mt-3 rounded-xl border border-slate-200 dark:border-slate-700 px-3.5 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                Reset Schedule Filters
              </button>
            </div>
          ) : (
            <>
              {/* Mobile Cards */}
              <div className="divide-y divide-slate-100 dark:divide-slate-800 md:hidden">
                {filteredSchedule.map((booking) => {
                  const hasStarted =
                    nowMs >= new Date(booking.startTime).getTime();
                  const learner = memberById.get(booking.learnerId);

                  const statusTextClass =
                    booking.status === 'Booked'
                      ? 'text-[#4F46E5] dark:text-indigo-400'
                      : booking.status === 'Completed'
                        ? 'text-[#10B981] dark:text-emerald-400'
                        : 'text-red-600 dark:text-red-400';

                  return (
                    <div
                      key={booking.id}
                      data-testid={`incoming-booking-mobile-${booking.id}`}
                      className="p-4 space-y-3"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${
                              learner?.avatarColor ?? 'bg-[#6366F1] text-white'
                            }`}
                            aria-hidden="true"
                          >
                            {learner?.initials ??
                              booking.learnerName.slice(0, 2).toUpperCase()}
                          </span>
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                              {booking.learnerName}
                            </p>
                            <p className="text-xs text-slate-600 dark:text-slate-400 truncate">
                              {booking.skillTitle}
                            </p>
                          </div>
                        </div>
                        <span
                          className={`text-xs font-semibold whitespace-nowrap shrink-0 ${statusTextClass}`}
                        >
                          {booking.status}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-400">
                        <span className="tabular-nums">
                          {formatDateTime(booking.startTime)} · {booking.durationMinutes}m
                        </span>
                        <span className="font-mono font-semibold text-[#4F46E5] dark:text-indigo-400 tabular-nums">
                          {booking.creditCost}{' '}
                          {booking.creditCost === 1 ? 'credit' : 'credits'}
                        </span>
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-1">
                        <span className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                          {booking.status === 'Booked'
                            ? hasStarted
                              ? 'Ready to complete'
                              : formatTimeRemaining(booking.startTime, nowMs)
                            : booking.id}
                        </span>
                        {booking.status === 'Booked' ? (
                          <button
                            type="button"
                            onClick={() => completeBooking(booking.id)}
                            className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                              hasStarted
                                ? 'bg-[#10B981] text-white hover:bg-emerald-600'
                                : 'border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700'
                            }`}
                          >
                            Mark as Completed
                          </button>
                        ) : (
                          <span className="text-xs text-slate-400 dark:text-slate-500">
                            {booking.status === 'Completed'
                              ? 'Credited'
                              : 'Cancelled'}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Desktop Table */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-100 dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-950/60 text-xs font-semibold text-slate-600 dark:text-slate-300">
                      <th className="py-3 px-4 sm:px-6 whitespace-nowrap">
                        Learner
                      </th>
                      <th className="py-3 px-4 whitespace-nowrap">Skill Title</th>
                      <th className="py-3 px-4 whitespace-nowrap">Booking ID</th>
                      <th className="py-3 px-4 whitespace-nowrap">Start Time</th>
                      <th className="py-3 px-4 whitespace-nowrap">Duration</th>
                      <th className="py-3 px-4 whitespace-nowrap">Credits</th>
                      <th className="py-3 px-4 whitespace-nowrap">Status</th>
                      <th className="py-3 px-4 sm:px-6 text-right whitespace-nowrap">
                        Action
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                    {filteredSchedule.map((booking) => {
                      const hasStarted =
                        nowMs >= new Date(booking.startTime).getTime();
                      const learner = memberById.get(booking.learnerId);

                      const statusTextClass =
                        booking.status === 'Booked'
                          ? 'text-[#4F46E5] dark:text-indigo-400'
                          : booking.status === 'Completed'
                            ? 'text-[#10B981] dark:text-emerald-400'
                            : 'text-red-600 dark:text-red-400';

                      return (
                        <tr
                          key={booking.id}
                          data-testid={`incoming-booking-${booking.id}`}
                          className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                        >
                          <td className="py-3.5 px-4 sm:px-6 font-semibold text-slate-900 dark:text-white whitespace-nowrap">
                            <span className="inline-flex items-center gap-2">
                              <span
                                className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${
                                  learner?.avatarColor ??
                                  'bg-[#6366F1] text-white'
                                }`}
                                aria-hidden="true"
                              >
                                {learner?.initials ??
                                  booking.learnerName.slice(0, 2).toUpperCase()}
                              </span>
                              <span>{booking.learnerName}</span>
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-slate-800 dark:text-slate-200 whitespace-nowrap">
                            {booking.skillTitle}
                          </td>
                          <td className="py-3.5 px-4 font-mono text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
                            {booking.id}
                          </td>
                          <td className="py-3.5 px-4 text-xs text-slate-700 dark:text-slate-300 whitespace-nowrap tabular-nums">
                            <div>{formatDateTime(booking.startTime)}</div>
                            {booking.status === 'Booked' && (
                              <div
                                className={`text-[11px] font-mono mt-0.5 ${
                                  hasStarted
                                    ? 'text-[#10B981] dark:text-emerald-400 font-semibold'
                                    : 'text-slate-400 dark:text-slate-500'
                                }`}
                              >
                                {hasStarted
                                  ? 'Ready to complete'
                                  : formatTimeRemaining(
                                      booking.startTime,
                                      nowMs,
                                    )}
                              </div>
                            )}
                          </td>
                          <td className="py-3.5 px-4 text-xs text-slate-600 dark:text-slate-400 whitespace-nowrap tabular-nums">
                            {booking.durationMinutes} min
                          </td>
                          <td className="py-3.5 px-4 font-mono text-xs font-semibold text-[#4F46E5] dark:text-indigo-400 whitespace-nowrap tabular-nums">
                            {booking.creditCost}{' '}
                            {booking.creditCost === 1 ? 'credit' : 'credits'}
                          </td>
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <span
                              className={`text-xs font-semibold ${statusTextClass}`}
                            >
                              {booking.status}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 sm:px-6 text-right whitespace-nowrap">
                            {booking.status === 'Booked' ? (
                              <button
                                type="button"
                                data-testid={`complete-booking-btn-${booking.id}`}
                                onClick={() => completeBooking(booking.id)}
                                className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                                  hasStarted
                                    ? 'bg-[#10B981] text-white hover:bg-emerald-600 shadow-xs'
                                    : 'border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700'
                                }`}
                              >
                                Mark as Completed
                              </button>
                            ) : (
                              <span className="text-xs text-slate-400 dark:text-slate-500">
                                {booking.status === 'Completed'
                                  ? 'Credited'
                                  : 'Cancelled'}
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </section>
      )}

      {/* Manage My Skills */}
      {showSkills && (
        <MentorManageSkills
          offerPerformance={analytics.offerPerformance}
          memberById={memberById}
          nowMs={nowMs}
          onCreateNew={() =>
            setOfferModalState({ open: true, mode: 'create', offer: null })
          }
          onEditOffer={(offer) =>
            setOfferModalState({ open: true, mode: 'edit', offer })
          }
        />
      )}

      {/* Create / Edit Offer Modal */}
      {offerModalState.open && (
        <MentorOfferFormModal
          mode={offerModalState.mode}
          mentor={currentMember}
          initialOffer={offerModalState.offer}
          onClose={() =>
            setOfferModalState({ open: false, mode: 'create', offer: null })
          }
          onCreate={createOffer}
          onUpdate={updateOffer}
        />
      )}
    </div>
  );
}
