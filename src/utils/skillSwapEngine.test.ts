import test from 'node:test';
import assert from 'node:assert/strict';
import { createInitialDemoState, STARTING_CREDITS } from '../data/demoData';
import {
  bookSession,
  calculateCancellationRefund,
  calculateMemberBalance,
  cancelBooking,
  completeBooking,
  createSkillOffer,
  getOpenFutureSlotsForOffer,
  submitRating,
  TWO_HOURS_MS,
} from './skillSwapEngine';

const NOW = Date.UTC(2026, 11, 14, 12, 0, 0);

test('demo data: unmodified members start with 10 credits and 12 skill offers exist', () => {
  const state = createInitialDemoState(NOW);
  assert.equal(state.members.length, 5);
  assert.equal(state.offers.length, 12);

  // Unmodified members (Aryan, Riya, Ananya) have exactly 10 credits
  assert.equal(calculateMemberBalance('mem-aryan', state.transactions), STARTING_CREDITS);
  assert.equal(calculateMemberBalance('mem-riya', state.transactions), STARTING_CREDITS);
  assert.equal(calculateMemberBalance('mem-ananya', state.transactions), STARTING_CREDITS);

  // Seeded members (Rahul, Priya) match 10 + sum(ledger)
  assert.equal(calculateMemberBalance('mem-rahul', state.transactions), 8);
  assert.equal(calculateMemberBalance('mem-priya', state.transactions), 6);

  // Photography is fully booked with 0 open future slots
  assert.equal(getOpenFutureSlotsForOffer('off-photography', state.slots, NOW).length, 0);
});

test('booking: deducts credits, blocks self-booking, past slots, and already booked slots', () => {
  const state = createInitialDemoState(NOW);

  // Self-booking blocked (Aryan owns off-python)
  const selfRes = bookSession(state, 'mem-aryan', 'off-python', 'slot-python-2', NOW);
  assert.equal(selfRes.ok, false);

  // Already booked slot blocked (slot-photo-1)
  const bookedRes = bookSession(state, 'mem-aryan', 'off-photography', 'slot-photo-1', NOW);
  assert.equal(bookedRes.ok, false);

  // Past slot blocked (slot-guitar-seed is -20m)
  const pastRes = bookSession(state, 'mem-aryan', 'off-guitar', 'slot-guitar-seed', NOW);
  assert.equal(pastRes.ok, false);

  // Valid booking succeeds and deducts 2 credits
  const okRes = bookSession(state, 'mem-aryan', 'off-figma', 'slot-figma-1', NOW);
  assert.equal(okRes.ok, true);
  assert.ok(okRes.state);
  assert.equal(calculateMemberBalance('mem-aryan', okRes.state.transactions), 8);

  // Double-booking the same slot is blocked
  const dupRes = bookSession(okRes.state, 'mem-riya', 'off-figma', 'slot-figma-1', NOW);
  assert.equal(dupRes.ok, false);
});

test('booking: blocks insufficient credits and 4th active booking', () => {
  let state = createInitialDemoState(NOW);

  // Book 1: Graphic Design (5 credits) -> Aryan has 5 left
  const b1 = bookSession(state, 'mem-aryan', 'off-graphic', 'slot-graphic-2', NOW);
  assert.equal(b1.ok, true);
  state = b1.state!;

  // Book 2: Java Programming (4 credits) -> Aryan has 1 left
  const b2 = bookSession(state, 'mem-aryan', 'off-java', 'slot-java-2', NOW);
  assert.equal(b2.ok, true);
  state = b2.state!;

  // Insufficient credits (needs 3, has 1)
  const insufficient = bookSession(state, 'mem-aryan', 'off-excel', 'slot-excel-2', NOW);
  assert.equal(insufficient.ok, false);

  // Reset and test 4th active booking limit using 2-credit offers
  state = createInitialDemoState(NOW);
  state = bookSession(state, 'mem-aryan', 'off-figma', 'slot-figma-1', NOW).state!; // 2 cr
  state = bookSession(state, 'mem-aryan', 'off-speaking', 'slot-speaking-1', NOW).state!; // 2 cr (adjacent!)
  state = bookSession(state, 'mem-aryan', 'off-english', 'slot-english-2', NOW).state!; // 2 cr
  assert.equal(calculateMemberBalance('mem-aryan', state.transactions), 4);

  // 4th active booking blocked even though Aryan still has 4 credits
  const fourth = bookSession(state, 'mem-aryan', 'off-guitar', 'slot-guitar-2', NOW);
  assert.equal(fourth.ok, false);
});

test('booking: allows adjacent non-overlapping sessions and blocks overlapping sessions', () => {
  let state = createInitialDemoState(NOW);

  // Figma slot-figma-1 is +4h00m..+4h30m
  const b1 = bookSession(state, 'mem-aryan', 'off-figma', 'slot-figma-1', NOW);
  assert.equal(b1.ok, true);
  state = b1.state!;

  // Guitar slot-guitar-1 is +4h15m..+4h45m (overlaps Figma!) -> blocked
  const overlap = bookSession(state, 'mem-aryan', 'off-guitar', 'slot-guitar-1', NOW);
  assert.equal(overlap.ok, false);

  // Public Speaking slot-speaking-1 is +4h30m..+5h00m (adjacent!) -> allowed
  const adjacent = bookSession(state, 'mem-aryan', 'off-speaking', 'slot-speaking-1', NOW);
  assert.equal(adjacent.ok, true);
});

test('booking: blocks conflicting mentor bookings across different offers', () => {
  let state = createInitialDemoState(NOW);

  // Riya mentors both UI/UX Design (+25h..+26h) and Graphic Design.
  // Create a Graphic Design slot overlapping UI/UX (+25h30m..+26h30m)
  const offerRes = createSkillOffer(
    state,
    'mem-riya',
    {
      title: 'Color Theory Intensive',
      description: 'Deep dive into palette systems and contrast ratios.',
      category: 'Design',
      level: 'Intermediate',
      durationMinutes: 60,
      creditCost: 3,
      slotStartTimes: [new Date(NOW + 25.5 * 3600_000).toISOString()],
    },
    NOW,
  );
  assert.equal(offerRes.ok, true);
  state = offerRes.state!;
  const newOffer = state.offers[0];
  const newSlot = state.slots.find((s) => s.offerId === newOffer.id)!;

  // Aryan books Riya's UI/UX Design at +25h..+26h
  state = bookSession(state, 'mem-aryan', 'off-uiux', 'slot-uiux-2', NOW).state!;

  // Ananya tries to book Riya's new offer at +25h30m..+26h30m -> mentor conflict!
  const mentorConflict = bookSession(state, 'mem-ananya', newOffer.id, newSlot.id, NOW);
  assert.equal(mentorConflict.ok, false);
});

test('cancellation: exact 2h full refund, <2h rounded-down half refund, slot reopens, duplicate blocked', () => {
  // Pure refund math checks
  const exact2h = calculateCancellationRefund(
    { creditCost: 5, startTime: new Date(NOW + TWO_HOURS_MS).toISOString() },
    NOW,
  );
  assert.equal(exact2h.refundAmount, 5);
  assert.equal(exact2h.policy, 'full');

  const under2h5 = calculateCancellationRefund(
    { creditCost: 5, startTime: new Date(NOW + TWO_HOURS_MS - 1000).toISOString() },
    NOW,
  );
  assert.equal(under2h5.refundAmount, 2);
  assert.equal(under2h5.policy, 'half');

  const under2h3 = calculateCancellationRefund(
    { creditCost: 3, startTime: new Date(NOW + 30 * 60_000).toISOString() },
    NOW,
  );
  assert.equal(under2h3.refundAmount, 1);

  const under2h1 = calculateCancellationRefund(
    { creditCost: 1, startTime: new Date(NOW + 30 * 60_000).toISOString() },
    NOW,
  );
  assert.equal(under2h1.refundAmount, 0);

  // Full cancellation flow on <2h 5-credit Graphic Design slot (slot-graphic-1 is +60m)
  let state = createInitialDemoState(NOW);
  state = bookSession(state, 'mem-aryan', 'off-graphic', 'slot-graphic-1', NOW).state!;
  assert.equal(calculateMemberBalance('mem-aryan', state.transactions), 5);
  const bookingId = state.bookings[0].id;

  const cancelRes = cancelBooking(state, 'mem-aryan', bookingId, NOW);
  assert.equal(cancelRes.ok, true);
  state = cancelRes.state!;

  // 5 - 5 + 2 = 7 credits
  assert.equal(calculateMemberBalance('mem-aryan', state.transactions), 7);
  assert.equal(state.bookings.find((b) => b.id === bookingId)?.status, 'Cancelled');

  // Cancelled future slot reopened
  const reopened = getOpenFutureSlotsForOffer('off-graphic', state.slots, NOW).some(
    (s) => s.id === 'slot-graphic-1',
  );
  assert.equal(reopened, true);

  // Duplicate refund / cancellation blocked
  const dupCancel = cancelBooking(state, 'mem-aryan', bookingId, NOW);
  assert.equal(dupCancel.ok, false);
});

test('completion & rating: blocks premature completion, credits mentor once, allows rating only once on Completed', () => {
  let state = createInitialDemoState(NOW);

  // Premature completion blocked (bk-seed-1 is +26h in the future)
  const premature = completeBooking(state, 'mem-ananya', 'bk-seed-1', NOW);
  assert.equal(premature.ok, false);

  // Valid completion on bk-seed-2 (Guitar Basics, started -20m ago, mentor is Priya)
  const prevPriyaBal = calculateMemberBalance('mem-priya', state.transactions);
  assert.equal(prevPriyaBal, 6);

  const validComplete = completeBooking(state, 'mem-priya', 'bk-seed-2', NOW);
  assert.equal(validComplete.ok, true);
  state = validComplete.state!;
  assert.equal(calculateMemberBalance('mem-priya', state.transactions), 8);

  // Duplicate mentor earning blocked
  const dupComplete = completeBooking(state, 'mem-priya', 'bk-seed-2', NOW);
  assert.equal(dupComplete.ok, false);

  // Rating Booked session blocked (bk-seed-1 is Booked)
  const rateBooked = submitRating(state, 'mem-rahul', 'bk-seed-1', 5, 'Great', NOW);
  assert.equal(rateBooked.ok, false);

  // Rating Completed session succeeds (bk-seed-2 by Rahul)
  const rateOk = submitRating(state, 'mem-rahul', 'bk-seed-2', 5, 'Clear chords!', NOW);
  assert.equal(rateOk.ok, true);
  state = rateOk.state!;

  // Duplicate rating blocked
  const dupRate = submitRating(state, 'mem-rahul', 'bk-seed-2', 4, 'Again', NOW);
  assert.equal(dupRate.ok, false);
});

test('createSkillOffer: validates inputs, rejects past/duplicate/overlapping slots, starts with 0 ratings', () => {
  const state = createInitialDemoState(NOW);

  // Past slot rejected
  const pastOffer = createSkillOffer(
    state,
    'mem-aryan',
    {
      title: 'Docker Basics',
      description: 'Containerize Node and React applications cleanly.',
      category: 'Programming',
      level: 'Beginner',
      durationMinutes: 60,
      creditCost: 3,
      slotStartTimes: [new Date(NOW - 60_000).toISOString()],
    },
    NOW,
  );
  assert.equal(pastOffer.ok, false);

  // Overlapping slots within offer rejected (duration 60m, slots 30m apart)
  const overlapOffer = createSkillOffer(
    state,
    'mem-aryan',
    {
      title: 'Docker Basics',
      description: 'Containerize Node and React applications cleanly.',
      category: 'Programming',
      level: 'Beginner',
      durationMinutes: 60,
      creditCost: 3,
      slotStartTimes: [
        new Date(NOW + 2 * 3600_000).toISOString(),
        new Date(NOW + 2.5 * 3600_000).toISOString(),
      ],
    },
    NOW,
  );
  assert.equal(overlapOffer.ok, false);

  // Valid offer created with ratingCount = 0
  const validOffer = createSkillOffer(
    state,
    'mem-aryan',
    {
      title: '  Go  ',
      description: '  Concurrency basics  ',
      category: 'Programming',
      level: 'Beginner',
      durationMinutes: 60,
      creditCost: 3,
      slotStartTimes: [
        new Date(NOW + 2 * 3600_000).toISOString(),
        new Date(NOW + 3 * 3600_000).toISOString(),
      ],
    },
    NOW,
  );
  assert.equal(validOffer.ok, true);
  assert.equal(validOffer.state!.offers.length, 13);
  assert.equal(validOffer.state!.offers[0].title, 'Go');
  assert.equal(validOffer.state!.offers[0].description, 'Concurrency basics');
  assert.equal(validOffer.state!.offers[0].ratingCount, 0);

  // Non-integer and out-of-range credit costs rejected
  const floatCost = createSkillOffer(
    state,
    'mem-aryan',
    {
      title: 'Rust',
      description: 'Ownership basics',
      category: 'Programming',
      level: 'Beginner',
      durationMinutes: 30,
      creditCost: 2.5,
      slotStartTimes: [new Date(NOW + 2 * 3600_000).toISOString()],
    },
    NOW,
  );
  assert.equal(floatCost.ok, false);

  const zeroCost = createSkillOffer(
    state,
    'mem-aryan',
    {
      title: 'Rust',
      description: 'Ownership basics',
      category: 'Programming',
      level: 'Beginner',
      durationMinutes: 30,
      creditCost: 0,
      slotStartTimes: [new Date(NOW + 2 * 3600_000).toISOString()],
    },
    NOW,
  );
  assert.equal(zeroCost.ok, false);

  // Duplicate identical slot rejected
  const dupSlot = createSkillOffer(
    state,
    'mem-aryan',
    {
      title: 'Rust',
      description: 'Ownership basics',
      category: 'Programming',
      level: 'Beginner',
      durationMinutes: 30,
      creditCost: 2,
      slotStartTimes: [
        new Date(NOW + 2 * 3600_000).toISOString(),
        new Date(NOW + 2 * 3600_000).toISOString(),
      ],
    },
    NOW,
  );
  assert.equal(dupSlot.ok, false);
});

test('QA audit: exact 2h cancellation booking flow, rating math, and corrupted state rejection', async () => {
  const { isValidAppState } = await import('./skillSwapEngine');
  const state = createInitialDemoState(NOW);

  // Valid initial state passes
  assert.equal(isValidAppState(state), true);

  // Corrupted states fail
  assert.equal(isValidAppState(null), false);
  assert.equal(isValidAppState({ ...state, selectedMemberId: 'non-existent' }), false);
  assert.equal(isValidAppState({ ...state, transactions: [{ id: 'bad', memberId: 'mem-aryan', amount: NaN }] }), false);

  // Exact 2-hour cancellation end-to-end (5 credits -> 5 credit refund)
  const offerRes = createSkillOffer(
    state,
    'mem-riya',
    {
      title: 'Motion Design',
      description: 'Timing curves and easing.',
      category: 'Design',
      level: 'Intermediate',
      durationMinutes: 60,
      creditCost: 5,
      slotStartTimes: [new Date(NOW + TWO_HOURS_MS).toISOString()],
    },
    NOW,
  );
  assert.equal(offerRes.ok, true);
  let s = offerRes.state!;
  const newOffer = s.offers[0];
  const exactSlot = s.slots.find((sl) => sl.offerId === newOffer.id)!;

  s = bookSession(s, 'mem-aryan', newOffer.id, exactSlot.id, NOW - 1000).state!;
  assert.equal(calculateMemberBalance('mem-aryan', s.transactions), 5);
  const bkId = s.bookings[0].id;

  // Cancel at exact 2-hour mark
  const cancelAt2h = cancelBooking(s, 'mem-aryan', bkId, NOW);
  assert.equal(cancelAt2h.ok, true);
  s = cancelAt2h.state!;
  assert.equal(calculateMemberBalance('mem-aryan', s.transactions), 10);

  // Rating updates seeded offer averageRating accurately: Spoken English has 18 / 4 = 4.5. Adding 5 -> 23 / 5 = 4.6
  const rated = submitRating(s, 'mem-priya', 'bk-seed-4', 5, 'Helpful', NOW);
  assert.equal(rated.ok, true);
  const english = rated.state!.offers.find((o) => o.id === 'off-english')!;
  assert.equal(english.ratingCount, 5);
  assert.equal(english.averageRating, 4.6);
});

test('landing stats: dynamically reflects offers, mentors, completed sessions, and members', async () => {
  const { getPlatformStats } = await import('./skillSwapEngine');
  const state = createInitialDemoState(NOW);

  const initialStats = getPlatformStats(state, NOW);
  assert.equal(initialStats.totalSkills, 12);
  assert.equal(initialStats.totalMentors, 5);
  assert.equal(initialStats.completedSessions, 1);
  assert.equal(initialStats.bookedSessions, 3);
  assert.equal(initialStats.communityMembers, 5);
  assert.equal(initialStats.categoryCount, 6);
  assert.ok(initialStats.openFutureSlots > 0);

  // Completing bk-seed-2 (started 20m ago) increments completedSessions dynamically
  const completedRes = completeBooking(state, 'mem-priya', 'bk-seed-2', NOW);
  assert.equal(completedRes.ok, true);

  const updatedStats = getPlatformStats(completedRes.state!, NOW);
  assert.equal(updatedStats.completedSessions, 2);
  assert.equal(updatedStats.bookedSessions, 2);
});

test('recommendations, credit timeline, CSV export, and bookingId generation work from live state', async () => {
  const {
    buildMemberCreditTimeline,
    generateWalletCsv,
    getRecommendedOffers,
    getWalletSummary,
  } = await import('./skillSwapEngine');

  const state = createInitialDemoState(NOW);

  // Recommendations exclude self-owned & fully-booked offers and prioritize fit
  const recs = getRecommendedOffers(state, 'mem-aryan', NOW, 3);
  assert.equal(recs.length, 3);
  assert.ok(recs.every((r) => r.offer.mentorId !== 'mem-aryan'));
  assert.ok(recs.every((r) => r.offer.id !== 'off-photography'));

  // Timeline tracks running balance accurately from 10
  const rahulTimeline = buildMemberCreditTimeline('mem-rahul', state.transactions);
  assert.equal(rahulTimeline[0].balanceAfter, 10);
  assert.equal(rahulTimeline[rahulTimeline.length - 1].balanceAfter, 8);

  // CSV contains header, member transactions, and final balance
  const rahulTx = state.transactions.filter((tx) => tx.memberId === 'mem-rahul');
  const csv = generateWalletCsv(
    'Rahul',
    getWalletSummary('mem-rahul', state.transactions),
    rahulTx,
    state.bookings,
  );
  assert.ok(csv.includes('Transaction ID,Booking ID'));
  assert.ok(csv.includes('Spoken English'));
  assert.ok(csv.includes('Current Balance (10 + sum),8'));

  // bookSession exposes generated unique bookingId
  const bkRes = bookSession(state, 'mem-aryan', 'off-figma', 'slot-figma-1', NOW);
  assert.equal(bkRes.ok, true);
  assert.ok(bkRes.bookingId && bkRes.bookingId.startsWith('bk-'));
});

test('my sessions helpers: computes dynamic session stats and valid .ics calendar event', async () => {
  const {
    generateBookingIcs,
    getMemberSessionStats,
  } = await import('./skillSwapEngine');

  let state = createInitialDemoState(NOW);

  // Priya initially has 1 Completed session (bk-seed-4, 30m) and 1 Booked session (bk-seed-3, 30m)
  const priyaStats = getMemberSessionStats('mem-priya', state.bookings);
  assert.equal(priyaStats.completed, 1);
  assert.equal(priyaStats.upcoming, 1);
  assert.equal(priyaStats.cancelled, 0);
  assert.equal(priyaStats.completedHours, 0.5);
  assert.equal(priyaStats.upcomingHours, 0.5);

  // Book Figma (30m) and Public Speaking (30m) for Aryan, then cancel one
  state = bookSession(state, 'mem-aryan', 'off-figma', 'slot-figma-1', NOW).state!;
  const bookedFigma = state.bookings[0];
  state = bookSession(state, 'mem-aryan', 'off-speaking', 'slot-speaking-1', NOW).state!;
  const cancelRes = cancelBooking(state, 'mem-aryan', bookedFigma.id, NOW);
  assert.equal(cancelRes.ok, true);
  state = cancelRes.state!;

  const aryanStats = getMemberSessionStats('mem-aryan', state.bookings);
  assert.equal(aryanStats.upcoming, 1);
  assert.equal(aryanStats.cancelled, 1);
  assert.equal(aryanStats.completed, 0);
  assert.equal(aryanStats.upcomingHours, 0.5);

  // .ics export contains standard VCALENDAR / VEVENT markers and booking details
  const bookedSpeaking = state.bookings.find((b) => b.status === 'Booked' && b.learnerId === 'mem-aryan')!;
  const ics = generateBookingIcs(bookedSpeaking, NOW);
  assert.ok(ics.includes('BEGIN:VCALENDAR'));
  assert.ok(ics.includes('BEGIN:VEVENT'));
  assert.ok(ics.includes(`UID:${bookedSpeaking.id}@skillswap.local`));
  assert.ok(ics.includes('SUMMARY:SkillSwap: Public Speaking with Priya'));
  assert.ok(ics.includes('END:VEVENT'));
  assert.ok(ics.includes('END:VCALENDAR'));
});

test('mentor desk management: edit offer protects existing bookings, pause blocks new bookings, and slot management enforces locks', async () => {
  const {
    addSlotsToOffer,
    getPlatformStats,
    getRecommendedOffers,
    removeUnbookedSlot,
    toggleSkillOfferActive,
    updateSkillOffer,
  } = await import('./skillSwapEngine');

  let state = createInitialDemoState(NOW);

  // Rahul books Ananya's Photography at +26h..+26h30m (bk-seed-1, 2 credits, 30 min)
  const originalBooking = state.bookings.find((b) => b.id === 'bk-seed-1')!;
  assert.equal(originalBooking.skillTitle, 'Photography');
  assert.equal(originalBooking.creditCost, 2);
  assert.equal(originalBooking.durationMinutes, 30);

  // Add a future slot to off-photography (+40h) and reject past/overlapping slots
  const pastAdd = addSlotsToOffer(
    state,
    'mem-ananya',
    'off-photography',
    [new Date(NOW - 60_000).toISOString()],
    NOW,
  );
  assert.equal(pastAdd.ok, false);

  const overlapAdd = addSlotsToOffer(
    state,
    'mem-ananya',
    'off-photography',
    [new Date(NOW + 26 * 3600_000 + 10 * 60_000).toISOString()],
    NOW,
  );
  assert.equal(overlapAdd.ok, false);

  const validAdd = addSlotsToOffer(
    state,
    'mem-ananya',
    'off-photography',
    [new Date(NOW + 40 * 3600_000).toISOString()],
    NOW,
  );
  assert.equal(validAdd.ok, true);
  state = validAdd.state!;

  // Remove the newly added unbooked slot succeeds, while removing booked slot fails
  const addedSlot = state.slots[state.slots.length - 1];
  const removeBooked = removeUnbookedSlot(state, 'mem-ananya', 'off-photography', 'slot-photo-1');
  assert.equal(removeBooked.ok, false);

  const removeOpen = removeUnbookedSlot(state, 'mem-ananya', 'off-photography', addedSlot.id);
  assert.equal(removeOpen.ok, true);
  state = removeOpen.state!;
  assert.equal(state.slots.some((s) => s.id === addedSlot.id), false);

  // Add an open slot (+40h) to test booking while paused vs reactivated
  state = addSlotsToOffer(
    state,
    'mem-ananya',
    'off-photography',
    [new Date(NOW + 40 * 3600_000).toISOString()],
    NOW,
  ).state!;
  const openPhotoSlot = state.slots[state.slots.length - 1];

  // Non-owner cannot edit or toggle Ananya's offer
  const nonOwnerEdit = updateSkillOffer(
    state,
    'mem-aryan',
    'off-photography',
    {
      title: 'Hacked Title',
      description: 'Unauthorized change attempt.',
      category: 'Music & Arts',
      level: 'Beginner',
      durationMinutes: 30,
      creditCost: 5,
    },
    NOW,
  );
  assert.equal(nonOwnerEdit.ok, false);

  // Edit Photography (new title, creditCost 5, duration 60)
  const editRes = updateSkillOffer(
    state,
    'mem-ananya',
    'off-photography',
    {
      title: 'Editorial Street Photography',
      description: 'Updated description for framing, natural light, and color grading.',
      category: 'Design',
      level: 'Advanced',
      durationMinutes: 60,
      creditCost: 5,
    },
    NOW,
  );
  assert.equal(editRes.ok, true);
  state = editRes.state!;

  // Existing booking snapshot stays 100% intact
  const preservedBooking = state.bookings.find((b) => b.id === 'bk-seed-1')!;
  assert.equal(preservedBooking.skillTitle, 'Photography');
  assert.equal(preservedBooking.category, 'Music & Arts');
  assert.equal(preservedBooking.creditCost, 2);
  assert.equal(preservedBooking.durationMinutes, 30);

  // Deactivating offer blocks new bookings & excludes from active stats/recommendations
  const pauseRes = toggleSkillOfferActive(state, 'mem-ananya', 'off-photography', false);
  assert.equal(pauseRes.ok, true);
  state = pauseRes.state!;
  assert.equal(getPlatformStats(state, NOW).totalSkills, 11);
  assert.ok(
    getRecommendedOffers(state, 'mem-aryan', NOW, 12).every(
      (r) => r.offer.id !== 'off-photography',
    ),
  );

  const blockedBook = bookSession(state, 'mem-aryan', 'off-photography', openPhotoSlot.id, NOW);
  assert.equal(blockedBook.ok, false);

  // Existing booking on paused offer can still be completed once start time passes
  const futureNow = new Date(preservedBooking.startTime).getTime() + 60_000;
  const completeOnPaused = completeBooking(state, 'mem-ananya', 'bk-seed-1', futureNow);
  assert.equal(completeOnPaused.ok, true);
  state = completeOnPaused.state!;
  assert.equal(calculateMemberBalance('mem-ananya', state.transactions), 12);

  // Reactivating restores marketplace bookability
  const reactivateRes = toggleSkillOfferActive(state, 'mem-ananya', 'off-photography', true);
  assert.equal(reactivateRes.ok, true);
  state = reactivateRes.state!;
  const rebookRes = bookSession(state, 'mem-aryan', 'off-photography', openPhotoSlot.id, NOW);
  assert.equal(rebookRes.ok, true);
});

test('mentor analytics & strict completion rules: metrics, charts, non-owner/cancelled guards, unique tx ids', async () => {
  const { getMentorAnalytics } = await import('./skillSwapEngine');

  let state = createInitialDemoState(NOW);

  // Non-owner cannot complete bk-seed-2 (owned by Priya)
  const nonOwnerComplete = completeBooking(state, 'mem-aryan', 'bk-seed-2', NOW);
  assert.equal(nonOwnerComplete.ok, false);

  // Cancelled booking cannot be completed even after start time
  const bookedRes = bookSession(state, 'mem-aryan', 'off-figma', 'slot-figma-1', NOW);
  assert.equal(bookedRes.ok, true);
  state = bookedRes.state!;
  const figmaBooking = state.bookings[0];
  state = cancelBooking(state, 'mem-aryan', figmaBooking.id, NOW).state!;

  const afterFigmaStart = new Date(figmaBooking.startTime).getTime() + 60_000;
  const completeCancelled = completeBooking(state, 'mem-riya', figmaBooking.id, afterFigmaStart);
  assert.equal(completeCancelled.ok, false);

  // Complete Priya's bk-seed-2 (started -20m ago, 30 min, 2 credits)
  const c1 = completeBooking(state, 'mem-priya', 'bk-seed-2', NOW);
  assert.equal(c1.ok, true);
  state = c1.state!;

  // Also book and later complete Priya's Public Speaking (+4h30m, 30 min, 2 credits)
  state = bookSession(state, 'mem-aryan', 'off-speaking', 'slot-speaking-1', NOW).state!;
  const speakingBk = state.bookings[0];
  const afterSpeakingStart = new Date(speakingBk.startTime).getTime() + 5 * 60_000;
  const c2 = completeBooking(state, 'mem-priya', speakingBk.id, afterSpeakingStart);
  assert.equal(c2.ok, true);
  state = c2.state!;

  // Verify every Earning transaction has a unique ID and unique relatedBookingId
  const priyaEarnings = state.transactions.filter(
    (tx) => tx.memberId === 'mem-priya' && tx.type === 'Earning',
  );
  assert.equal(priyaEarnings.length, 2);
  assert.notEqual(priyaEarnings[0].id, priyaEarnings[1].id);
  assert.notEqual(priyaEarnings[0].relatedBookingId, priyaEarnings[1].relatedBookingId);

  // Verify Priya's MentorAnalyticsSummary
  const analytics = getMentorAnalytics(state, 'mem-priya', NOW);
  assert.equal(analytics.totalCreditsEarned, 4);
  assert.equal(analytics.activeOffersCount, 2);
  assert.equal(analytics.totalOffersCount, 2);
  assert.equal(analytics.upcomingSessionsCount, 0);
  assert.equal(analytics.completedSessionsCount, 2);
  assert.equal(analytics.totalTeachingMinutes, 60);
  assert.equal(analytics.totalTeachingHours, 1);
  // Seeded ratings for Priya: Guitar (24 sum / 5) + Public Speaking (39 sum / 8) = 63 / 13 = 4.8
  assert.equal(analytics.totalRatingsCount, 13);
  assert.equal(analytics.averageRating, 4.8);
  assert.equal(analytics.creditsOverTime.length, 2);
  assert.equal(analytics.creditsOverTime[0].cumulativeCredits, 2);
  assert.equal(analytics.creditsOverTime[1].cumulativeCredits, 4);
  assert.ok(analytics.completedSessionsOverTime.length >= 1);
  assert.equal(analytics.offerPerformance.length, 2);
});

test('gamification: evaluates all 9 achievements, 7-day learning streak, and preserves ledger balance rules', async () => {
  const {
    computeLearningStreak,
    getMemberProgress,
    syncGamificationMap,
  } = await import('./skillSwapEngine');

  const DAY_MS = 24 * 60 * 60 * 1000;
  let state = createInitialDemoState(NOW);
  const initialTxCount = state.transactions.length;
  const initialAryanBalance = calculateMemberBalance('mem-aryan', state.transactions);

  // Sync baseline state for Rahul (1 completed teaching session: bk-seed-4) and Priya (1 completed learning session + 4.8★ over 13 ratings)
  let gMap = syncGamificationMap(state, {}, NOW).map;
  const rahulBase = getMemberProgress(state, 'mem-rahul', gMap, NOW);
  assert.equal(
    rahulBase.achievements.find((a) => a.id === 'first-mentor')?.unlocked,
    true,
  );
  assert.equal(
    rahulBase.achievements.find((a) => a.id === 'first-learner')?.unlocked,
    false,
  );

  // Completing bk-seed-2 as Priya triggers newlyUnlockedForSelectedMember for 'first-mentor' without adding bonus credits
  state = { ...state, selectedMemberId: 'mem-priya' };
  const completeRes = completeBooking(state, 'mem-priya', 'bk-seed-2', NOW);
  assert.equal(completeRes.ok, true);
  state = completeRes.state!;
  assert.equal(calculateMemberBalance('mem-priya', state.transactions), 8); // 6 + 2 only, no achievement bonus

  const priyaSync = syncGamificationMap(state, gMap, NOW);
  gMap = priyaSync.map;
  assert.ok(
    priyaSync.newlyUnlockedForSelectedMember.some((a) => a.id === 'first-mentor'),
  );
  // Syncing again does not re-emit already unlocked badge
  const priyaResync = syncGamificationMap(state, gMap, NOW);
  assert.equal(priyaResync.newlyUnlockedForSelectedMember.length, 0);

  // Verify ledger transactions were untouched by gamification sync
  assert.equal(state.transactions.length, initialTxCount + 1);
  assert.equal(calculateMemberBalance('mem-aryan', state.transactions), initialAryanBalance);

  // Verify Top Rated rule: requires avg >= 4.8 AND >= 5 ratings
  // Initially Aryan has Python Basics: 68 / 14 = 4.9 -> unlocked
  const aryanBase = getMemberProgress(state, 'mem-aryan', gMap, NOW);
  assert.equal(
    aryanBase.achievements.find((a) => a.id === 'top-rated')?.unlocked,
    true,
  );
  // Rahul has Spoken English: 18 / 4 = 4.5 (4 ratings) -> locked
  assert.equal(
    rahulBase.achievements.find((a) => a.id === 'top-rated')?.unlocked,
    false,
  );

  // Build synthetic completed learning & teaching records for Ananya to test all 9 achievements + streak edge cases
  const ananyaLearningBookings = [
    // 7 consecutive days ending 2 days ago (broken current streak, longestStreakDays = 7)
    ...Array.from({ length: 7 }, (_, i) => {
      const ts = new Date(NOW - (8 - i) * DAY_MS).toISOString();
      const cats = ['Programming', 'Design', 'Music & Arts'] as const;
      return {
        id: `bk-learn-${i}`,
        offerId: `off-synth-learn-${i % 4}`,
        slotId: `slot-learn-${i}`,
        skillTitle: `Learned Skill ${i % 4}`,
        category: cats[i % 3],
        mentorId: 'mem-aryan',
        mentorName: 'Aryan',
        learnerId: 'mem-ananya',
        learnerName: 'Ananya',
        startTime: ts,
        endTime: ts,
        durationMinutes: 30 as const,
        creditCost: 2,
        status: 'Completed' as const,
        createdAt: ts,
        completedAt: ts,
      };
    }),
  ];

  const streakBroken = computeLearningStreak(ananyaLearningBookings, NOW);
  assert.equal(streakBroken.longestStreakDays, 7);
  assert.equal(streakBroken.currentStreakDays, 0);
  assert.ok(streakBroken.firstReach7Iso);

  // 20 completed teaching sessions across additional skills + 50 teaching credits earned
  const ananyaTeachingBookings = Array.from({ length: 20 }, (_, i) => {
    const ts = new Date(NOW - (25 - i) * DAY_MS).toISOString();
    return {
      id: `bk-teach-${i}`,
      offerId: i < 2 ? `off-synth-teach-${i}` : 'off-photography',
      slotId: `slot-teach-${i}`,
      skillTitle: i < 2 ? `Taught Skill ${i}` : 'Photography',
      category: 'Music & Arts' as const,
      mentorId: 'mem-ananya',
      mentorName: 'Ananya',
      learnerId: 'mem-rahul',
      learnerName: 'Rahul',
      startTime: ts,
      endTime: ts,
      durationMinutes: 30 as const,
      creditCost: 3,
      status: 'Completed' as const,
      createdAt: ts,
      completedAt: ts,
    };
  });

  const ananyaEarningTxs = ananyaTeachingBookings.map((b, i) => ({
    id: `tx-earn-synth-${i}`,
    memberId: 'mem-ananya',
    type: 'Earning' as const,
    amount: 3, // 20 * 3 = 60 credits >= 50
    relatedBookingId: b.id,
    description: `Earned from teaching: ${b.skillTitle}`,
    createdAt: b.completedAt,
  }));

  const richState = {
    ...state,
    selectedMemberId: 'mem-ananya',
    bookings: [...state.bookings, ...ananyaLearningBookings, ...ananyaTeachingBookings],
    transactions: [...state.transactions, ...ananyaEarningTxs],
  };

  const richSync = syncGamificationMap(richState, gMap, NOW);
  const ananyaProgress = getMemberProgress(richState, 'mem-ananya', richSync.map, NOW);

  // Photography had seededRatingSum 36 / 7 = 5.1? Wait: seededRatingSum 34 / 7 = 4.9 -> top-rated is also unlocked!
  for (const ach of ananyaProgress.achievements) {
    assert.equal(ach.unlocked, true, `Expected ${ach.id} to be unlocked for Ananya`);
    assert.ok(ach.unlockedAt, `Expected unlock timestamp for ${ach.id}`);
  }
  assert.equal(ananyaProgress.unlockedCount, 9);
  assert.equal(ananyaProgress.teachingCreditsEarned, 60);
  assert.equal(ananyaProgress.uniqueLearningCategories, 3);
  assert.ok(ananyaProgress.uniqueSkillsCompleted >= 5);

  // Ledger balance remains strictly 10 + sum(transactions) with 0 bonus credits from 9 badges
  assert.equal(
    calculateMemberBalance('mem-ananya', richState.transactions),
    STARTING_CREDITS + 60,
  );
});

test('gamification leaderboard: ranks members accurately across all 4 criteria', async () => {
  const { getCommunityLeaderboard, syncGamificationMap } = await import(
    './skillSwapEngine'
  );

  let state = createInitialDemoState(NOW);
  // Complete Priya's bk-seed-2 (+2 credits, 1 taught) and Rahul's future session simulated after start time
  state = completeBooking(state, 'mem-priya', 'bk-seed-2', NOW).state!;
  // Book and complete a 5-credit session taught by Riya so Riya leads teaching-credits (+5)
  state = bookSession(state, 'mem-aryan', 'off-graphic', 'slot-graphic-1', NOW).state!;
  const riyaBk = state.bookings[0];
  const afterRiyaStart = new Date(riyaBk.startTime).getTime() + 60_000;
  state = completeBooking(state, 'mem-riya', riyaBk.id, afterRiyaStart).state!;

  const gMap = syncGamificationMap(state, {}, afterRiyaStart).map;

  const byTeachingSessions = getCommunityLeaderboard(
    state,
    'teaching-sessions',
    gMap,
    afterRiyaStart,
  );
  assert.equal(byTeachingSessions.length, 5);
  assert.ok(byTeachingSessions[0].completedTeachingCount >= 1);

  const byLearningSessions = getCommunityLeaderboard(
    state,
    'learning-sessions',
    gMap,
    afterRiyaStart,
  );
  assert.equal(byLearningSessions[0].completedLearningCount, 1);

  const byMentorRatings = getCommunityLeaderboard(
    state,
    'mentor-ratings',
    gMap,
    afterRiyaStart,
  );
  // Ananya (34/7=4.9) & Aryan (68/14=4.9) sit at the top with 4.9 average rating
  assert.equal(byMentorRatings[0].mentorAverageRating, 4.9);

  const byTeachingCredits = getCommunityLeaderboard(
    state,
    'teaching-credits',
    gMap,
    afterRiyaStart,
  );
  assert.equal(byTeachingCredits[0].member.id, 'mem-riya');
  assert.equal(byTeachingCredits[0].teachingCreditsEarned, 5);
});

test('personalized discovery: scores preferences, saved skills, completed sessions, balance, and excludes owned/full offers', async () => {
  const {
    createDefaultMemberPreferences,
    getMemberRecentActivity,
    getNextUpcomingSessionForMember,
    getRecommendedOffers,
    recordRecentlyViewedOffer,
  } = await import('./skillSwapEngine');

  let state = createInitialDemoState(NOW);

  // Explicit preferred category (Music & Arts) + level (Beginner) boosts Acoustic Guitar for Aryan (and still excludes self-owned Python + full Photography)
  const prefs = {
    ...createDefaultMemberPreferences(),
    preferredCategories: ['Music & Arts' as const],
    preferredLevels: ['Beginner' as const],
  };

  const recsWithPrefs = getRecommendedOffers(state, 'mem-aryan', NOW, 4, {
    preferences: prefs,
    savedOfferIds: ['off-uiux'],
  });
  assert.equal(recsWithPrefs.length, 4);
  assert.ok(recsWithPrefs.every((r) => r.offer.mentorId !== 'mem-aryan'));
  assert.ok(recsWithPrefs.every((r) => r.offer.id !== 'off-photography'));
  assert.equal(recsWithPrefs[0].offer.id, 'off-guitar');
  assert.match(recsWithPrefs[0].reason, /music & arts/i);

  // Completing a Design session (Figma) makes other affordable Design offers rise for Aryan
  state = bookSession(state, 'mem-aryan', 'off-figma', 'slot-figma-1', NOW).state!;
  const figmaBk = state.bookings[0];
  const afterStart = new Date(figmaBk.startTime).getTime() + 60_000;
  state = completeBooking(state, 'mem-riya', figmaBk.id, afterStart).state!;

  const designRecs = getRecommendedOffers(state, 'mem-aryan', NOW, 4, {
    preferences: createDefaultMemberPreferences(),
  });
  const uiuxRec = designRecs.find((r) => r.offer.id === 'off-uiux');
  assert.ok(uiuxRec);
  assert.ok(uiuxRec.reasons.some((r) => /design/i.test(r)));

  // Recently viewed deduplication + 6-item cap
  let viewed: string[] = [];
  for (const id of ['o1', 'o2', 'o3', 'o4', 'o5', 'o6', 'o7', 'o3']) {
    viewed = recordRecentlyViewedOffer(viewed, id, 6);
  }
  assert.deepEqual(viewed, ['o3', 'o7', 'o6', 'o5', 'o4', 'o2']);

  // Next upcoming session & recent activity helpers
  const rahulActive = getNextUpcomingSessionForMember(state, 'mem-rahul', NOW);
  assert.ok(rahulActive);
  assert.equal(rahulActive.booking.id, 'bk-seed-2');
  assert.equal(rahulActive.role, 'learner');

  const afterCompleteSeed2 = completeBooking(state, 'mem-priya', 'bk-seed-2', NOW).state!;
  const rahulUpcoming = getNextUpcomingSessionForMember(afterCompleteSeed2, 'mem-rahul', NOW);
  assert.ok(rahulUpcoming);
  assert.equal(rahulUpcoming.booking.id, 'bk-seed-1');
  assert.equal(rahulUpcoming.role, 'learner');

  const aryanActivity = getMemberRecentActivity(state, 'mem-aryan', 5);
  assert.ok(aryanActivity.some((item) => item.kind === 'completion'));
  assert.ok(aryanActivity.some((item) => item.kind === 'booking'));
});

test('help centre & rule-based assistant: answers account, policy, and fallback queries deterministically', async () => {
  const {
    answerSkillSwapAssistantQuery,
    createDefaultMemberPreferences,
    HELP_FAQ_ITEMS,
  } = await import('./skillSwapEngine');

  assert.ok(HELP_FAQ_ITEMS.length >= 6);

  const state = createInitialDemoState(NOW);
  const aryan = state.members.find((m) => m.id === 'mem-aryan')!;
  const ctx = {
    state,
    member: aryan,
    balance: 10,
    activeBookingsCount: 1,
    unlockedBadgesCount: 2,
    totalBadgesCount: 9,
    preferences: createDefaultMemberPreferences(),
    nowMs: NOW,
  };

  const balanceReply = answerSkillSwapAssistantQuery('How many credits do I have?', ctx);
  assert.equal(balanceReply.isFallback, false);
  assert.match(balanceReply.answer, /10 credits/);

  const refundReply = answerSkillSwapAssistantQuery('What is the 2 hour cancellation refund?', ctx);
  assert.equal(refundReply.isFallback, false);
  assert.match(refundReply.answer, /100%/);
  assert.match(refundReply.answer, /Math\.floor/);

  const completionReply = answerSkillSwapAssistantQuery('Why can I not complete a booking?', ctx);
  assert.equal(completionReply.isFallback, false);
  assert.match(completionReply.answer, /Booked/);

  const fallbackReply = answerSkillSwapAssistantQuery('qwerty zzz unknown prompt', ctx);
  assert.equal(fallbackReply.isFallback, true);
  assert.match(fallbackReply.answer, /rule-based/i);
});



