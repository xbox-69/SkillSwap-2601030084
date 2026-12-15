import {
  AppState,
  Booking,
  Member,
  SkillOffer,
  TimeSlot,
  Transaction,
} from '../types/skillswap';

export const SCHEMA_VERSION = 1;
export const STARTING_CREDITS = 10;

const MINUTE_MS = 60_000;
const HOUR_MS = 60 * MINUTE_MS;

function roundToMinuteIso(ms: number): string {
  const date = new Date(ms);
  date.setSeconds(0, 0);
  return date.toISOString();
}

export const DEMO_MEMBERS: Member[] = [
  {
    id: 'mem-aryan',
    name: 'Aryan',
    initials: 'AR',
    roleTitle: 'Full-Stack Developer',
    bio: 'Teaches Python and modern web engineering; exploring UI design and speaking.',
    avatarColor: 'bg-indigo-600 text-white',
  },
  {
    id: 'mem-riya',
    name: 'Riya',
    initials: 'RI',
    roleTitle: 'Product Designer',
    bio: 'Designs interfaces in Figma and mentors peers in visual hierarchy.',
    avatarColor: 'bg-purple-600 text-white',
  },
  {
    id: 'mem-rahul',
    name: 'Rahul',
    initials: 'RA',
    roleTitle: 'Growth & Backend Lead',
    bio: 'Helps learners master Java architecture, marketing funnels, and English.',
    avatarColor: 'bg-violet-600 text-white',
  },
  {
    id: 'mem-priya',
    name: 'Priya',
    initials: 'PR',
    roleTitle: 'Coach & Musician',
    bio: 'Acoustic guitarist and public speaking coach focused on stage confidence.',
    avatarColor: 'bg-indigo-700 text-white',
  },
  {
    id: 'mem-ananya',
    name: 'Ananya',
    initials: 'AN',
    roleTitle: 'Data & Visual Storyteller',
    bio: 'Spreadsheet analyst and street photographer sharing practical workflows.',
    avatarColor: 'bg-fuchsia-700 text-white',
  },
];

export function createInitialDemoState(nowMs: number = Date.now()): AppState {
  const baseCreatedAt = roundToMinuteIso(nowMs - 72 * HOUR_MS);

  const offers: SkillOffer[] = [
    {
      id: 'off-python',
      title: 'Python Programming',
      description:
        'Master Python fundamentals, clean data structures, list comprehensions, and building practical automation scripts.',
      mentorId: 'mem-aryan',
      mentorName: 'Aryan',
      category: 'Programming',
      level: 'Beginner',
      durationMinutes: 60,
      creditCost: 3,
      averageRating: 4.8,
      ratingCount: 6,
      seededRatingSum: 29,
      seededRatingCount: 6,
      createdAt: baseCreatedAt,
      isActive: true,
    },
    {
      id: 'off-java',
      title: 'Java Programming',
      description:
        'Object-oriented design patterns, collections framework, exception handling, and clean Java backend structure.',
      mentorId: 'mem-rahul',
      mentorName: 'Rahul',
      category: 'Programming',
      level: 'Intermediate',
      durationMinutes: 60,
      creditCost: 4,
      averageRating: 4.7,
      ratingCount: 6,
      seededRatingSum: 28,
      seededRatingCount: 6,
      createdAt: baseCreatedAt,
      isActive: true,
    },
    {
      id: 'off-webdev',
      title: 'Web Development',
      description:
        'Build responsive React and TypeScript interfaces with semantic HTML, Tailwind layouts, and state management.',
      mentorId: 'mem-aryan',
      mentorName: 'Aryan',
      category: 'Programming',
      level: 'Intermediate',
      durationMinutes: 60,
      creditCost: 4,
      averageRating: 4.9,
      ratingCount: 8,
      seededRatingSum: 39,
      seededRatingCount: 8,
      createdAt: baseCreatedAt,
      isActive: true,
    },
    {
      id: 'off-uiux',
      title: 'UI/UX Design',
      description:
        'Practical user flows, information architecture, spacing systems, and wireframing critiques for web apps.',
      mentorId: 'mem-riya',
      mentorName: 'Riya',
      category: 'Design',
      level: 'Intermediate',
      durationMinutes: 60,
      creditCost: 3,
      averageRating: 4.9,
      ratingCount: 7,
      seededRatingSum: 34,
      seededRatingCount: 7,
      createdAt: baseCreatedAt,
      isActive: true,
    },
    {
      id: 'off-figma',
      title: 'Figma Fundamentals',
      description:
        'Auto Layout, reusable component variants, design tokens, and interactive prototyping shortcuts in Figma.',
      mentorId: 'mem-riya',
      mentorName: 'Riya',
      category: 'Design',
      level: 'Beginner',
      durationMinutes: 30,
      creditCost: 2,
      averageRating: 4.6,
      ratingCount: 5,
      seededRatingSum: 23,
      seededRatingCount: 5,
      createdAt: baseCreatedAt,
      isActive: true,
    },
    {
      id: 'off-guitar',
      title: 'Guitar Basics',
      description:
        'Essential open chords, strumming rhythms, smooth chord transitions, and playing your first acoustic song.',
      mentorId: 'mem-priya',
      mentorName: 'Priya',
      category: 'Music & Arts',
      level: 'Beginner',
      durationMinutes: 30,
      creditCost: 2,
      averageRating: 4.8,
      ratingCount: 5,
      seededRatingSum: 24,
      seededRatingCount: 5,
      createdAt: baseCreatedAt,
      isActive: true,
    },
    {
      id: 'off-excel',
      title: 'Data Analysis with Excel',
      description:
        'Pivot tables, XLOOKUP, conditional summaries, and turning raw messy CSV datasets into clear decision charts.',
      mentorId: 'mem-ananya',
      mentorName: 'Ananya',
      category: 'Data & Business',
      level: 'Intermediate',
      durationMinutes: 60,
      creditCost: 3,
      averageRating: 4.7,
      ratingCount: 6,
      seededRatingSum: 28,
      seededRatingCount: 6,
      createdAt: baseCreatedAt,
      isActive: true,
    },
    {
      id: 'off-speaking',
      title: 'Public Speaking',
      description:
        'Structure persuasive talks, pace your delivery, handle Q&A calmly, and replace filler words with strong pauses.',
      mentorId: 'mem-priya',
      mentorName: 'Priya',
      category: 'Communication',
      level: 'Beginner',
      durationMinutes: 30,
      creditCost: 2,
      averageRating: 4.9,
      ratingCount: 8,
      seededRatingSum: 39,
      seededRatingCount: 8,
      createdAt: baseCreatedAt,
      isActive: true,
    },
    {
      id: 'off-english',
      title: 'Spoken English',
      description:
        'Conversational fluency, pronunciation drills, workplace vocabulary, and confident interview storytelling.',
      mentorId: 'mem-rahul',
      mentorName: 'Rahul',
      category: 'Languages',
      level: 'Beginner',
      durationMinutes: 30,
      creditCost: 2,
      averageRating: 4.5,
      ratingCount: 4,
      seededRatingSum: 18,
      seededRatingCount: 4,
      createdAt: baseCreatedAt,
      isActive: true,
    },
    {
      id: 'off-graphic',
      title: 'Graphic Design',
      description:
        'Editorial grid systems, bold typographic pairing, poster composition, and brand identity critique.',
      mentorId: 'mem-riya',
      mentorName: 'Riya',
      category: 'Design',
      level: 'Advanced',
      durationMinutes: 60,
      creditCost: 5,
      averageRating: 5.0,
      ratingCount: 4,
      seededRatingSum: 20,
      seededRatingCount: 4,
      createdAt: baseCreatedAt,
      isActive: true,
    },
    {
      id: 'off-marketing',
      title: 'Digital Marketing',
      description:
        'SEO content strategy, landing page conversion audits, email retention flows, and attribution fundamentals.',
      mentorId: 'mem-rahul',
      mentorName: 'Rahul',
      category: 'Data & Business',
      level: 'Intermediate',
      durationMinutes: 60,
      creditCost: 3,
      averageRating: 4.6,
      ratingCount: 5,
      seededRatingSum: 23,
      seededRatingCount: 5,
      createdAt: baseCreatedAt,
      isActive: true,
    },
    {
      id: 'off-photography',
      title: 'Photography',
      description:
        'Natural light framing, exposure triangle mastery, and clean color grading for everyday portraits and street scenes.',
      mentorId: 'mem-ananya',
      mentorName: 'Ananya',
      category: 'Music & Arts',
      level: 'Beginner',
      durationMinutes: 30,
      creditCost: 2,
      averageRating: 4.9,
      ratingCount: 7,
      seededRatingSum: 34,
      seededRatingCount: 7,
      createdAt: baseCreatedAt,
      isActive: true,
    },
  ];

  // Slots include:
  // - Slots starting < 2 hours from now (e.g., +50m, +85m) for <2h cancellation tests
  // - Slots starting > 2 hours from now (e.g., +4h, +4h30m, +24h, +48h) for >=2h cancellation & adjacent booking tests
  // - Overlapping slots across offers (e.g., +4h15m on Guitar overlaps +4h00m..+4h30m on Figma)
  // - Past/started slot (-20m) backed by bk-seed-2 for immediate "Mark as Completed" testing
  // - Fully booked offer (Photography) with all future slots booked
  const slots: TimeSlot[] = [
    // Python Programming (Aryan, 60m)
    {
      id: 'slot-python-1',
      offerId: 'off-python',
      startTime: roundToMinuteIso(nowMs + 75 * MINUTE_MS), // < 2h
      isBooked: false,
    },
    {
      id: 'slot-python-2',
      offerId: 'off-python',
      startTime: roundToMinuteIso(nowMs + 5 * HOUR_MS),
      isBooked: false,
    },
    {
      id: 'slot-python-3',
      offerId: 'off-python',
      startTime: roundToMinuteIso(nowMs + 28 * HOUR_MS),
      isBooked: false,
    },

    // Java Programming (Rahul, 60m)
    {
      id: 'slot-java-1',
      offerId: 'off-java',
      startTime: roundToMinuteIso(nowMs + 90 * MINUTE_MS), // < 2h
      isBooked: false,
    },
    {
      id: 'slot-java-2',
      offerId: 'off-java',
      startTime: roundToMinuteIso(nowMs + 6 * HOUR_MS),
      isBooked: false,
    },
    {
      id: 'slot-java-3',
      offerId: 'off-java',
      startTime: roundToMinuteIso(nowMs + 30 * HOUR_MS),
      isBooked: false,
    },

    // Web Development (Aryan, 60m)
    {
      id: 'slot-webdev-1',
      offerId: 'off-webdev',
      startTime: roundToMinuteIso(nowMs + 24 * HOUR_MS),
      isBooked: false,
    },
    {
      id: 'slot-webdev-2',
      offerId: 'off-webdev',
      startTime: roundToMinuteIso(nowMs + 52 * HOUR_MS),
      isBooked: false,
    },

    // UI/UX Design (Riya, 60m)
    {
      id: 'slot-uiux-1',
      offerId: 'off-uiux',
      startTime: roundToMinuteIso(nowMs + 55 * MINUTE_MS), // < 2h
      isBooked: false,
    },
    {
      id: 'slot-uiux-2',
      offerId: 'off-uiux',
      startTime: roundToMinuteIso(nowMs + 25 * HOUR_MS),
      isBooked: false,
    },
    {
      id: 'slot-uiux-3',
      offerId: 'off-uiux',
      startTime: roundToMinuteIso(nowMs + 49 * HOUR_MS),
      isBooked: false,
    },

    // Figma Fundamentals (Riya, 30m) — +4h00m (adjacent to Public Speaking +4h30m!)
    {
      id: 'slot-figma-1',
      offerId: 'off-figma',
      startTime: roundToMinuteIso(nowMs + 4 * HOUR_MS),
      isBooked: false,
    },
    {
      id: 'slot-figma-2',
      offerId: 'off-figma',
      startTime: roundToMinuteIso(nowMs + 80 * MINUTE_MS), // < 2h
      isBooked: false,
    },
    {
      id: 'slot-figma-3',
      offerId: 'off-figma',
      startTime: roundToMinuteIso(nowMs + 29 * HOUR_MS),
      isBooked: false,
    },

    // Guitar Basics (Priya, 30m) — slot-guitar-seed started 20m ago (booked by Rahul) + future slots
    {
      id: 'slot-guitar-seed',
      offerId: 'off-guitar',
      startTime: roundToMinuteIso(nowMs - 20 * MINUTE_MS),
      isBooked: true,
      bookedByBookingId: 'bk-seed-2',
    },
    {
      id: 'slot-guitar-1',
      offerId: 'off-guitar',
      startTime: roundToMinuteIso(nowMs + 4 * HOUR_MS + 15 * MINUTE_MS), // Overlaps Figma +4h00m..+4h30m
      isBooked: false,
    },
    {
      id: 'slot-guitar-2',
      offerId: 'off-guitar',
      startTime: roundToMinuteIso(nowMs + 27 * HOUR_MS),
      isBooked: false,
    },

    // Data Analysis with Excel (Ananya, 60m)
    {
      id: 'slot-excel-1',
      offerId: 'off-excel',
      startTime: roundToMinuteIso(nowMs + 70 * MINUTE_MS), // < 2h
      isBooked: false,
    },
    {
      id: 'slot-excel-2',
      offerId: 'off-excel',
      startTime: roundToMinuteIso(nowMs + 32 * HOUR_MS),
      isBooked: false,
    },

    // Public Speaking (Priya, 30m) — +4h30m (adjacent to Figma +4h00m..+4h30m!)
    {
      id: 'slot-speaking-1',
      offerId: 'off-speaking',
      startTime: roundToMinuteIso(nowMs + 4 * HOUR_MS + 30 * MINUTE_MS),
      isBooked: false,
    },
    {
      id: 'slot-speaking-2',
      offerId: 'off-speaking',
      startTime: roundToMinuteIso(nowMs + 50 * MINUTE_MS), // < 2h
      isBooked: false,
    },
    {
      id: 'slot-speaking-3',
      offerId: 'off-speaking',
      startTime: roundToMinuteIso(nowMs + 47 * HOUR_MS),
      isBooked: false,
    },

    // Spoken English (Rahul, 30m) — includes completed historical slot + future slots
    {
      id: 'slot-english-seed',
      offerId: 'off-english',
      startTime: roundToMinuteIso(nowMs - 48 * HOUR_MS),
      isBooked: true,
      bookedByBookingId: 'bk-seed-4',
    },
    {
      id: 'slot-english-1',
      offerId: 'off-english',
      startTime: roundToMinuteIso(nowMs + 65 * MINUTE_MS), // < 2h
      isBooked: false,
    },
    {
      id: 'slot-english-2',
      offerId: 'off-english',
      startTime: roundToMinuteIso(nowMs + 22 * HOUR_MS),
      isBooked: false,
    },

    // Graphic Design (Riya, 60m, 5 credits — ideal for 5-credit refund tests!)
    {
      id: 'slot-graphic-1',
      offerId: 'off-graphic',
      startTime: roundToMinuteIso(nowMs + 60 * MINUTE_MS), // < 2h (5 -> floor(2.5) = 2 refund)
      isBooked: false,
    },
    {
      id: 'slot-graphic-2',
      offerId: 'off-graphic',
      startTime: roundToMinuteIso(nowMs + 7 * HOUR_MS), // > 2h (5 -> 5 refund)
      isBooked: false,
    },
    {
      id: 'slot-graphic-3',
      offerId: 'off-graphic',
      startTime: roundToMinuteIso(nowMs + 54 * HOUR_MS),
      isBooked: false,
    },

    // Digital Marketing (Rahul, 60m)
    {
      id: 'slot-marketing-1',
      offerId: 'off-marketing',
      startTime: roundToMinuteIso(nowMs + 100 * MINUTE_MS), // < 2h
      isBooked: false,
    },
    {
      id: 'slot-marketing-2',
      offerId: 'off-marketing',
      startTime: roundToMinuteIso(nowMs + 34 * HOUR_MS),
      isBooked: false,
    },

    // Photography (Ananya, 30m) — FULLY BOOKED (all future slots occupied by valid bookings)
    {
      id: 'slot-photo-1',
      offerId: 'off-photography',
      startTime: roundToMinuteIso(nowMs + 26 * HOUR_MS),
      isBooked: true,
      bookedByBookingId: 'bk-seed-1',
    },
    {
      id: 'slot-photo-2',
      offerId: 'off-photography',
      startTime: roundToMinuteIso(nowMs + 50 * HOUR_MS),
      isBooked: true,
      bookedByBookingId: 'bk-seed-3',
    },
  ];

  const bookings: Booking[] = [
    {
      id: 'bk-seed-1',
      offerId: 'off-photography',
      slotId: 'slot-photo-1',
      skillTitle: 'Photography',
      category: 'Music & Arts',
      mentorId: 'mem-ananya',
      mentorName: 'Ananya',
      learnerId: 'mem-rahul',
      learnerName: 'Rahul',
      startTime: roundToMinuteIso(nowMs + 26 * HOUR_MS),
      endTime: roundToMinuteIso(nowMs + 26 * HOUR_MS + 30 * MINUTE_MS),
      durationMinutes: 30,
      creditCost: 2,
      status: 'Booked',
      createdAt: roundToMinuteIso(nowMs - 4 * HOUR_MS),
    },
    {
      id: 'bk-seed-2',
      offerId: 'off-guitar',
      slotId: 'slot-guitar-seed',
      skillTitle: 'Guitar Basics',
      category: 'Music & Arts',
      mentorId: 'mem-priya',
      mentorName: 'Priya',
      learnerId: 'mem-rahul',
      learnerName: 'Rahul',
      startTime: roundToMinuteIso(nowMs - 20 * MINUTE_MS),
      endTime: roundToMinuteIso(nowMs + 10 * MINUTE_MS),
      durationMinutes: 30,
      creditCost: 2,
      status: 'Booked',
      createdAt: roundToMinuteIso(nowMs - 12 * HOUR_MS),
    },
    {
      id: 'bk-seed-3',
      offerId: 'off-photography',
      slotId: 'slot-photo-2',
      skillTitle: 'Photography',
      category: 'Music & Arts',
      mentorId: 'mem-ananya',
      mentorName: 'Ananya',
      learnerId: 'mem-priya',
      learnerName: 'Priya',
      startTime: roundToMinuteIso(nowMs + 50 * HOUR_MS),
      endTime: roundToMinuteIso(nowMs + 50 * HOUR_MS + 30 * MINUTE_MS),
      durationMinutes: 30,
      creditCost: 2,
      status: 'Booked',
      createdAt: roundToMinuteIso(nowMs - 3 * HOUR_MS),
    },
    {
      id: 'bk-seed-4',
      offerId: 'off-english',
      slotId: 'slot-english-seed',
      skillTitle: 'Spoken English',
      category: 'Languages',
      mentorId: 'mem-rahul',
      mentorName: 'Rahul',
      learnerId: 'mem-priya',
      learnerName: 'Priya',
      startTime: roundToMinuteIso(nowMs - 48 * HOUR_MS),
      endTime: roundToMinuteIso(nowMs - 48 * HOUR_MS + 30 * MINUTE_MS),
      durationMinutes: 30,
      creditCost: 2,
      status: 'Completed',
      createdAt: roundToMinuteIso(nowMs - 60 * HOUR_MS),
      completedAt: roundToMinuteIso(nowMs - 47 * HOUR_MS),
    },
  ];

  const transactions: Transaction[] = [
    {
      id: 'tx-seed-1',
      memberId: 'mem-rahul',
      type: 'Booking',
      amount: -2,
      relatedBookingId: 'bk-seed-1',
      description: 'Booked: Photography with Ananya',
      createdAt: roundToMinuteIso(nowMs - 4 * HOUR_MS),
    },
    {
      id: 'tx-seed-2',
      memberId: 'mem-rahul',
      type: 'Booking',
      amount: -2,
      relatedBookingId: 'bk-seed-2',
      description: 'Booked: Guitar Basics with Priya',
      createdAt: roundToMinuteIso(nowMs - 12 * HOUR_MS),
    },
    {
      id: 'tx-seed-3',
      memberId: 'mem-priya',
      type: 'Booking',
      amount: -2,
      relatedBookingId: 'bk-seed-3',
      description: 'Booked: Photography with Ananya',
      createdAt: roundToMinuteIso(nowMs - 3 * HOUR_MS),
    },
    {
      id: 'tx-seed-4',
      memberId: 'mem-priya',
      type: 'Booking',
      amount: -2,
      relatedBookingId: 'bk-seed-4',
      description: 'Booked: Spoken English with Rahul',
      createdAt: roundToMinuteIso(nowMs - 60 * HOUR_MS),
    },
    {
      id: 'tx-seed-5',
      memberId: 'mem-rahul',
      type: 'Earning',
      amount: 2,
      relatedBookingId: 'bk-seed-4',
      description: 'Earned from teaching: Spoken English (Priya)',
      createdAt: roundToMinuteIso(nowMs - 47 * HOUR_MS),
    },
  ];

  return {
    schemaVersion: SCHEMA_VERSION,
    selectedMemberId: 'mem-aryan',
    members: DEMO_MEMBERS,
    offers,
    slots,
    bookings,
    transactions,
    ratings: [],
  };
}
