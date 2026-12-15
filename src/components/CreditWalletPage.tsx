import { useMemo, useState } from 'react';
import {
  ArrowDownRight,
  ArrowUpDown,
  ArrowUpRight,
  Coins,
  Download,
  GraduationCap,
  RefreshCcw,
  Search,
  Sparkles,
  TrendingUp,
  Wallet,
  X,
} from 'lucide-react';
import { useSkillSwap } from '../context/SkillSwapContext';
import { TransactionType } from '../types/skillswap';
import {
  buildMemberCreditTimeline,
  formatDateTime,
  generateWalletCsv,
  resolveTransactionSkillName,
} from '../utils/skillSwapEngine';

type TypeFilter = 'All' | TransactionType;
type SortOrder = 'newest' | 'oldest';

export function CreditWalletPage() {
  const { state, currentMember, walletSummary, setActivePage, notify } =
    useSkillSwap();

  const [typeFilter, setTypeFilter] = useState<TypeFilter>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortOrder, setSortOrder] = useState<SortOrder>('newest');
  const [hoveredPointId, setHoveredPointId] = useState<string | null>(null);

  const memberTransactions = useMemo(
    () =>
      state.transactions
        .filter((tx) => tx.memberId === currentMember.id)
        .slice()
        .sort((a, b) => {
          const diff =
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
          return sortOrder === 'newest' ? diff : -diff;
        }),
    [state.transactions, currentMember.id, sortOrder],
  );

  const typeCounts = useMemo(() => {
    const counts: Record<TypeFilter, number> = {
      All: memberTransactions.length,
      Booking: 0,
      Earning: 0,
      Refund: 0,
    };
    for (const tx of memberTransactions) {
      counts[tx.type] += 1;
    }
    return counts;
  }, [memberTransactions]);

  const filteredTransactions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return memberTransactions.filter((tx) => {
      if (typeFilter !== 'All' && tx.type !== typeFilter) return false;
      if (!q) return true;
      const skillName = resolveTransactionSkillName(tx, state.bookings);
      return (
        skillName.toLowerCase().includes(q) ||
        tx.description.toLowerCase().includes(q) ||
        tx.id.toLowerCase().includes(q) ||
        tx.relatedBookingId.toLowerCase().includes(q)
      );
    });
  }, [memberTransactions, typeFilter, searchQuery, state.bookings]);

  const timelinePoints = useMemo(
    () => buildMemberCreditTimeline(currentMember.id, state.transactions),
    [currentMember.id, state.transactions],
  );

  const activeChartPoint = useMemo(() => {
    if (hoveredPointId) {
      const found = timelinePoints.find((p) => p.id === hoveredPointId);
      if (found) return found;
    }
    return timelinePoints[timelinePoints.length - 1] ?? null;
  }, [hoveredPointId, timelinePoints]);

  const chartGeometry = useMemo(() => {
    const width = 640;
    const height = 210;
    const padLeft = 40;
    const padRight = 24;
    const padTop = 24;
    const padBottom = 34;
    const plotWidth = width - padLeft - padRight;
    const plotHeight = height - padTop - padBottom;

    const balances = timelinePoints.map((p) => p.balanceAfter);
    const minVal = Math.max(0, Math.min(...balances) - 2);
    const maxVal = Math.max(minVal + 6, Math.max(...balances) + 2);
    const range = maxVal - minVal || 1;

    const coords = timelinePoints.map((pt, idx) => {
      const x =
        timelinePoints.length === 1
          ? padLeft + plotWidth / 2
          : padLeft + (idx / (timelinePoints.length - 1)) * plotWidth;
      const y =
        padTop + plotHeight - ((pt.balanceAfter - minVal) / range) * plotHeight;
      return { ...pt, x, y, index: idx };
    });

    const linePath = coords
      .map((c, idx) => `${idx === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
      .join(' ');

    const baselineY = padTop + plotHeight;
    const areaPath =
      coords.length > 1
        ? `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${baselineY.toFixed(1)} L ${coords[0].x.toFixed(1)} ${baselineY.toFixed(1)} Z`
        : '';

    const gridSteps = 3;
    const yTicks = Array.from({ length: gridSteps + 1 }, (_, i) => {
      const val = Math.round(minVal + (range * i) / gridSteps);
      const y = padTop + plotHeight - ((val - minVal) / range) * plotHeight;
      return { val, y };
    });

    return { width, height, padLeft, padRight, baselineY, coords, linePath, areaPath, yTicks };
  }, [timelinePoints]);

  const handleDownloadCsv = () => {
    const csvContent = generateWalletCsv(
      currentMember.name,
      walletSummary,
      memberTransactions,
      state.bookings,
    );
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    const safeName = currentMember.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    anchor.href = url;
    anchor.setAttribute('download', `skillswap-wallet-${safeName}.csv`);
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    URL.revokeObjectURL(url);
    notify({
      type: 'success',
      title: 'Statement downloaded',
      description: `Exported ${memberTransactions.length} ledger ${
        memberTransactions.length === 1 ? 'entry' : 'entries'
      } for ${currentMember.name}.`,
    });
  };

  const netChange = walletSummary.currentBalance - walletSummary.startingCredits;

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            Credit Wallet
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            Ledger-derived time credit statement for{' '}
            <strong className="font-semibold text-slate-900 dark:text-white">
              {currentMember.name}
            </strong>
            .{' '}
            <span className="mt-1 sm:mt-0 inline-block font-mono text-xs text-[#4F46E5] dark:text-indigo-400 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 px-2 py-0.5 rounded-md">
              Balance = 10 + Sum of signed ledger transactions
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleDownloadCsv}
            data-testid="wallet-export-csv"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2.5 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:border-[#6366F1]/50 hover:text-[#4F46E5] dark:hover:text-indigo-400 transition-colors whitespace-nowrap"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            Export CSV Statement
          </button>
          <button
            type="button"
            onClick={() => setActivePage('marketplace')}
            className="rounded-xl bg-[#6366F1] px-4 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-[#4F46E5] transition-colors whitespace-nowrap"
          >
            Browse Marketplace
          </button>
        </div>
      </div>

      {/* Prominent Wallet Hero Card + 4 Metric Cards */}
      <section
        aria-label="Credit wallet summary"
        className="grid grid-cols-1 lg:grid-cols-12 gap-4"
      >
        {/* Prominent Premium Wallet Card */}
        <div className="lg:col-span-5 relative overflow-hidden rounded-2xl border border-slate-800 dark:border-[#6366F1]/40 bg-gradient-to-br from-[#0F172A] via-slate-900 to-[#312E81] p-6 text-white shadow-lg shadow-slate-950/15 flex flex-col justify-between">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <span
                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-sm font-bold shadow-xs ${currentMember.avatarColor}`}
                aria-hidden="true"
              >
                {currentMember.initials}
              </span>
              <div className="min-w-0">
                <p className="text-xs font-medium text-indigo-200">
                  Time-Credit Account
                </p>
                <p className="text-base font-bold text-white truncate">
                  {currentMember.name}
                </p>
                <p className="text-xs text-slate-300 truncate">
                  {currentMember.roleTitle}
                </p>
              </div>
            </div>
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/10 border border-white/15 text-indigo-200">
              <Wallet className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>

          <div className="mt-6 flex items-end justify-between gap-4">
            <div>
              <p className="text-xs font-medium text-indigo-200">
                Live Credit Balance
              </p>
              <div className="mt-1 flex items-baseline gap-2">
                <p
                  data-testid="wallet-current-balance"
                  className="text-4xl sm:text-5xl font-bold font-mono text-white tabular-nums tracking-tight"
                >
                  {walletSummary.currentBalance}
                </p>
                <span className="text-sm font-medium text-indigo-200">
                  credits
                </span>
              </div>
            </div>

            <div className="text-right">
              <p className="text-[11px] font-medium text-slate-300">
                Net Ledger Change
              </p>
              <p
                className={`mt-0.5 font-mono text-sm font-bold tabular-nums ${
                  netChange > 0
                    ? 'text-emerald-300'
                    : netChange < 0
                      ? 'text-rose-300'
                      : 'text-slate-200'
                }`}
              >
                {netChange > 0 ? `+${netChange}` : netChange} credits
              </p>
            </div>
          </div>

          <div className="mt-5 pt-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300">
            <span className="font-mono tabular-nums">
              {walletSummary.startingCredits} + ({walletSummary.totalEarned} +{' '}
              {walletSummary.totalRefunded} - {walletSummary.totalSpent}) ={' '}
              <strong className="text-white">{walletSummary.currentBalance}</strong>
            </span>
            <span className="text-[11px] text-indigo-200">
              Single source of truth
            </span>
          </div>
        </div>

        {/* 4 Summary Metric Cards */}
        <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs hover:border-[#6366F1]/40 transition-colors">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
              <span>Starting Credits</span>
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                <Coins className="h-4 w-4" aria-hidden="true" />
              </span>
            </div>
            <p className="mt-2.5 text-2xl font-bold font-mono text-slate-900 dark:text-white tabular-nums">
              {walletSummary.startingCredits}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Equal starter grant for every member
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs hover:border-[#10B981]/40 transition-colors">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
              <span>Total Earned</span>
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 dark:bg-emerald-500/15 text-[#10B981] dark:text-emerald-400">
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </span>
            </div>
            <p
              data-testid="wallet-total-earned"
              className="mt-2.5 text-2xl font-bold font-mono text-[#10B981] dark:text-emerald-400 tabular-nums"
            >
              +{walletSummary.totalEarned}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Credited on completed mentor sessions
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs hover:border-red-400/40 transition-colors">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
              <span>Total Spent</span>
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-red-50 dark:bg-red-500/15 text-red-600 dark:text-red-400">
                <ArrowDownRight className="h-4 w-4" aria-hidden="true" />
              </span>
            </div>
            <p
              data-testid="wallet-total-spent"
              className="mt-2.5 text-2xl font-bold font-mono text-red-600 dark:text-red-400 tabular-nums"
            >
              -{walletSummary.totalSpent}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Deducted immediately when booking
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs hover:border-[#6366F1]/40 transition-colors">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
              <span>Total Refunds</span>
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 dark:bg-[#6366F1]/15 text-[#6366F1] dark:text-indigo-400">
                <RefreshCcw className="h-4 w-4" aria-hidden="true" />
              </span>
            </div>
            <p
              data-testid="wallet-total-refunded"
              className="mt-2.5 text-2xl font-bold font-mono text-[#10B981] dark:text-emerald-400 tabular-nums"
            >
              +{walletSummary.totalRefunded}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              100% (&ge;2h) or 50% floor (&lt;2h)
            </p>
          </div>
        </div>
      </section>

      {/* Interactive Credit Activity Chart + How Credits Work */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <div
          data-testid="wallet-activity-chart"
          className="xl:col-span-8 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-xs flex flex-col"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <TrendingUp
                  className="h-4 w-4 text-[#6366F1] dark:text-indigo-400"
                  aria-hidden="true"
                />
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  Credit Balance Progression
                </h2>
              </div>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Hover or select any point to inspect the running ledger balance
              </p>
            </div>

            {activeChartPoint && (
              <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-950/60 px-3.5 py-2 text-xs">
                <div className="flex items-center justify-between gap-4">
                  <span className="font-semibold text-slate-900 dark:text-white truncate max-w-[200px]">
                    {activeChartPoint.type === 'Initial'
                      ? 'Starter Allocation'
                      : activeChartPoint.label}
                  </span>
                  <span
                    className={`font-mono font-bold tabular-nums ${
                      activeChartPoint.type === 'Initial'
                        ? 'text-[#6366F1] dark:text-indigo-400'
                        : activeChartPoint.amount < 0
                          ? 'text-red-600 dark:text-red-400'
                          : 'text-[#10B981] dark:text-emerald-400'
                    }`}
                  >
                    {activeChartPoint.type === 'Initial'
                      ? `${activeChartPoint.amount} credits`
                      : activeChartPoint.amount > 0
                        ? `+${activeChartPoint.amount} credits`
                        : `${activeChartPoint.amount} credits`}
                  </span>
                </div>
                <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                  Running balance:{' '}
                  <strong className="text-slate-800 dark:text-slate-200">
                    {activeChartPoint.balanceAfter} credits
                  </strong>
                  {activeChartPoint.createdAt
                    ? ` · ${formatDateTime(activeChartPoint.createdAt)}`
                    : ''}
                </p>
              </div>
            )}
          </div>

          <div className="mt-5 flex-1 flex items-center w-full overflow-x-auto">
            <svg
              viewBox={`0 0 ${chartGeometry.width} ${chartGeometry.height}`}
              className="w-full h-64 min-w-[360px]"
              role="img"
              aria-label={`Credit balance progression chart for ${currentMember.name}`}
            >
              <defs>
                <linearGradient id="walletAreaGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#6366F1" stopOpacity="0.24" />
                  <stop offset="100%" stopColor="#6366F1" stopOpacity="0.01" />
                </linearGradient>
              </defs>

              {chartGeometry.yTicks.map((tick) => (
                <g key={tick.val}>
                  <line
                    x1={chartGeometry.padLeft}
                    x2={chartGeometry.width - chartGeometry.padRight}
                    y1={tick.y}
                    y2={tick.y}
                    className="stroke-slate-200 dark:stroke-slate-800"
                    strokeDasharray="3 4"
                    strokeWidth="1"
                  />
                  <text
                    x={chartGeometry.padLeft - 8}
                    y={tick.y + 4}
                    textAnchor="end"
                    className="fill-slate-400 dark:fill-slate-500 text-[10px] font-mono"
                  >
                    {tick.val}
                  </text>
                </g>
              ))}

              {chartGeometry.areaPath && (
                <path d={chartGeometry.areaPath} fill="url(#walletAreaGrad)" />
              )}

              {chartGeometry.coords.length > 1 && (
                <path
                  d={chartGeometry.linePath}
                  fill="none"
                  stroke="#6366F1"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              )}

              {chartGeometry.coords.map((pt) => {
                const isActive = activeChartPoint?.id === pt.id;
                const dotColor =
                  pt.type === 'Initial'
                    ? '#6366F1'
                    : pt.amount < 0
                      ? '#EF4444'
                      : '#10B981';
                return (
                  <g
                    key={pt.id}
                    className="cursor-pointer"
                    onMouseEnter={() => setHoveredPointId(pt.id)}
                    onFocus={() => setHoveredPointId(pt.id)}
                    onClick={() => setHoveredPointId(pt.id)}
                    tabIndex={0}
                    role="button"
                    aria-label={`${pt.type}: ${pt.balanceAfter} credits`}
                  >
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r={isActive ? 11 : 8}
                      fill={dotColor}
                      fillOpacity={isActive ? 0.2 : 0}
                    />
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r={isActive ? 5.5 : 4}
                      fill={dotColor}
                      stroke="#ffffff"
                      strokeWidth="2"
                    />
                    <text
                      x={pt.x}
                      y={chartGeometry.height - 10}
                      textAnchor="middle"
                      className="fill-slate-500 dark:fill-slate-400 text-[10px] font-mono"
                    >
                      {pt.index === 0 ? 'Start' : `#${pt.index}`}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </div>

        {/* How Credits Work Card */}
        <aside className="xl:col-span-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-xs flex flex-col justify-between space-y-4">
          <div>
            <div className="flex items-center gap-2">
              <Sparkles
                className="h-4 w-4 text-[#8B5CF6] dark:text-violet-400"
                aria-hidden="true"
              />
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                How to Earn &amp; Spend Credits
              </h2>
            </div>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Every credit is backed by peer teaching time—no money changes hands.
            </p>

            <div className="mt-4 space-y-3 text-xs">
              <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-950/60 p-3">
                <p className="font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
                  <ArrowUpRight
                    className="h-3.5 w-3.5 text-[#10B981]"
                    aria-hidden="true"
                  />
                  Earn Credits by Teaching
                </p>
                <p className="mt-1 text-slate-600 dark:text-slate-400 leading-relaxed">
                  Publish a skill offer in Mentor Desk. Once a booked session starts and you mark it completed, 1–5 credits enter your wallet.
                </p>
              </div>

              <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-950/60 p-3">
                <p className="font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
                  <ArrowDownRight
                    className="h-3.5 w-3.5 text-red-500"
                    aria-hidden="true"
                  />
                  Spend Credits to Learn
                </p>
                <p className="mt-1 text-slate-600 dark:text-slate-400 leading-relaxed">
                  Book 1-on-1 sessions from peers. Credits deduct immediately and balances can never drop below zero.
                </p>
              </div>

              <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-950/60 p-3">
                <p className="font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
                  <RefreshCcw
                    className="h-3.5 w-3.5 text-[#6366F1]"
                    aria-hidden="true"
                  />
                  Fair Cancellation Refunds
                </p>
                <p className="mt-1 text-slate-600 dark:text-slate-400 leading-relaxed">
                  Cancel &ge;2 hours before start for a 100% refund, or under 2 hours for a 50% rounded-down refund.
                </p>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setActivePage('mentor')}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#6366F1]/30 bg-indigo-50/70 dark:bg-[#6366F1]/15 px-4 py-2.5 text-xs font-semibold text-[#4F46E5] dark:text-indigo-300 hover:bg-indigo-100/80 dark:hover:bg-[#6366F1]/25 transition-colors"
          >
            <GraduationCap className="h-4 w-4" aria-hidden="true" />
            Teach a Skill &amp; Earn Credits
          </button>
        </aside>
      </section>

      {/* Transaction History Section */}
      <section className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                Transaction History
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Immutable ledger of all bookings, mentoring earnings, and refunds
              </p>
            </div>
            <span className="font-mono text-xs text-slate-600 dark:text-slate-400 tabular-nums">
              Showing {filteredTransactions.length} of {memberTransactions.length}{' '}
              {memberTransactions.length === 1 ? 'entry' : 'entries'}
            </span>
          </div>

          {/* Filters, Search & Date Sort */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div
              role="group"
              aria-label="Filter transactions by type"
              className="flex flex-wrap items-center gap-1.5"
            >
              {(
                [
                  { id: 'All', label: 'All' },
                  { id: 'Booking', label: 'Bookings' },
                  { id: 'Earning', label: 'Earnings' },
                  { id: 'Refund', label: 'Refunds' },
                ] as const
              ).map((tab) => {
                const active = typeFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    data-testid={`wallet-filter-${tab.id.toLowerCase()}`}
                    onClick={() => setTypeFilter(tab.id)}
                    aria-pressed={active}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-[#6366F1] text-white shadow-xs'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200/80 dark:hover:bg-slate-700'
                    }`}
                  >
                    {tab.label}
                    <span
                      className={`font-mono text-[11px] tabular-nums ${
                        active
                          ? 'text-indigo-100'
                          : 'text-slate-400 dark:text-slate-500'
                      }`}
                    >
                      {typeCounts[tab.id]}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
              <div className="relative flex-1 sm:w-64">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search skill, Tx ID, Booking ID..."
                  aria-label="Search transactions"
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-950 pl-8 pr-8 py-2 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#6366F1]/40"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Clear transaction search"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>

              <button
                type="button"
                data-testid="wallet-sort-date"
                onClick={() =>
                  setSortOrder((prev) =>
                    prev === 'newest' ? 'oldest' : 'newest',
                  )
                }
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-[#6366F1]/50 transition-colors whitespace-nowrap"
              >
                <ArrowUpDown className="h-3.5 w-3.5 text-[#6366F1]" aria-hidden="true" />
                {sortOrder === 'newest' ? 'Newest First' : 'Oldest First'}
              </button>
            </div>
          </div>
        </div>

        {memberTransactions.length === 0 ? (
          <div className="p-12 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 dark:bg-[#6366F1]/15 text-[#6366F1] dark:text-indigo-400">
              <Wallet className="h-5 w-5" aria-hidden="true" />
            </div>
            <p className="mt-4 text-sm font-semibold text-slate-900 dark:text-white">
              No transactions recorded for {currentMember.name} yet
            </p>
            <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
              Your starting balance is {walletSummary.startingCredits} credits.
              Book a session in the marketplace or mark a mentored session as
              completed to generate ledger entries.
            </p>
            <button
              type="button"
              onClick={() => setActivePage('marketplace')}
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#6366F1] px-4 py-2 text-xs font-semibold text-white hover:bg-[#4F46E5] transition-colors"
            >
              Browse Skill Marketplace
            </button>
          </div>
        ) : filteredTransactions.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm font-semibold text-slate-900 dark:text-white">
              No transactions match your current filter
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Try switching the transaction type or clearing your search query.
            </p>
            <button
              type="button"
              onClick={() => {
                setTypeFilter('All');
                setSearchQuery('');
              }}
              className="mt-4 inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
            >
              Reset Ledger Filters
            </button>
          </div>
        ) : (
          <>
            {/* Mobile Card List */}
            <div className="divide-y divide-slate-100 dark:divide-slate-800 md:hidden">
              {filteredTransactions.map((tx) => {
                const isNegative = tx.amount < 0;
                const isPositive = tx.amount > 0;
                const formattedAmount = isNegative
                  ? `${tx.amount}`
                  : isPositive
                    ? `+${tx.amount}`
                    : '0';
                const skillName = resolveTransactionSkillName(tx, state.bookings);

                return (
                  <div key={tx.id} className="p-4 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-semibold ${
                          tx.type === 'Booking'
                            ? 'bg-red-50 dark:bg-red-500/15 text-red-700 dark:text-red-400'
                            : tx.type === 'Earning'
                              ? 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
                              : 'bg-indigo-50 dark:bg-[#6366F1]/15 text-[#4F46E5] dark:text-indigo-400'
                        }`}
                      >
                        {tx.type === 'Booking' ? (
                          <ArrowDownRight className="h-3 w-3" aria-hidden="true" />
                        ) : tx.type === 'Earning' ? (
                          <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                        ) : (
                          <RefreshCcw className="h-3 w-3" aria-hidden="true" />
                        )}
                        {tx.type}
                      </span>
                      <span
                        className={`font-mono text-sm font-bold tabular-nums ${
                          isNegative
                            ? 'text-red-600 dark:text-red-400'
                            : 'text-[#10B981] dark:text-emerald-400'
                        }`}
                      >
                        {formattedAmount} credits
                      </span>
                    </div>
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">
                      {skillName}
                    </p>
                    <p className="text-xs text-slate-600 dark:text-slate-300">
                      {tx.description}
                    </p>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                      <span className="tabular-nums">
                        {formatDateTime(tx.createdAt)}
                      </span>
                      <span className="font-mono">
                        {tx.relatedBookingId} · {tx.id}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Desktop Ledger Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-100 dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-950/60 text-xs font-semibold text-slate-600 dark:text-slate-300">
                    <th className="py-3 px-4 sm:px-6 whitespace-nowrap">
                      Tx ID
                    </th>
                    <th className="py-3 px-4 whitespace-nowrap">Booking ID</th>
                    <th className="py-3 px-4 whitespace-nowrap">Skill Name</th>
                    <th className="py-3 px-4 whitespace-nowrap">
                      Timestamp
                    </th>
                    <th className="py-3 px-4 whitespace-nowrap">Type</th>
                    <th className="py-3 px-4 sm:px-6 text-right whitespace-nowrap">
                      Credits
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                  {filteredTransactions.map((tx) => {
                    const isNegative = tx.amount < 0;
                    const isPositive = tx.amount > 0;
                    const formattedAmount = isNegative
                      ? `${tx.amount}`
                      : isPositive
                        ? `+${tx.amount}`
                        : '0';
                    const skillName = resolveTransactionSkillName(
                      tx,
                      state.bookings,
                    );

                    return (
                      <tr
                        key={tx.id}
                        className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                      >
                        <td className="py-3.5 px-4 sm:px-6 font-mono text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
                          {tx.id}
                        </td>
                        <td className="py-3.5 px-4 font-mono text-xs text-slate-600 dark:text-slate-300 whitespace-nowrap">
                          {tx.relatedBookingId}
                        </td>
                        <td className="py-3.5 px-4 min-w-[210px]">
                          <p className="font-semibold text-slate-900 dark:text-white">
                            {skillName}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400 truncate max-w-[280px]">
                            {tx.description}
                          </p>
                        </td>
                        <td className="py-3.5 px-4 text-xs text-slate-600 dark:text-slate-400 whitespace-nowrap tabular-nums">
                          {formatDateTime(tx.createdAt)}
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-semibold ${
                              tx.type === 'Booking'
                                ? 'bg-red-50 dark:bg-red-500/15 text-red-700 dark:text-red-400'
                                : tx.type === 'Earning'
                                  ? 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
                                  : 'bg-indigo-50 dark:bg-[#6366F1]/15 text-[#4F46E5] dark:text-indigo-400'
                            }`}
                          >
                            {tx.type === 'Booking' ? (
                              <ArrowDownRight className="h-3 w-3" aria-hidden="true" />
                            ) : tx.type === 'Earning' ? (
                              <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                            ) : (
                              <RefreshCcw className="h-3 w-3" aria-hidden="true" />
                            )}
                            {tx.type}
                          </span>
                        </td>
                        <td
                          className={`py-3.5 px-4 sm:px-6 text-right font-mono font-bold whitespace-nowrap tabular-nums ${
                            isNegative
                              ? 'text-red-600 dark:text-red-400'
                              : 'text-[#10B981] dark:text-emerald-400'
                          }`}
                        >
                          {formattedAmount} credits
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
    </div>
  );
}
