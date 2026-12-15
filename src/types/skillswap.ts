export type SkillLevel = 'Beginner' | 'Intermediate' | 'Advanced';

export type SkillCategory =
  | 'Programming'
  | 'Design'
  | 'Music & Arts'
  | 'Data & Business'
  | 'Communication'
  | 'Languages';

export type BookingStatus = 'Booked' | 'Completed' | 'Cancelled';

export type TransactionType = 'Booking' | 'Refund' | 'Earning';

export type AppPage = 'home' | 'marketplace' | 'wallet' | 'sessions' | 'mentor';

export interface Member {
  id: string;
  name: string;
  initials: string;
  roleTitle: string;
  bio: string;
  avatarColor: string;
}

export interface SkillOffer {
  id: string;
  title: string;
  description: string;
  mentorId: string;
  mentorName: string;
  category: SkillCategory;
  level: SkillLevel;
  durationMinutes: 30 | 60;
  creditCost: number;
  averageRating: number;
  ratingCount: number;
  seededRatingSum: number;
  seededRatingCount: number;
  isActive?: boolean;
  createdAt: string;
}

export interface TimeSlot {
  id: string;
  offerId: string;
  startTime: string;
  isBooked: boolean;
  bookedByBookingId?: string;
}

export interface Booking {
  id: string;
  offerId: string;
  slotId: string;
  skillTitle: string;
  category: SkillCategory;
  mentorId: string;
  mentorName: string;
  learnerId: string;
  learnerName: string;
  startTime: string;
  endTime: string;
  durationMinutes: 30 | 60;
  creditCost: number;
  status: BookingStatus;
  createdAt: string;
  cancelledAt?: string;
  completedAt?: string;
  refundAmount?: number;
}

export interface Transaction {
  id: string;
  memberId: string;
  type: TransactionType;
  amount: number;
  relatedBookingId: string;
  description: string;
  createdAt: string;
}

export interface Rating {
  id: string;
  bookingId: string;
  offerId: string;
  learnerId: string;
  stars: number;
  comment?: string;
  createdAt: string;
}

export interface AppState {
  schemaVersion: number;
  selectedMemberId: string;
  members: Member[];
  offers: SkillOffer[];
  slots: TimeSlot[];
  bookings: Booking[];
  transactions: Transaction[];
  ratings: Rating[];
}

export interface CreateOfferInput {
  title: string;
  description: string;
  category: SkillCategory;
  level: SkillLevel;
  durationMinutes: 30 | 60;
  creditCost: number;
  slotStartTimes: string[];
}

export interface UpdateOfferInput {
  title: string;
  description: string;
  category: SkillCategory;
  level: SkillLevel;
  durationMinutes: 30 | 60;
  creditCost: number;
}

export interface OperationResult<T = AppState> {
  ok: boolean;
  error?: string;
  state?: T;
  message?: string;
  bookingId?: string;
}

export type AchievementId =
  | 'first-learner'
  | 'first-mentor'
  | 'expert-mentor'
  | 'skill-champion'
  | 'credit-master'
  | 'learning-streak'
  | 'top-rated'
  | 'knowledge-explorer'
  | 'community-hero';

export type LeaderboardCategory =
  | 'teaching-sessions'
  | 'learning-sessions'
  | 'mentor-ratings'
  | 'teaching-credits';

export interface MemberGamificationRecord {
  unlockedAt: Partial<Record<AchievementId, string>>;
}

export type GamificationStorageMap = Record<string, MemberGamificationRecord>;

export interface MemberPreferences {
  preferredCategories: SkillCategory[];
  preferredLevels: SkillLevel[];
  recentlyViewedOfferIds: string[];
  onboardingCompleted: boolean;
  onboardingCompletedAt?: string;
}

export type MemberPreferencesMap = Record<string, MemberPreferences>;


