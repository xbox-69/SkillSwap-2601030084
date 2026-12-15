import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Calendar,
  CalendarCheck2,
  Check,
  CheckCircle2,
  Clock,
  Coins,
  Globe,
  Info,
  ShieldCheck,
  Star,
  X,
} from 'lucide-react';
import { useSkillSwap } from '../context/SkillSwapContext';
import { SkillOffer, TimeSlot } from '../types/skillswap';
import {
  calculateCancellationRefund,
  formatDateTime,
  formatTimeRemaining,
  getActiveLearnerBookingCount,
  getOpenFutureSlotsForOffer,
  getSlotEndTime,
  isOfferActive,
  MAX_ACTIVE_BOOKINGS,
  rangesOverlap,
} from '../utils/skillSwapEngine';
import { useAccessibleModal } from '../utils/useAccessibleModal';
import { CategoryIcon } from './CategoryIcon';

interface BookingModalProps {
  offer: SkillOffer;
  initialSlotId?: string;
  onClose: () => void;
}

type ModalStep = 1 | 2 | 3 | 'confirmed';

interface DateGroup {
  dateKey: string;
  label: string;
  slots: TimeSlot[];
}

function getDateKey(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'invalid';
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function formatDateChip(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'Invalid';
  return d.toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
}

function formatTimeOnly(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'Invalid';
  return d.toLocaleTimeString(undefined, {
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function BookingModal({
  offer,
  initialSlotId,
  onClose,
}: BookingModalProps) {
  const { state, currentMember, currentBalance, bookSession, setActivePage } =
    useSkillSwap();

  const currentOffer = useMemo(
    () => state.offers.find((o) => o.id === offer.id) ?? offer,
    [state.offers, offer],
  );

  const dialogRef = useRef<HTMLDivElement>(null);
  useAccessibleModal(true, onClose, dialogRef);

  const localTimezone = useMemo(
    () => Intl.DateTimeFormat().resolvedOptions().timeZone || 'Local Time',
    [],
  );

  const openSlots = useMemo(
    () => getOpenFutureSlotsForOffer(currentOffer.id, state.slots),
    [currentOffer.id, state.slots],
  );

  const allOfferSlots = useMemo(
    () =>
      state.slots
        .filter((s) => s.offerId === currentOffer.id)
        .slice()
        .sort(
          (a, b) =>
            new Date(a.startTime).getTime() - new Date(b.startTime).getTime(),
        ),
    [currentOffer.id, state.slots],
  );

  const dateGroups = useMemo<DateGroup[]>(() => {
    const map = new Map<string, DateGroup>();
    for (const slot of allOfferSlots) {
      const key = getDateKey(slot.startTime);
      const existing = map.get(key);
      if (existing) {
        existing.slots.push(slot);
      } else {
        map.set(key, {
          dateKey: key,
          label: formatDateChip(slot.startTime),
          slots: [slot],
        });
      }
    }
    return Array.from(map.values());
  }, [allOfferSlots]);

  const activeBookingCount = useMemo(
    () => getActiveLearnerBookingCount(currentMember.id, state.bookings),
    [currentMember.id, state.bookings],
  );

  const mentor = useMemo(
    () => state.members.find((m) => m.id === currentOffer.mentorId),
    [state.members, currentOffer.mentorId],
  );

  const [step, setStep] = useState<ModalStep>(1);
  const [selectedDateKey, setSelectedDateKey] = useState<string>('ALL');
  const [selectedSlotId, setSelectedSlotId] = useState<string>(() => {
    if (initialSlotId && openSlots.some((s) => s.id === initialSlotId)) {
      return initialSlotId;
    }
    return openSlots[0]?.id ?? '';
  });
  const [confirmedBookingId, setConfirmedBookingId] = useState<string | null>(
    null,
  );
  const [confirmedSlotSnapshot, setConfirmedSlotSnapshot] =
    useState<TimeSlot | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);

  useEffect(() => {
    if (
      step !== 'confirmed' &&
      openSlots.length > 0 &&
      !openSlots.some((s) => s.id === selectedSlotId)
    ) {
      setSelectedSlotId(openSlots[0].id);
    }
  }, [openSlots, selectedSlotId, step]);

  useEffect(() => {
    if (
      initialSlotId &&
      openSlots.some((s) => s.id === initialSlotId)
    ) {
      setSelectedSlotId(initialSlotId);
      setSelectedDateKey('ALL');
    }
  }, [initialSlotId, openSlots]);

  const visibleSlots = useMemo(() => {
    if (selectedDateKey === 'ALL') return allOfferSlots;
    return allOfferSlots.filter(
      (slot) => getDateKey(slot.startTime) === selectedDateKey,
    );
  }, [allOfferSlots, selectedDateKey]);

  const selectedSlot = useMemo(
    () => openSlots.find((s) => s.id === selectedSlotId) ?? null,
    [openSlots, selectedSlotId],
  );

  const slotOverlapMap = useMemo(() => {
    const conflicts = new Map<string, string>();
    for (const slot of allOfferSlots) {
      const sStart = new Date(slot.startTime).getTime();
      const sEnd = sStart + currentOffer.durationMinutes * 60_000;
      for (const existing of state.bookings) {
        if (existing.status !== 'Booked') continue;
        const eStart = new Date(existing.startTime).getTime();
        const eEnd = new Date(existing.endTime).getTime();
        if (!rangesOverlap(sStart, sEnd, eStart, eEnd)) continue;
        if (
          existing.learnerId === currentMember.id ||
          existing.mentorId === currentMember.id
        ) {
          conflicts.set(
            slot.id,
            `Overlaps your booked session "${existing.skillTitle}"`,
          );
          break;
        }
        if (
          existing.mentorId === currentOffer.mentorId ||
          existing.learnerId === currentOffer.mentorId
        ) {
          conflicts.set(
            slot.id,
            `${currentOffer.mentorName} has another session at this time`,
          );
          break;
        }
      }
    }
    return conflicts;
  }, [
    allOfferSlots,
    currentOffer.durationMinutes,
    currentOffer.mentorId,
    currentOffer.mentorName,
    state.bookings,
    currentMember.id,
  ]);

  const selectedSlotOverlap = selectedSlot
    ? slotOverlapMap.get(selectedSlot.id) ?? null
    : null;

  const cancellationPreview = useMemo(() => {
    if (!selectedSlot) return null;
    return calculateCancellationRefund({
      creditCost: currentOffer.creditCost,
      startTime: selectedSlot.startTime,
    });
  }, [selectedSlot, currentOffer.creditCost]);

  const remainingBalance = currentBalance - currentOffer.creditCost;
  const isOwner = currentOffer.mentorId === currentMember.id;
  const isPaused = !isOfferActive(currentOffer);
  const hasInsufficientCredits = remainingBalance < 0;
  const atMaxBookings = activeBookingCount >= MAX_ACTIVE_BOOKINGS;

  const handleConfirmBooking = () => {
    if (submittingRef.current || submitting) return;
    setErrorMsg(null);

    if (!selectedSlot) {
      setErrorMsg('Please select an available future time slot first.');
      setStep(2);
      return;
    }

    submittingRef.current = true;
    setSubmitting(true);
    try {
      const slotSnapshot = selectedSlot;
      const result = bookSession(currentOffer.id, selectedSlot.id);
      if (!result.ok) {
        setErrorMsg(result.error ?? 'Unable to complete booking.');
      } else {
        setConfirmedSlotSnapshot(slotSnapshot);
        setConfirmedBookingId(result.bookingId ?? 'Confirmed');
        setStep('confirmed');
      }
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  const stepsMeta = [
    { num: 1 as const, label: 'Skill Details' },
    { num: 2 as const, label: 'Select Time Slot' },
    { num: 3 as const, label: 'Confirm Booking' },
  ];

  const nowMs = Date.now();

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="booking-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="animate-modal-enter w-full max-w-2xl max-h-[92vh] overflow-y-auto rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl focus:outline-none"
      >
        {/* Sticky Modal Header + Stepper */}
        <div className="sticky top-0 z-10 border-b border-slate-200/80 dark:border-slate-800 px-6 py-4 bg-[#F8FAFC] dark:bg-slate-950/85 backdrop-blur-md">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <CategoryIcon category={currentOffer.category} size="sm" />
              <div className="min-w-0">
                <p className="text-xs font-medium text-[#4F46E5] dark:text-indigo-400">
                  {currentOffer.category} · {currentOffer.level}
                </p>
                <h2
                  id="booking-modal-title"
                  className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white truncate"
                >
                  {step === 'confirmed'
                    ? 'Booking Confirmed'
                    : `Book ${currentOffer.title}`}
                </h2>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close booking dialog"
              className="rounded-lg p-1.5 text-slate-500 dark:text-slate-400 hover:bg-white dark:hover:bg-slate-800 hover:text-slate-700 dark:hover:text-slate-200 transition-colors shrink-0"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>

          {step !== 'confirmed' && (
            <nav
              aria-label="Booking steps"
              className="mt-4 grid grid-cols-3 gap-2"
            >
              {stepsMeta.map((s) => {
                const isCurrent = step === s.num;
                const isDone = step > s.num;
                const canJump =
                  s.num === 1 ||
                  (s.num === 2 && !isOwner) ||
                  (s.num === 3 && !isOwner && Boolean(selectedSlot));
                return (
                  <button
                    key={s.num}
                    type="button"
                    disabled={!canJump}
                    onClick={() => {
                      if (canJump) {
                        setErrorMsg(null);
                        setStep(s.num);
                      }
                    }}
                    className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-left text-xs font-semibold transition-colors ${
                      isCurrent
                        ? 'border-[#6366F1] bg-indigo-50/80 dark:bg-[#6366F1]/15 text-[#4F46E5] dark:text-indigo-300'
                        : isDone
                          ? 'border-emerald-200 dark:border-emerald-900/50 bg-emerald-50/60 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                          : 'border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-500 dark:text-slate-400 disabled:opacity-60'
                    }`}
                  >
                    <span
                      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${
                        isCurrent
                          ? 'bg-[#4F46E5] text-white'
                          : isDone
                            ? 'bg-[#047857] text-white'
                            : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {isDone ? <Check className="h-3 w-3" aria-hidden="true" /> : s.num}
                    </span>
                    <span className="truncate">{s.label}</span>
                  </button>
                );
              })}
            </nav>
          )}
        </div>

        {/* Step 1: Skill Details */}
        {step === 1 && (
          <div className="p-6 space-y-5">
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {currentOffer.description}
            </p>

            {/* Mentor Card */}
            <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-950/50 p-4 flex items-start gap-3.5">
              <span
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-xs font-bold ${
                  mentor?.avatarColor ?? 'bg-[#4F46E5] text-white'
                }`}
                aria-hidden="true"
              >
                {mentor?.initials ?? currentOffer.mentorName.slice(0, 2).toUpperCase()}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-bold text-slate-900 dark:text-white">
                      {currentOffer.mentorName}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {mentor?.roleTitle ?? 'Peer Mentor'}
                    </p>
                  </div>
                  <div className="inline-flex items-center gap-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 px-2.5 py-1 text-xs font-semibold text-slate-800 dark:text-slate-200">
                    <Star
                      className="h-3.5 w-3.5 fill-amber-400 text-amber-400"
                      aria-hidden="true"
                    />
                    <span className="font-mono tabular-nums">
                      {currentOffer.ratingCount > 0
                        ? currentOffer.averageRating.toFixed(1)
                        : 'New'}
                    </span>
                    <span className="text-slate-500 dark:text-slate-400 font-normal">
                      ({currentOffer.ratingCount})
                    </span>
                  </div>
                </div>
                {mentor?.bio && (
                  <p className="mt-2 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    {mentor.bio}
                  </p>
                )}
              </div>
            </div>

            {/* Session Metrics Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-950/40 p-3">
                <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5 text-[#6366F1]" aria-hidden="true" />
                  Duration
                </p>
                <p className="mt-1 text-sm font-bold text-slate-900 dark:text-white tabular-nums">
                  {currentOffer.durationMinutes} min
                </p>
              </div>
              <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-950/40 p-3">
                <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 flex items-center gap-1">
                  <Coins className="h-3.5 w-3.5 text-[#8B5CF6]" aria-hidden="true" />
                  Credit Cost
                </p>
                <p className="mt-1 text-sm font-bold font-mono text-[#4F46E5] dark:text-indigo-400 tabular-nums">
                  {currentOffer.creditCost} {currentOffer.creditCost === 1 ? 'credit' : 'credits'}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-950/40 p-3">
                <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 flex items-center gap-1">
                  <Calendar className="h-3.5 w-3.5 text-[#047857] dark:text-emerald-400" aria-hidden="true" />
                  Open Slots
                </p>
                <p className="mt-1 text-sm font-bold font-mono text-slate-900 dark:text-white tabular-nums">
                  {openSlots.length} available
                </p>
              </div>
              <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-950/40 p-3">
                <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 flex items-center gap-1">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#6366F1]" aria-hidden="true" />
                  Active Limit
                </p>
                <p className="mt-1 text-sm font-bold font-mono text-slate-900 dark:text-white tabular-nums">
                  {activeBookingCount} / {MAX_ACTIVE_BOOKINGS} used
                </p>
              </div>
            </div>

            {(isOwner || isPaused || hasInsufficientCredits || atMaxBookings) && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50/80 dark:bg-amber-500/10 p-3.5 text-xs text-amber-900 dark:text-amber-300"
              >
                <AlertCircle
                  className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <span>
                  {isOwner
                    ? 'You are the mentor for this skill offer. Self-booking is disabled.'
                    : isPaused
                      ? 'This skill offer is currently paused by the mentor and cannot accept new bookings.'
                      : atMaxBookings
                        ? `You already have ${activeBookingCount} active booked sessions (maximum ${MAX_ACTIVE_BOOKINGS}). Cancel or complete a session before booking another.`
                        : `Insufficient credits: this session costs ${currentOffer.creditCost} credits, and your balance is ${currentBalance}.`}
                </span>
              </div>
            )}

            <div className="flex items-center justify-end gap-3 pt-1">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-2.5 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                data-testid="booking-next-step1"
                disabled={isOwner || isPaused || openSlots.length === 0}
                onClick={() => {
                  setErrorMsg(null);
                  setStep(2);
                }}
                className="inline-flex items-center gap-2 rounded-xl bg-[#4F46E5] px-5 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-[#4338CA] disabled:bg-slate-300 dark:disabled:bg-slate-700 disabled:text-slate-600 dark:disabled:text-slate-400 disabled:cursor-not-allowed transition-colors"
              >
                Select Time Slot
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}

        {/* Step 2: Select Time Slot */}
        {step === 2 && (
          <div className="p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Choose a session date &amp; time
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Available slots can be selected; booked or past slots are shown for clarity.
                </p>
              </div>
              <span
                data-testid="booking-timezone"
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-950 px-2.5 py-1 text-xs font-medium text-slate-600 dark:text-slate-300"
              >
                <Globe className="h-3.5 w-3.5 text-[#6366F1]" aria-hidden="true" />
                {localTimezone}
              </span>
            </div>

            {/* Date Picker Filter Chips */}
            {dateGroups.length > 1 && (
              <div
                role="group"
                aria-label="Filter slots by date"
                className="flex flex-wrap items-center gap-1.5"
              >
                <button
                  type="button"
                  onClick={() => setSelectedDateKey('ALL')}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                    selectedDateKey === 'ALL'
                      ? 'bg-[#4F46E5] text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-700'
                  }`}
                >
                  All Dates ({allOfferSlots.length})
                </button>
                {dateGroups.map((group) => {
                  const openInGroup = group.slots.filter(
                    (s) =>
                      !s.isBooked && new Date(s.startTime).getTime() > nowMs,
                  ).length;
                  const active = selectedDateKey === group.dateKey;
                  return (
                    <button
                      key={group.dateKey}
                      type="button"
                      onClick={() => setSelectedDateKey(group.dateKey)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                        active
                          ? 'bg-[#4F46E5] text-white'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-700'
                      }`}
                    >
                      {group.label}{' '}
                      <span className="opacity-75 font-mono">
                        ({openInGroup})
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Slot Cards */}
            {visibleSlots.length === 0 ? (
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/50 p-5 text-center text-sm text-slate-600 dark:text-slate-400">
                No time slots exist for this date filter.
              </div>
            ) : (
              <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                {visibleSlots.map((slot) => {
                  const startMs = new Date(slot.startTime).getTime();
                  const isPast = Number.isNaN(startMs) || startMs <= nowMs;
                  const isBooked = slot.isBooked;
                  const isAvailable = !isBooked && !isPast;
                  const isSelected = isAvailable && selectedSlotId === slot.id;
                  const endIso = getSlotEndTime(
                    slot.startTime,
                    currentOffer.durationMinutes,
                  );
                  const overlapReason = slotOverlapMap.get(slot.id);

                  return (
                    <label
                      key={slot.id}
                      data-testid={`booking-slot-option-${slot.id}`}
                      className={`flex items-center justify-between gap-3 rounded-xl border p-3.5 transition-colors ${
                        !isAvailable
                          ? 'border-slate-200/70 dark:border-slate-800/70 bg-slate-50/70 dark:bg-slate-950/40 opacity-65 cursor-not-allowed'
                          : isSelected
                            ? 'border-[#6366F1] bg-indigo-50/80 dark:bg-[#6366F1]/15 cursor-pointer'
                            : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950/40 hover:border-[#6366F1]/50 cursor-pointer'
                      }`}
                    >
                      <span className="flex items-center gap-3 min-w-0">
                        <input
                          type="radio"
                          name="booking-slot"
                          value={slot.id}
                          disabled={!isAvailable}
                          checked={isSelected}
                          onChange={() => {
                            if (!isAvailable) return;
                            setSelectedSlotId(slot.id);
                            setErrorMsg(null);
                          }}
                          className="h-4 w-4 accent-[#6366F1]"
                        />
                        <span className="min-w-0">
                          <span className="block text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                            {formatDateTime(slot.startTime)} –{' '}
                            {formatTimeOnly(endIso)}
                          </span>
                          {overlapReason && isAvailable && (
                            <span className="block text-[11px] font-medium text-amber-700 dark:text-amber-400">
                              Conflict: {overlapReason}
                            </span>
                          )}
                        </span>
                      </span>

                      <span className="flex items-center gap-2 shrink-0">
                        {isBooked ? (
                          <span className="rounded-md bg-slate-200 dark:bg-slate-800 px-2 py-0.5 text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                            Booked
                          </span>
                        ) : isPast ? (
                          <span className="rounded-md bg-slate-200 dark:bg-slate-800 px-2 py-0.5 text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                            Unavailable
                          </span>
                        ) : (
                          <>
                            <span className="rounded-md bg-emerald-50 dark:bg-emerald-500/15 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                              Available
                            </span>
                            <span className="font-mono text-xs text-[#4F46E5] dark:text-indigo-400 whitespace-nowrap">
                              {formatTimeRemaining(slot.startTime)}
                            </span>
                          </>
                        )}
                      </span>
                    </label>
                  );
                })}
              </div>
            )}

            {selectedSlotOverlap && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50/80 dark:bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-900 dark:text-amber-300"
              >
                <AlertCircle
                  className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <span>
                  Schedule conflict: {selectedSlotOverlap}. Please choose another open slot.
                </span>
              </div>
            )}

            {cancellationPreview && (
              <div
                className={`flex items-start gap-2 rounded-xl border px-3.5 py-2.5 text-xs ${
                  cancellationPreview.policy === 'half'
                    ? 'border-amber-200 dark:border-amber-900/60 bg-amber-50/70 dark:bg-amber-500/10 text-amber-900 dark:text-amber-300'
                    : 'border-slate-200 dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-950/60 text-slate-600 dark:text-slate-400'
                }`}
              >
                <Info
                  className={`h-3.5 w-3.5 shrink-0 mt-0.5 ${
                    cancellationPreview.policy === 'half'
                      ? 'text-amber-600 dark:text-amber-400'
                      : 'text-[#6366F1] dark:text-indigo-400'
                  }`}
                  aria-hidden="true"
                />
                <span>
                  {cancellationPreview.policy === 'half'
                    ? `Starts in under 2 hours: cancelling later refunds 50% (${cancellationPreview.refundAmount} ${cancellationPreview.refundAmount === 1 ? 'credit' : 'credits'}).`
                    : 'Starts 2+ hours away: cancelling at least 2 hours before start gives a 100% refund.'}
                </span>
              </div>
            )}

            <div className="flex items-center justify-between gap-3 pt-1">
              <button
                type="button"
                onClick={() => {
                  setErrorMsg(null);
                  setStep(1);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-2.5 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                Back
              </button>
              <button
                type="button"
                data-testid="booking-next-step2"
                disabled={!selectedSlot}
                onClick={() => {
                  setErrorMsg(null);
                  setStep(3);
                }}
                className="inline-flex items-center gap-2 rounded-xl bg-[#4F46E5] px-5 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-[#4338CA] disabled:bg-slate-300 dark:disabled:bg-slate-700 disabled:text-slate-600 dark:disabled:text-slate-400 disabled:cursor-not-allowed transition-colors"
              >
                Review &amp; Confirm
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}

        {/* Step 3: Confirm Booking */}
        {step === 3 && selectedSlot && (
          <div className="p-6 space-y-5">
            <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-950/50 p-4 space-y-3 text-sm">
              <div className="flex items-center justify-between gap-4">
                <span className="text-slate-500 dark:text-slate-400">Skill</span>
                <span className="font-semibold text-slate-900 dark:text-white text-right">
                  {currentOffer.title}
                </span>
              </div>
              <div className="flex items-center justify-between gap-4">
                <span className="text-slate-500 dark:text-slate-400">Mentor</span>
                <span className="font-semibold text-slate-900 dark:text-white">
                  {currentOffer.mentorName}
                </span>
              </div>
              <div className="flex items-center justify-between gap-4">
                <span className="text-slate-500 dark:text-slate-400">
                  Date &amp; Time
                </span>
                <span className="font-semibold text-slate-900 dark:text-white text-right tabular-nums">
                  {formatDateTime(selectedSlot.startTime)} –{' '}
                  {formatTimeOnly(
                    getSlotEndTime(
                      selectedSlot.startTime,
                      currentOffer.durationMinutes,
                    ),
                  )}
                </span>
              </div>
              <div className="flex items-center justify-between gap-4">
                <span className="text-slate-500 dark:text-slate-400">
                  Timezone &amp; Duration
                </span>
                <span className="text-slate-700 dark:text-slate-300 text-right tabular-nums">
                  {localTimezone} · {currentOffer.durationMinutes} min
                </span>
              </div>
            </div>

            {/* Credit Balance Breakdown */}
            <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-950/40 p-4 space-y-2.5 text-sm">
              <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 pb-2 border-b border-slate-100 dark:border-slate-800">
                <span>Active Learner Bookings</span>
                <span className="font-mono font-semibold text-slate-700 dark:text-slate-300 tabular-nums">
                  {activeBookingCount} / {MAX_ACTIVE_BOOKINGS} used
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-600 dark:text-slate-400">
                  Current Wallet Balance ({currentMember.name})
                </span>
                <span className="font-mono font-semibold text-slate-900 dark:text-white tabular-nums">
                  {currentBalance} credits
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-600 dark:text-slate-400">
                  Credit Deduction
                </span>
                <span className="font-mono font-semibold text-red-600 dark:text-red-400 tabular-nums">
                  -{currentOffer.creditCost} credits
                </span>
              </div>
              <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                <span className="font-semibold text-slate-900 dark:text-white">
                  Remaining Balance After Booking
                </span>
                <span
                  data-testid="booking-remaining-balance"
                  className={`font-mono font-bold tabular-nums ${
                    hasInsufficientCredits
                      ? 'text-red-600 dark:text-red-400'
                      : 'text-[#047857] dark:text-emerald-400'
                  }`}
                >
                  {remainingBalance} credits
                </span>
              </div>
            </div>

            {/* Cancellation & Refund Policy */}
            <div className="rounded-xl border border-indigo-200/70 dark:border-indigo-900/50 bg-indigo-50/50 dark:bg-[#6366F1]/10 p-3.5 text-xs text-slate-700 dark:text-slate-300 space-y-1">
              <p className="font-semibold text-[#4F46E5] dark:text-indigo-300">
                Cancellation &amp; Refund Policy
              </p>
              <p>
                Cancel 2 or more hours before session start for a 100% credit refund and automatic slot reopening. Cancelling under 2 hours before start refunds{' '}
                <code className="font-mono">Math.floor(cost × 0.5)</code> credits.
              </p>
            </div>

            {(errorMsg || isOwner || isPaused || hasInsufficientCredits || atMaxBookings || selectedSlotOverlap) && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-500/10 p-3.5 text-xs text-red-800 dark:text-red-300"
              >
                <AlertCircle
                  className="h-4 w-4 text-red-600 dark:text-red-400 shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <span>
                  {errorMsg ??
                    (isOwner
                      ? 'You are the mentor for this offer. Self-booking is disabled.'
                      : isPaused
                        ? 'This skill offer is currently paused by the mentor and cannot accept new bookings.'
                        : atMaxBookings
                          ? `Booking limit reached: maximum ${MAX_ACTIVE_BOOKINGS} active booked sessions allowed.`
                          : hasInsufficientCredits
                            ? `Insufficient credits: you need ${currentOffer.creditCost} credits, but your balance is ${currentBalance}.`
                            : `Schedule conflict: ${selectedSlotOverlap}.`)}
                </span>
              </div>
            )}

            <div className="flex items-center justify-between gap-3 pt-1">
              <button
                type="button"
                onClick={() => {
                  setErrorMsg(null);
                  setStep(2);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-2.5 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                Back
              </button>
              <button
                type="button"
                data-testid="booking-confirm-submit"
                disabled={
                  submitting ||
                  isOwner ||
                  isPaused ||
                  hasInsufficientCredits ||
                  atMaxBookings ||
                  Boolean(selectedSlotOverlap) ||
                  !selectedSlot
                }
                onClick={handleConfirmBooking}
                className="inline-flex items-center gap-2 rounded-xl bg-[#4F46E5] px-5 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-[#4338CA] disabled:bg-slate-300 dark:disabled:bg-slate-700 disabled:text-slate-600 dark:disabled:text-slate-400 disabled:cursor-not-allowed transition-colors"
              >
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                {submitting ? 'Confirming...' : 'Confirm Booking'}
              </button>
            </div>
          </div>
        )}

        {/* Confirmed Receipt */}
        {step === 'confirmed' && confirmedBookingId && (
          <div className="p-6 sm:p-8 text-center space-y-5">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 dark:bg-emerald-500/15 text-[#047857] dark:text-emerald-400">
              <CalendarCheck2 className="h-7 w-7" aria-hidden="true" />
            </div>

            <div>
              <h3 className="text-xl font-bold text-slate-900 dark:text-white">
                Session Booked Successfully
              </h3>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                {currentOffer.creditCost} {currentOffer.creditCost === 1 ? 'credit has' : 'credits have'} been deducted from {currentMember.name}&apos;s wallet and this slot is now reserved.
              </p>
            </div>

            <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-950/60 p-4 text-left space-y-2.5 text-sm">
              <div className="flex items-center justify-between gap-4">
                <span className="text-slate-500 dark:text-slate-400">
                  Booking ID
                </span>
                <span
                  data-testid="confirmed-booking-id"
                  className="font-mono font-bold text-[#4F46E5] dark:text-indigo-400"
                >
                  {confirmedBookingId}
                </span>
              </div>
              <div className="flex items-center justify-between gap-4">
                <span className="text-slate-500 dark:text-slate-400">Skill</span>
                <span className="font-semibold text-slate-900 dark:text-white text-right">
                  {currentOffer.title}
                </span>
              </div>
              <div className="flex items-center justify-between gap-4">
                <span className="text-slate-500 dark:text-slate-400">Mentor</span>
                <span className="font-semibold text-slate-900 dark:text-white">
                  {currentOffer.mentorName}
                </span>
              </div>
              {confirmedSlotSnapshot && (
                <div className="flex items-center justify-between gap-4">
                  <span className="text-slate-500 dark:text-slate-400">
                    Scheduled Time
                  </span>
                  <span className="font-medium text-slate-800 dark:text-slate-200 tabular-nums text-right">
                    {formatDateTime(confirmedSlotSnapshot.startTime)}
                  </span>
                </div>
              )}
              <div className="pt-2 border-t border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-4">
                <span className="text-slate-500 dark:text-slate-400">
                  Updated Wallet Balance
                </span>
                <span className="font-mono font-bold text-[#047857] dark:text-emerald-400 tabular-nums">
                  {currentBalance} credits
                </span>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-1">
              <button
                type="button"
                onClick={onClose}
                className="w-full sm:w-auto rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-5 py-2.5 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
              >
                Done
              </button>
              <button
                type="button"
                data-testid="booking-view-sessions"
                onClick={() => {
                  setActivePage('sessions');
                  onClose();
                }}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-[#4F46E5] px-5 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-[#4338CA] transition-colors"
              >
                View My Sessions
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
