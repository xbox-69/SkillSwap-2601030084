import React, { useState } from 'react';
import {
  CalendarCheck2,
  ChevronRight,
  Compass,
  GraduationCap,
  HelpCircle,
  Home,
  Moon,
  RotateCcw,
  Sun,
  Wallet,
} from 'lucide-react';
import { useSkillSwap } from '../context/SkillSwapContext';
import { AppPage } from '../types/skillswap';
import { AchievementCelebrationModal } from './AchievementCelebrationModal';
import { ConfirmDialog } from './ConfirmDialog';
import { HelpCentreModal } from './HelpCentreModal';
import { SkillSwapLogo } from './SkillSwapLogo';
import { ToastContainer } from './ToastContainer';

interface NavItem {
  id: AppPage;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'home', label: 'Home', shortLabel: 'Home', icon: Home },
  {
    id: 'marketplace',
    label: 'Skill Marketplace',
    shortLabel: 'Skills',
    icon: Compass,
  },
  { id: 'wallet', label: 'Credit Wallet', shortLabel: 'Wallet', icon: Wallet },
  {
    id: 'sessions',
    label: 'My Sessions',
    shortLabel: 'Sessions',
    icon: CalendarCheck2,
  },
  {
    id: 'mentor',
    label: 'Mentor Desk',
    shortLabel: 'Mentor',
    icon: GraduationCap,
  },
];

const PAGE_META: Record<AppPage, { title: string; subtitle: string }> = {
  home: {
    title: 'Overview',
    subtitle: 'Peer skill exchange & time-credit workspace',
  },
  marketplace: {
    title: 'Skill Marketplace',
    subtitle: 'Discover and book live 1-on-1 peer sessions',
  },
  wallet: {
    title: 'Credit Wallet',
    subtitle: 'Verifiable time-credit ledger',
  },
  sessions: {
    title: 'My Sessions',
    subtitle: 'Upcoming, completed & cancelled bookings',
  },
  mentor: {
    title: 'Mentor Desk',
    subtitle: 'Publish offers & verify taught sessions',
  },
};

export function AppShell({ children }: { children: React.ReactNode }) {
  const {
    state,
    currentMember,
    currentBalance,
    activePage,
    setActivePage,
    theme,
    toggleTheme,
    selectMember,
    resetDemoData,
    setHelpModalOpen,
    toasts,
    dismissToast,
  } = useSkillSwap();

  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  const activeBookingsCount = state.bookings.filter(
    (b) => b.learnerId === currentMember.id && b.status === 'Booked',
  ).length;

  const incomingMentorBookingsCount = state.bookings.filter(
    (b) => b.mentorId === currentMember.id && b.status === 'Booked',
  ).length;

  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#0F172A] text-[#0F172A] dark:text-slate-100 flex flex-col lg:flex-row transition-colors duration-150">
      {/* Desktop Sidebar */}
      <aside
        aria-label="Primary navigation"
        className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 border-r border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/95 transition-colors duration-150"
      >
        <div className="flex items-center gap-3 px-5 py-5 border-b border-slate-200/80 dark:border-slate-800">
          <SkillSwapLogo size="md" />
          <div className="min-w-0">
            <span className="block font-bold text-base tracking-tight text-slate-900 dark:text-white leading-tight">
              SkillSwap
            </span>
            <span className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 truncate mt-0.5">
              Teach what you know.
            </span>
          </div>
        </div>

        <div className="px-5 pt-5 pb-2">
          <p className="text-[11px] font-semibold tracking-wide text-slate-400 dark:text-slate-500">
            Workspace
          </p>
        </div>

        <nav className="flex-1 px-3 pb-4 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activePage === item.id;
            const badgeCount =
              item.id === 'sessions'
                ? activeBookingsCount
                : item.id === 'mentor'
                  ? incomingMentorBookingsCount
                  : 0;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActivePage(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`w-full flex items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors duration-100 whitespace-nowrap ${
                  isActive
                    ? 'bg-indigo-50 text-[#4F46E5] ring-1 ring-[#6366F1]/25 dark:bg-[#6366F1]/15 dark:text-indigo-300 dark:ring-[#6366F1]/30 font-semibold'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100/80 dark:hover:bg-slate-800/70 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <Icon
                    className={`h-4 w-4 shrink-0 ${
                      isActive
                        ? 'text-[#6366F1] dark:text-indigo-400'
                        : 'text-slate-400 dark:text-slate-500'
                    }`}
                    aria-hidden="true"
                  />
                  <span className="truncate">{item.label}</span>
                </span>
                {badgeCount > 0 && (
                  <span
                    className={`font-mono text-xs tabular-nums px-1.5 py-0.5 rounded-md ${
                      isActive
                        ? 'bg-[#6366F1] text-white dark:bg-[#6366F1]/40 dark:text-indigo-100'
                        : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                  >
                    {badgeCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-200/80 dark:border-slate-800 space-y-3 bg-[#F8FAFC]/70 dark:bg-slate-950/40">
          <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 shadow-xs">
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Active Member
              </p>
              <button
                type="button"
                onClick={() => setActivePage('wallet')}
                className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-[#4F46E5] dark:text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300 transition-colors"
              >
                <span>Wallet</span>
                <ChevronRight className="h-3 w-3" aria-hidden="true" />
              </button>
            </div>
            <div className="mt-2.5 flex items-center gap-2.5">
              <div
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold ${currentMember.avatarColor}`}
                aria-hidden="true"
              >
                {currentMember.initials}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                  {currentMember.name}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                  {currentMember.roleTitle}
                </p>
              </div>
            </div>
            <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
              <span className="text-slate-500 dark:text-slate-400">Time Credits</span>
              <span className="font-mono font-semibold text-[#4F46E5] dark:text-indigo-400 tabular-nums">
                {currentBalance} credits
              </span>
            </div>
          </div>

          <button
            type="button"
            data-testid="sidebar-help-btn"
            onClick={() => setHelpModalOpen(true)}
            className="w-full flex items-center justify-between gap-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-[#6366F1]/50 hover:text-[#4F46E5] dark:hover:text-indigo-300 transition-colors"
          >
            <span className="flex items-center gap-2">
              <HelpCircle className="h-3.5 w-3.5 text-[#6366F1]" aria-hidden="true" />
              <span>Help &amp; Assistant</span>
            </span>
            <ChevronRight className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
          </button>

          <p className="text-[11px] text-slate-500 dark:text-slate-400 text-center">
            Roll No:{' '}
            <span className="font-mono font-semibold text-slate-800 dark:text-slate-200">
              2601030084
            </span>
          </p>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 lg:pl-64 flex flex-col min-h-screen pb-20 lg:pb-0">
        {/* Top Header */}
        <header className="sticky top-0 z-30 border-b border-slate-200/80 dark:border-slate-800 bg-white/85 dark:bg-slate-950/85 backdrop-blur-md transition-colors duration-150">
          <div className="mx-auto max-w-7xl px-3 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-2 sm:gap-4">
            <div className="flex items-center gap-2 min-w-0">
              <button
                type="button"
                onClick={() => setActivePage('home')}
                className="flex lg:hidden items-center gap-2 min-w-0"
                aria-label="Go to SkillSwap Home"
              >
                <SkillSwapLogo size="sm" />
                <span className="font-bold text-sm sm:text-base tracking-tight text-slate-900 dark:text-white whitespace-nowrap truncate">
                  SkillSwap
                </span>
              </button>
              <div className="hidden lg:flex items-center gap-2.5 text-sm">
                <span className="font-semibold text-slate-900 dark:text-white whitespace-nowrap">
                  {PAGE_META[activePage].title}
                </span>
                <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">
                  /
                </span>
                <span className="text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
                  {PAGE_META[activePage].subtitle}
                </span>
              </div>
            </div>

            {/* Member Switcher, Theme Toggle & Reset Action */}
            <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
              <div className="flex items-center gap-1.5 sm:gap-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900 px-2 sm:px-2.5 py-1 sm:py-1.5">
                <div
                  className={`hidden sm:flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${currentMember.avatarColor}`}
                  aria-hidden="true"
                >
                  {currentMember.initials}
                </div>
                <label htmlFor="member-switcher" className="sr-only">
                  Switch active demo member
                </label>
                <select
                  id="member-switcher"
                  aria-label="Switch active demo member"
                  value={currentMember.id}
                  onChange={(e) => selectMember(e.target.value)}
                  className="bg-transparent text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-100 focus:outline-none cursor-pointer pr-0.5 max-w-[114px] sm:max-w-none"
                >
                  {state.members.map((member) => (
                    <option
                      key={member.id}
                      value={member.id}
                      className="bg-white text-slate-900 dark:bg-slate-900 dark:text-slate-100"
                    >
                      {member.name}
                    </option>
                  ))}
                </select>
                <span
                  data-testid="header-credit-balance"
                  className="hidden sm:inline-flex items-center rounded-lg bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 px-2 py-0.5 font-mono text-xs font-semibold text-[#4F46E5] dark:text-indigo-300 tabular-nums whitespace-nowrap shrink-0"
                >
                  {currentBalance} credits
                </span>
              </div>

              <button
                type="button"
                data-testid="header-help-btn"
                onClick={() => setHelpModalOpen(true)}
                aria-label="Open Help Centre and SkillSwap Assistant"
                title="Help Centre & SkillSwap Assistant"
                className="inline-flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-[#4F46E5] dark:hover:text-indigo-400 transition-colors shrink-0"
              >
                <HelpCircle className="h-4 w-4" aria-hidden="true" />
              </button>

              <button
                type="button"
                data-testid="theme-toggle"
                onClick={toggleTheme}
                aria-label={
                  theme === 'dark'
                    ? 'Switch to light mode'
                    : 'Switch to dark mode'
                }
                aria-pressed={theme === 'dark'}
                title={
                  theme === 'dark'
                    ? 'Switch to light mode'
                    : 'Switch to dark mode'
                }
                className="inline-flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white transition-colors shrink-0"
              >
                {theme === 'dark' ? (
                  <Sun className="h-4 w-4 text-amber-400" aria-hidden="true" />
                ) : (
                  <Moon className="h-4 w-4 text-slate-600" aria-hidden="true" />
                )}
              </button>

              <button
                type="button"
                onClick={() => setConfirmResetOpen(true)}
                className="inline-flex h-8 sm:h-9 items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-2 sm:px-3 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 hover:border-slate-300 dark:hover:border-slate-700 transition-colors whitespace-nowrap shrink-0"
                aria-label="Reset Demo Data"
              >
                <RotateCcw
                  className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400"
                  aria-hidden="true"
                />
                <span className="hidden sm:inline">Reset Demo Data</span>
                <span className="sm:hidden">Reset</span>
              </button>
            </div>
          </div>
        </header>

        {/* Page Viewport */}
        <main className="flex-1 mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          {children}
        </main>

        {/* Professional Footer with Working Navigation Links */}
        <footer className="border-t border-slate-200/80 dark:border-slate-800 bg-white/90 dark:bg-slate-950/70 py-8 px-4 sm:px-6 lg:px-8 transition-colors duration-150">
          <div className="mx-auto max-w-7xl space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
              <div className="md:col-span-5 space-y-2.5">
                <div className="flex items-center gap-2.5">
                  <SkillSwapLogo size="sm" />
                  <span className="font-bold text-base tracking-tight text-slate-900 dark:text-white">
                    SkillSwap
                  </span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-400 max-w-sm leading-relaxed">
                  Peer skill exchange and time-credit platform. Teach what you
                  know, learn what you love—with zero fees.
                </p>
              </div>

              <div
                data-testid="footer-nav"
                className="md:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-6 text-xs"
              >
                <div className="space-y-2">
                  <p className="font-semibold text-slate-900 dark:text-white">
                    Platform
                  </p>
                  <ul className="space-y-1.5 text-slate-600 dark:text-slate-400">
                    {NAV_ITEMS.map((item) => (
                      <li key={`footer-${item.id}`}>
                        <button
                          type="button"
                          onClick={() => setActivePage(item.id)}
                          className="hover:text-[#4F46E5] dark:hover:text-indigo-400 transition-colors text-left"
                        >
                          {item.label}
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="space-y-2">
                  <p className="font-semibold text-slate-900 dark:text-white">
                    Overview
                  </p>
                  <ul className="space-y-1.5 text-slate-600 dark:text-slate-400">
                    {[
                      { label: 'Live Statistics', hash: 'stats' },
                      { label: 'How It Works', hash: 'how-it-works' },
                      { label: 'Popular Skills', hash: 'popular-skills' },
                      { label: 'Why SkillSwap', hash: 'why-skillswap' },
                      { label: 'FAQ', hash: 'faq' },
                    ].map((section) => (
                      <li key={section.hash}>
                        <button
                          type="button"
                          onClick={() => {
                            setActivePage('home');
                            window.setTimeout(() => {
                              document
                                .getElementById(section.hash)
                                ?.scrollIntoView({ behavior: 'smooth' });
                            }, 60);
                          }}
                          className="hover:text-[#4F46E5] dark:hover:text-indigo-400 transition-colors text-left"
                        >
                          {section.label}
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="space-y-2 col-span-2 sm:col-span-1">
                  <p className="font-semibold text-slate-900 dark:text-white">
                    Get Started
                  </p>
                  <ul className="space-y-1.5 text-slate-600 dark:text-slate-400">
                    <li>
                      <button
                        type="button"
                        onClick={() => setActivePage('marketplace')}
                        className="hover:text-[#4F46E5] dark:hover:text-indigo-400 transition-colors text-left"
                      >
                        Explore Skills
                      </button>
                    </li>
                    <li>
                      <button
                        type="button"
                        onClick={() => setActivePage('mentor')}
                        className="hover:text-[#4F46E5] dark:hover:text-indigo-400 transition-colors text-left"
                      >
                        Become a Mentor
                      </button>
                    </li>
                    <li>
                      <button
                        type="button"
                        onClick={() => setConfirmResetOpen(true)}
                        className="hover:text-[#4F46E5] dark:hover:text-indigo-400 transition-colors text-left"
                      >
                        Reset Demo Data
                      </button>
                    </li>
                  </ul>
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 dark:border-slate-800/80 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
              <p>SkillSwap — Learn Skills. Share Knowledge. Earn Credits.</p>
              <p className="font-mono">
                Roll Number: 2601030084 · Local Persistent Ledger
              </p>
            </div>
          </div>
        </footer>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 border-t border-slate-200/80 dark:border-slate-800 bg-white/95 dark:bg-slate-950/95 backdrop-blur-md px-1 py-1.5"
      >
        <div className="grid grid-cols-5 gap-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activePage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActivePage(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`flex flex-col items-center justify-center min-h-[44px] rounded-lg px-1 py-1 text-[11px] font-medium transition-colors whitespace-nowrap ${
                  isActive
                    ? 'bg-indigo-50 text-[#4F46E5] dark:bg-[#6366F1]/15 dark:text-indigo-300 font-semibold'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                <Icon className="h-4 w-4 mb-0.5 shrink-0" aria-hidden="true" />
                <span className="truncate max-w-full">{item.shortLabel}</span>
              </button>
            );
          })}
        </div>
      </nav>

      <ConfirmDialog
        open={confirmResetOpen}
        title="Reset Demo Data?"
        description="This will erase all new bookings, cancellations, ratings, offers, and ledger transactions, restoring the original 5 members, 12 skill offers, and initial balances."
        confirmLabel="Restore Initial Dataset"
        cancelLabel="Cancel"
        tone="danger"
        onCancel={() => setConfirmResetOpen(false)}
        onConfirm={() => {
          resetDemoData();
          setConfirmResetOpen(false);
        }}
      />

      <HelpCentreModal />
      <AchievementCelebrationModal />
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
