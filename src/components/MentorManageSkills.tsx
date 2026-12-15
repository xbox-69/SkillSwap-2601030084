import { useCallback, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  CalendarPlus,
  Edit3,
  Eye,
  EyeOff,
  Lock,
  Plus,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { Member, SkillOffer } from '../types/skillswap';
import {
  formatDateTime,
  getSlotEndTime,
  MentorOfferPerformanceItem,
} from '../utils/skillSwapEngine';
import { useSkillSwap } from '../context/SkillSwapContext';
import { useAccessibleModal } from '../utils/useAccessibleModal';
import { CategoryIcon } from './CategoryIcon';

type OfferStatusFilter = 'all' | 'active' | 'paused';

interface MentorManageSkillsProps {
  offerPerformance: MentorOfferPerformanceItem[];
  memberById: Map<string, Member>;
  nowMs: number;
  onCreateNew: () => void;
  onEditOffer: (offer: SkillOffer) => void;
}

function toLocalDateTimeInputValue(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  const y = date.getFullYear();
  const m = pad(date.getMonth() + 1);
  const d = pad(date.getDate());
  const h = pad(date.getHours());
  const min = pad(date.getMinutes());
  return `${y}-${m}-${d}T${h}:${min}`;
}

export function MentorManageSkills({
  offerPerformance,
  memberById,
  nowMs,
  onCreateNew,
  onEditOffer,
}: MentorManageSkillsProps) {
  const { state, toggleOfferActive, addOfferSlots, removeOfferSlot } =
    useSkillSwap();

  const [statusFilter, setStatusFilter] = useState<OfferStatusFilter>('all');
  const [slotDrafts, setSlotDrafts] = useState<Record<string, string>>({});
  const [slotErrors, setSlotErrors] = useState<Record<string, string | null>>({});
  const [ratingsModalOfferId, setRatingsModalOfferId] = useState<string | null>(
    null,
  );
  const ratingsDialogRef = useRef<HTMLDivElement>(null);
  const closeRatingsModal = useCallback(() => setRatingsModalOfferId(null), []);
  useAccessibleModal(
    Boolean(ratingsModalOfferId),
    closeRatingsModal,
    ratingsDialogRef,
  );

  const counts = useMemo(() => {
    const active = offerPerformance.filter((p) => p.isActive).length;
    return {
      all: offerPerformance.length,
      active,
      paused: offerPerformance.length - active,
    };
  }, [offerPerformance]);

  const filteredOffers = useMemo(() => {
    if (statusFilter === 'active') {
      return offerPerformance.filter((p) => p.isActive);
    }
    if (statusFilter === 'paused') {
      return offerPerformance.filter((p) => !p.isActive);
    }
    return offerPerformance;
  }, [offerPerformance, statusFilter]);

  const bookingById = useMemo(() => {
    const map = new Map<string, (typeof state.bookings)[number]>();
    for (const b of state.bookings) map.set(b.id, b);
    return map;
  }, [state.bookings]);

  const selectedRatingsItem = useMemo(
    () =>
      offerPerformance.find((p) => p.offer.id === ratingsModalOfferId) ?? null,
    [offerPerformance, ratingsModalOfferId],
  );

  const handleAddSlot = (offerId: string, customValue?: string) => {
    const raw = (customValue ?? slotDrafts[offerId] ?? '').trim();
    if (!raw) {
      setSlotErrors((prev) => ({
        ...prev,
        [offerId]: 'Select a future date and time before adding.',
      }));
      return;
    }
    const res = addOfferSlots(offerId, [raw]);
    if (!res.ok) {
      setSlotErrors((prev) => ({
        ...prev,
        [offerId]: res.error ?? 'Could not add availability slot.',
      }));
      return;
    }
    setSlotDrafts((prev) => ({ ...prev, [offerId]: '' }));
    setSlotErrors((prev) => ({ ...prev, [offerId]: null }));
  };

  const handleQuickFutureSlot = (offerId: string, hoursAhead: number) => {
    const dt = new Date(Date.now() + hoursAhead * 3600_000);
    dt.setSeconds(0, 0);
    setSlotDrafts((prev) => ({
      ...prev,
      [offerId]: toLocalDateTimeInputValue(dt),
    }));
    setSlotErrors((prev) => ({ ...prev, [offerId]: null }));
  };

  return (
    <section
      id="manage-skills"
      data-testid="mentor-manage-skills"
      aria-label="Manage my skills"
      className="space-y-4"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            Manage My Skills
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Edit offer details, manage availability slots, pause or reactivate listings, and review learner ratings.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="Filter my skill offers by status"
            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-1"
          >
            {(
              [
                { id: 'all', label: 'All', count: counts.all },
                { id: 'active', label: 'Active', count: counts.active },
                { id: 'paused', label: 'Paused', count: counts.paused },
              ] as const
            ).map((tab) => {
              const active = statusFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStatusFilter(tab.id)}
                  aria-pressed={active}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-[#4F46E5] text-white'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`font-mono text-[11px] tabular-nums ${
                      active ? 'text-indigo-100' : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {offerPerformance.length === 0 ? (
        <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-12 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 dark:bg-[#6366F1]/15 text-[#4F46E5] dark:text-indigo-400">
            <BookOpen className="h-5 w-5" aria-hidden="true" />
          </div>
          <p className="mt-4 text-sm font-semibold text-slate-900 dark:text-white">
            You haven&apos;t published any skill offers yet
          </p>
          <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            Create your first mentoring offer to share your expertise and start earning time credits.
          </p>
          <button
            type="button"
            onClick={onCreateNew}
            className="mt-5 inline-flex items-center gap-1.5 rounded-xl bg-[#4F46E5] px-4 py-2 text-xs font-semibold text-white hover:bg-[#4338CA] transition-colors"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Create Skill Offer</span>
          </button>
        </div>
      ) : filteredOffers.length === 0 ? (
        <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center">
          <p className="text-sm font-semibold text-slate-900 dark:text-white">
            No {statusFilter} skill offers found
          </p>
          <button
            type="button"
            onClick={() => setStatusFilter('all')}
            className="mt-3 rounded-xl border border-slate-200 dark:border-slate-700 px-3.5 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            Show All Offers
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredOffers.map((item) => {
            const { offer, isActive } = item;
            const offerSlots = state.slots
              .filter((s) => s.offerId === offer.id)
              .slice()
              .sort(
                (a, b) =>
                  new Date(a.startTime).getTime() -
                  new Date(b.startTime).getTime(),
              );
            const draftVal = slotDrafts[offer.id] ?? '';
            const draftErr = slotErrors[offer.id] ?? null;

            return (
              <article
                key={offer.id}
                data-testid={`manage-offer-${offer.id}`}
                className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-5"
              >
                {/* Top Offer Summary + Action Bar */}
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                  <div className="flex items-start gap-3.5 min-w-0">
                    <CategoryIcon category={offer.category} size="md" />
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                        <span>{offer.category}</span>
                        <span aria-hidden="true">·</span>
                        <span>{offer.level}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">
                          {offer.durationMinutes} min
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono font-semibold text-[#4F46E5] dark:text-indigo-400 tabular-nums">
                          {offer.creditCost}{' '}
                          {offer.creditCost === 1 ? 'credit' : 'credits'}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span
                          className={`font-semibold ${
                            isActive
                              ? 'text-[#047857] dark:text-emerald-400'
                              : 'text-amber-700 dark:text-amber-400'
                          }`}
                        >
                          {isActive ? 'Active in Marketplace' : 'Paused'}
                        </span>
                      </div>

                      <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                        {offer.title}
                      </h3>
                      <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed max-w-3xl">
                        {offer.description}
                      </p>
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      data-testid={`view-ratings-btn-${offer.id}`}
                      onClick={() => setRatingsModalOfferId(offer.id)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-[#6366F1]/50 transition-colors whitespace-nowrap"
                    >
                      <Star
                        className={`h-3.5 w-3.5 ${
                          offer.ratingCount > 0
                            ? 'fill-amber-400 text-amber-400'
                            : 'text-slate-400'
                        }`}
                        aria-hidden="true"
                      />
                      <span className="font-mono tabular-nums">
                        {offer.ratingCount > 0
                          ? `${offer.averageRating.toFixed(1)} (${offer.ratingCount})`
                          : 'Ratings (0)'}
                      </span>
                    </button>

                    <button
                      type="button"
                      data-testid={`edit-offer-btn-${offer.id}`}
                      onClick={() => onEditOffer(offer)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-[#6366F1]/50 hover:text-[#4F46E5] dark:hover:text-indigo-400 transition-colors whitespace-nowrap"
                    >
                      <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Edit Offer</span>
                    </button>

                    <button
                      type="button"
                      data-testid={`toggle-offer-btn-${offer.id}`}
                      onClick={() => toggleOfferActive(offer.id)}
                      className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                        isActive
                          ? 'border-amber-200 dark:border-amber-500/30 bg-amber-50/70 dark:bg-amber-500/10 text-amber-800 dark:text-amber-300 hover:bg-amber-100/80 dark:hover:bg-amber-500/20'
                          : 'border-emerald-200 dark:border-emerald-500/30 bg-emerald-50/70 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100/80 dark:hover:bg-emerald-500/20'
                      }`}
                    >
                      {isActive ? (
                        <>
                          <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Deactivate</span>
                        </>
                      ) : (
                        <>
                          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Activate</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {/* Offer KPI Strip */}
                <div className="pt-4 border-t border-slate-100 dark:border-slate-800 grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
                  <div>
                    <span className="text-slate-500 dark:text-slate-400 block">
                      Credits Earned
                    </span>
                    <span className="mt-0.5 font-mono text-sm font-bold text-[#047857] dark:text-emerald-400 tabular-nums">
                      +{item.creditsEarned} credits
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 dark:text-slate-400 block">
                      Sessions Taught
                    </span>
                    <span className="mt-0.5 font-mono text-sm font-bold text-slate-900 dark:text-white tabular-nums">
                      {item.completedCount} completed · {item.upcomingCount} upcoming
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 dark:text-slate-400 block">
                      Teaching Hours
                    </span>
                    <span className="mt-0.5 font-mono text-sm font-bold text-slate-900 dark:text-white tabular-nums">
                      {item.teachingHours} hrs
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 dark:text-slate-400 block">
                      Availability
                    </span>
                    <span className="mt-0.5 font-mono text-sm font-bold text-slate-900 dark:text-white tabular-nums">
                      {item.openSlotsCount} open / {item.totalSlotsCount} slots
                    </span>
                  </div>
                </div>

                {/* Slot Availability Manager */}
                <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                    <div>
                      <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                        Availability Slots
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        Add future times or remove unbooked slots. Booked sessions remain locked.
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
                      <button
                        type="button"
                        onClick={() => handleQuickFutureSlot(offer.id, 24)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-800 px-2.5 py-1.5 text-[11px] font-medium text-slate-700 dark:text-slate-200 hover:border-[#6366F1]/50 transition-colors whitespace-nowrap"
                      >
                        <CalendarPlus className="h-3 w-3 text-[#6366F1]" aria-hidden="true" />
                        <span>+24h</span>
                      </button>
                      <input
                        type="datetime-local"
                        aria-label={`New availability slot for ${offer.title}`}
                        value={draftVal}
                        onChange={(e) => {
                          setSlotDrafts((prev) => ({
                            ...prev,
                            [offer.id]: e.target.value,
                          }));
                          setSlotErrors((prev) => ({ ...prev, [offer.id]: null }));
                        }}
                        className="min-w-0 flex-1 sm:flex-none max-w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950/60 dark:[color-scheme:dark] px-2.5 sm:px-3 py-1.5 text-xs text-slate-900 dark:text-slate-100 focus:border-[#6366F1] focus:outline-none"
                      />
                      <button
                        type="button"
                        data-testid={`add-slot-btn-${offer.id}`}
                        onClick={() => handleAddSlot(offer.id)}
                        className="inline-flex items-center gap-1 rounded-xl bg-[#4F46E5] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#4338CA] transition-colors whitespace-nowrap"
                      >
                        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Add Slot</span>
                      </button>
                    </div>
                  </div>

                  {draftErr && (
                    <div
                      role="alert"
                      className="flex items-center gap-2 text-xs text-red-600 dark:text-red-400"
                    >
                      <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>{draftErr}</span>
                    </div>
                  )}

                  {offerSlots.length === 0 ? (
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      No availability slots scheduled yet. Add a future slot above so learners can book.
                    </p>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2.5">
                      {offerSlots.map((slot) => {
                        const startMs = new Date(slot.startTime).getTime();
                        const isPast = Number.isNaN(startMs) || startMs <= nowMs;
                        const linkedBooking = slot.bookedByBookingId
                          ? bookingById.get(slot.bookedByBookingId)
                          : state.bookings.find(
                              (b) =>
                                b.slotId === slot.id &&
                                (b.status === 'Booked' || b.status === 'Completed'),
                            );
                        const isProtected =
                          slot.isBooked || Boolean(linkedBooking);
                        const endTime = new Date(
                          linkedBooking?.endTime ??
                            getSlotEndTime(slot.startTime, offer.durationMinutes),
                        ).toLocaleTimeString(undefined, {
                          hour: 'numeric',
                          minute: '2-digit',
                        });

                        return (
                          <div
                            key={slot.id}
                            data-testid={`manage-slot-${slot.id}`}
                            className="flex items-center justify-between gap-2 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-950/50 px-3 py-2 text-xs"
                          >
                            <div className="min-w-0">
                              <p className="font-mono font-semibold text-slate-800 dark:text-slate-200 truncate tabular-nums">
                                {formatDateTime(slot.startTime)} – {endTime}
                              </p>
                              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                                {isProtected
                                  ? `Booked · ${linkedBooking?.learnerName ?? 'Learner'}`
                                  : isPast
                                    ? 'Past · Unbooked'
                                    : 'Open · Future'}
                              </p>
                            </div>

                            {isProtected ? (
                              <span
                                title="Booked slots are protected and cannot be removed"
                                className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-slate-500 dark:text-slate-400 shrink-0"
                              >
                                <Lock className="h-3 w-3" aria-hidden="true" />
                                <span>Locked</span>
                              </span>
                            ) : (
                              <button
                                type="button"
                                data-testid={`remove-slot-btn-${slot.id}`}
                                onClick={() => removeOfferSlot(offer.id, slot.id)}
                                aria-label={`Remove slot at ${formatDateTime(slot.startTime)}`}
                                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 text-[11px] font-medium text-slate-600 dark:text-slate-300 hover:border-red-200 hover:bg-red-50 hover:text-red-700 dark:hover:bg-red-500/15 dark:hover:text-red-400 transition-colors shrink-0"
                              >
                                <Trash2 className="h-3 w-3" aria-hidden="true" />
                                <span>Remove</span>
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Offer Ratings Modal */}
      {selectedRatingsItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="offer-ratings-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) closeRatingsModal();
          }}
        >
          <div
            ref={ratingsDialogRef}
            tabIndex={-1}
            className="animate-modal-enter w-full max-w-lg max-h-[85vh] overflow-y-auto rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl focus:outline-none"
          >
            <div className="sticky top-0 z-10 flex items-center justify-between gap-4 border-b border-slate-200/80 dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-950/90 px-6 py-4">
              <div>
                <h3
                  id="offer-ratings-title"
                  className="text-base font-bold text-slate-900 dark:text-white"
                >
                  Ratings for {selectedRatingsItem.offer.title}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                  {selectedRatingsItem.ratingCount > 0
                    ? `${selectedRatingsItem.averageRating.toFixed(1)} / 5 average · ${selectedRatingsItem.ratingCount} total ratings`
                    : 'No ratings recorded yet'}
                </p>
              </div>
              <button
                type="button"
                onClick={closeRatingsModal}
                aria-label="Close ratings dialog"
                className="rounded-lg p-1.5 text-slate-500 dark:text-slate-400 hover:bg-slate-200/70 dark:hover:bg-slate-800 hover:text-slate-700 dark:hover:text-slate-200"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              {selectedRatingsItem.offer.seededRatingCount > 0 && (
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Includes {selectedRatingsItem.offer.seededRatingCount} prior verified peer{' '}
                  {selectedRatingsItem.offer.seededRatingCount === 1
                    ? 'rating'
                    : 'ratings'}{' '}
                  plus {selectedRatingsItem.reviews.length} recent session{' '}
                  {selectedRatingsItem.reviews.length === 1 ? 'review' : 'reviews'}.
                </p>
              )}

              {selectedRatingsItem.reviews.length === 0 ? (
                <div className="py-8 text-center border border-slate-200/80 dark:border-slate-800 rounded-xl bg-[#F8FAFC] dark:bg-slate-950/50 px-4">
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">
                    {selectedRatingsItem.ratingCount > 0
                      ? `Overall score: ${selectedRatingsItem.averageRating.toFixed(1)} out of 5`
                      : 'No learner reviews submitted yet'}
                  </p>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    When learners submit star ratings and comments on completed sessions, their feedback appears here.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200/80 dark:border-slate-800 rounded-xl overflow-hidden">
                  {selectedRatingsItem.reviews.map((review) => {
                    const reviewer = memberById.get(review.learnerId);
                    return (
                      <div key={review.id} className="p-4 space-y-1.5 text-xs">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-slate-900 dark:text-white">
                            {reviewer?.name ?? 'Peer Learner'}
                          </span>
                          <span className="inline-flex items-center gap-1 font-mono font-semibold text-amber-600 dark:text-amber-400 tabular-nums">
                            <Star
                              className="h-3.5 w-3.5 fill-amber-400 text-amber-400"
                              aria-hidden="true"
                            />
                            {review.stars}/5 · {formatDateTime(review.createdAt)}
                          </span>
                        </div>
                        {review.comment && (
                          <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                            &ldquo;{review.comment}&rdquo;
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="flex justify-end pt-2">
                <button
                  type="button"
                  onClick={closeRatingsModal}
                  className="rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
