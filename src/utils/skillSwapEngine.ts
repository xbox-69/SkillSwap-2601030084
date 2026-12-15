import {
  createInitialDemoState,
  SCHEMA_VERSION,
  STARTING_CREDITS,
} from '../data/demoData';
import {
  AppState,
  Booking,
  CreateOfferInput,
  OperationResult,
  Rating,
  SkillCategory,
  SkillLevel,
  SkillOffer,
  TimeSlot,
  Transaction,
  UpdateOfferInput,
} from '../types/skillswap';

const VALID_CATEGORIES: ReadonlyArray<SkillCategory> = [
  'Programming',
  'Design',
  'Music & Arts',
  'Data & Business',
  'Communication',
  'Languages',
];

const VALID_LEVELS: ReadonlyArray<SkillLevel> = [
  'Beginner',
  'Intermediate',
  'Advanced',
];

export const STORAGE_KEY = 'skillswap_platform_state_v1';
export const TWO_HOURS_MS = 2 * 60 * 60 * 1000;
export const MAX_ACTIVE_BOOKINGS = 3;

export function generateId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function calculateMemberBalance(
  memberId: string,
  transactions: Transaction[],
): number {
  const sum = transactions
    .filter((tx) => tx.memberId === memberId)
    .reduce((acc, tx) => acc + tx.amount, 0);
  return STARTING_CREDITS + sum;
}

export interface WalletSummary {
  currentBalance: number;
  startingCredits: number;
  totalSpent: number;
  totalEarned: number;
  totalRefunded: number;
}

export function getWalletSummary(
  memberId: string,
  transactions: Transaction[],
): WalletSummary {
  const memberTx = transactions.filter((tx) => tx.memberId === memberId);
  let totalSpent = 0;
  let totalEarned = 0;
  let totalRefunded = 0;

  for (const tx of memberTx) {
    if (tx.type === 'Booking') {
      totalSpent += Math.abs(tx.amount);
    } else if (tx.type === 'Earning') {
      totalEarned += tx.amount;
    } else if (tx.type === 'Refund') {
      totalRefunded += tx.amount;
    }
  }

  return {
    currentBalance: calculateMemberBalance(memberId, transactions),
    startingCredits: STARTING_CREDITS,
    totalSpent,
    totalEarned,
    totalRefunded,
  };
}

export function getSlotEndTime(startIso: string, durationMinutes: 30 | 60): string {
  return new Date(new Date(startIso).getTime() + durationMinutes * 60_000).toISOString();
}

export function rangesOverlap(
  startA: number,
  endA: number,
  startB: number,
  endB: number,
): boolean {
  return startA < endB && endA > startB;
}

export function isOfferActive(offer: Pick<SkillOffer, 'isActive'>): boolean {
  return offer.isActive !== false;
}

export function getOpenFutureSlotsForOffer(
  offerId: string,
  slots: TimeSlot[],
  nowMs: number = Date.now(),
): TimeSlot[] {
  return slots
    .filter(
      (slot) =>
        slot.offerId === offerId &&
        !slot.isBooked &&
        new Date(slot.startTime).getTime() > nowMs,
    )
    .sort(
      (a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime(),
    );
}

export function getActiveLearnerBookingCount(
  learnerId: string,
  bookings: Booking[],
): number {
  return bookings.filter(
    (b) => b.learnerId === learnerId && b.status === 'Booked',
  ).length;
}

export function calculateCancellationRefund(
  booking: Pick<Booking, 'creditCost' | 'startTime'>,
  nowMs: number = Date.now(),
): {
  refundAmount: number;
  policy: 'full' | 'half';
  msRemaining: number;
} {
  const startMs = new Date(booking.startTime).getTime();
  const msRemaining = startMs - nowMs;
  if (msRemaining >= TWO_HOURS_MS) {
    return {
      refundAmount: booking.creditCost,
      policy: 'full',
      msRemaining,
    };
  }
  return {
    refundAmount: Math.floor(booking.creditCost * 0.5),
    policy: 'half',
    msRemaining,
  };
}

export function bookSession(
  state: AppState,
  learnerId: string,
  offerId: string,
  slotId: string,
  nowMs: number = Date.now(),
): OperationResult {
  const learner = state.members.find((m) => m.id === learnerId);
  if (!learner) {
    return { ok: false, error: 'Selected learner account was not found.' };
  }

  const offer = state.offers.find((o) => o.id === offerId);
  if (!offer) {
    return { ok: false, error: 'Selected skill offer could not be found.' };
  }

  if (!isOfferActive(offer)) {
    return {
      ok: false,
      error: 'This skill offer is currently paused by the mentor and cannot accept new bookings.',
    };
  }

  // Rule 1: Learner cannot book their own offer
  if (offer.mentorId === learnerId) {
    return { ok: false, error: 'You cannot book your own skill offer.' };
  }

  const slot = state.slots.find((s) => s.id === slotId && s.offerId === offerId);
  if (!slot) {
    return { ok: false, error: 'Selected time slot was not found for this offer.' };
  }

  const newStart = new Date(slot.startTime).getTime();
  if (Number.isNaN(newStart)) {
    return { ok: false, error: 'Selected time slot has an invalid timestamp.' };
  }

  // Rule 3: Slot must be in the future
  if (newStart <= nowMs) {
    return {
      ok: false,
      error: 'This time slot is in the past and can no longer be booked.',
    };
  }

  // Rule 4, 5 & 8: Slot must not already be booked
  const activeSlotBooking = state.bookings.find(
    (b) => b.slotId === slotId && b.status === 'Booked',
  );
  if (slot.isBooked || activeSlotBooking) {
    return { ok: false, error: 'This time slot has already been booked.' };
  }

  // Rule 6: Max 3 active booked sessions per learner
  const activeCount = getActiveLearnerBookingCount(learnerId, state.bookings);
  if (activeCount >= MAX_ACTIVE_BOOKINGS) {
    return {
      ok: false,
      error: `Booking limit reached: you can have at most ${MAX_ACTIVE_BOOKINGS} active booked sessions at once.`,
    };
  }

  // Rule 2: Sufficient credits & never negative
  const currentBalance = calculateMemberBalance(learnerId, state.transactions);
  if (currentBalance < offer.creditCost || currentBalance - offer.creditCost < 0) {
    return {
      ok: false,
      error: `Insufficient credits. This session requires ${offer.creditCost} credits, but your balance is ${currentBalance}.`,
    };
  }

  // Rule 7 & 9: Time overlap check across active Booked sessions for learner AND mentor
  const newEnd = newStart + offer.durationMinutes * 60_000;

  for (const existing of state.bookings) {
    if (existing.status !== 'Booked') continue;
    const existingStart = new Date(existing.startTime).getTime();
    const existingEnd = new Date(existing.endTime).getTime();

    if (!rangesOverlap(newStart, newEnd, existingStart, existingEnd)) {
      continue;
    }

    if (existing.learnerId === learnerId || existing.mentorId === learnerId) {
      return {
        ok: false,
        error: `Schedule conflict: this overlaps with your existing session "${existing.skillTitle}".`,
      };
    }

    if (
      existing.mentorId === offer.mentorId ||
      existing.learnerId === offer.mentorId
    ) {
      return {
        ok: false,
        error: `Mentor conflict: ${offer.mentorName} already has a booked session overlapping this time slot.`,
      };
    }
  }

  const bookingId = generateId('bk');
  const createdAt = new Date(nowMs).toISOString();

  const newBooking: Booking = {
    id: bookingId,
    offerId: offer.id,
    slotId: slot.id,
    skillTitle: offer.title,
    category: offer.category,
    mentorId: offer.mentorId,
    mentorName: offer.mentorName,
    learnerId: learner.id,
    learnerName: learner.name,
    startTime: slot.startTime,
    endTime: new Date(newEnd).toISOString(),
    durationMinutes: offer.durationMinutes,
    creditCost: offer.creditCost,
    status: 'Booked',
    createdAt,
  };

  const newTransaction: Transaction = {
    id: generateId('tx'),
    memberId: learner.id,
    type: 'Booking',
    amount: -offer.creditCost,
    relatedBookingId: bookingId,
    description: `Booked: ${offer.title} with ${offer.mentorName}`,
    createdAt,
  };

  const updatedSlots = state.slots.map((s) =>
    s.id === slot.id
      ? { ...s, isBooked: true, bookedByBookingId: bookingId }
      : s,
  );

  const nextState: AppState = {
    ...state,
    slots: updatedSlots,
    bookings: [newBooking, ...state.bookings],
    transactions: [newTransaction, ...state.transactions],
  };

  return {
    ok: true,
    state: nextState,
    bookingId,
    message: `Booked "${offer.title}" with ${offer.mentorName} for ${offer.creditCost} credits.`,
  };
}

export function cancelBooking(
  state: AppState,
  memberId: string,
  bookingId: string,
  nowMs: number = Date.now(),
): OperationResult {
  const booking = state.bookings.find((b) => b.id === bookingId);
  if (!booking) {
    return { ok: false, error: 'Booking record could not be found.' };
  }

  if (booking.learnerId !== memberId) {
    return { ok: false, error: 'Only the learner can cancel this booking.' };
  }

  if (booking.status !== 'Booked') {
    return {
      ok: false,
      error: `Cannot cancel a session that is already ${booking.status}.`,
    };
  }

  const existingRefund = state.transactions.find(
    (tx) => tx.relatedBookingId === bookingId && tx.type === 'Refund',
  );
  if (existingRefund) {
    return { ok: false, error: 'A refund has already been processed for this booking.' };
  }

  const { refundAmount, policy } = calculateCancellationRefund(booking, nowMs);
  const cancelledAt = new Date(nowMs).toISOString();

  const updatedBookings = state.bookings.map((b) =>
    b.id === bookingId
      ? {
          ...b,
          status: 'Cancelled' as const,
          cancelledAt,
          refundAmount,
        }
      : b,
  );

  const updatedSlots = state.slots.map((s) =>
    s.id === booking.slotId
      ? { ...s, isBooked: false, bookedByBookingId: undefined }
      : s,
  );

  const refundTx: Transaction = {
    id: generateId('tx'),
    memberId: booking.learnerId,
    type: 'Refund',
    amount: refundAmount,
    relatedBookingId: booking.id,
    description: `Refund (${policy === 'full' ? '100%' : '50% floor'}): ${booking.skillTitle}`,
    createdAt: cancelledAt,
  };

  const nextState: AppState = {
    ...state,
    bookings: updatedBookings,
    slots: updatedSlots,
    transactions: [refundTx, ...state.transactions],
  };

  return {
    ok: true,
    state: nextState,
    message: `Session cancelled. ${refundAmount} ${refundAmount === 1 ? 'credit' : 'credits'} refunded to your wallet.`,
  };
}

export function completeBooking(
  state: AppState,
  mentorId: string,
  bookingId: string,
  nowMs: number = Date.now(),
): OperationResult {
  const booking = state.bookings.find((b) => b.id === bookingId);
  if (!booking) {
    return { ok: false, error: 'Booking record could not be found.' };
  }

  // Rule 1: Current member must be the actual mentor
  if (booking.mentorId !== mentorId) {
    return {
      ok: false,
      error: 'Only the offer mentor can mark this session as completed.',
    };
  }

  // Rule 2 & 4: Must be Booked (not already Completed or Cancelled)
  if (booking.status === 'Completed') {
    return { ok: false, error: 'This session has already been marked as completed.' };
  }
  if (booking.status === 'Cancelled') {
    return { ok: false, error: 'Cancelled sessions cannot be marked as completed.' };
  }

  // Rule 3: Session start time must have been reached or passed
  const startMs = new Date(booking.startTime).getTime();
  if (nowMs < startMs) {
    return {
      ok: false,
      error: 'This session cannot be completed before its scheduled start time.',
    };
  }

  // Prevent duplicate earnings
  const existingEarning = state.transactions.find(
    (tx) => tx.relatedBookingId === bookingId && tx.type === 'Earning',
  );
  if (existingEarning) {
    return {
      ok: false,
      error: 'Mentor earnings have already been credited for this session.',
    };
  }

  const completedAt = new Date(nowMs).toISOString();

  const updatedBookings = state.bookings.map((b) =>
    b.id === bookingId
      ? {
          ...b,
          status: 'Completed' as const,
          completedAt,
        }
      : b,
  );

  let txId = generateId('tx');
  while (state.transactions.some((tx) => tx.id === txId)) {
    txId = generateId('tx');
  }

  const earningTx: Transaction = {
    id: txId,
    memberId: booking.mentorId,
    type: 'Earning',
    amount: booking.creditCost,
    relatedBookingId: booking.id,
    description: `Earned from teaching: ${booking.skillTitle} (${booking.learnerName})`,
    createdAt: completedAt,
  };

  const nextState: AppState = {
    ...state,
    bookings: updatedBookings,
    transactions: [earningTx, ...state.transactions],
  };

  return {
    ok: true,
    state: nextState,
    message: `Session completed. +${booking.creditCost} credits added to your wallet.`,
  };
}

export function submitRating(
  state: AppState,
  learnerId: string,
  bookingId: string,
  stars: number,
  comment: string = '',
  nowMs: number = Date.now(),
): OperationResult {
  if (!Number.isInteger(stars) || stars < 1 || stars > 5) {
    return { ok: false, error: 'Please select a star rating between 1 and 5.' };
  }

  const booking = state.bookings.find((b) => b.id === bookingId);
  if (!booking) {
    return { ok: false, error: 'Booking record could not be found.' };
  }

  if (booking.learnerId !== learnerId) {
    return { ok: false, error: 'Only the learner can rate this session.' };
  }

  if (booking.status !== 'Completed') {
    return { ok: false, error: 'Only completed sessions can be rated.' };
  }

  const existingRating = state.ratings.find((r) => r.bookingId === bookingId);
  if (existingRating) {
    return { ok: false, error: 'You have already submitted a rating for this session.' };
  }

  const newRating: Rating = {
    id: generateId('rat'),
    bookingId,
    offerId: booking.offerId,
    learnerId,
    stars,
    comment: comment.trim() || undefined,
    createdAt: new Date(nowMs).toISOString(),
  };

  const nextRatings = [newRating, ...state.ratings];

  const updatedOffers = state.offers.map((offer) => {
    if (offer.id !== booking.offerId) return offer;
    const offerRatings = nextRatings.filter((r) => r.offerId === offer.id);
    const liveSum = offerRatings.reduce((acc, r) => acc + r.stars, 0);
    const totalCount = offer.seededRatingCount + offerRatings.length;
    const totalSum = offer.seededRatingSum + liveSum;
    const averageRating =
      totalCount > 0 ? Number((totalSum / totalCount).toFixed(1)) : 0;

    return {
      ...offer,
      averageRating,
      ratingCount: totalCount,
    };
  });

  const nextState: AppState = {
    ...state,
    ratings: nextRatings,
    offers: updatedOffers,
  };

  return {
    ok: true,
    state: nextState,
    message: `Thank you! Rated "${booking.skillTitle}" ${stars} out of 5 stars.`,
  };
}

export function createSkillOffer(
  state: AppState,
  mentorId: string,
  input: CreateOfferInput,
  nowMs: number = Date.now(),
): OperationResult {
  const mentor = state.members.find((m) => m.id === mentorId);
  if (!mentor) {
    return { ok: false, error: 'Selected mentor account was not found.' };
  }

  const title = input.title.trim();
  const description = input.description.trim();
  const category = input.category;
  const level = input.level;
  const durationMinutes = input.durationMinutes;
  const creditCost = Number(input.creditCost);

  if (!title) {
    return {
      ok: false,
      error: 'Skill title is required and cannot be empty.',
    };
  }

  if (!description) {
    return {
      ok: false,
      error: 'Description is required and cannot be empty.',
    };
  }

  if (!VALID_CATEGORIES.includes(category)) {
    return { ok: false, error: 'Please select a valid skill category.' };
  }

  if (!VALID_LEVELS.includes(level)) {
    return { ok: false, error: 'Please select a valid difficulty level.' };
  }

  if (durationMinutes !== 30 && durationMinutes !== 60) {
    return { ok: false, error: 'Session duration must be 30 or 60 minutes.' };
  }

  if (!Number.isInteger(creditCost) || creditCost < 1 || creditCost > 5) {
    return {
      ok: false,
      error: 'Credit cost must be a whole number between 1 and 5.',
    };
  }

  if (!input.slotStartTimes || input.slotStartTimes.length === 0) {
    return { ok: false, error: 'Please add at least one valid future time slot.' };
  }

  const parsedTimes: { startMs: number; iso: string }[] = [];
  for (const rawTime of input.slotStartTimes) {
    const trimmed = rawTime.trim();
    if (!trimmed) {
      return { ok: false, error: 'Empty time slot entries are not allowed.' };
    }
    const startMs = new Date(trimmed).getTime();
    if (Number.isNaN(startMs)) {
      return { ok: false, error: `Invalid date/time value: "${rawTime}".` };
    }
    if (startMs <= nowMs) {
      return {
        ok: false,
        error: 'All time slots must be scheduled in the future.',
      };
    }
    parsedTimes.push({ startMs, iso: new Date(startMs).toISOString() });
  }

  // Reject duplicate or overlapping slots within the offer
  const sortedTimes = [...parsedTimes].sort((a, b) => a.startMs - b.startMs);
  for (let i = 0; i < sortedTimes.length; i++) {
    for (let j = i + 1; j < sortedTimes.length; j++) {
      const a = sortedTimes[i];
      const b = sortedTimes[j];
      if (a.startMs === b.startMs) {
        return {
          ok: false,
          error: 'Duplicate time slots are not allowed.',
        };
      }
      const aEnd = a.startMs + durationMinutes * 60_000;
      const bEnd = b.startMs + durationMinutes * 60_000;
      if (rangesOverlap(a.startMs, aEnd, b.startMs, bEnd)) {
        return {
          ok: false,
          error: 'Time slots within the same offer cannot overlap each other.',
        };
      }
    }
  }

  const offerId = generateId('off');
  const createdAt = new Date(nowMs).toISOString();

  const newOffer: SkillOffer = {
    id: offerId,
    title,
    description,
    mentorId: mentor.id,
    mentorName: mentor.name,
    category,
    level,
    durationMinutes,
    creditCost,
    averageRating: 0,
    ratingCount: 0,
    seededRatingSum: 0,
    seededRatingCount: 0,
    isActive: true,
    createdAt,
  };

  const newSlots: TimeSlot[] = sortedTimes.map((item) => ({
    id: generateId('slot'),
    offerId,
    startTime: item.iso,
    isBooked: false,
  }));

  const nextState: AppState = {
    ...state,
    offers: [newOffer, ...state.offers],
    slots: [...state.slots, ...newSlots],
  };

  return {
    ok: true,
    state: nextState,
    message: `Published "${title}" with ${newSlots.length} available ${newSlots.length === 1 ? 'slot' : 'slots'}.`,
  };
}

export function updateSkillOffer(
  state: AppState,
  mentorId: string,
  offerId: string,
  input: UpdateOfferInput,
  nowMs: number = Date.now(),
): OperationResult {
  const offer = state.offers.find((o) => o.id === offerId);
  if (!offer) {
    return { ok: false, error: 'Skill offer could not be found.' };
  }
  if (offer.mentorId !== mentorId) {
    return { ok: false, error: 'Only the mentor who owns this offer can edit it.' };
  }

  const title = input.title.trim();
  const description = input.description.trim();
  const category = input.category;
  const level = input.level;
  const durationMinutes = input.durationMinutes;
  const creditCost = Number(input.creditCost);

  if (!title) {
    return { ok: false, error: 'Skill title is required and cannot be empty.' };
  }
  if (!description) {
    return { ok: false, error: 'Description is required and cannot be empty.' };
  }
  if (!VALID_CATEGORIES.includes(category)) {
    return { ok: false, error: 'Please select a valid skill category.' };
  }
  if (!VALID_LEVELS.includes(level)) {
    return { ok: false, error: 'Please select a valid difficulty level.' };
  }
  if (durationMinutes !== 30 && durationMinutes !== 60) {
    return { ok: false, error: 'Session duration must be 30 or 60 minutes.' };
  }
  if (!Number.isInteger(creditCost) || creditCost < 1 || creditCost > 5) {
    return {
      ok: false,
      error: 'Credit cost must be a whole number between 1 and 5.',
    };
  }

  // If duration increases, ensure unbooked future slots do not overlap each other or active bookings
  if (durationMinutes > offer.durationMinutes) {
    const openFutureSlots = getOpenFutureSlotsForOffer(offerId, state.slots, nowMs);
    for (let i = 0; i < openFutureSlots.length; i++) {
      const startA = new Date(openFutureSlots[i].startTime).getTime();
      const endA = startA + durationMinutes * 60_000;
      for (let j = i + 1; j < openFutureSlots.length; j++) {
        const startB = new Date(openFutureSlots[j].startTime).getTime();
        const endB = startB + durationMinutes * 60_000;
        if (rangesOverlap(startA, endA, startB, endB)) {
          return {
            ok: false,
            error:
              'Changing duration to 60 minutes would cause existing open availability slots to overlap. Remove or adjust overlapping slots first.',
          };
        }
      }
      for (const bk of state.bookings) {
        if (bk.status !== 'Booked') continue;
        if (bk.mentorId !== mentorId && bk.learnerId !== mentorId) continue;
        const bkStart = new Date(bk.startTime).getTime();
        const bkEnd = new Date(bk.endTime).getTime();
        if (rangesOverlap(startA, endA, bkStart, bkEnd)) {
          return {
            ok: false,
            error: `Changing duration to 60 minutes would overlap booked session "${bk.skillTitle}".`,
          };
        }
      }
    }
  }

  // Update offer metadata only; existing bookings retain their original snapshots
  const updatedOffers = state.offers.map((o) =>
    o.id === offerId
      ? {
          ...o,
          title,
          description,
          category,
          level,
          durationMinutes,
          creditCost,
        }
      : o,
  );

  return {
    ok: true,
    state: {
      ...state,
      offers: updatedOffers,
    },
    message: `Updated "${title}". Existing bookings keep their original session details.`,
  };
}

export function toggleSkillOfferActive(
  state: AppState,
  mentorId: string,
  offerId: string,
  nextActive?: boolean,
): OperationResult {
  const offer = state.offers.find((o) => o.id === offerId);
  if (!offer) {
    return { ok: false, error: 'Skill offer could not be found.' };
  }
  if (offer.mentorId !== mentorId) {
    return {
      ok: false,
      error: 'Only the mentor who owns this offer can change its status.',
    };
  }

  const targetActive = nextActive ?? !isOfferActive(offer);
  const updatedOffers = state.offers.map((o) =>
    o.id === offerId ? { ...o, isActive: targetActive } : o,
  );

  return {
    ok: true,
    state: {
      ...state,
      offers: updatedOffers,
    },
    message: targetActive
      ? `"${offer.title}" is now active in the marketplace.`
      : `"${offer.title}" has been deactivated. Existing bookings remain protected.`,
  };
}

export function addSlotsToOffer(
  state: AppState,
  mentorId: string,
  offerId: string,
  slotStartTimes: string[],
  nowMs: number = Date.now(),
): OperationResult {
  const offer = state.offers.find((o) => o.id === offerId);
  if (!offer) {
    return { ok: false, error: 'Skill offer could not be found.' };
  }
  if (offer.mentorId !== mentorId) {
    return {
      ok: false,
      error: 'Only the mentor who owns this offer can add availability.',
    };
  }

  if (!slotStartTimes || slotStartTimes.length === 0) {
    return { ok: false, error: 'Please provide at least one future time slot.' };
  }

  const parsedTimes: { startMs: number; iso: string }[] = [];
  for (const rawTime of slotStartTimes) {
    const trimmed = rawTime.trim();
    if (!trimmed) {
      return { ok: false, error: 'Empty time slot entries are not allowed.' };
    }
    const startMs = new Date(trimmed).getTime();
    if (Number.isNaN(startMs)) {
      return { ok: false, error: `Invalid date/time value: "${rawTime}".` };
    }
    if (startMs <= nowMs) {
      return {
        ok: false,
        error: 'All new availability slots must be scheduled in the future.',
      };
    }
    parsedTimes.push({ startMs, iso: new Date(startMs).toISOString() });
  }

  const sortedNew = [...parsedTimes].sort((a, b) => a.startMs - b.startMs);
  for (let i = 0; i < sortedNew.length; i++) {
    for (let j = i + 1; j < sortedNew.length; j++) {
      const a = sortedNew[i];
      const b = sortedNew[j];
      if (a.startMs === b.startMs) {
        return { ok: false, error: 'Duplicate time slots are not allowed.' };
      }
      if (
        rangesOverlap(
          a.startMs,
          a.startMs + offer.durationMinutes * 60_000,
          b.startMs,
          b.startMs + offer.durationMinutes * 60_000,
        )
      ) {
        return {
          ok: false,
          error: 'New time slots cannot overlap each other.',
        };
      }
    }
  }

  const existingOfferSlots = state.slots.filter((s) => s.offerId === offerId);
  for (const candidate of sortedNew) {
    const candEnd = candidate.startMs + offer.durationMinutes * 60_000;
    for (const existing of existingOfferSlots) {
      const exStart = new Date(existing.startTime).getTime();
      const exEnd = exStart + offer.durationMinutes * 60_000;
      if (candidate.startMs === exStart) {
        return {
          ok: false,
          error: 'This time slot already exists for this offer.',
        };
      }
      if (rangesOverlap(candidate.startMs, candEnd, exStart, exEnd)) {
        return {
          ok: false,
          error: 'New availability overlaps an existing slot on this offer.',
        };
      }
    }
  }

  const createdSlots: TimeSlot[] = sortedNew.map((item) => ({
    id: generateId('slot'),
    offerId,
    startTime: item.iso,
    isBooked: false,
  }));

  return {
    ok: true,
    state: {
      ...state,
      slots: [...state.slots, ...createdSlots],
    },
    message: `Added ${createdSlots.length} availability ${createdSlots.length === 1 ? 'slot' : 'slots'} to "${offer.title}".`,
  };
}

export function removeUnbookedSlot(
  state: AppState,
  mentorId: string,
  offerId: string,
  slotId: string,
): OperationResult {
  const offer = state.offers.find((o) => o.id === offerId);
  if (!offer) {
    return { ok: false, error: 'Skill offer could not be found.' };
  }
  if (offer.mentorId !== mentorId) {
    return {
      ok: false,
      error: 'Only the mentor who owns this offer can remove slots.',
    };
  }

  const slot = state.slots.find((s) => s.id === slotId && s.offerId === offerId);
  if (!slot) {
    return { ok: false, error: 'Time slot could not be found for this offer.' };
  }

  const protectedBooking = state.bookings.find(
    (b) =>
      b.slotId === slotId &&
      (b.status === 'Booked' || b.status === 'Completed'),
  );
  if (slot.isBooked || protectedBooking) {
    return {
      ok: false,
      error: 'Booked or completed slots cannot be removed.',
    };
  }

  return {
    ok: true,
    state: {
      ...state,
      slots: state.slots.filter((s) => s.id !== slotId),
    },
    message: `Removed unbooked slot from "${offer.title}".`,
  };
}

export function isValidAppState(candidate: unknown): candidate is AppState {
  if (!candidate || typeof candidate !== 'object') return false;
  const s = candidate as Partial<AppState>;
  if (
    s.schemaVersion !== SCHEMA_VERSION ||
    typeof s.selectedMemberId !== 'string' ||
    !Array.isArray(s.members) ||
    s.members.length < 5 ||
    !Array.isArray(s.offers) ||
    !Array.isArray(s.slots) ||
    !Array.isArray(s.bookings) ||
    !Array.isArray(s.transactions) ||
    !Array.isArray(s.ratings)
  ) {
    return false;
  }

  const validMembers = s.members.every(
    (m) => m && typeof m.id === 'string' && typeof m.name === 'string',
  );
  const selectedMemberExists = s.members.some(
    (m) => m.id === s.selectedMemberId,
  );
  const validOffers = s.offers.every(
    (o) =>
      o &&
      typeof o.id === 'string' &&
      typeof o.mentorId === 'string' &&
      typeof o.creditCost === 'number',
  );
  const validSlots = s.slots.every(
    (sl) =>
      sl &&
      typeof sl.id === 'string' &&
      typeof sl.offerId === 'string' &&
      typeof sl.startTime === 'string',
  );
  const validBookings = s.bookings.every(
    (b) =>
      b &&
      typeof b.id === 'string' &&
      typeof b.offerId === 'string' &&
      typeof b.slotId === 'string' &&
      typeof b.status === 'string',
  );
  const validTransactions = s.transactions.every(
    (t) =>
      t &&
      typeof t.id === 'string' &&
      typeof t.memberId === 'string' &&
      typeof t.amount === 'number' &&
      Number.isFinite(t.amount),
  );
  const validRatings = s.ratings.every(
    (r) =>
      r &&
      typeof r.id === 'string' &&
      typeof r.bookingId === 'string' &&
      typeof r.stars === 'number',
  );

  return (
    validMembers &&
    selectedMemberExists &&
    validOffers &&
    validSlots &&
    validBookings &&
    validTransactions &&
    validRatings
  );
}

export function loadPersistedState(): AppState {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return createInitialDemoState();
    }
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const initial = createInitialDemoState();
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
      return initial;
    }
    const parsed = JSON.parse(raw);
    if (!isValidAppState(parsed)) {
      const initial = createInitialDemoState();
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
      return initial;
    }
    return parsed;
  } catch {
    const initial = createInitialDemoState();
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
    } catch {
      // Ignore storage write errors in restricted environments
    }
    return initial;
  }
}

export function savePersistedState(state: AppState): void {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    }
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function formatDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'Invalid date';
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function formatTimeRemaining(startIso: string, nowMs: number = Date.now()): string {
  const diffMs = new Date(startIso).getTime() - nowMs;
  if (diffMs <= 0) return 'Started';
  const totalMinutes = Math.floor(diffMs / 60_000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours >= 24) {
    const days = Math.floor(hours / 24);
    const remHours = hours % 24;
    return remHours > 0 ? `in ${days}d ${remHours}h` : `in ${days}d`;
  }
  if (hours > 0) {
    return minutes > 0 ? `in ${hours}h ${minutes}m` : `in ${hours}h`;
  }
  return `in ${minutes}m`;
}

export interface PlatformStats {
  totalSkills: number;
  totalMentors: number;
  completedSessions: number;
  bookedSessions: number;
  communityMembers: number;
  openFutureSlots: number;
  categoryCount: number;
  creditsCirculated: number;
}

export function getPlatformStats(
  state: AppState,
  nowMs: number = Date.now(),
): PlatformStats {
  const activeOffers = state.offers.filter(isOfferActive);
  const activeOfferIds = new Set(activeOffers.map((offer) => offer.id));
  const mentorIds = new Set(activeOffers.map((offer) => offer.mentorId));
  const categories = new Set(activeOffers.map((offer) => offer.category));
  const openFutureSlots = state.slots.filter(
    (slot) =>
      activeOfferIds.has(slot.offerId) &&
      !slot.isBooked &&
      new Date(slot.startTime).getTime() > nowMs,
  ).length;
  const completedSessions = state.bookings.filter(
    (booking) => booking.status === 'Completed',
  ).length;
  const bookedSessions = state.bookings.filter(
    (booking) => booking.status === 'Booked',
  ).length;
  const creditsCirculated = state.transactions
    .filter((tx) => tx.type === 'Booking' || tx.type === 'Earning')
    .reduce((acc, tx) => acc + Math.abs(tx.amount), 0);

  return {
    totalSkills: activeOffers.length,
    totalMentors: mentorIds.size,
    completedSessions,
    bookedSessions,
    communityMembers: state.members.length,
    openFutureSlots,
    categoryCount: categories.size,
    creditsCirculated,
  };
}

export interface RecommendedOffer {
  offer: SkillOffer;
  reason: string;
}

const INTEREST_KEYWORDS: Record<SkillCategory, string[]> = {
  Programming: ['code', 'coding', 'python', 'java', 'web', 'react', 'developer', 'backend', 'full-stack'],
  Design: ['design', 'ui', 'ux', 'figma', 'visual', 'hierarchy', 'graphic'],
  'Music & Arts': ['music', 'guitar', 'photo', 'photography', 'acoustic', 'storyteller'],
  'Data & Business': ['data', 'excel', 'analytics', 'analyst', 'marketing', 'growth', 'business'],
  Communication: ['speaking', 'public', 'confidence', 'stage', 'coach', 'communication'],
  Languages: ['english', 'language', 'languages', 'fluency', 'spoken'],
};

export function getRecommendedOffers(
  state: AppState,
  memberId: string,
  nowMs: number = Date.now(),
  limit: number = 3,
): RecommendedOffer[] {
  const member = state.members.find((m) => m.id === memberId);
  if (!member) return [];

  const balance = calculateMemberBalance(memberId, state.transactions);
  const memberBookings = state.bookings.filter((b) => b.learnerId === memberId);
  const bookedOfferIds = new Set(memberBookings.map((b) => b.offerId));
  const bookedCategories = new Set(memberBookings.map((b) => b.category));
  const profileText = `${member.roleTitle} ${member.bio}`.toLowerCase();

  const candidates = state.offers
    .filter((offer) => {
      if (!isOfferActive(offer)) return false;
      if (offer.mentorId === memberId) return false;
      const openSlots = getOpenFutureSlotsForOffer(offer.id, state.slots, nowMs);
      return openSlots.length > 0;
    })
    .map((offer) => {
      let score = offer.averageRating * 2;
      const reasons: string[] = [];

      const keywords = INTEREST_KEYWORDS[offer.category] ?? [];
      const matchesBio = keywords.some((kw) => profileText.includes(kw));
      if (matchesBio) {
        score += 4;
        reasons.push(`Matches your ${offer.category} profile`);
      }

      if (bookedCategories.has(offer.category) && !bookedOfferIds.has(offer.id)) {
        score += 3;
        reasons.push(`Related to your past ${offer.category} sessions`);
      }

      if (offer.creditCost <= balance) {
        score += 5;
        if (reasons.length === 0) {
          reasons.push(`Fits your ${balance} credit balance`);
        }
      } else {
        score -= 6;
      }

      if (bookedOfferIds.has(offer.id)) {
        score -= 2;
      }

      if (reasons.length === 0) {
        reasons.push(
          offer.ratingCount > 0
            ? `Top rated (${offer.averageRating.toFixed(1)}★)`
            : 'Open upcoming slots',
        );
      }

      return {
        offer,
        score,
        reason: reasons[0],
      };
    })
    .sort((a, b) => b.score - a.score || b.offer.averageRating - a.offer.averageRating);

  return candidates.slice(0, limit).map(({ offer, reason }) => ({ offer, reason }));
}

export function resolveTransactionSkillName(
  tx: Transaction,
  bookings: Booking[],
): string {
  const matched = bookings.find((b) => b.id === tx.relatedBookingId);
  if (matched) return matched.skillTitle;
  const colonIdx = tx.description.indexOf(':');
  if (colonIdx !== -1) {
    const after = tx.description.slice(colonIdx + 1).trim();
    const withIdx = after.indexOf(' with ');
    if (withIdx !== -1) return after.slice(0, withIdx).trim();
    const parenIdx = after.indexOf('(');
    if (parenIdx !== -1) return after.slice(0, parenIdx).trim();
    return after;
  }
  return tx.description;
}

export interface CreditTimelinePoint {
  id: string;
  label: string;
  type: Transaction['type'] | 'Initial';
  amount: number;
  balanceAfter: number;
  createdAt?: string;
}

export function buildMemberCreditTimeline(
  memberId: string,
  transactions: Transaction[],
): CreditTimelinePoint[] {
  const chronological = transactions
    .filter((tx) => tx.memberId === memberId)
    .slice()
    .sort(
      (a, b) =>
        new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
    );

  let running = STARTING_CREDITS;
  const points: CreditTimelinePoint[] = [
    {
      id: 'initial',
      label: 'Starter Allocation',
      type: 'Initial',
      amount: STARTING_CREDITS,
      balanceAfter: running,
    },
  ];

  for (const tx of chronological) {
    running += tx.amount;
    points.push({
      id: tx.id,
      label: tx.description,
      type: tx.type,
      amount: tx.amount,
      balanceAfter: running,
      createdAt: tx.createdAt,
    });
  }

  return points;
}

function escapeCsvField(value: string | number): string {
  const str = String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function generateWalletCsv(
  memberName: string,
  summary: WalletSummary,
  transactions: Transaction[],
  bookings: Booking[],
): string {
  const header = [
    'Transaction ID',
    'Booking ID',
    'Date & Time (ISO)',
    'Type',
    'Skill Name',
    'Description',
    'Credit Change',
  ].join(',');

  const sorted = transactions
    .slice()
    .sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    );

  const rows = sorted.map((tx) =>
    [
      escapeCsvField(tx.id),
      escapeCsvField(tx.relatedBookingId),
      escapeCsvField(tx.createdAt),
      escapeCsvField(tx.type),
      escapeCsvField(resolveTransactionSkillName(tx, bookings)),
      escapeCsvField(tx.description),
      escapeCsvField(tx.amount > 0 ? `+${tx.amount}` : `${tx.amount}`),
    ].join(','),
  );

  const summaryFooter = [
    '',
    `Member,${escapeCsvField(memberName)}`,
    `Starting Credits,${summary.startingCredits}`,
    `Total Earned,+${summary.totalEarned}`,
    `Total Spent,-${summary.totalSpent}`,
    `Total Refunded,+${summary.totalRefunded}`,
    `Current Balance (10 + sum),${summary.currentBalance}`,
  ];

  return [header, ...rows, ...summaryFooter].join('\n');
}

export const WISHLIST_STORAGE_KEY = 'skillswap_wishlist_v1';

export type WishlistByMember = Record<string, string[]>;

export function loadWishlistMap(): WishlistByMember {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return {};
    const raw = window.localStorage.getItem(WISHLIST_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return {};
    }
    const clean: WishlistByMember = {};
    for (const [k, v] of Object.entries(parsed as Record<string, unknown>)) {
      if (Array.isArray(v)) {
        clean[k] = v.filter((id): id is string => typeof id === 'string');
      }
    }
    return clean;
  } catch {
    return {};
  }
}

export function saveWishlistMap(map: WishlistByMember): void {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(map));
    }
  } catch {
    // Ignore storage quota errors
  }
}

export interface MemberSessionStats {
  total: number;
  upcoming: number;
  completed: number;
  cancelled: number;
  completedMinutes: number;
  upcomingMinutes: number;
  completedHours: number;
  upcomingHours: number;
}

export function getMemberSessionStats(
  learnerId: string,
  bookings: Booking[],
): MemberSessionStats {
  const mine = bookings.filter((b) => b.learnerId === learnerId);
  let upcoming = 0;
  let completed = 0;
  let cancelled = 0;
  let completedMinutes = 0;
  let upcomingMinutes = 0;

  for (const b of mine) {
    if (b.status === 'Booked') {
      upcoming += 1;
      upcomingMinutes += b.durationMinutes;
    } else if (b.status === 'Completed') {
      completed += 1;
      completedMinutes += b.durationMinutes;
    } else if (b.status === 'Cancelled') {
      cancelled += 1;
    }
  }

  return {
    total: mine.length,
    upcoming,
    completed,
    cancelled,
    completedMinutes,
    upcomingMinutes,
    completedHours: Number((completedMinutes / 60).toFixed(1)),
    upcomingHours: Number((upcomingMinutes / 60).toFixed(1)),
  };
}

function formatIcsUtc(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) {
    return '19700101T000000Z';
  }
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}${pad(d.getUTCSeconds())}Z`;
}

function escapeIcsText(text: string): string {
  return text
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;');
}

export function generateBookingIcs(
  booking: Booking,
  nowMs: number = Date.now(),
): string {
  const dtStamp = formatIcsUtc(new Date(nowMs).toISOString());
  const dtStart = formatIcsUtc(booking.startTime);
  const dtEnd = formatIcsUtc(
    booking.endTime || getSlotEndTime(booking.startTime, booking.durationMinutes),
  );
  const summary = escapeIcsText(
    `SkillSwap: ${booking.skillTitle} with ${booking.mentorName}`,
  );
  const description = escapeIcsText(
    `Booking ID: ${booking.id}\nCategory: ${booking.category}\nMentor: ${booking.mentorName}\nLearner: ${booking.learnerName}\nDuration: ${booking.durationMinutes} minutes\nCredits Paid: ${booking.creditCost}`,
  );

  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//SkillSwap//Learning Sessions//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${booking.id}@skillswap.local`,
    `DTSTAMP:${dtStamp}`,
    `DTSTART:${dtStart}`,
    `DTEND:${dtEnd}`,
    `SUMMARY:${summary}`,
    `DESCRIPTION:${description}`,
    'STATUS:CONFIRMED',
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
}

export interface MentorCreditTimelinePoint {
  id: string;
  bookingId: string;
  skillTitle: string;
  learnerName: string;
  label: string;
  amount: number;
  cumulativeCredits: number;
  createdAt: string;
}

export interface MentorCompletedDayBucket {
  dateKey: string;
  label: string;
  sessionsCount: number;
  teachingMinutes: number;
  teachingHours: number;
  creditsEarned: number;
}

export interface MentorOfferPerformanceItem {
  offer: SkillOffer;
  isActive: boolean;
  creditsEarned: number;
  completedCount: number;
  upcomingCount: number;
  cancelledCount: number;
  teachingMinutes: number;
  teachingHours: number;
  openSlotsCount: number;
  bookedSlotsCount: number;
  totalSlotsCount: number;
  averageRating: number;
  ratingCount: number;
  reviews: Rating[];
}

export interface MentorAnalyticsSummary {
  totalCreditsEarned: number;
  activeOffersCount: number;
  totalOffersCount: number;
  upcomingSessionsCount: number;
  completedSessionsCount: number;
  cancelledSessionsCount: number;
  averageRating: number;
  totalRatingsCount: number;
  totalTeachingMinutes: number;
  totalTeachingHours: number;
  creditsOverTime: MentorCreditTimelinePoint[];
  completedSessionsOverTime: MentorCompletedDayBucket[];
  offerPerformance: MentorOfferPerformanceItem[];
}

function toLocalDateKey(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'unknown';
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function formatDayLabel(isoOrKey: string): string {
  const d = new Date(isoOrKey.length === 10 ? `${isoOrKey}T12:00:00` : isoOrKey);
  if (Number.isNaN(d.getTime())) return isoOrKey;
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export function getMentorAnalytics(
  state: AppState,
  mentorId: string,
  nowMs: number = Date.now(),
): MentorAnalyticsSummary {
  const mentorOffers = state.offers.filter((o) => o.mentorId === mentorId);
  const mentorBookings = state.bookings.filter((b) => b.mentorId === mentorId);
  const bookingById = new Map<string, Booking>();
  for (const b of state.bookings) {
    bookingById.set(b.id, b);
  }

  const earningTxs = state.transactions
    .filter((tx) => tx.memberId === mentorId && tx.type === 'Earning')
    .slice()
    .sort(
      (a, b) =>
        new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
    );

  let cumulativeCredits = 0;
  const creditsOverTime: MentorCreditTimelinePoint[] = earningTxs.map((tx) => {
    cumulativeCredits += tx.amount;
    const relatedBooking = bookingById.get(tx.relatedBookingId);
    const skillTitle = relatedBooking
      ? relatedBooking.skillTitle
      : resolveTransactionSkillName(tx, state.bookings);
    return {
      id: tx.id,
      bookingId: tx.relatedBookingId,
      skillTitle,
      learnerName: relatedBooking?.learnerName ?? 'Peer Learner',
      label: formatDayLabel(tx.createdAt),
      amount: tx.amount,
      cumulativeCredits,
      createdAt: tx.createdAt,
    };
  });

  const totalCreditsEarned = cumulativeCredits;
  const activeOffersCount = mentorOffers.filter(isOfferActive).length;
  const upcomingSessionsCount = mentorBookings.filter(
    (b) => b.status === 'Booked',
  ).length;
  const completedBookings = mentorBookings.filter(
    (b) => b.status === 'Completed',
  );
  const cancelledSessionsCount = mentorBookings.filter(
    (b) => b.status === 'Cancelled',
  ).length;

  const totalTeachingMinutes = completedBookings.reduce(
    (acc, b) => acc + b.durationMinutes,
    0,
  );
  const totalTeachingHours = Number((totalTeachingMinutes / 60).toFixed(1));

  let ratingSum = 0;
  let totalRatingsCount = 0;
  for (const offer of mentorOffers) {
    const liveRatings = state.ratings.filter((r) => r.offerId === offer.id);
    const liveSum = liveRatings.reduce((acc, r) => acc + r.stars, 0);
    ratingSum += offer.seededRatingSum + liveSum;
    totalRatingsCount += offer.seededRatingCount + liveRatings.length;
  }
  const averageRating =
    totalRatingsCount > 0
      ? Number((ratingSum / totalRatingsCount).toFixed(1))
      : 0;

  // Completed sessions grouped chronologically by date
  const dayBuckets = new Map<string, MentorCompletedDayBucket>();
  const completedSorted = completedBookings
    .slice()
    .sort(
      (a, b) =>
        new Date(a.completedAt ?? a.startTime).getTime() -
        new Date(b.completedAt ?? b.startTime).getTime(),
    );

  for (const b of completedSorted) {
    const ts = b.completedAt ?? b.startTime;
    const key = toLocalDateKey(ts);
    const existing = dayBuckets.get(key);
    const earningForBooking = earningTxs
      .filter((tx) => tx.relatedBookingId === b.id)
      .reduce((acc, tx) => acc + tx.amount, 0);
    if (existing) {
      existing.sessionsCount += 1;
      existing.teachingMinutes += b.durationMinutes;
      existing.teachingHours = Number((existing.teachingMinutes / 60).toFixed(1));
      existing.creditsEarned += earningForBooking || b.creditCost;
    } else {
      dayBuckets.set(key, {
        dateKey: key,
        label: formatDayLabel(key),
        sessionsCount: 1,
        teachingMinutes: b.durationMinutes,
        teachingHours: Number((b.durationMinutes / 60).toFixed(1)),
        creditsEarned: earningForBooking || b.creditCost,
      });
    }
  }
  const completedSessionsOverTime = Array.from(dayBuckets.values()).sort((a, b) =>
    a.dateKey.localeCompare(b.dateKey),
  );

  // Per-offer performance
  const offerPerformance: MentorOfferPerformanceItem[] = mentorOffers
    .map((offer) => {
      const offerBookings = mentorBookings.filter((b) => b.offerId === offer.id);
      const offerBookingIds = new Set(offerBookings.map((b) => b.id));
      const completedForOffer = offerBookings.filter(
        (b) => b.status === 'Completed',
      );
      const upcomingForOffer = offerBookings.filter((b) => b.status === 'Booked');
      const cancelledForOffer = offerBookings.filter(
        (b) => b.status === 'Cancelled',
      );
      const creditsEarned = earningTxs
        .filter((tx) => offerBookingIds.has(tx.relatedBookingId))
        .reduce((acc, tx) => acc + tx.amount, 0);

      const teachingMinutes = completedForOffer.reduce(
        (acc, b) => acc + b.durationMinutes,
        0,
      );
      const offerSlots = state.slots.filter((s) => s.offerId === offer.id);
      const openSlotsCount = getOpenFutureSlotsForOffer(
        offer.id,
        state.slots,
        nowMs,
      ).length;
      const bookedSlotsCount = offerSlots.filter((s) => s.isBooked).length;

      const reviews = state.ratings
        .filter((r) => r.offerId === offer.id)
        .slice()
        .sort(
          (a, b) =>
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
        );

      return {
        offer,
        isActive: isOfferActive(offer),
        creditsEarned,
        completedCount: completedForOffer.length,
        upcomingCount: upcomingForOffer.length,
        cancelledCount: cancelledForOffer.length,
        teachingMinutes,
        teachingHours: Number((teachingMinutes / 60).toFixed(1)),
        openSlotsCount,
        bookedSlotsCount,
        totalSlotsCount: offerSlots.length,
        averageRating: offer.averageRating,
        ratingCount: offer.ratingCount,
        reviews,
      };
    })
    .sort(
      (a, b) =>
        b.creditsEarned - a.creditsEarned ||
        b.completedCount - a.completedCount ||
        b.upcomingCount - a.upcomingCount ||
        b.averageRating - a.averageRating,
    );

  return {
    totalCreditsEarned,
    activeOffersCount,
    totalOffersCount: mentorOffers.length,
    upcomingSessionsCount,
    completedSessionsCount: completedBookings.length,
    cancelledSessionsCount,
    averageRating,
    totalRatingsCount,
    totalTeachingMinutes,
    totalTeachingHours,
    creditsOverTime,
    completedSessionsOverTime,
    offerPerformance,
  };
}

