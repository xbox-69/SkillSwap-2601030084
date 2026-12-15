import { useEffect, useMemo, useRef } from 'react';
import {
  Calendar,
  Clock,
  Coins,
  Heart,
  Star,
  UserCheck,
  X,
} from 'lucide-react';
import { useSkillSwap } from '../context/SkillSwapContext';
import { SkillOffer } from '../types/skillswap';
import {
  formatDateTime,
  formatTimeRemaining,
  getOpenFutureSlotsForOffer,
  getSlotEndTime,
  isOfferActive,
} from '../utils/skillSwapEngine';
import { useAccessibleModal } from '../utils/useAccessibleModal';
import { CategoryIcon } from './CategoryIcon';

interface SkillDetailModalProps {
  offer: SkillOffer;
  onClose: () => void;
  onStartBooking: (offer: SkillOffer, slotId?: string) => void;
}

export function SkillDetailModal({
  offer,
  onClose,
  onStartBooking,
}: SkillDetailModalProps) {
  const {
    state,
    currentMember,
    favoriteOfferIds,
    toggleFavoriteOffer,
    recordViewedSkill,
  } = useSkillSwap();

  const currentOffer = useMemo(
    () => state.offers.find((o) => o.id === offer.id) ?? offer,
    [state.offers, offer],
  );

  const dialogRef = useRef<HTMLDivElement>(null);
  useAccessibleModal(true, onClose, dialogRef);

  useEffect(() => {
    recordViewedSkill(currentOffer.id);
  }, [currentOffer.id, recordViewedSkill]);

  const mentor = useMemo(
    () => state.members.find((m) => m.id === currentOffer.mentorId),
    [state.members, currentOffer.mentorId],
  );

  const openSlots = useMemo(
    () => getOpenFutureSlotsForOffer(currentOffer.id, state.slots),
    [currentOffer.id, state.slots],
  );

  const allOfferSlots = useMemo(
    () =>
      state.slots
        .filter((s) => s.offerId === currentOffer.id)
        .sort(
          (a, b) =>
            new Date(a.startTime).getTime() - new Date(b.startTime).getTime(),
        ),
    [currentOffer.id, state.slots],
  );

  const offerReviews = useMemo(
    () =>
      state.ratings
        .filter((r) => r.offerId === currentOffer.id)
        .sort(
          (a, b) =>
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
        ),
    [currentOffer.id, state.ratings],
  );

  const memberById = useMemo(() => {
    const map = new Map<string, (typeof state.members)[number]>();
    for (const m of state.members) map.set(m.id, m);
    return map;
  }, [state.members]);

  const isOwner = currentOffer.mentorId === currentMember.id;
  const isPaused = !isOfferActive(currentOffer);
  const isFullyBooked = openSlots.length === 0;
  const isSaved = favoriteOfferIds.includes(currentOffer.id);
  const nowMs = Date.now();

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="skill-detail-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="animate-modal-enter w-full max-w-2xl max-h-[92vh] overflow-y-auto rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl focus:outline-none"
      >
        {/* Sticky Header */}
        <div className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-slate-200/80 dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-950/90 px-6 py-5 backdrop-blur-sm">
          <div className="flex items-start gap-3.5 min-w-0">
            <CategoryIcon category={currentOffer.category} size="md" />
            <div className="min-w-0">
              <p className="text-xs font-medium text-[#4F46E5] dark:text-indigo-400">
                {currentOffer.category} · {currentOffer.level}
              </p>
              <h2
                id="skill-detail-title"
                className="mt-0.5 text-xl font-bold text-slate-900 dark:text-white"
              >
                {currentOffer.title}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => toggleFavoriteOffer(currentOffer.id)}
              aria-pressed={isSaved}
              aria-label={
                isSaved
                  ? `Remove ${currentOffer.title} from wishlist`
                  : `Save ${currentOffer.title} to wishlist`
              }
              className={`inline-flex h-9 w-9 items-center justify-center rounded-xl border transition-colors ${
                isSaved
                  ? 'border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-500/15 text-rose-600 dark:text-rose-400'
                  : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400'
              }`}
            >
              <Heart
                className={`h-4 w-4 ${isSaved ? 'fill-current' : ''}`}
                aria-hidden="true"
              />
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close skill details dialog"
              className="rounded-lg p-1.5 text-slate-500 dark:text-slate-400 hover:bg-slate-200/70 dark:hover:bg-slate-800 hover:text-slate-700 dark:hover:text-slate-200 transition-colors"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-6 space-y-6">
          {/* Quick Metadata Bar */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-950/50 p-4 text-xs">
            <div>
              <span className="text-slate-500 dark:text-slate-400 block">
                Credit Cost
              </span>
              <span className="mt-1 inline-flex items-center gap-1 font-mono text-sm font-bold text-[#4F46E5] dark:text-indigo-400 tabular-nums">
                <Coins className="h-3.5 w-3.5 text-[#8B5CF6]" aria-hidden="true" />
                {currentOffer.creditCost} {currentOffer.creditCost === 1 ? 'credit' : 'credits'}
              </span>
            </div>
            <div>
              <span className="text-slate-500 dark:text-slate-400 block">
                Duration
              </span>
              <span className="mt-1 inline-flex items-center gap-1 text-sm font-semibold text-slate-900 dark:text-white tabular-nums">
                <Clock className="h-3.5 w-3.5 text-[#6366F1]" aria-hidden="true" />
                {currentOffer.durationMinutes} min
              </span>
            </div>
            <div>
              <span className="text-slate-500 dark:text-slate-400 block">
                Rating
              </span>
              <span className="mt-1 inline-flex items-center gap-1 font-mono text-sm font-semibold text-slate-900 dark:text-white tabular-nums">
                <Star
                  className={`h-3.5 w-3.5 ${
                    currentOffer.ratingCount > 0
                      ? 'fill-amber-400 text-amber-400'
                      : 'text-slate-300 dark:text-slate-600'
                  }`}
                  aria-hidden="true"
                />
                {currentOffer.ratingCount > 0
                  ? `${currentOffer.averageRating.toFixed(1)} (${currentOffer.ratingCount})`
                  : 'New'}
              </span>
            </div>
            <div>
              <span className="text-slate-500 dark:text-slate-400 block">
                Availability
              </span>
              <span
                className={`mt-1 inline-flex items-center gap-1 text-sm font-semibold tabular-nums ${
                  isFullyBooked
                    ? 'text-red-600 dark:text-red-400'
                    : 'text-[#047857] dark:text-emerald-400'
                }`}
              >
                <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                {openSlots.length} open
              </span>
            </div>
          </div>

          {/* Description */}
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              What you&apos;ll learn
            </h3>
            <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {currentOffer.description}
            </p>
          </div>

          {/* Mentor Profile */}
          <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-950/40 p-4">
            <div className="flex items-start gap-3">
              <span
                className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                  mentor?.avatarColor ?? 'bg-[#4F46E5] text-white'
                }`}
                aria-hidden="true"
              >
                {mentor?.initials ?? currentOffer.mentorName.slice(0, 2).toUpperCase()}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    {currentOffer.mentorName}
                  </h3>
                  <span className="inline-flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
                    <UserCheck className="h-3.5 w-3.5 text-[#047857] dark:text-emerald-400" aria-hidden="true" />
                    {mentor?.roleTitle ?? 'Peer Mentor'}
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  {mentor?.bio ?? 'Experienced peer mentor sharing practical workflows.'}
                </p>
              </div>
            </div>
          </div>

          {/* Available Time Slots */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Time Slots ({openSlots.length} open)
              </h3>
              <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                {Intl.DateTimeFormat().resolvedOptions().timeZone}
              </span>
            </div>

            {allOfferSlots.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                No time slots scheduled yet.
              </p>
            ) : (
              <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                {allOfferSlots.map((slot) => {
                  const isPast = new Date(slot.startTime).getTime() <= nowMs;
                  const isAvailable = !slot.isBooked && !isPast;
                  const endTimeStr = new Date(
                    getSlotEndTime(slot.startTime, currentOffer.durationMinutes),
                  ).toLocaleTimeString(undefined, {
                    hour: 'numeric',
                    minute: '2-digit',
                  });

                  return (
                    <div
                      key={slot.id}
                      className={`flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-xs ${
                        isAvailable
                          ? 'border-slate-200 dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-950/40'
                          : 'border-slate-100 dark:border-slate-800/60 bg-slate-50/70 dark:bg-slate-950/20 opacity-70'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="font-medium text-slate-900 dark:text-slate-100 tabular-nums">
                          {formatDateTime(slot.startTime)} – {endTimeStr}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          {slot.isBooked
                            ? 'Booked by a learner'
                            : isPast
                              ? 'Past / Unavailable'
                              : formatTimeRemaining(slot.startTime, nowMs)}
                        </p>
                      </div>

                      {isAvailable ? (
                        <button
                          type="button"
                          disabled={isOwner || isPaused}
                          onClick={() => onStartBooking(currentOffer, slot.id)}
                          className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                            isOwner || isPaused
                              ? 'bg-slate-200 dark:bg-slate-800 text-slate-500 dark:text-slate-400 cursor-not-allowed'
                              : 'bg-[#4F46E5] text-white hover:bg-[#4338CA]'
                          }`}
                        >
                          {isOwner
                            ? 'Your Offer'
                            : isPaused
                              ? 'Paused'
                              : 'Select Slot'}
                        </button>
                      ) : (
                        <span className="font-mono text-[11px] font-semibold text-slate-500 dark:text-slate-400 whitespace-nowrap">
                          {slot.isBooked ? 'Booked' : 'Unavailable'}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Learner Ratings */}
          <div className="space-y-2.5">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Ratings &amp; Reviews ({currentOffer.ratingCount})
            </h3>
            {offerReviews.length > 0 ? (
              <div className="space-y-2">
                {offerReviews.map((review) => {
                  const reviewer = memberById.get(review.learnerId);
                  return (
                    <div
                      key={review.id}
                      className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-950/50 p-3 text-xs space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-slate-800 dark:text-slate-200">
                          {reviewer?.name ?? 'Peer Learner'}
                        </span>
                        <span className="inline-flex items-center gap-1 font-mono font-semibold text-amber-600 dark:text-amber-400">
                          <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" aria-hidden="true" />
                          {review.stars}/5
                        </span>
                      </div>
                      {review.comment && (
                        <p className="text-slate-600 dark:text-slate-300 italic">
                          &ldquo;{review.comment}&rdquo;
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {currentOffer.ratingCount > 0
                  ? `Rated ${currentOffer.averageRating.toFixed(1)} out of 5 across ${currentOffer.ratingCount} completed peer sessions.`
                  : 'No learner ratings submitted yet. Complete a session to be the first to rate!'}
              </p>
            )}
          </div>

          {/* Footer CTA */}
          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-2.5 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
            >
              Close
            </button>
            <button
              type="button"
              disabled={isOwner || isPaused || isFullyBooked}
              onClick={() => onStartBooking(currentOffer)}
              className={`rounded-xl px-5 py-2.5 text-sm font-semibold transition-colors whitespace-nowrap ${
                isOwner || isPaused || isFullyBooked
                  ? 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 cursor-not-allowed'
                  : 'bg-[#4F46E5] text-white hover:bg-[#4338CA]'
              }`}
            >
              {isOwner
                ? 'Your Offer'
                : isPaused
                  ? 'Paused'
                  : isFullyBooked
                    ? 'Fully Booked'
                    : 'Book Session'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
