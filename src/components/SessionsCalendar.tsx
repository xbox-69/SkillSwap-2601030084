import { useMemo, useState } from 'react';
import {
  Calendar as CalendarIcon,
  CalendarPlus,
  ChevronLeft,
  ChevronRight,
  Clock,
} from 'lucide-react';
import { Booking } from '../types/skillswap';
import { formatDateTime } from '../utils/skillSwapEngine';

export type CalendarViewMode = 'month' | 'week';

interface SessionsCalendarProps {
  bookings: Booking[];
  memberName: string;
  onDownloadIcs: (booking: Booking) => void;
  onCancelRequest?: (booking: Booking) => void;
}

const WEEKDAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function toLocalDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getStartOfWeek(date: Date): Date {
  const copy = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  copy.setDate(copy.getDate() - copy.getDay());
  return copy;
}

function formatShortTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleTimeString(undefined, {
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function SessionsCalendar({
  bookings,
  memberName,
  onDownloadIcs,
  onCancelRequest,
}: SessionsCalendarProps) {
  const [viewMode, setViewMode] = useState<CalendarViewMode>('month');
  const [cursorDate, setCursorDate] = useState<Date>(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate());
  });
  const [selectedDayKey, setSelectedDayKey] = useState<string>(() =>
    toLocalDateKey(new Date()),
  );

  // Highlight Booked & Completed sessions on the calendar
  const calendarBookings = useMemo(
    () =>
      bookings
        .filter((b) => b.status === 'Booked' || b.status === 'Completed')
        .slice()
        .sort(
          (a, b) =>
            new Date(a.startTime).getTime() - new Date(b.startTime).getTime(),
        ),
    [bookings],
  );

  const bookingsByDay = useMemo(() => {
    const map = new Map<string, Booking[]>();
    for (const b of calendarBookings) {
      const dt = new Date(b.startTime);
      if (Number.isNaN(dt.getTime())) continue;
      const key = toLocalDateKey(dt);
      const list = map.get(key);
      if (list) list.push(b);
      else map.set(key, [b]);
    }
    return map;
  }, [calendarBookings]);

  const monthDays = useMemo(() => {
    const year = cursorDate.getFullYear();
    const month = cursorDate.getMonth();
    const firstOfMonth = new Date(year, month, 1);
    const startCell = getStartOfWeek(firstOfMonth);

    return Array.from({ length: 42 }, (_, i) => {
      const d = new Date(
        startCell.getFullYear(),
        startCell.getMonth(),
        startCell.getDate() + i,
      );
      return {
        date: d,
        key: toLocalDateKey(d),
        inCurrentMonth: d.getMonth() === month,
      };
    });
  }, [cursorDate]);

  const weekDays = useMemo(() => {
    const start = getStartOfWeek(cursorDate);
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(
        start.getFullYear(),
        start.getMonth(),
        start.getDate() + i,
      );
      return {
        date: d,
        key: toLocalDateKey(d),
        inCurrentMonth: d.getMonth() === cursorDate.getMonth(),
      };
    });
  }, [cursorDate]);

  const todayKey = toLocalDateKey(new Date());

  const periodHeading = useMemo(() => {
    if (viewMode === 'month') {
      return cursorDate.toLocaleDateString(undefined, {
        month: 'long',
        year: 'numeric',
      });
    }
    const start = weekDays[0].date;
    const end = weekDays[6].date;
    const startStr = start.toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
    });
    const endStr = end.toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
    return `${startStr} – ${endStr}`;
  }, [viewMode, cursorDate, weekDays]);

  const shiftPeriod = (direction: -1 | 1) => {
    setCursorDate((prev) => {
      if (viewMode === 'month') {
        return new Date(prev.getFullYear(), prev.getMonth() + direction, 1);
      }
      return new Date(
        prev.getFullYear(),
        prev.getMonth(),
        prev.getDate() + direction * 7,
      );
    });
  };

  const jumpToday = () => {
    const now = new Date();
    const clean = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    setCursorDate(clean);
    setSelectedDayKey(toLocalDateKey(clean));
  };

  const selectedDayBookings = bookingsByDay.get(selectedDayKey) ?? [];

  const selectedDayLabel = useMemo(() => {
    const [y, m, d] = selectedDayKey.split('-').map(Number);
    if (!y || !m || !d) return selectedDayKey;
    return new Date(y, m - 1, d).toLocaleDateString(undefined, {
      weekday: 'long',
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  }, [selectedDayKey]);

  return (
    <section
      data-testid="sessions-calendar-section"
      aria-label="Interactive learning schedule calendar"
      className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-xs space-y-5"
    >
      {/* Calendar Header Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <CalendarIcon
              className="h-4 w-4 text-[#6366F1] dark:text-indigo-400"
              aria-hidden="true"
            />
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Learning Schedule Calendar
            </h2>
          </div>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Showing {memberName}&apos;s booked and completed sessions. Select any day to inspect or export events.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-between lg:justify-end gap-2.5">
          {/* Legend */}
          <div className="flex items-center gap-3 text-xs text-slate-600 dark:text-slate-300 mr-1">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#6366F1]" aria-hidden="true" />
              Booked
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#10B981]" aria-hidden="true" />
              Completed
            </span>
          </div>

          {/* Month / Week Switcher */}
          <div
            role="group"
            aria-label="Calendar view mode"
            className="inline-flex items-center rounded-xl border border-slate-200/80 dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-950 p-1"
          >
            <button
              type="button"
              data-testid="calendar-view-month"
              onClick={() => setViewMode('month')}
              aria-pressed={viewMode === 'month'}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                viewMode === 'month'
                  ? 'bg-[#6366F1] text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Monthly
            </button>
            <button
              type="button"
              data-testid="calendar-view-week"
              onClick={() => setViewMode('week')}
              aria-pressed={viewMode === 'week'}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                viewMode === 'week'
                  ? 'bg-[#6366F1] text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Weekly
            </button>
          </div>

          {/* Period Navigation */}
          <div className="inline-flex items-center gap-1 rounded-xl border border-slate-200/80 dark:border-slate-700 bg-white dark:bg-slate-950 p-1">
            <button
              type="button"
              onClick={() => shiftPeriod(-1)}
              aria-label={viewMode === 'month' ? 'Previous month' : 'Previous week'}
              className="rounded-lg p-1.5 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={jumpToday}
              className="rounded-lg px-2.5 py-1 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              Today
            </button>
            <button
              type="button"
              onClick={() => shiftPeriod(1)}
              aria-label={viewMode === 'month' ? 'Next month' : 'Next week'}
              className="rounded-lg p-1.5 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Calendar Grid */}
        <div className="xl:col-span-8 space-y-2.5">
          <p className="text-sm font-bold text-slate-900 dark:text-white">
            {periodHeading}
          </p>

          {viewMode === 'month' ? (
            <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 overflow-hidden">
              <div className="grid grid-cols-7 bg-[#F8FAFC] dark:bg-slate-950/60 border-b border-slate-200/80 dark:border-slate-800">
                {WEEKDAY_LABELS.map((day) => (
                  <div
                    key={day}
                    className="py-2 text-center text-[11px] font-semibold text-slate-500 dark:text-slate-400"
                  >
                    {day}
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-7 divide-x divide-y divide-slate-100 dark:divide-slate-800/80">
                {monthDays.map((cell) => {
                  const daySessions = bookingsByDay.get(cell.key) ?? [];
                  const isToday = cell.key === todayKey;
                  const isSelected = cell.key === selectedDayKey;
                  const hasBooked = daySessions.some((s) => s.status === 'Booked');
                  const hasCompleted = daySessions.some((s) => s.status === 'Completed');

                  return (
                    <button
                      key={cell.key}
                      type="button"
                      onClick={() => setSelectedDayKey(cell.key)}
                      aria-label={`${cell.date.toDateString()}, ${daySessions.length} sessions`}
                      className={`min-h-[68px] sm:min-h-[82px] p-1.5 text-left flex flex-col justify-between transition-colors ${
                        isSelected
                          ? 'bg-indigo-50/80 dark:bg-[#6366F1]/15 ring-1 ring-inset ring-[#6366F1]'
                          : cell.inCurrentMonth
                            ? 'bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                            : 'bg-slate-50/70 dark:bg-slate-950/40 text-slate-400 dark:text-slate-600 hover:bg-slate-100/60 dark:hover:bg-slate-900/60'
                      }`}
                    >
                      <div className="flex items-center justify-between w-full">
                        <span
                          className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-mono tabular-nums ${
                            isToday
                              ? 'bg-[#6366F1] text-white font-bold'
                              : cell.inCurrentMonth
                                ? 'text-slate-800 dark:text-slate-200 font-medium'
                                : 'text-slate-400 dark:text-slate-600'
                          }`}
                        >
                          {cell.date.getDate()}
                        </span>

                        {(hasBooked || hasCompleted) && (
                          <span className="flex items-center gap-0.5 sm:hidden">
                            {hasBooked && (
                              <span className="h-1.5 w-1.5 rounded-full bg-[#6366F1]" />
                            )}
                            {hasCompleted && (
                              <span className="h-1.5 w-1.5 rounded-full bg-[#10B981]" />
                            )}
                          </span>
                        )}
                      </div>

                      <div className="hidden sm:flex flex-col gap-1 mt-1 w-full">
                        {daySessions.slice(0, 2).map((s) => (
                          <span
                            key={s.id}
                            className={`block truncate rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                              s.status === 'Booked'
                                ? 'bg-indigo-100/80 dark:bg-[#6366F1]/25 text-[#4338CA] dark:text-indigo-200'
                                : 'bg-emerald-100/80 dark:bg-emerald-500/20 text-emerald-800 dark:text-emerald-300'
                            }`}
                          >
                            {formatShortTime(s.startTime)} {s.skillTitle}
                          </span>
                        ))}
                        {daySessions.length > 2 && (
                          <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400 pl-1">
                            +{daySessions.length - 2} more
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div
              data-testid="calendar-weekly-grid"
              className="grid grid-cols-1 sm:grid-cols-7 gap-2"
            >
              {weekDays.map((cell) => {
                const daySessions = bookingsByDay.get(cell.key) ?? [];
                const isToday = cell.key === todayKey;
                const isSelected = cell.key === selectedDayKey;
                return (
                  <button
                    key={cell.key}
                    type="button"
                    onClick={() => setSelectedDayKey(cell.key)}
                    className={`rounded-xl border p-3 text-left flex flex-col gap-2 min-h-[120px] transition-colors ${
                      isSelected
                        ? 'border-[#6366F1] bg-indigo-50/70 dark:bg-[#6366F1]/15'
                        : 'border-slate-200/80 dark:border-slate-800 bg-[#F8FAFC]/60 dark:bg-slate-950/50 hover:border-[#6366F1]/40'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                        {WEEKDAY_LABELS[cell.date.getDay()]}
                      </span>
                      <span
                        className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-mono tabular-nums ${
                          isToday
                            ? 'bg-[#6366F1] text-white font-bold'
                            : 'text-slate-800 dark:text-slate-200 font-semibold'
                        }`}
                      >
                        {cell.date.getDate()}
                      </span>
                    </div>

                    {daySessions.length === 0 ? (
                      <p className="text-[11px] text-slate-400 dark:text-slate-600 mt-auto">
                        Open
                      </p>
                    ) : (
                      <div className="space-y-1.5">
                        {daySessions.map((s) => (
                          <div
                            key={s.id}
                            className={`rounded-lg px-2 py-1 text-[11px] font-semibold ${
                              s.status === 'Booked'
                                ? 'bg-indigo-100/90 dark:bg-[#6366F1]/25 text-[#4338CA] dark:text-indigo-200'
                                : 'bg-emerald-100/90 dark:bg-emerald-500/20 text-emerald-800 dark:text-emerald-300'
                            }`}
                          >
                            <p className="truncate">{s.skillTitle}</p>
                            <p className="text-[10px] opacity-80 font-mono tabular-nums">
                              {formatShortTime(s.startTime)}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Selected Date Agenda Drawer */}
        <aside className="xl:col-span-4 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-950/60 p-4 flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div>
              <p className="text-[11px] font-semibold text-[#6366F1] dark:text-indigo-400 uppercase tracking-wider">
                Selected Day
              </p>
              <h3 className="mt-0.5 text-sm font-bold text-slate-900 dark:text-white">
                {selectedDayLabel}
              </h3>
            </div>

            {selectedDayBookings.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 p-5 text-center">
                <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  No sessions scheduled on this date
                </p>
                <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                  Click any highlighted indigo or emerald date to inspect booked or completed sessions.
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {selectedDayBookings.map((b) => (
                  <div
                    key={b.id}
                    className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                          {b.skillTitle}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                          Mentor: {b.mentorName} · {b.id}
                        </p>
                      </div>
                      <span
                        className={`rounded-md px-2 py-0.5 text-[10px] font-semibold shrink-0 ${
                          b.status === 'Booked'
                            ? 'bg-indigo-50 dark:bg-[#6366F1]/15 text-[#4F46E5] dark:text-indigo-300'
                            : 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                        }`}
                      >
                        {b.status}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 text-[11px] text-slate-600 dark:text-slate-300 tabular-nums">
                      <Clock className="h-3 w-3 text-[#6366F1]" aria-hidden="true" />
                      <span>
                        {formatDateTime(b.startTime)} ({b.durationMinutes} min)
                      </span>
                    </div>

                    {b.status === 'Booked' && (
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => onDownloadIcs(b)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-1 text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:border-[#6366F1]/50 hover:text-[#4F46E5] dark:hover:text-indigo-300 transition-colors"
                        >
                          <CalendarPlus className="h-3 w-3" aria-hidden="true" />
                          .ics
                        </button>
                        {onCancelRequest && (
                          <button
                            type="button"
                            onClick={() => onCancelRequest(b)}
                            className="rounded-lg border border-red-200 dark:border-red-500/30 bg-red-50 dark:bg-red-500/10 px-2.5 py-1 text-[11px] font-semibold text-red-700 dark:text-red-400 hover:bg-red-100 dark:hover:bg-red-500/20 transition-colors"
                          >
                            Cancel
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="pt-3 border-t border-slate-200/80 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400">
            Active &amp; completed events:{' '}
            <strong className="font-mono text-slate-800 dark:text-slate-200 tabular-nums">
              {calendarBookings.length}
            </strong>
          </div>
        </aside>
      </div>
    </section>
  );
}
