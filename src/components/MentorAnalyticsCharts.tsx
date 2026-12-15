import { useMemo, useState } from 'react';
import { BarChart3, CalendarCheck2, Star, TrendingUp } from 'lucide-react';
import {
  formatDateTime,
  MentorAnalyticsSummary,
} from '../utils/skillSwapEngine';

type OfferMetricMode = 'credits' | 'completed' | 'rating' | 'slots';

interface MentorAnalyticsChartsProps {
  analytics: MentorAnalyticsSummary;
  mentorName: string;
}

export function MentorAnalyticsCharts({
  analytics,
  mentorName,
}: MentorAnalyticsChartsProps) {
  const [hoveredCreditId, setHoveredCreditId] = useState<string | null>(null);
  const [hoveredDayKey, setHoveredDayKey] = useState<string | null>(null);
  const [offerMetric, setOfferMetric] = useState<OfferMetricMode>('credits');

  const activeCreditPoint = useMemo(() => {
    if (analytics.creditsOverTime.length === 0) return null;
    if (hoveredCreditId) {
      const found = analytics.creditsOverTime.find(
        (p) => p.id === hoveredCreditId,
      );
      if (found) return found;
    }
    return analytics.creditsOverTime[analytics.creditsOverTime.length - 1];
  }, [analytics.creditsOverTime, hoveredCreditId]);

  const activeDayBucket = useMemo(() => {
    if (analytics.completedSessionsOverTime.length === 0) return null;
    if (hoveredDayKey) {
      const found = analytics.completedSessionsOverTime.find(
        (d) => d.dateKey === hoveredDayKey,
      );
      if (found) return found;
    }
    return analytics.completedSessionsOverTime[
      analytics.completedSessionsOverTime.length - 1
    ];
  }, [analytics.completedSessionsOverTime, hoveredDayKey]);

  const creditsChart = useMemo(() => {
    const pts = analytics.creditsOverTime;
    const width = 560;
    const height = 210;
    const padLeft = 40;
    const padRight = 22;
    const padTop = 20;
    const padBottom = 32;
    const plotW = width - padLeft - padRight;
    const plotH = height - padTop - padBottom;
    const baselineY = padTop + plotH;

    const maxVal = Math.max(
      4,
      ...pts.map((p) => p.cumulativeCredits),
    );

    const coords = pts.map((pt, idx) => {
      const x =
        pts.length === 1
          ? padLeft + plotW / 2
          : padLeft + (idx / (pts.length - 1)) * plotW;
      const y =
        padTop + plotH - (pt.cumulativeCredits / maxVal) * plotH;
      return { ...pt, x, y, index: idx };
    });

    const linePath = coords
      .map((c, idx) => `${idx === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
      .join(' ');

    const areaPath =
      coords.length > 1
        ? `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${baselineY.toFixed(1)} L ${coords[0].x.toFixed(1)} ${baselineY.toFixed(1)} Z`
        : '';

    const steps = 4;
    const yTicks = Array.from({ length: steps + 1 }, (_, i) => {
      const val = Math.round((maxVal * i) / steps);
      const y = padTop + plotH - (val / maxVal) * plotH;
      return { val, y };
    });

    return {
      width,
      height,
      padLeft,
      padRight,
      baselineY,
      coords,
      linePath,
      areaPath,
      yTicks,
    };
  }, [analytics.creditsOverTime]);

  const sessionsChart = useMemo(() => {
    const days = analytics.completedSessionsOverTime;
    const width = 560;
    const height = 210;
    const padLeft = 40;
    const padRight = 20;
    const padTop = 20;
    const padBottom = 32;
    const plotW = width - padLeft - padRight;
    const plotH = height - padTop - padBottom;
    const baselineY = padTop + plotH;

    const maxCount = Math.max(2, ...days.map((d) => d.sessionsCount));
    const slotW = days.length > 0 ? plotW / days.length : plotW;
    const barW = Math.min(44, Math.max(16, slotW * 0.5));

    const bars = days.map((d, idx) => {
      const cx = padLeft + slotW * idx + slotW / 2;
      const barH = Math.max(6, (d.sessionsCount / maxCount) * plotH);
      const x = cx - barW / 2;
      const y = baselineY - barH;
      return { ...d, cx, x, y, w: barW, h: barH };
    });

    const yTicks = Array.from({ length: maxCount + 1 }, (_, i) => {
      const y = padTop + plotH - (i / maxCount) * plotH;
      return { val: i, y };
    }).filter((_, idx, arr) => arr.length <= 5 || idx % Math.ceil(arr.length / 4) === 0 || idx === arr.length - 1);

    return {
      width,
      height,
      padLeft,
      padRight,
      baselineY,
      bars,
      yTicks,
    };
  }, [analytics.completedSessionsOverTime]);

  const maxOfferMetricValue = useMemo(() => {
    if (analytics.offerPerformance.length === 0) return 1;
    switch (offerMetric) {
      case 'credits':
        return Math.max(
          1,
          ...analytics.offerPerformance.map((item) => item.creditsEarned),
        );
      case 'completed':
        return Math.max(
          1,
          ...analytics.offerPerformance.map((item) => item.completedCount),
        );
      case 'rating':
        return 5;
      case 'slots':
        return Math.max(
          1,
          ...analytics.offerPerformance.map((item) => item.openSlotsCount),
        );
    }
  }, [analytics.offerPerformance, offerMetric]);

  return (
    <section
      aria-label="Mentor analytics charts"
      className="space-y-6"
    >
      {/* Top 2 Time-Series Charts */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* Chart 1: Credits Earned Over Time */}
        <div
          data-testid="mentor-chart-credits"
          className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 flex flex-col justify-between"
        >
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <TrendingUp
                  className="h-4 w-4 text-[#10B981] dark:text-emerald-400 shrink-0"
                  aria-hidden="true"
                />
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  Credits Earned Over Time
                </h2>
              </div>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Cumulative teaching earnings for {mentorName}
              </p>
            </div>

            {activeCreditPoint && (
              <div className="text-left sm:text-right">
                <p className="font-mono text-xs font-semibold text-[#10B981] dark:text-emerald-400 tabular-nums">
                  +{activeCreditPoint.amount} credits · Total {activeCreditPoint.cumulativeCredits} credits
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate max-w-[220px]">
                  {activeCreditPoint.skillTitle} · {formatDateTime(activeCreditPoint.createdAt)}
                </p>
              </div>
            )}
          </div>

          {analytics.creditsOverTime.length === 0 ? (
            <div className="mt-6 py-12 text-center border-t border-slate-100 dark:border-slate-800">
              <p className="text-sm font-semibold text-slate-900 dark:text-white">
                No teaching credits earned yet
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 max-w-xs mx-auto">
                Complete an incoming session after its start time to record your first earning point here.
              </p>
            </div>
          ) : (
            <div className="mt-4 w-full overflow-x-auto">
              <svg
                viewBox={`0 0 ${creditsChart.width} ${creditsChart.height}`}
                className="w-full h-56 min-w-[340px]"
                role="img"
                aria-label={`Credits earned over time chart for ${mentorName}`}
              >
                <defs>
                  <linearGradient id="mentorCreditsGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#10B981" stopOpacity="0.22" />
                    <stop offset="100%" stopColor="#10B981" stopOpacity="0.01" />
                  </linearGradient>
                </defs>

                {creditsChart.yTicks.map((tick) => (
                  <g key={tick.val}>
                    <line
                      x1={creditsChart.padLeft}
                      x2={creditsChart.width - creditsChart.padRight}
                      y1={tick.y}
                      y2={tick.y}
                      className="stroke-slate-200 dark:stroke-slate-800"
                      strokeDasharray="3 4"
                      strokeWidth="1"
                    />
                    <text
                      x={creditsChart.padLeft - 8}
                      y={tick.y + 4}
                      textAnchor="end"
                      className="fill-slate-400 dark:fill-slate-500 text-[10px] font-mono"
                    >
                      {tick.val}
                    </text>
                  </g>
                ))}

                {creditsChart.areaPath && (
                  <path d={creditsChart.areaPath} fill="url(#mentorCreditsGrad)" />
                )}

                {creditsChart.coords.length > 1 && (
                  <path
                    d={creditsChart.linePath}
                    fill="none"
                    stroke="#10B981"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                )}

                {creditsChart.coords.map((pt) => {
                  const isActive = activeCreditPoint?.id === pt.id;
                  return (
                    <g
                      key={pt.id}
                      className="cursor-pointer"
                      onMouseEnter={() => setHoveredCreditId(pt.id)}
                      onFocus={() => setHoveredCreditId(pt.id)}
                      onClick={() => setHoveredCreditId(pt.id)}
                      tabIndex={0}
                      role="button"
                      aria-label={`${pt.skillTitle}: +${pt.amount} credits, cumulative ${pt.cumulativeCredits}`}
                    >
                      <circle
                        cx={pt.x}
                        cy={pt.y}
                        r={isActive ? 11 : 8}
                        fill="#10B981"
                        fillOpacity={isActive ? 0.2 : 0}
                      />
                      <circle
                        cx={pt.x}
                        cy={pt.y}
                        r={isActive ? 5.5 : 4}
                        fill="#10B981"
                        stroke="#ffffff"
                        strokeWidth="2"
                      />
                      <text
                        x={pt.x}
                        y={creditsChart.height - 10}
                        textAnchor="middle"
                        className="fill-slate-500 dark:fill-slate-400 text-[10px] font-mono"
                      >
                        {pt.label}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
          )}
        </div>

        {/* Chart 2: Completed Sessions Over Time */}
        <div
          data-testid="mentor-chart-sessions"
          className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 flex flex-col justify-between"
        >
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <CalendarCheck2
                  className="h-4 w-4 text-[#6366F1] dark:text-indigo-400 shrink-0"
                  aria-hidden="true"
                />
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  Completed Sessions Over Time
                </h2>
              </div>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Daily verified teaching sessions &amp; hours
              </p>
            </div>

            {activeDayBucket && (
              <div className="text-left sm:text-right">
                <p className="font-mono text-xs font-semibold text-[#4F46E5] dark:text-indigo-400 tabular-nums">
                  {activeDayBucket.sessionsCount}{' '}
                  {activeDayBucket.sessionsCount === 1 ? 'session' : 'sessions'} ·{' '}
                  {activeDayBucket.teachingHours} hrs
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                  {activeDayBucket.label} · +{activeDayBucket.creditsEarned} credits
                </p>
              </div>
            )}
          </div>

          {analytics.completedSessionsOverTime.length === 0 ? (
            <div className="mt-6 py-12 text-center border-t border-slate-100 dark:border-slate-800">
              <p className="text-sm font-semibold text-slate-900 dark:text-white">
                No completed teaching sessions yet
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 max-w-xs mx-auto">
                Verified sessions appear grouped by day once you mark a started booking as completed.
              </p>
            </div>
          ) : (
            <div className="mt-4 w-full overflow-x-auto">
              <svg
                viewBox={`0 0 ${sessionsChart.width} ${sessionsChart.height}`}
                className="w-full h-56 min-w-[340px]"
                role="img"
                aria-label={`Completed teaching sessions over time chart for ${mentorName}`}
              >
                {sessionsChart.yTicks.map((tick) => (
                  <g key={tick.val}>
                    <line
                      x1={sessionsChart.padLeft}
                      x2={sessionsChart.width - sessionsChart.padRight}
                      y1={tick.y}
                      y2={tick.y}
                      className="stroke-slate-200 dark:stroke-slate-800"
                      strokeDasharray="3 4"
                      strokeWidth="1"
                    />
                    <text
                      x={sessionsChart.padLeft - 8}
                      y={tick.y + 4}
                      textAnchor="end"
                      className="fill-slate-400 dark:fill-slate-500 text-[10px] font-mono"
                    >
                      {tick.val}
                    </text>
                  </g>
                ))}

                {sessionsChart.bars.map((bar) => {
                  const isActive = activeDayBucket?.dateKey === bar.dateKey;
                  return (
                    <g
                      key={bar.dateKey}
                      className="cursor-pointer"
                      onMouseEnter={() => setHoveredDayKey(bar.dateKey)}
                      onFocus={() => setHoveredDayKey(bar.dateKey)}
                      onClick={() => setHoveredDayKey(bar.dateKey)}
                      tabIndex={0}
                      role="button"
                      aria-label={`${bar.label}: ${bar.sessionsCount} completed sessions, ${bar.teachingHours} hours`}
                    >
                      <rect
                        x={bar.x}
                        y={bar.y}
                        width={bar.w}
                        height={bar.h}
                        rx="6"
                        className={
                          isActive
                            ? 'fill-[#4F46E5] dark:fill-indigo-400'
                            : 'fill-[#6366F1] dark:fill-indigo-500/85'
                        }
                      />
                      <text
                        x={bar.cx}
                        y={bar.y - 6}
                        textAnchor="middle"
                        className="fill-slate-700 dark:fill-slate-200 text-[10px] font-mono font-semibold"
                      >
                        {bar.sessionsCount}
                      </text>
                      <text
                        x={bar.cx}
                        y={sessionsChart.height - 10}
                        textAnchor="middle"
                        className="fill-slate-500 dark:fill-slate-400 text-[10px] font-mono"
                      >
                        {bar.label}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
          )}
        </div>
      </div>

      {/* Chart 3: Performance of Individual Skill Offers */}
      <div
        data-testid="mentor-chart-offer-performance"
        className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-5"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <BarChart3
                className="h-4 w-4 text-[#6366F1] dark:text-indigo-400 shrink-0"
                aria-hidden="true"
              />
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Skill Offer Performance
              </h2>
            </div>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Compare individual offer earnings, completed volume, ratings, and open availability
            </p>
          </div>

          <div
            role="group"
            aria-label="Select skill offer performance metric"
            className="inline-flex flex-wrap items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-950/70 p-1"
          >
            {(
              [
                { id: 'credits', label: 'Credits Earned' },
                { id: 'completed', label: 'Completed' },
                { id: 'rating', label: 'Rating' },
                { id: 'slots', label: 'Open Slots' },
              ] as const
            ).map((tab) => {
              const active = offerMetric === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setOfferMetric(tab.id)}
                  aria-pressed={active}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {analytics.offerPerformance.length === 0 ? (
          <div className="py-10 text-center border-t border-slate-100 dark:border-slate-800">
            <p className="text-sm font-semibold text-slate-900 dark:text-white">
              No skill offers published yet
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Publish a skill offer to track per-offer earnings, session demand, and learner ratings.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800 border-t border-slate-100 dark:border-slate-800">
            {analytics.offerPerformance.map((item) => {
              const rawValue =
                offerMetric === 'credits'
                  ? item.creditsEarned
                  : offerMetric === 'completed'
                    ? item.completedCount
                    : offerMetric === 'rating'
                      ? item.averageRating
                      : item.openSlotsCount;

              const pct =
                maxOfferMetricValue > 0
                  ? Math.min(100, Math.round((rawValue / maxOfferMetricValue) * 100))
                  : 0;

              const valueDisplay =
                offerMetric === 'credits'
                  ? `${item.creditsEarned} ${item.creditsEarned === 1 ? 'credit' : 'credits'}`
                  : offerMetric === 'completed'
                    ? `${item.completedCount} taught`
                    : offerMetric === 'rating'
                      ? item.ratingCount > 0
                        ? `${item.averageRating.toFixed(1)} / 5 (${item.ratingCount})`
                        : 'No ratings'
                      : `${item.openSlotsCount} open`;

              const barColor =
                offerMetric === 'credits'
                  ? 'bg-[#10B981]'
                  : offerMetric === 'rating'
                    ? 'bg-amber-500'
                    : 'bg-[#6366F1]';

              return (
                <div
                  key={item.offer.id}
                  className="py-3.5 grid grid-cols-1 md:grid-cols-12 gap-3 items-center"
                >
                  <div className="md:col-span-4 min-w-0">
                    <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                      {item.offer.title}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                      {item.offer.category} · {item.offer.creditCost}{' '}
                      {item.offer.creditCost === 1 ? 'credit' : 'credits'} ·{' '}
                      {item.isActive ? 'Active' : 'Paused'}
                    </p>
                  </div>

                  <div className="md:col-span-5 flex items-center gap-3">
                    <div className="flex-1 h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${barColor} transition-all duration-200`}
                        style={{ width: `${rawValue > 0 ? Math.max(4, pct) : 0}%` }}
                      />
                    </div>
                    <span className="font-mono text-xs font-semibold text-slate-900 dark:text-slate-100 tabular-nums whitespace-nowrap min-w-[96px] text-right">
                      {valueDisplay}
                    </span>
                  </div>

                  <div className="md:col-span-3 flex items-center justify-start md:justify-end gap-3 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums whitespace-nowrap">
                    <span>{item.upcomingCount} upcoming</span>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1">
                      <Star
                        className={`h-3 w-3 ${
                          item.ratingCount > 0
                            ? 'fill-amber-400 text-amber-400'
                            : 'text-slate-300 dark:text-slate-600'
                        }`}
                        aria-hidden="true"
                      />
                      {item.ratingCount > 0 ? item.averageRating.toFixed(1) : 'New'}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
