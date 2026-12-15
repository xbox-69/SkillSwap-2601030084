import { useMemo, useState } from 'react';
import {
  Clock,
  Coins,
  Heart,
  LayoutGrid,
  List,
  RotateCcw,
  Search,
  Sparkles,
  Star,
} from 'lucide-react';
import { useSkillSwap } from '../context/SkillSwapContext';
import { SkillCategory, SkillLevel, SkillOffer } from '../types/skillswap';
import {
  getOpenFutureSlotsForOffer,
  isOfferActive,
} from '../utils/skillSwapEngine';
import { BookingModal } from './BookingModal';
import { CategoryIcon } from './CategoryIcon';
import { SkillDetailModal } from './SkillDetailModal';

type SortOption = 'rating-desc' | 'cost-asc' | 'cost-desc';
type CreditRangeOption = 'all' | '1-2' | '3' | '4-5';
type DurationOption = 'all' | '30' | '60';
type ViewMode = 'grid' | 'list';

const CATEGORIES: ('All' | SkillCategory)[] = [
  'All',
  'Programming',
  'Design',
  'Music & Arts',
  'Data & Business',
  'Communication',
  'Languages',
];

const LEVELS: ('All' | SkillLevel)[] = [
  'All',
  'Beginner',
  'Intermediate',
  'Advanced',
];

export function MarketplacePage() {
  const {
    state,
    currentMember,
    currentBalance,
    favoriteOfferIds,
    toggleFavoriteOffer,
    recommendedOffers: contextRecommendedOffers,
  } = useSkillSwap();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'All' | SkillCategory>('All');
  const [selectedLevel, setSelectedLevel] = useState<'All' | SkillLevel>('All');
  const [creditRange, setCreditRange] = useState<CreditRangeOption>('all');
  const [durationFilter, setDurationFilter] = useState<DurationOption>('all');
  const [sortBy, setSortBy] = useState<SortOption>('rating-desc');
  const [viewMode, setViewMode] = useState<ViewMode>('grid');

  const [detailOffer, setDetailOffer] = useState<SkillOffer | null>(null);
  const [bookingContext, setBookingContext] = useState<{
    offer: SkillOffer;
    initialSlotId?: string;
  } | null>(null);

  const memberById = useMemo(() => {
    const map = new Map<string, (typeof state.members)[number]>();
    for (const m of state.members) map.set(m.id, m);
    return map;
  }, [state.members]);

  const activeOffers = useMemo(
    () => state.offers.filter(isOfferActive),
    [state.offers],
  );

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { All: activeOffers.length };
    for (const cat of CATEGORIES) {
      if (cat !== 'All') counts[cat] = 0;
    }
    for (const offer of activeOffers) {
      counts[offer.category] = (counts[offer.category] ?? 0) + 1;
    }
    return counts;
  }, [activeOffers]);

  const recommendedOffers = useMemo(
    () => contextRecommendedOffers.slice(0, 3),
    [contextRecommendedOffers],
  );

  const favoriteOffers = useMemo(
    () =>
      favoriteOfferIds
        .map((id) => state.offers.find((o) => o.id === id))
        .filter((o): o is SkillOffer => Boolean(o)),
    [favoriteOfferIds, state.offers],
  );

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    selectedCategory !== 'All' ||
    selectedLevel !== 'All' ||
    creditRange !== 'all' ||
    durationFilter !== 'all' ||
    sortBy !== 'rating-desc';

  const clearAllFilters = () => {
    setSearchQuery('');
    setSelectedCategory('All');
    setSelectedLevel('All');
    setCreditRange('all');
    setDurationFilter('all');
    setSortBy('rating-desc');
  };

  const filteredOffers = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    const filtered = activeOffers.filter((offer) => {
      if (selectedCategory !== 'All' && offer.category !== selectedCategory) {
        return false;
      }
      if (selectedLevel !== 'All' && offer.level !== selectedLevel) {
        return false;
      }
      if (creditRange === '1-2' && offer.creditCost > 2) return false;
      if (creditRange === '3' && offer.creditCost !== 3) return false;
      if (creditRange === '4-5' && offer.creditCost < 4) return false;
      if (
        durationFilter !== 'all' &&
        offer.durationMinutes !== Number(durationFilter)
      ) {
        return false;
      }
      if (query) {
        const matchesTitle = offer.title.toLowerCase().includes(query);
        const matchesMentor = offer.mentorName.toLowerCase().includes(query);
        const matchesCategory = offer.category.toLowerCase().includes(query);
        const matchesDescription = offer.description
          .toLowerCase()
          .includes(query);
        if (
          !matchesTitle &&
          !matchesMentor &&
          !matchesCategory &&
          !matchesDescription
        ) {
          return false;
        }
      }
      return true;
    });

    return [...filtered].sort((a, b) => {
      if (sortBy === 'cost-asc') {
        return a.creditCost - b.creditCost || b.averageRating - a.averageRating;
      }
      if (sortBy === 'cost-desc') {
        return b.creditCost - a.creditCost || b.averageRating - a.averageRating;
      }
      return b.averageRating - a.averageRating || b.ratingCount - a.ratingCount;
    });
  }, [
    activeOffers,
    searchQuery,
    selectedCategory,
    selectedLevel,
    creditRange,
    durationFilter,
    sortBy,
  ]);

  const openBookingFlow = (offer: SkillOffer, initialSlotId?: string) => {
    setDetailOffer(null);
    setBookingContext({ offer, initialSlotId });
  };

  return (
    <div className="space-y-8">
      {/* Header + View Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            Skill Marketplace
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            Browse peer-led 1-on-1 sessions. Prices range from 1 to 5 time credits.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <p
            data-testid="marketplace-result-count"
            className="text-sm font-medium text-slate-600 dark:text-slate-400 tabular-nums whitespace-nowrap"
          >
            Showing{' '}
            <span className="font-bold text-[#4F46E5] dark:text-indigo-400">
              {filteredOffers.length}
            </span>{' '}
            of{' '}
            <span className="font-semibold text-slate-900 dark:text-white">
              {activeOffers.length}
            </span>{' '}
            skill offers
          </p>

          <div
            role="group"
            aria-label="Marketplace layout view"
            className="inline-flex items-center rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-1"
          >
            <button
              type="button"
              data-testid="view-mode-grid"
              aria-pressed={viewMode === 'grid'}
              aria-label="Grid view"
              onClick={() => setViewMode('grid')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                viewMode === 'grid'
                  ? 'bg-[#6366F1] text-white'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Grid</span>
            </button>
            <button
              type="button"
              data-testid="view-mode-list"
              aria-pressed={viewMode === 'list'}
              aria-label="List view"
              onClick={() => setViewMode('list')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                viewMode === 'list'
                  ? 'bg-[#6366F1] text-white'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <List className="h-3.5 w-3.5" aria-hidden="true" />
              <span>List</span>
            </button>
          </div>
        </div>
      </div>

      {/* Recommended for Current Member */}
      {recommendedOffers.length > 0 && (
        <section
          data-testid="recommended-skills-section"
          aria-label="Recommended skills"
          className="space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Sparkles
                className="h-4 w-4 text-[#6366F1] dark:text-indigo-400"
                aria-hidden="true"
              />
              <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
                Recommended for {currentMember.name}
              </h2>
            </div>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Based on profile interests, booking history &amp; {currentBalance}{' '}
              {currentBalance === 1 ? 'credit' : 'credits'} balance
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {recommendedOffers.map(({ offer, reason }) => {
              const openSlots = getOpenFutureSlotsForOffer(offer.id, state.slots);
              const isSaved = favoriteOfferIds.includes(offer.id);
              const mentor = memberById.get(offer.mentorId);

              return (
                <article
                  key={`rec-${offer.id}`}
                  className="rounded-2xl border border-indigo-200/80 dark:border-[#6366F1]/30 bg-indigo-50/40 dark:bg-[#6366F1]/10 p-4 flex flex-col justify-between gap-3 hover:border-[#6366F1]/60 transition-colors"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold text-[#4F46E5] dark:text-indigo-300 truncate">
                        {reason}
                      </span>
                      <button
                        type="button"
                        onClick={() => toggleFavoriteOffer(offer.id)}
                        aria-pressed={isSaved}
                        aria-label={
                          isSaved
                            ? `Remove ${offer.title} from wishlist`
                            : `Save ${offer.title} to wishlist`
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
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          {offer.category} · {offer.level}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="pt-2.5 border-t border-indigo-100/80 dark:border-[#6366F1]/20 flex items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={`inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[9px] font-bold ${
                          mentor?.avatarColor ?? 'bg-[#6366F1] text-white'
                        }`}
                        aria-hidden="true"
                      >
                        {mentor?.initials ?? offer.mentorName.slice(0, 2).toUpperCase()}
                      </span>
                      <span className="font-mono font-semibold text-[#4F46E5] dark:text-indigo-300 tabular-nums">
                        {offer.creditCost}{' '}
                        {offer.creditCost === 1 ? 'credit' : 'credits'} ·{' '}
                        {offer.durationMinutes}m · {openSlots.length} open
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => openBookingFlow(offer)}
                      className="rounded-lg bg-[#6366F1] px-3 py-1 text-xs font-semibold text-white hover:bg-[#4F46E5] transition-colors whitespace-nowrap shrink-0"
                    >
                      Book
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* Favourite Skills (Wishlist) Section */}
      <section
        data-testid="favorite-skills-section"
        aria-label="Favourite skills wishlist"
        className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 space-y-3"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Heart
              className={`h-4 w-4 ${
                favoriteOffers.length > 0
                  ? 'fill-rose-500 text-rose-500'
                  : 'text-slate-400'
              }`}
              aria-hidden="true"
            />
            <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
              {currentMember.name}&apos;s Favourite Skills
            </h2>
            <span className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              ({favoriteOffers.length})
            </span>
          </div>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Saved separately per member
          </span>
        </div>

        {favoriteOffers.length === 0 ? (
          <p className="text-xs text-slate-500 dark:text-slate-400">
            No saved skills yet. Click the heart icon on any skill card below to
            bookmark it to {currentMember.name}&apos;s wishlist.
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {favoriteOffers.map((offer) => {
              const openSlots = getOpenFutureSlotsForOffer(offer.id, state.slots);
              const isOwner = offer.mentorId === currentMember.id;
              const isPaused = !isOfferActive(offer);
              const isFullyBooked = openSlots.length === 0;

              return (
                <div
                  key={`fav-${offer.id}`}
                  className="flex items-center justify-between gap-3 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-950/60 px-3.5 py-2.5"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <CategoryIcon category={offer.category} size="sm" />
                    <div className="min-w-0">
                      <button
                        type="button"
                        onClick={() => setDetailOffer(offer)}
                        className="text-xs font-bold text-slate-900 dark:text-white hover:text-[#4F46E5] dark:hover:text-indigo-400 truncate block max-w-full text-left"
                      >
                        {offer.title}
                      </button>
                      <p className="font-mono text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                        {offer.mentorName} · {offer.creditCost}{' '}
                        {offer.creditCost === 1 ? 'credit' : 'credits'} ·{' '}
                        {isPaused ? 'Paused' : `${openSlots.length} open`}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      disabled={isOwner || isPaused || isFullyBooked}
                      onClick={() => openBookingFlow(offer)}
                      className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap transition-colors ${
                        isOwner || isPaused || isFullyBooked
                          ? 'bg-slate-200 dark:bg-slate-800 text-slate-500 dark:text-slate-400 cursor-not-allowed'
                          : 'bg-[#6366F1] text-white hover:bg-[#4F46E5]'
                      }`}
                    >
                      {isOwner
                        ? 'Your Offer'
                        : isPaused
                          ? 'Paused'
                          : isFullyBooked
                            ? 'Full'
                            : 'Book'}
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleFavoriteOffer(offer.id)}
                      aria-label={`Remove ${offer.title} from wishlist`}
                      className="rounded-lg p-1 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/15 transition-colors"
                    >
                      <Heart className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Filter & Search Bar */}
      <section
        aria-label="Search and filter skill offers"
        className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 shadow-xs space-y-4 transition-colors duration-150"
      >
        {/* Quick Category Tabs */}
        <div
          role="tablist"
          aria-label="Quick category filter"
          className="flex items-center gap-1.5 overflow-x-auto pb-1"
        >
          {CATEGORIES.map((cat) => {
            const isActive = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setSelectedCategory(cat)}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'bg-[#6366F1] text-white shadow-xs'
                    : 'bg-slate-100/80 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-700/80 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <span>{cat === 'All' ? 'All Skills' : cat}</span>
                <span
                  className={`font-mono text-[11px] tabular-nums ${
                    isActive
                      ? 'text-indigo-100'
                      : 'text-slate-400 dark:text-slate-400'
                  }`}
                >
                  {categoryCounts[cat] ?? 0}
                </span>
              </button>
            );
          })}
        </div>

        {/* Search + Sort Row & Combined Filters */}
        <div className="space-y-3">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <label htmlFor="marketplace-search" className="sr-only">
                Search skills, mentors, or categories
              </label>
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 dark:text-slate-500"
                aria-hidden="true"
              />
              <input
                id="marketplace-search"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search skill, mentor, or category..."
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-950/60 pl-10 pr-4 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-[#6366F1] focus:bg-white dark:focus:bg-slate-950 focus:outline-none transition-colors"
              />
            </div>

            <div className="sm:w-48 shrink-0">
              <label htmlFor="sort-offers" className="sr-only">
                Sort offers
              </label>
              <select
                id="sort-offers"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950/60 px-3 py-2.5 text-sm text-slate-800 dark:text-slate-100 focus:border-[#6366F1] focus:outline-none"
              >
                <option
                  value="rating-desc"
                  className="bg-white text-slate-900 dark:bg-slate-900 dark:text-slate-100"
                >
                  Sort: Top Rated
                </option>
                <option
                  value="cost-asc"
                  className="bg-white text-slate-900 dark:bg-slate-900 dark:text-slate-100"
                >
                  Sort: Lowest Cost
                </option>
                <option
                  value="cost-desc"
                  className="bg-white text-slate-900 dark:bg-slate-900 dark:text-slate-100"
                >
                  Sort: Highest Cost
                </option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label htmlFor="category-filter" className="sr-only">
                Filter by category
              </label>
              <select
                id="category-filter"
                value={selectedCategory}
                onChange={(e) =>
                  setSelectedCategory(e.target.value as 'All' | SkillCategory)
                }
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950/60 px-3 py-2.5 text-sm text-slate-800 dark:text-slate-100 focus:border-[#6366F1] focus:outline-none"
              >
                {CATEGORIES.map((cat) => (
                  <option
                    key={cat}
                    value={cat}
                    className="bg-white text-slate-900 dark:bg-slate-900 dark:text-slate-100"
                  >
                    {cat === 'All' ? 'All Categories' : cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="level-filter" className="sr-only">
                Filter by difficulty level
              </label>
              <select
                id="level-filter"
                value={selectedLevel}
                onChange={(e) =>
                  setSelectedLevel(e.target.value as 'All' | SkillLevel)
                }
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950/60 px-3 py-2.5 text-sm text-slate-800 dark:text-slate-100 focus:border-[#6366F1] focus:outline-none"
              >
                {LEVELS.map((lvl) => (
                  <option
                    key={lvl}
                    value={lvl}
                    className="bg-white text-slate-900 dark:bg-slate-900 dark:text-slate-100"
                  >
                    {lvl === 'All' ? 'All Levels' : lvl}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="credit-range-filter" className="sr-only">
                Filter by credit cost range
              </label>
              <select
                id="credit-range-filter"
                value={creditRange}
                onChange={(e) =>
                  setCreditRange(e.target.value as CreditRangeOption)
                }
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950/60 px-3 py-2.5 text-sm text-slate-800 dark:text-slate-100 focus:border-[#6366F1] focus:outline-none"
              >
                <option
                  value="all"
                  className="bg-white text-slate-900 dark:bg-slate-900 dark:text-slate-100"
                >
                  Any Credits
                </option>
                <option
                  value="1-2"
                  className="bg-white text-slate-900 dark:bg-slate-900 dark:text-slate-100"
                >
                  1–2 Credits
                </option>
                <option
                  value="3"
                  className="bg-white text-slate-900 dark:bg-slate-900 dark:text-slate-100"
                >
                  3 Credits
                </option>
                <option
                  value="4-5"
                  className="bg-white text-slate-900 dark:bg-slate-900 dark:text-slate-100"
                >
                  4–5 Credits
                </option>
              </select>
            </div>

            <div>
              <label htmlFor="duration-filter" className="sr-only">
                Filter by duration
              </label>
              <select
                id="duration-filter"
                value={durationFilter}
                onChange={(e) =>
                  setDurationFilter(e.target.value as DurationOption)
                }
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950/60 px-3 py-2.5 text-sm text-slate-800 dark:text-slate-100 focus:border-[#6366F1] focus:outline-none"
              >
                <option
                  value="all"
                  className="bg-white text-slate-900 dark:bg-slate-900 dark:text-slate-100"
                >
                  Any Length
                </option>
                <option
                  value="30"
                  className="bg-white text-slate-900 dark:bg-slate-900 dark:text-slate-100"
                >
                  30 min
                </option>
                <option
                  value="60"
                  className="bg-white text-slate-900 dark:bg-slate-900 dark:text-slate-100"
                >
                  60 min
                </option>
              </select>
            </div>
          </div>
        </div>

        {hasActiveFilters && (
          <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Showing filtered results ({filteredOffers.length})
            </p>
            <button
              type="button"
              onClick={clearAllFilters}
              className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold text-[#4F46E5] dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-500/10 transition-colors"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Clear All Filters</span>
            </button>
          </div>
        )}
      </section>

      {/* Offer Grid or List */}
      {filteredOffers.length === 0 ? (
        <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-12 text-center shadow-xs">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 dark:bg-[#6366F1]/15 text-[#6366F1] dark:text-indigo-400">
            <Search className="h-5 w-5" aria-hidden="true" />
          </div>
          <p className="mt-4 text-base font-semibold text-slate-900 dark:text-white">
            No matching skill offers found
          </p>
          <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto">
            Try clearing your search terms or adjusting the category, difficulty
            level, credit range, or duration filters.
          </p>
          <button
            type="button"
            onClick={clearAllFilters}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#6366F1] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#4F46E5] transition-colors"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>Clear All Filters</span>
          </button>
        </div>
      ) : viewMode === 'grid' ? (
        <div
          data-testid="marketplace-offers-grid"
          className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5"
        >
          {filteredOffers.map((offer) => {
            const openSlots = getOpenFutureSlotsForOffer(offer.id, state.slots);
            const isFullyBooked = openSlots.length === 0;
            const isOwner = offer.mentorId === currentMember.id;
            const mentor = memberById.get(offer.mentorId);
            const isSaved = favoriteOfferIds.includes(offer.id);

            return (
              <article
                key={offer.id}
                data-testid={`offer-card-${offer.id}`}
                className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 flex flex-col justify-between shadow-xs hover:border-[#6366F1]/50 dark:hover:border-[#6366F1]/50 hover:shadow-md hover:-translate-y-0.5 transition-all duration-150"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <CategoryIcon category={offer.category} size="sm" />
                      <span className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        {offer.category} · {offer.level}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-slate-800 dark:text-slate-200 tabular-nums">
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

                      <button
                        type="button"
                        data-testid={`wishlist-btn-${offer.id}`}
                        onClick={() => toggleFavoriteOffer(offer.id)}
                        aria-pressed={isSaved}
                        aria-label={
                          isSaved
                            ? `Remove ${offer.title} from wishlist`
                            : `Save ${offer.title} to wishlist`
                        }
                        className={`rounded-lg p-1.5 border transition-colors ${
                          isSaved
                            ? 'border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-500/15 text-rose-600 dark:text-rose-400'
                            : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400'
                        }`}
                      >
                        <Heart
                          className={`h-3.5 w-3.5 ${isSaved ? 'fill-current' : ''}`}
                          aria-hidden="true"
                        />
                      </button>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setDetailOffer(offer)}
                    className="mt-3 text-left group block w-full"
                  >
                    <h2 className="text-lg font-bold text-slate-900 dark:text-white group-hover:text-[#4F46E5] dark:group-hover:text-indigo-400 transition-colors">
                      {offer.title}
                    </h2>
                  </button>

                  <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed line-clamp-3">
                    {offer.description}
                  </p>
                </div>

                <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800 space-y-4">
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-300">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${
                          mentor?.avatarColor ?? 'bg-[#6366F1] text-white'
                        }`}
                        aria-hidden="true"
                      >
                        {mentor?.initials ?? offer.mentorName.slice(0, 2).toUpperCase()}
                      </span>
                      <span className="truncate font-semibold text-slate-800 dark:text-slate-200">
                        {offer.mentorName}
                      </span>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <span className="inline-flex items-center gap-1 text-slate-600 dark:text-slate-400 tabular-nums">
                        <Clock
                          className="h-3.5 w-3.5 text-[#6366F1] dark:text-indigo-400 shrink-0"
                          aria-hidden="true"
                        />
                        {offer.durationMinutes} min
                      </span>
                      <span className="inline-flex items-center gap-1 font-mono font-semibold text-[#4F46E5] dark:text-indigo-400 tabular-nums">
                        <Coins
                          className="h-3.5 w-3.5 text-[#8B5CF6] dark:text-violet-400 shrink-0"
                          aria-hidden="true"
                        />
                        {offer.creditCost}{' '}
                        {offer.creditCost === 1 ? 'credit' : 'credits'}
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
                        onClick={() => setDetailOffer(offer)}
                        className="rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
                      >
                        Details
                      </button>
                      <button
                        type="button"
                        disabled={isOwner || isFullyBooked}
                        onClick={() => openBookingFlow(offer)}
                        className={`rounded-xl px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                          isOwner || isFullyBooked
                            ? 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 cursor-not-allowed'
                            : 'bg-[#6366F1] text-white shadow-xs hover:bg-[#4F46E5]'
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
      ) : (
        <div data-testid="marketplace-offers-list" className="space-y-3">
          {filteredOffers.map((offer) => {
            const openSlots = getOpenFutureSlotsForOffer(offer.id, state.slots);
            const isFullyBooked = openSlots.length === 0;
            const isOwner = offer.mentorId === currentMember.id;
            const mentor = memberById.get(offer.mentorId);
            const isSaved = favoriteOfferIds.includes(offer.id);

            return (
              <article
                key={offer.id}
                data-testid={`offer-card-${offer.id}`}
                className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-xs hover:border-[#6366F1]/50 dark:hover:border-[#6366F1]/50 transition-all duration-150"
              >
                <div className="flex items-start gap-3.5 min-w-0 flex-1">
                  <CategoryIcon category={offer.category} size="md" />
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span>
                        {offer.category} · {offer.level}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1 font-mono font-semibold text-slate-800 dark:text-slate-200 tabular-nums">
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

                    <button
                      type="button"
                      onClick={() => setDetailOffer(offer)}
                      className="text-left block"
                    >
                      <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white hover:text-[#4F46E5] dark:hover:text-indigo-400 transition-colors">
                        {offer.title}
                      </h2>
                    </button>

                    <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 line-clamp-2">
                      {offer.description}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between lg:justify-end gap-4 pt-3 lg:pt-0 border-t lg:border-t-0 border-slate-100 dark:border-slate-800 shrink-0">
                  <div className="flex flex-wrap items-center gap-4 text-xs">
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

                    <span className="text-slate-600 dark:text-slate-400 tabular-nums">
                      {offer.durationMinutes} min
                    </span>

                    <span className="font-mono font-semibold text-[#4F46E5] dark:text-indigo-400 tabular-nums">
                      {offer.creditCost}{' '}
                      {offer.creditCost === 1 ? 'credit' : 'credits'}
                    </span>

                    <span
                      className={`font-medium tabular-nums ${
                        isFullyBooked
                          ? 'text-red-600 dark:text-red-400'
                          : 'text-[#10B981] dark:text-emerald-400'
                      }`}
                    >
                      {openSlots.length} open
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      data-testid={`wishlist-btn-${offer.id}`}
                      onClick={() => toggleFavoriteOffer(offer.id)}
                      aria-pressed={isSaved}
                      aria-label={
                        isSaved
                          ? `Remove ${offer.title} from wishlist`
                          : `Save ${offer.title} to wishlist`
                      }
                      className={`rounded-xl p-2 border transition-colors ${
                        isSaved
                          ? 'border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-500/15 text-rose-600 dark:text-rose-400'
                          : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400'
                      }`}
                    >
                      <Heart
                        className={`h-4 w-4 ${isSaved ? 'fill-current' : ''}`}
                        aria-hidden="true"
                      />
                    </button>

                    <button
                      type="button"
                      onClick={() => setDetailOffer(offer)}
                      className="rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
                    >
                      Details
                    </button>

                    <button
                      type="button"
                      disabled={isOwner || isFullyBooked}
                      onClick={() => openBookingFlow(offer)}
                      className={`rounded-xl px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                        isOwner || isFullyBooked
                          ? 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 cursor-not-allowed'
                          : 'bg-[#6366F1] text-white shadow-xs hover:bg-[#4F46E5]'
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
              </article>
            );
          })}
        </div>
      )}

      {detailOffer && (
        <SkillDetailModal
          offer={detailOffer}
          onClose={() => setDetailOffer(null)}
          onStartBooking={openBookingFlow}
        />
      )}

      {bookingContext && (
        <BookingModal
          offer={bookingContext.offer}
          initialSlotId={bookingContext.initialSlotId}
          onClose={() => setBookingContext(null)}
        />
      )}
    </div>
  );
}
