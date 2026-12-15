import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { createInitialDemoState } from '../data/demoData';
import {
  AppPage,
  AppState,
  CreateOfferInput,
  GamificationStorageMap,
  Member,
  MemberPreferences,
  MemberPreferencesMap,
  OperationResult,
  SkillCategory,
  SkillLevel,
  UpdateOfferInput,
} from '../types/skillswap';
import {
  AchievementStatus,
  addSlotsToOffer as engineAddSlotsToOffer,
  bookSession as engineBookSession,
  calculateMemberBalance,
  cancelBooking as engineCancelBooking,
  completeBooking as engineCompleteBooking,
  createDefaultMemberPreferences,
  createSkillOffer as engineCreateSkillOffer,
  GAMIFICATION_STORAGE_KEY,
  generateId,
  getMemberProgress,
  getRecommendedOffers,
  getWalletSummary,
  isValidAppState,
  loadGamificationMap,
  loadMemberPreferencesMap,
  loadPersistedState,
  loadWishlistMap,
  MemberProgressDashboard,
  PREFERENCES_STORAGE_KEY,
  RecommendedOffer,
  recordRecentlyViewedOffer,
  removeUnbookedSlot as engineRemoveUnbookedSlot,
  saveGamificationMap,
  saveMemberPreferencesMap,
  savePersistedState,
  saveWishlistMap,
  STORAGE_KEY,
  submitRating as engineSubmitRating,
  syncGamificationMap,
  toggleSkillOfferActive as engineToggleSkillOfferActive,
  updateSkillOffer as engineUpdateSkillOffer,
  WalletSummary,
  WISHLIST_STORAGE_KEY,
  WishlistByMember,
} from '../utils/skillSwapEngine';

export type ThemeMode = 'light' | 'dark';
export type SessionsViewTab = 'sessions' | 'progress' | 'leaderboard';

export const THEME_STORAGE_KEY = 'skillswap_theme_v1';

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  title: string;
  description?: string;
}

interface SkillSwapContextValue {
  state: AppState;
  currentMember: Member;
  currentBalance: number;
  walletSummary: WalletSummary;
  gamificationMap: GamificationStorageMap;
  memberProgress: MemberProgressDashboard;
  celebratingAchievements: AchievementStatus[];
  dismissCelebration: () => void;
  activePage: AppPage;
  setActivePage: (page: AppPage) => void;
  sessionsViewTab: SessionsViewTab;
  setSessionsViewTab: (tab: SessionsViewTab) => void;
  openSessionsTab: (tab: SessionsViewTab) => void;
  theme: ThemeMode;
  toggleTheme: () => void;
  selectMember: (memberId: string) => void;
  bookSession: (offerId: string, slotId: string) => OperationResult;
  cancelBooking: (bookingId: string) => OperationResult;
  completeBooking: (bookingId: string) => OperationResult;
  submitRating: (
    bookingId: string,
    stars: number,
    comment?: string,
  ) => OperationResult;
  createOffer: (input: CreateOfferInput) => OperationResult;
  updateOffer: (offerId: string, input: UpdateOfferInput) => OperationResult;
  toggleOfferActive: (offerId: string, nextActive?: boolean) => OperationResult;
  addOfferSlots: (offerId: string, slotStartTimes: string[]) => OperationResult;
  removeOfferSlot: (offerId: string, slotId: string) => OperationResult;
  resetDemoData: () => void;
  favoriteOfferIds: string[];
  toggleFavoriteOffer: (offerId: string) => void;
  currentPreferences: MemberPreferences;
  recommendedOffers: RecommendedOffer[];
  togglePreferredCategory: (category: SkillCategory) => void;
  togglePreferredLevel: (level: SkillLevel) => void;
  clearDiscoveryPreferences: () => void;
  recordViewedSkill: (offerId: string) => void;
  completeOnboarding: () => void;
  reopenOnboarding: () => void;
  helpModalOpen: boolean;
  setHelpModalOpen: (open: boolean) => void;
  toasts: ToastMessage[];
  dismissToast: (id: string) => void;
  notify: (toast: Omit<ToastMessage, 'id'>) => void;
}

const SkillSwapContext = createContext<SkillSwapContextValue | null>(null);

function parseInitialPage(): AppPage {
  if (typeof window === 'undefined') return 'home';
  const params = new URLSearchParams(window.location.search);
  const viewParam = params.get('page');
  if (
    viewParam === 'home' ||
    viewParam === 'marketplace' ||
    viewParam === 'wallet' ||
    viewParam === 'sessions' ||
    viewParam === 'mentor'
  ) {
    return viewParam;
  }
  const hash = window.location.hash.replace('#', '');
  if (
    hash === 'home' ||
    hash === 'marketplace' ||
    hash === 'wallet' ||
    hash === 'sessions' ||
    hash === 'mentor'
  ) {
    return hash;
  }
  const pathSegment = window.location.pathname.replace(/^\/+|\/+$/g, '');
  if (
    pathSegment === 'home' ||
    pathSegment === 'marketplace' ||
    pathSegment === 'wallet' ||
    pathSegment === 'sessions' ||
    pathSegment === 'mentor'
  ) {
    return pathSegment;
  }
  return 'home';
}

function getInitialTheme(): ThemeMode {
  if (typeof window === 'undefined') return 'light';
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'light' || saved === 'dark') return saved;
    if (
      window.matchMedia &&
      window.matchMedia('(prefers-color-scheme: dark)').matches
    ) {
      return 'dark';
    }
  } catch {
    // Ignore storage read restrictions
  }
  return 'light';
}

export function SkillSwapProvider({ children }: { children: React.ReactNode }) {
  const initialBoot = useMemo(() => {
    const initialState = loadPersistedState();
    const existingGamification = loadGamificationMap();
    const synced = syncGamificationMap(initialState, existingGamification);
    saveGamificationMap(synced.map);
    return { initialState, initialGamification: synced.map };
  }, []);

  const [state, setState] = useState<AppState>(initialBoot.initialState);
  const [gamificationMap, setGamificationMap] =
    useState<GamificationStorageMap>(initialBoot.initialGamification);
  const [celebratingAchievements, setCelebratingAchievements] = useState<
    AchievementStatus[]
  >([]);
  const [activePage, setActivePageState] = useState<AppPage>(parseInitialPage);
  const [sessionsViewTab, setSessionsViewTab] =
    useState<SessionsViewTab>('sessions');
  const [theme, setTheme] = useState<ThemeMode>(getInitialTheme);
  const [wishlistByMember, setWishlistByMember] = useState<WishlistByMember>(() =>
    loadWishlistMap(),
  );
  const [preferencesByMember, setPreferencesByMember] =
    useState<MemberPreferencesMap>(() => loadMemberPreferencesMap());
  const [helpModalOpen, setHelpModalOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const actionLockRef = useRef(false);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.classList.toggle('dark', theme === 'dark');
    }
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage quota errors
    }
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const notify = useCallback(
    (toast: Omit<ToastMessage, 'id'>) => {
      const id = generateId('toast');
      setToasts((prev) => [...prev.slice(-1), { ...toast, id }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4500);
    },
    [],
  );

  const setActivePage = useCallback((page: AppPage) => {
    setActivePageState(page);
    if (typeof window !== 'undefined') {
      window.history.replaceState(null, '', `#${page}`);
      const prefersReducedMotion = window.matchMedia?.(
        '(prefers-reduced-motion: reduce)',
      ).matches;
      window.scrollTo({
        top: 0,
        behavior: prefersReducedMotion ? 'auto' : 'smooth',
      });
    }
  }, []);

  const openSessionsTab = useCallback(
    (tab: SessionsViewTab) => {
      setSessionsViewTab(tab);
      setActivePage('sessions');
    },
    [setActivePage],
  );

  const dismissCelebration = useCallback(() => {
    setCelebratingAchievements([]);
  }, []);

  // Sync activePage with URL hash changes (back/forward or direct hash navigation)
  useEffect(() => {
    const handleHashChange = () => {
      setActivePageState(parseInitialPage());
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  // Cross-tab synchronization via storage event
  useEffect(() => {
    const handleStorage = (event: StorageEvent) => {
      if (event.key === THEME_STORAGE_KEY && (event.newValue === 'light' || event.newValue === 'dark')) {
        setTheme(event.newValue);
        return;
      }
      if (event.key === WISHLIST_STORAGE_KEY) {
        setWishlistByMember(loadWishlistMap());
        return;
      }
      if (event.key === PREFERENCES_STORAGE_KEY) {
        setPreferencesByMember(loadMemberPreferencesMap());
        return;
      }
      if (event.key === GAMIFICATION_STORAGE_KEY) {
        setGamificationMap(loadGamificationMap());
        return;
      }
      if (event.key !== STORAGE_KEY || !event.newValue) return;
      try {
        const parsed = JSON.parse(event.newValue);
        if (isValidAppState(parsed)) {
          setState(parsed);
          const synced = syncGamificationMap(parsed, loadGamificationMap());
          saveGamificationMap(synced.map);
          setGamificationMap(synced.map);
        }
      } catch {
        // Ignore malformed external writes
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  const commitOperation = useCallback(
    (runner: (latestState: AppState) => OperationResult): OperationResult => {
      if (actionLockRef.current) {
        return { ok: false, error: 'An action is already in progress. Please wait.' };
      }
      actionLockRef.current = true;
      try {
        const latestState = loadPersistedState();
        const result = runner(latestState);
        if (result.ok && result.state) {
          savePersistedState(result.state);
          setState(result.state);
          const synced = syncGamificationMap(
            result.state,
            loadGamificationMap(),
          );
          saveGamificationMap(synced.map);
          setGamificationMap(synced.map);
          if (synced.newlyUnlockedForSelectedMember.length > 0) {
            setCelebratingAchievements(synced.newlyUnlockedForSelectedMember);
          }
          if (result.message) {
            notify({ type: 'success', title: 'Success', description: result.message });
          }
        } else if (!result.ok && result.error) {
          notify({ type: 'error', title: 'Action blocked', description: result.error });
        }
        return result;
      } finally {
        actionLockRef.current = false;
      }
    },
    [notify],
  );

  const selectMember = useCallback(
    (memberId: string) => {
      const latest = loadPersistedState();
      const target = latest.members.find((m) => m.id === memberId);
      if (!target) return;
      const next: AppState = { ...latest, selectedMemberId: memberId };
      savePersistedState(next);
      setState(next);
      notify({
        type: 'info',
        title: `Switched to ${target.name}`,
        description: `Active balance: ${calculateMemberBalance(target.id, next.transactions)} credits`,
      });
    },
    [notify],
  );

  const bookSession = useCallback(
    (offerId: string, slotId: string) =>
      commitOperation((latest) =>
        engineBookSession(latest, latest.selectedMemberId, offerId, slotId),
      ),
    [commitOperation],
  );

  const cancelBooking = useCallback(
    (bookingId: string) =>
      commitOperation((latest) =>
        engineCancelBooking(latest, latest.selectedMemberId, bookingId),
      ),
    [commitOperation],
  );

  const completeBooking = useCallback(
    (bookingId: string) =>
      commitOperation((latest) =>
        engineCompleteBooking(latest, latest.selectedMemberId, bookingId),
      ),
    [commitOperation],
  );

  const submitRating = useCallback(
    (bookingId: string, stars: number, comment?: string) =>
      commitOperation((latest) =>
        engineSubmitRating(
          latest,
          latest.selectedMemberId,
          bookingId,
          stars,
          comment,
        ),
      ),
    [commitOperation],
  );

  const createOffer = useCallback(
    (input: CreateOfferInput) =>
      commitOperation((latest) =>
        engineCreateSkillOffer(latest, latest.selectedMemberId, input),
      ),
    [commitOperation],
  );

  const updateOffer = useCallback(
    (offerId: string, input: UpdateOfferInput) =>
      commitOperation((latest) =>
        engineUpdateSkillOffer(latest, latest.selectedMemberId, offerId, input),
      ),
    [commitOperation],
  );

  const toggleOfferActive = useCallback(
    (offerId: string, nextActive?: boolean) =>
      commitOperation((latest) =>
        engineToggleSkillOfferActive(
          latest,
          latest.selectedMemberId,
          offerId,
          nextActive,
        ),
      ),
    [commitOperation],
  );

  const addOfferSlots = useCallback(
    (offerId: string, slotStartTimes: string[]) =>
      commitOperation((latest) =>
        engineAddSlotsToOffer(
          latest,
          latest.selectedMemberId,
          offerId,
          slotStartTimes,
        ),
      ),
    [commitOperation],
  );

  const removeOfferSlot = useCallback(
    (offerId: string, slotId: string) =>
      commitOperation((latest) =>
        engineRemoveUnbookedSlot(
          latest,
          latest.selectedMemberId,
          offerId,
          slotId,
        ),
      ),
    [commitOperation],
  );

  const resetDemoData = useCallback(() => {
    const fresh = createInitialDemoState();
    savePersistedState(fresh);
    setState(fresh);
    const synced = syncGamificationMap(fresh, {});
    saveGamificationMap(synced.map);
    setGamificationMap(synced.map);
    setCelebratingAchievements([]);
    const emptyWishlist: WishlistByMember = {};
    saveWishlistMap(emptyWishlist);
    setWishlistByMember(emptyWishlist);
    const emptyPrefs: MemberPreferencesMap = {};
    saveMemberPreferencesMap(emptyPrefs);
    setPreferencesByMember(emptyPrefs);
    notify({
      type: 'success',
      title: 'Demo data restored',
      description:
        'All members, 12 skill offers, slots, bookings, and ledger transactions have been reset.',
    });
  }, [notify]);

  const favoriteOfferIds = useMemo(
    () => wishlistByMember[state.selectedMemberId] ?? [],
    [wishlistByMember, state.selectedMemberId],
  );

  const currentPreferences = useMemo<MemberPreferences>(
    () =>
      preferencesByMember[state.selectedMemberId] ??
      createDefaultMemberPreferences(),
    [preferencesByMember, state.selectedMemberId],
  );

  const updateMemberPreferences = useCallback(
    (updater: (prev: MemberPreferences) => MemberPreferences) => {
      const latestMap = loadMemberPreferencesMap();
      const memberId = state.selectedMemberId;
      const existing = latestMap[memberId] ?? createDefaultMemberPreferences();
      const updated = updater(existing);
      const nextMap: MemberPreferencesMap = {
        ...latestMap,
        [memberId]: updated,
      };
      saveMemberPreferencesMap(nextMap);
      setPreferencesByMember(nextMap);
    },
    [state.selectedMemberId],
  );

  const togglePreferredCategory = useCallback(
    (category: SkillCategory) => {
      updateMemberPreferences((prev) => {
        const exists = prev.preferredCategories.includes(category);
        return {
          ...prev,
          preferredCategories: exists
            ? prev.preferredCategories.filter((c) => c !== category)
            : [...prev.preferredCategories, category],
        };
      });
    },
    [updateMemberPreferences],
  );

  const togglePreferredLevel = useCallback(
    (level: SkillLevel) => {
      updateMemberPreferences((prev) => {
        const exists = prev.preferredLevels.includes(level);
        return {
          ...prev,
          preferredLevels: exists
            ? prev.preferredLevels.filter((l) => l !== level)
            : [...prev.preferredLevels, level],
        };
      });
    },
    [updateMemberPreferences],
  );

  const clearDiscoveryPreferences = useCallback(() => {
    updateMemberPreferences((prev) => ({
      ...prev,
      preferredCategories: [],
      preferredLevels: [],
    }));
  }, [updateMemberPreferences]);

  const recordViewedSkill = useCallback(
    (offerId: string) => {
      updateMemberPreferences((prev) => ({
        ...prev,
        recentlyViewedOfferIds: recordRecentlyViewedOffer(
          prev.recentlyViewedOfferIds,
          offerId,
          6,
        ),
      }));
    },
    [updateMemberPreferences],
  );

  const completeOnboarding = useCallback(() => {
    updateMemberPreferences((prev) => ({
      ...prev,
      onboardingCompleted: true,
      onboardingCompletedAt: new Date().toISOString(),
    }));
  }, [updateMemberPreferences]);

  const reopenOnboarding = useCallback(() => {
    updateMemberPreferences((prev) => ({
      ...prev,
      onboardingCompleted: false,
    }));
  }, [updateMemberPreferences]);

  const toggleFavoriteOffer = useCallback(
    (offerId: string) => {
      const latestMap = loadWishlistMap();
      const memberId = state.selectedMemberId;
      const currentList = latestMap[memberId] ?? [];
      const exists = currentList.includes(offerId);
      const updatedList = exists
        ? currentList.filter((id) => id !== offerId)
        : [offerId, ...currentList];
      const nextMap: WishlistByMember = {
        ...latestMap,
        [memberId]: updatedList,
      };
      saveWishlistMap(nextMap);
      setWishlistByMember(nextMap);

      const offer = state.offers.find((o) => o.id === offerId);
      const memberName =
        state.members.find((m) => m.id === memberId)?.name ?? 'your';
      notify({
        type: 'info',
        title: exists ? 'Removed from wishlist' : 'Saved to wishlist',
        description: offer
          ? `${offer.title} ${exists ? 'removed from' : 'added to'} ${memberName}'s favourites.`
          : undefined,
      });
    },
    [state.selectedMemberId, state.offers, state.members, notify],
  );

  const currentMember = useMemo(
    () =>
      state.members.find((m) => m.id === state.selectedMemberId) ??
      state.members[0],
    [state.members, state.selectedMemberId],
  );

  const currentBalance = useMemo(
    () => calculateMemberBalance(currentMember.id, state.transactions),
    [currentMember.id, state.transactions],
  );

  const walletSummary = useMemo(
    () => getWalletSummary(currentMember.id, state.transactions),
    [currentMember.id, state.transactions],
  );

  const memberProgress = useMemo(
    () => getMemberProgress(state, currentMember.id, gamificationMap),
    [state, currentMember.id, gamificationMap],
  );

  const recommendedOffers = useMemo(
    () =>
      getRecommendedOffers(state, currentMember.id, Date.now(), 4, {
        preferences: currentPreferences,
        savedOfferIds: favoriteOfferIds,
      }),
    [state, currentMember.id, currentPreferences, favoriteOfferIds],
  );

  const value = useMemo<SkillSwapContextValue>(
    () => ({
      state,
      currentMember,
      currentBalance,
      walletSummary,
      gamificationMap,
      memberProgress,
      celebratingAchievements,
      dismissCelebration,
      activePage,
      setActivePage,
      sessionsViewTab,
      setSessionsViewTab,
      openSessionsTab,
      theme,
      toggleTheme,
      selectMember,
      bookSession,
      cancelBooking,
      completeBooking,
      submitRating,
      createOffer,
      updateOffer,
      toggleOfferActive,
      addOfferSlots,
      removeOfferSlot,
      resetDemoData,
      favoriteOfferIds,
      toggleFavoriteOffer,
      currentPreferences,
      recommendedOffers,
      togglePreferredCategory,
      togglePreferredLevel,
      clearDiscoveryPreferences,
      recordViewedSkill,
      completeOnboarding,
      reopenOnboarding,
      helpModalOpen,
      setHelpModalOpen,
      toasts,
      dismissToast,
      notify,
    }),
    [
      state,
      currentMember,
      currentBalance,
      walletSummary,
      gamificationMap,
      memberProgress,
      celebratingAchievements,
      dismissCelebration,
      activePage,
      setActivePage,
      sessionsViewTab,
      openSessionsTab,
      theme,
      toggleTheme,
      selectMember,
      bookSession,
      cancelBooking,
      completeBooking,
      submitRating,
      createOffer,
      updateOffer,
      toggleOfferActive,
      addOfferSlots,
      removeOfferSlot,
      resetDemoData,
      favoriteOfferIds,
      toggleFavoriteOffer,
      currentPreferences,
      recommendedOffers,
      togglePreferredCategory,
      togglePreferredLevel,
      clearDiscoveryPreferences,
      recordViewedSkill,
      completeOnboarding,
      reopenOnboarding,
      helpModalOpen,
      toasts,
      dismissToast,
      notify,
    ],
  );

  return (
    <SkillSwapContext.Provider value={value}>
      {children}
    </SkillSwapContext.Provider>
  );
}

export function useSkillSwap(): SkillSwapContextValue {
  const ctx = useContext(SkillSwapContext);
  if (!ctx) {
    throw new Error('useSkillSwap must be used inside SkillSwapProvider');
  }
  return ctx;
}
