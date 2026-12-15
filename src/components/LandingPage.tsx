import { useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  ArrowRight,
  Award,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  Clock,
  Coins,
  Compass,
  Flame,
  GraduationCap,
  ShieldCheck,
  Sparkles,
  Star,
  Trophy,
  Users,
  Wallet,
} from 'lucide-react';
import { useSkillSwap } from '../context/SkillSwapContext';
import { SkillOffer } from '../types/skillswap';
import {
  getOpenFutureSlotsForOffer,
  getPlatformStats,
  isOfferActive,
} from '../utils/skillSwapEngine';
import { AchievementBadgeEmblem } from './AchievementBadgeEmblem';
import { BookingModal } from './BookingModal';
import { CommunityLeaderboard } from './CommunityLeaderboard';

interface FaqItem {
  question: string;
  answer: string;
}

const FAQ_ITEMS: FaqItem[] = [
  {
    question: 'How do time credits work?',
    answer:
      'Every member starts with 10 free time credits. Sessions are priced between 1 and 5 credits depending on length (30 or 60 minutes) and topic depth. Your wallet balance is calculated strictly from your immutable ledger: 10 plus the sum of all booking deductions, refunds, and teaching earnings.',
  },
  {
    question: 'How do I earn credits?',
    answer:
      'Head to Mentor Desk and publish a skill offer with future time slots. Once a learner books your slot and the session start time has passed, click "Mark as Completed" in Mentor Desk to automatically credit your wallet with the session fee.',
  },
  {
    question: 'Can I cancel a booking?',
    answer:
      'Yes. Cancelling at least 2 hours before the session starts gives you a 100% credit refund and reopens future slots for other learners. Cancelling less than 2 hours before start issues a partial refund of Math.floor(cost / 2) credits.',
  },
  {
    question: 'How do I become a mentor?',
    answer:
      'No application or approval wait is required. Click "Become a Mentor" to open Mentor Desk, choose "Create New Offer", fill in your skill title, description, category, difficulty level, duration (30 or 60 min), credit cost (1–5), and future time slots.',
  },
];

export function LandingPage() {
  const {
    state,
    currentMember,
    currentBalance,
    memberProgress,
    setActivePage,
    openSessionsTab,
  } = useSkillSwap();
  const [selectedOffer, setSelectedOffer] = useState<SkillOffer | null>(null);
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  const stats = useMemo(() => getPlatformStats(state), [state]);

  const popularOffers = useMemo(() => {
    const nowMs = Date.now();
    return state.offers
      .filter(isOfferActive)
      .sort((a, b) => {
        const aOpen = getOpenFutureSlotsForOffer(a.id, state.slots, nowMs).length > 0 ? 1 : 0;
        const bOpen = getOpenFutureSlotsForOffer(b.id, state.slots, nowMs).length > 0 ? 1 : 0;
        if (aOpen !== bOpen) return bOpen - aOpen;
        return b.averageRating - a.averageRating || b.ratingCount - a.ratingCount;
      })
      .slice(0, 6);
  }, [state.offers, state.slots]);

  const previewOffer = popularOffers[0] ?? state.offers.find(isOfferActive) ?? state.offers[0] ?? null;

  const memberById = useMemo(() => {
    const map = new Map<string, (typeof state.members)[number]>();
    for (const m of state.members) map.set(m.id, m);
    return map;
  }, [state.members]);

  return (
    <div className="space-y-12 sm:space-y-14">
      {/* 1. Hero Section */}
      <section className="rounded-3xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs overflow-hidden transition-colors duration-150">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-7 p-6 sm:p-10 lg:p-12 flex flex-col justify-between gap-8">
            <div className="space-y-5">
              <div className="flex flex-wrap items-center gap-2.5 text-xs">
                <span className="font-semibold text-[#4F46E5] dark:text-indigo-400">
                  SkillSwap Peer Exchange
                </span>
                <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">
                  ·
                </span>
                <span
                  data-testid="roll-number"
                  className="inline-flex items-center rounded-lg border border-slate-200 dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-800/80 px-2.5 py-1 font-mono font-semibold text-slate-900 dark:text-slate-100"
                >
                  Roll Number: 2601030084
                </span>
              </div>

              <h1 className="text-3xl sm:text-4xl lg:text-[3rem] font-bold tracking-tight text-slate-900 dark:text-white leading-[1.1] [text-wrap:balance]">
                Learn Skills.{' '}
                <span className="text-[#6366F1] dark:text-indigo-400">
                  Share Knowledge.
                </span>{' '}
                <span className="text-[#10B981] dark:text-emerald-400">
                  Earn Credits.
                </span>
              </h1>

              <p className="text-base sm:text-[17px] text-slate-600 dark:text-slate-300 leading-relaxed max-w-2xl">
                Learn directly from peers through live 1-on-1 mentoring without
                spending a single rupee or dollar. Every member begins with 10
                time credits to book 30- or 60-minute sessions—and earns credits
                back whenever they teach what they know.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  data-testid="hero-explore-btn"
                  onClick={() => setActivePage('marketplace')}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#6366F1] px-5 py-3 text-sm font-semibold text-white shadow-sm shadow-indigo-500/20 hover:bg-[#4F46E5] hover:-translate-y-0.5 transition-all duration-150 whitespace-nowrap shrink-0"
                >
                  <span>Explore Skills</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  data-testid="hero-mentor-btn"
                  onClick={() => setActivePage('mentor')}
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-800/80 px-5 py-3 text-sm font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
                >
                  <GraduationCap className="h-4 w-4 text-[#6366F1] dark:text-indigo-400" aria-hidden="true" />
                  <span>Become a Mentor</span>
                </button>
              </div>
            </div>

            {/* Community Strip */}
            <div className="pt-5 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="flex -space-x-2" aria-hidden="true">
                  {state.members.slice(0, 5).map((member) => (
                    <span
                      key={member.id}
                      className={`inline-flex h-8 w-8 items-center justify-center rounded-full ring-2 ring-white dark:ring-slate-900 text-[11px] font-bold ${member.avatarColor}`}
                    >
                      {member.initials}
                    </span>
                  ))}
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-snug">
                  <strong className="font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                    {stats.communityMembers} active peers
                  </strong>{' '}
                  exchanging{' '}
                  <strong className="font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                    {stats.totalSkills} live skills
                  </strong>{' '}
                  with {stats.openFutureSlots} open slots
                </p>
              </div>

              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                No sign-in required · Instant demo switch
              </span>
            </div>
          </div>

          {/* Visual Showcase + Interactive Skill Exchange Preview */}
          <div className="lg:col-span-5 bg-[#F8FAFC] dark:bg-slate-950/60 border-t lg:border-t-0 lg:border-l border-slate-200/80 dark:border-slate-800 p-5 sm:p-6 flex flex-col gap-4">
            <div className="relative overflow-hidden rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-slate-100 dark:bg-slate-800 flex-1 min-h-[220px]">
              {!heroImgFailed ? (
                <>
                  <img
                    src="/src/assets/images/skillswap_hero_studio_1797273602070.jpg"
                    alt="Two peers collaborating at a sunlit desk with a laptop and sketchbook"
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImgFailed(true)}
                    className="h-full w-full object-cover"
                  />
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/95 via-slate-950/60 to-transparent p-4 pt-10 text-white">
                    <p className="text-[11px] font-medium text-indigo-200">
                      1-on-1 Peer Mentoring
                    </p>
                    <p className="text-sm font-semibold mt-0.5">
                      30 &amp; 60 min focused sessions · Zero money required
                    </p>
                  </div>
                </>
              ) : (
                <div className="h-full w-full flex flex-col items-center justify-center p-6 text-center bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100">
                  <BookOpen
                    className="h-9 w-9 text-[#6366F1] mb-2.5"
                    aria-hidden="true"
                  />
                  <p className="text-sm font-semibold">
                    Peer Skill Exchange Studio
                  </p>
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                    Live 1-on-1 mentoring backed by time credits
                  </p>
                </div>
              )}
            </div>

            {/* Live Skill Exchange Interface Preview */}
            <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-xs space-y-3">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="inline-flex items-center gap-1.5 font-semibold text-slate-900 dark:text-white">
                  <ArrowLeftRight
                    className="h-3.5 w-3.5 text-[#6366F1] dark:text-indigo-400"
                    aria-hidden="true"
                  />
                  <span>Live Time-Credit Flow</span>
                </span>
                <button
                  type="button"
                  onClick={() => setActivePage('wallet')}
                  className="font-mono text-[11px] font-semibold text-[#4F46E5] dark:text-indigo-400 hover:underline whitespace-nowrap"
                >
                  Open Wallet &rarr;
                </button>
              </div>

              <div className="grid grid-cols-3 items-center gap-2 text-xs">
                <div className="rounded-xl bg-[#F8FAFC] dark:bg-slate-950/60 border border-slate-200/70 dark:border-slate-800 p-2.5 min-w-0">
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                    Learner
                  </p>
                  <p className="mt-0.5 font-semibold text-slate-900 dark:text-white truncate">
                    {currentMember.name}
                  </p>
                  <p className="font-mono text-[11px] text-[#4F46E5] dark:text-indigo-400 tabular-nums">
                    {currentBalance} credits
                  </p>
                </div>

                <div className="flex flex-col items-center justify-center text-center px-1">
                  <span className="font-mono text-xs font-bold text-[#6366F1] dark:text-indigo-400 tabular-nums">
                    {previewOffer
                      ? `${previewOffer.creditCost} ${previewOffer.creditCost === 1 ? 'credit' : 'credits'}`
                      : '2 credits'}
                  </span>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400 truncate max-w-full">
                    {previewOffer ? `${previewOffer.durationMinutes}m swap` : '60m swap'}
                  </span>
                </div>

                <div className="rounded-xl bg-[#F8FAFC] dark:bg-slate-950/60 border border-slate-200/70 dark:border-slate-800 p-2.5 min-w-0 text-right">
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                    Mentor
                  </p>
                  <p className="mt-0.5 font-semibold text-slate-900 dark:text-white truncate">
                    {previewOffer ? previewOffer.mentorName : 'Riya'}
                  </p>
                  <p className="font-mono text-[11px] text-[#10B981] dark:text-emerald-400 tabular-nums">
                    +{previewOffer ? previewOffer.creditCost : 2} credits earned
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Live Statistics Section (100% derived from AppState) */}
      <section id="stats" aria-label="Live platform statistics" className="scroll-mt-20">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div
            data-testid="stat-total-skills"
            className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 hover:border-[#6366F1]/40 transition-colors"
          >
            <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
              <span>Total Available Skills</span>
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 dark:bg-[#6366F1]/15 text-[#6366F1] dark:text-indigo-400">
                <BookOpen className="h-4 w-4" aria-hidden="true" />
              </span>
            </div>
            <p className="mt-2.5 text-2xl sm:text-3xl font-bold font-display text-slate-900 dark:text-white tabular-nums">
              {stats.totalSkills}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              {stats.openFutureSlots} open slots ready
            </p>
          </div>

          <div
            data-testid="stat-total-mentors"
            className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 hover:border-[#6366F1]/40 transition-colors"
          >
            <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
              <span>Number of Mentors</span>
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-violet-50 dark:bg-[#8B5CF6]/15 text-[#8B5CF6] dark:text-violet-400">
                <GraduationCap className="h-4 w-4" aria-hidden="true" />
              </span>
            </div>
            <p className="mt-2.5 text-2xl sm:text-3xl font-bold font-display text-slate-900 dark:text-white tabular-nums">
              {stats.totalMentors}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              Across {stats.categoryCount} skill categories
            </p>
          </div>

          <div
            data-testid="stat-completed-sessions"
            className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 hover:border-[#6366F1]/40 transition-colors"
          >
            <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
              <span>Completed Sessions</span>
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 dark:bg-[#10B981]/15 text-[#10B981] dark:text-emerald-400">
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              </span>
            </div>
            <p className="mt-2.5 text-2xl sm:text-3xl font-bold font-display text-slate-900 dark:text-white tabular-nums">
              {stats.completedSessions}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              {stats.bookedSessions} upcoming booked
            </p>
          </div>

          <div
            data-testid="stat-community-members"
            className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 hover:border-[#6366F1]/40 transition-colors"
          >
            <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
              <span>Community Members</span>
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 dark:bg-[#6366F1]/15 text-[#6366F1] dark:text-indigo-400">
                <Users className="h-4 w-4" aria-hidden="true" />
              </span>
            </div>
            <p className="mt-2.5 text-2xl sm:text-3xl font-bold font-display text-slate-900 dark:text-white tabular-nums">
              {stats.communityMembers}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              {stats.creditsCirculated} credits circulated
            </p>
          </div>
        </div>
      </section>

      {/* 3. How It Works Section */}
      <section
        id="how-it-works"
        className="scroll-mt-20 rounded-3xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 lg:p-10 space-y-6"
      >
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold text-[#4F46E5] dark:text-indigo-400">
              Simple Time-Credit Workflow
            </p>
            <h2 className="mt-1.5 text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
              How It Works
            </h2>
            <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300">
              Three transparent steps from finding a peer mentor to earning new
              time credits.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setActivePage('wallet')}
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-[#4F46E5] dark:text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300 transition-colors whitespace-nowrap w-fit"
          >
            <Wallet className="h-4 w-4" aria-hidden="true" />
            <span>Inspect {currentMember.name}&apos;s Wallet ({currentBalance} credits)</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="rounded-2xl bg-[#F8FAFC] dark:bg-slate-950/60 border border-slate-200/70 dark:border-slate-800 p-6 flex flex-col justify-between gap-4">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center justify-center rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 px-2.5 py-0.5 font-mono text-xs font-semibold text-[#4F46E5] dark:text-indigo-400">
                  01
                </span>
                <Compass className="h-4 w-4 text-[#6366F1] dark:text-indigo-400" aria-hidden="true" />
              </div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                Discover a Skill
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                Filter the marketplace by category, difficulty level, or rating
                to find a peer session with open upcoming time slots.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActivePage('marketplace')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#4F46E5] dark:text-indigo-400 hover:underline w-fit"
            >
              <span>Browse Marketplace</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          <div className="rounded-2xl bg-[#F8FAFC] dark:bg-slate-950/60 border border-slate-200/70 dark:border-slate-800 p-6 flex flex-col justify-between gap-4">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center justify-center rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 px-2.5 py-0.5 font-mono text-xs font-semibold text-[#8B5CF6] dark:text-violet-400">
                  02
                </span>
                <Coins className="h-4 w-4 text-[#8B5CF6] dark:text-violet-400" aria-hidden="true" />
              </div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                Book Using Credits
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                Reserve your 30- or 60-minute slot for 1–5 credits. Our engine
                blocks overlapping bookings and guarantees fair cancellation
                refunds.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActivePage('sessions')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#8B5CF6] dark:text-violet-400 hover:underline w-fit"
            >
              <span>View My Sessions</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          <div className="rounded-2xl bg-[#F8FAFC] dark:bg-slate-950/60 border border-slate-200/70 dark:border-slate-800 p-6 flex flex-col justify-between gap-4">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center justify-center rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 px-2.5 py-0.5 font-mono text-xs font-semibold text-[#10B981] dark:text-emerald-400">
                  03
                </span>
                <GraduationCap className="h-4 w-4 text-[#10B981] dark:text-emerald-400" aria-hidden="true" />
              </div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                Learn, Teach and Earn
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                Complete sessions, share verified 1–5 star ratings, and publish
                your own offers in Mentor Desk to replenish your credit balance.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActivePage('mentor')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#10B981] dark:text-emerald-400 hover:underline w-fit"
            >
              <span>Open Mentor Desk</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </section>

      {/* 4. Popular Skills Section */}
      <section id="popular-skills" className="scroll-mt-20 space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-[#4F46E5] dark:text-indigo-400">
              Top-Rated Peer Sessions
            </p>
            <h2 className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
              Popular Skills
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
              Highest-rated sessions across programming, design, music, data, and
              communication.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setActivePage('marketplace')}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2 text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-100 hover:border-[#6366F1]/50 hover:text-[#4F46E5] dark:hover:text-indigo-400 transition-colors whitespace-nowrap"
          >
            <span>Explore All {stats.totalSkills} Skills</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {popularOffers.map((offer) => {
            const openSlots = getOpenFutureSlotsForOffer(
              offer.id,
              state.slots,
            );
            const isFullyBooked = openSlots.length === 0;
            const isOwner = offer.mentorId === currentMember.id;
            const mentor = memberById.get(offer.mentorId);

            return (
              <article
                key={offer.id}
                className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 flex flex-col justify-between shadow-xs hover:border-[#6366F1]/50 dark:hover:border-[#6366F1]/50 hover:shadow-md hover:-translate-y-0.5 transition-all duration-150"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span>
                      {offer.category} · {offer.level}
                    </span>
                    <span className="inline-flex items-center gap-1 font-mono font-semibold text-slate-800 dark:text-slate-200 tabular-nums shrink-0">
                      <Star
                        className={`h-3.5 w-3.5 ${
                          offer.ratingCount > 0
                            ? 'fill-amber-400 text-amber-400'
                            : 'text-slate-300 dark:text-slate-600'
                        }`}
                        aria-hidden="true"
                      />
                      {offer.ratingCount > 0
                        ? `${offer.averageRating.toFixed(1)} (${offer.ratingCount})`
                        : 'New'}
                    </span>
                  </div>
                  <h3 className="mt-2.5 text-lg font-bold text-slate-900 dark:text-white">
                    {offer.title}
                  </h3>
                  <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 line-clamp-2 leading-relaxed">
                    {offer.description}
                  </p>
                </div>

                <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3.5">
                  <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-300">
                    <span className="inline-flex items-center gap-2 font-semibold text-slate-800 dark:text-slate-200">
                      <span
                        className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-bold ${
                          mentor?.avatarColor ?? 'bg-[#6366F1] text-white'
                        }`}
                        aria-hidden="true"
                      >
                        {mentor?.initials ?? offer.mentorName.slice(0, 2).toUpperCase()}
                      </span>
                      {offer.mentorName}
                    </span>
                    <div className="flex items-center gap-3">
                      <span className="inline-flex items-center gap-1 text-slate-500 dark:text-slate-400 tabular-nums">
                        <Clock className="h-3.5 w-3.5 text-[#6366F1] dark:text-indigo-400" aria-hidden="true" />
                        {offer.durationMinutes} min
                      </span>
                      <span className="font-mono text-[#4F46E5] dark:text-indigo-400 font-semibold tabular-nums">
                        {offer.creditCost} {offer.creditCost === 1 ? 'credit' : 'credits'}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`text-xs font-medium tabular-nums ${
                        isFullyBooked
                          ? 'text-red-600 dark:text-red-400'
                          : 'text-[#10B981] dark:text-emerald-400'
                      }`}
                    >
                      {isFullyBooked
                        ? '0 open slots'
                        : `${openSlots.length} ${
                            openSlots.length === 1 ? 'open slot' : 'open slots'
                          }`}
                    </span>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setActivePage('marketplace')}
                        className="rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
                      >
                        Marketplace
                      </button>
                      <button
                        type="button"
                        disabled={isOwner || isFullyBooked}
                        onClick={() => setSelectedOffer(offer)}
                        className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                          isOwner || isFullyBooked
                            ? 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 cursor-not-allowed'
                            : 'bg-[#6366F1] text-white hover:bg-[#4F46E5]'
                        }`}
                      >
                        {isOwner
                          ? 'Your Offer'
                          : isFullyBooked
                            ? 'Fully Booked'
                            : 'Book Session'}
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* 5. Why SkillSwap Section (Asymmetric Editorial Split) */}
      <section
        id="why-skillswap"
        className="scroll-mt-20 grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch"
      >
        <div className="lg:col-span-5 rounded-3xl border border-slate-200/80 dark:border-slate-800 bg-slate-900 dark:bg-[#6366F1]/15 text-white p-7 sm:p-9 flex flex-col justify-between gap-6">
          <div className="space-y-4">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-indigo-300">
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              <span>Why SkillSwap</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-white [text-wrap:balance]">
              Built for fair, cash-free peer mastery
            </h2>
            <p className="text-sm text-slate-300 leading-relaxed">
              Every rule—from the 10-credit starter balance to overlap blocking
              and exact 2-hour cancellation refunds—runs transparently in your
              browser ledger.
            </p>
          </div>

          <div className="space-y-4">
            <dl className="space-y-2.5 text-xs border-t border-white/10 pt-4">
              <div className="flex items-center justify-between">
                <dt className="text-slate-300">Ledger Formula</dt>
                <dd className="font-mono font-semibold text-indigo-200">
                  10 + sum(tx)
                </dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-slate-300">Cancel &ge; 2h before</dt>
                <dd className="font-mono font-semibold text-emerald-300">
                  100% refund
                </dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-slate-300">Cancel &lt; 2h before</dt>
                <dd className="font-mono font-semibold text-amber-300">
                  50% floor refund
                </dd>
              </div>
            </dl>

            <button
              type="button"
              onClick={() => setActivePage('marketplace')}
              className="inline-flex items-center gap-2 rounded-xl bg-[#6366F1] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#4F46E5] transition-colors w-fit"
            >
              <span>Start Learning Now</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-3">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 dark:bg-emerald-500/15 text-[#10B981] dark:text-emerald-400">
              <Coins className="h-5 w-5" aria-hidden="true" />
            </span>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Learn without spending money
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              Skip expensive subscriptions and hourly coaching fees. Every
              member starts with 10 free time credits ready to book right away.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-3">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 dark:bg-[#6366F1]/15 text-[#6366F1] dark:text-indigo-400">
              <GraduationCap className="h-5 w-5" aria-hidden="true" />
            </span>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Earn credits by teaching
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              Share coding, design, music, data analysis, or communication skills
              in Mentor Desk and earn 1–5 credits per completed session.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-3">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-violet-50 dark:bg-[#8B5CF6]/15 text-[#8B5CF6] dark:text-violet-400">
              <CalendarClock className="h-5 w-5" aria-hidden="true" />
            </span>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Flexible scheduling
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              Pick 30- or 60-minute slots around your classes and work, with
              automatic overlap prevention and fair 2-hour cancellation rules.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-3">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 dark:bg-[#6366F1]/15 text-[#6366F1] dark:text-indigo-400">
              <Sparkles className="h-5 w-5" aria-hidden="true" />
            </span>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Peer-powered learning
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              Learn directly from practitioners solving real problems today,
              verified by transparent 1–5 star ratings on completed sessions.
            </p>
          </div>
        </div>
      </section>

      {/* 5b. Member Progress & Community Leaderboard Preview */}
      <section
        id="community-gamification"
        aria-label="Member progress and community leaderboard"
        className="scroll-mt-20 grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch"
      >
        <div className="lg:col-span-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 flex flex-col justify-between gap-5">
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#4F46E5] dark:text-indigo-400">
                <Award className="h-4 w-4" aria-hidden="true" />
                <span>Milestones &amp; Streaks</span>
              </span>
              <span className="font-mono text-xs font-semibold text-slate-600 dark:text-slate-300 tabular-nums">
                {memberProgress.unlockedCount} / {memberProgress.totalAchievements}{' '}
                unlocked
              </span>
            </div>

            <div>
              <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                {currentMember.name}&apos;s Progress
              </h2>
              <p className="mt-1 text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                Complete learning and teaching sessions to unlock all 9 SkillSwap badges and climb the peer leaderboard—without altering credit ledger rules.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-1">
              <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-950/60 p-3.5">
                <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                  <Flame className="h-3.5 w-3.5 text-orange-500" aria-hidden="true" />
                  <span>Learning Streak</span>
                </div>
                <p className="mt-1 font-mono text-lg font-bold text-slate-900 dark:text-white tabular-nums">
                  {memberProgress.streak.currentStreakDays}{' '}
                  <span className="text-xs font-sans font-medium text-slate-500 dark:text-slate-400">
                    {memberProgress.streak.currentStreakDays === 1 ? 'day' : 'days'}
                  </span>
                </p>
              </div>

              <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-950/60 p-3.5">
                <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                  <Trophy className="h-3.5 w-3.5 text-[#10B981]" aria-hidden="true" />
                  <span>Completed</span>
                </div>
                <p className="mt-1 font-mono text-lg font-bold text-slate-900 dark:text-white tabular-nums">
                  {memberProgress.completedLearningCount +
                    memberProgress.completedTeachingCount}{' '}
                  <span className="text-xs font-sans font-medium text-slate-500 dark:text-slate-400">
                    sessions
                  </span>
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              {memberProgress.achievements.slice(0, 6).map((ach) => (
                <div
                  key={ach.id}
                  title={`${ach.title}: ${ach.unlocked ? 'Unlocked' : ach.progressLabel}`}
                  className="shrink-0"
                >
                  <AchievementBadgeEmblem
                    id={ach.id}
                    unlocked={ach.unlocked}
                    size="sm"
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              data-testid="landing-view-progress-btn"
              onClick={() => openSessionsTab('progress')}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#6366F1] px-4 py-2 text-xs font-semibold text-white hover:bg-[#4F46E5] transition-colors whitespace-nowrap shrink-0"
            >
              <span>View Progress &amp; Badges</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              data-testid="landing-view-leaderboard-btn"
              onClick={() => openSessionsTab('leaderboard')}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors whitespace-nowrap shrink-0"
            >
              <span>Full Leaderboard</span>
            </button>
          </div>
        </div>

        <div className="lg:col-span-7">
          <CommunityLeaderboard
            compact={true}
            onViewFullLeaderboard={() => openSessionsTab('leaderboard')}
          />
        </div>
      </section>

      {/* 6. Frequently Asked Questions */}
      <section
        id="faq"
        aria-label="Frequently Asked Questions"
        className="scroll-mt-20 rounded-3xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 lg:p-10"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-4 space-y-3">
            <p className="text-xs font-semibold text-[#4F46E5] dark:text-indigo-400">
              Questions &amp; Answers
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
              Frequently Asked Questions
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              Everything you need to know about time credits, bookings,
              cancellations, and mentoring on SkillSwap.
            </p>
          </div>

          <div className="lg:col-span-8 divide-y divide-slate-200/80 dark:divide-slate-800 border-y border-slate-200/80 dark:border-slate-800">
            {FAQ_ITEMS.map((item, idx) => {
              const isOpen = openFaqIndex === idx;
              const panelId = `faq-panel-${idx}`;
              const buttonId = `faq-button-${idx}`;

              return (
                <div key={item.question} data-testid={`faq-item-${idx}`}>
                  <h3>
                    <button
                      id={buttonId}
                      type="button"
                      aria-expanded={isOpen}
                      aria-controls={panelId}
                      onClick={() =>
                        setOpenFaqIndex(isOpen ? null : idx)
                      }
                      className="w-full flex items-center justify-between gap-4 py-4 sm:py-5 text-left text-sm sm:text-base font-semibold text-slate-900 dark:text-white hover:text-[#4F46E5] dark:hover:text-indigo-400 transition-colors"
                    >
                      <span>{item.question}</span>
                      <ChevronDown
                        className={`h-4 w-4 shrink-0 text-slate-400 transition-transform duration-150 ${
                          isOpen ? 'rotate-180 text-[#6366F1] dark:text-indigo-400' : ''
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                  </h3>
                  {isOpen && (
                    <div
                      id={panelId}
                      role="region"
                      aria-labelledby={buttonId}
                      className="pb-5 pr-8 text-sm text-slate-600 dark:text-slate-300 leading-relaxed"
                    >
                      {item.answer}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {selectedOffer && (
        <BookingModal
          offer={selectedOffer}
          onClose={() => setSelectedOffer(null)}
        />
      )}
    </div>
  );
}
