import React, { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  CalendarPlus,
  CheckCircle2,
  Clock,
  Coins,
  Eye,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import {
  CreateOfferInput,
  Member,
  OperationResult,
  SkillCategory,
  SkillLevel,
  SkillOffer,
  UpdateOfferInput,
} from '../types/skillswap';
import {
  formatDateTime,
  MAX_DESCRIPTION_LENGTH,
  MAX_TITLE_LENGTH,
  rangesOverlap,
} from '../utils/skillSwapEngine';
import { useAccessibleModal } from '../utils/useAccessibleModal';
import { CategoryIcon } from './CategoryIcon';

const CATEGORIES: SkillCategory[] = [
  'Programming',
  'Design',
  'Music & Arts',
  'Data & Business',
  'Communication',
  'Languages',
];

const LEVELS: SkillLevel[] = ['Beginner', 'Intermediate', 'Advanced'];

interface MentorOfferFormModalProps {
  mode: 'create' | 'edit';
  mentor: Member;
  initialOffer?: SkillOffer | null;
  onClose: () => void;
  onCreate?: (input: CreateOfferInput) => OperationResult;
  onUpdate?: (offerId: string, input: UpdateOfferInput) => OperationResult;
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

export function MentorOfferFormModal({
  mode,
  mentor,
  initialOffer,
  onClose,
  onCreate,
  onUpdate,
}: MentorOfferFormModalProps) {
  const [title, setTitle] = useState(initialOffer?.title ?? '');
  const [description, setDescription] = useState(
    initialOffer?.description ?? '',
  );
  const [category, setCategory] = useState<SkillCategory>(
    initialOffer?.category ?? 'Programming',
  );
  const [level, setLevel] = useState<SkillLevel>(
    initialOffer?.level ?? 'Beginner',
  );
  const [durationMinutes, setDurationMinutes] = useState<30 | 60>(
    initialOffer?.durationMinutes ?? 60,
  );
  const [creditCost, setCreditCost] = useState<string>(
    String(initialOffer?.creditCost ?? 3),
  );
  const [slotInputs, setSlotInputs] = useState<string[]>(['']);

  const [touched, setTouched] = useState<{
    title?: boolean;
    description?: boolean;
    creditCost?: boolean;
    slots?: boolean;
  }>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [previewStep, setPreviewStep] = useState(false);

  const dialogRef = useRef<HTMLDivElement>(null);
  useAccessibleModal(true, onClose, dialogRef);

  const validation = useMemo(() => {
    const nowMs = Date.now();
    const trimmedTitle = title.trim();
    const trimmedDesc = description.trim();
    const parsedCost = Number(creditCost);

    const titleError = !trimmedTitle
      ? 'Skill title is required.'
      : trimmedTitle.length > MAX_TITLE_LENGTH
        ? `Skill title must be ${MAX_TITLE_LENGTH} characters or fewer.`
        : null;

    const descriptionError = !trimmedDesc
      ? 'Detailed description is required.'
      : trimmedDesc.length < 15
        ? 'Please add at least 15 characters describing what learners will cover.'
        : trimmedDesc.length > MAX_DESCRIPTION_LENGTH
          ? `Description must be ${MAX_DESCRIPTION_LENGTH} characters or fewer.`
          : null;

    const costError =
      creditCost.trim() === '' ||
      !Number.isInteger(parsedCost) ||
      parsedCost < 1 ||
      parsedCost > 5
        ? 'Credit cost must be a whole number between 1 and 5.'
        : null;

    const slotErrors: (string | null)[] = slotInputs.map(() => null);
    let slotsSummaryError: string | null = null;
    const validParsedSlots: { idx: number; startMs: number; iso: string }[] = [];

    if (mode === 'create') {
      if (slotInputs.length === 0) {
        slotsSummaryError = 'Add at least one valid future availability slot.';
      } else {
        slotInputs.forEach((raw, idx) => {
          const val = raw.trim();
          if (!val) {
            slotErrors[idx] = 'Select a date and time for this slot.';
            return;
          }
          const ms = new Date(val).getTime();
          if (Number.isNaN(ms)) {
            slotErrors[idx] = 'Invalid date/time format.';
            return;
          }
          if (ms <= nowMs) {
            slotErrors[idx] = 'Slot must be scheduled in the future.';
            return;
          }
          validParsedSlots.push({
            idx,
            startMs: ms,
            iso: new Date(ms).toISOString(),
          });
        });

        // Duplicate & overlap checks among valid slots
        for (let i = 0; i < validParsedSlots.length; i++) {
          for (let j = i + 1; j < validParsedSlots.length; j++) {
            const a = validParsedSlots[i];
            const b = validParsedSlots[j];
            if (a.startMs === b.startMs) {
              slotErrors[b.idx] = 'Duplicate slot time.';
              continue;
            }
            const aEnd = a.startMs + durationMinutes * 60_000;
            const bEnd = b.startMs + durationMinutes * 60_000;
            if (rangesOverlap(a.startMs, aEnd, b.startMs, bEnd)) {
              slotErrors[b.idx] =
                `Overlaps another slot (${durationMinutes} min session).`;
            }
          }
        }

        const hasAnySlotErr = slotErrors.some(Boolean);
        if (validParsedSlots.length === 0 && !hasAnySlotErr) {
          slotsSummaryError = 'At least one valid future slot is required.';
        }
      }
    }

    const hasSlotErrors =
      mode === 'create' &&
      (Boolean(slotsSummaryError) ||
        slotErrors.some(Boolean) ||
        validParsedSlots.length === 0);

    const isValid =
      !titleError && !descriptionError && !costError && !hasSlotErrors;

    return {
      titleError,
      descriptionError,
      costError,
      slotErrors,
      slotsSummaryError,
      validParsedSlots,
      isValid,
    };
  }, [title, description, creditCost, slotInputs, durationMinutes, mode]);

  const handleAddSlotField = () => {
    setSlotInputs((prev) => [...prev, '']);
  };

  const handleQuickAddSlot = (hoursAhead: number) => {
    const base = new Date(Date.now() + hoursAhead * 3600_000);
    base.setSeconds(0, 0);
    const formatted = toLocalDateTimeInputValue(base);
    setSlotInputs((prev) => {
      if (prev.length === 1 && prev[0].trim() === '') {
        return [formatted];
      }
      return [...prev, formatted];
    });
    setTouched((prev) => ({ ...prev, slots: true }));
    setSubmitError(null);
  };

  const handleRemoveSlotField = (idx: number) => {
    if (slotInputs.length <= 1) return;
    setSlotInputs((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSlotChange = (idx: number, value: string) => {
    setSlotInputs((prev) => prev.map((v, i) => (i === idx ? value : v)));
    setTouched((prev) => ({ ...prev, slots: true }));
    setSubmitError(null);
  };

  const markAllTouched = () => {
    setTouched({
      title: true,
      description: true,
      creditCost: true,
      slots: true,
    });
  };

  const handleOpenPreview = () => {
    markAllTouched();
    setSubmitError(null);
    if (!validation.isValid) {
      setSubmitError('Please resolve the highlighted fields before previewing.');
      return;
    }
    setPreviewStep(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    markAllTouched();
    setSubmitError(null);

    if (!validation.isValid) {
      setSubmitError(
        mode === 'create'
          ? 'Please complete all required fields and add at least one valid future slot.'
          : 'Please fix the highlighted fields before saving.',
      );
      return;
    }

    const parsedCost = Number(creditCost);

    if (mode === 'create' && onCreate) {
      const res = onCreate({
        title,
        description,
        category,
        level,
        durationMinutes,
        creditCost: parsedCost,
        slotStartTimes: slotInputs,
      });
      if (!res.ok) {
        setSubmitError(res.error ?? 'Could not publish offer.');
        setPreviewStep(false);
        return;
      }
      onClose();
      return;
    }

    if (mode === 'edit' && initialOffer && onUpdate) {
      const res = onUpdate(initialOffer.id, {
        title,
        description,
        category,
        level,
        durationMinutes,
        creditCost: parsedCost,
      });
      if (!res.ok) {
        setSubmitError(res.error ?? 'Could not update offer.');
        return;
      }
      onClose();
    }
  };

  const sortedPreviewSlots = useMemo(
    () =>
      [...validation.validParsedSlots].sort((a, b) => a.startMs - b.startMs),
    [validation.validParsedSlots],
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="offer-modal-title"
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
        <div className="sticky top-0 z-10 flex items-center justify-between gap-4 border-b border-slate-200/80 dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-950/90 px-6 py-4 backdrop-blur-sm">
          <div>
            <h2
              id="offer-modal-title"
              className="text-lg font-bold text-slate-900 dark:text-white"
            >
              {mode === 'edit'
                ? `Edit "${initialOffer?.title ?? 'Skill Offer'}"`
                : previewStep
                  ? 'Preview Skill Offer'
                  : 'Create Skill Offer'}
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              {mode === 'edit'
                ? 'Updates apply to future bookings only; existing bookings keep their original session details.'
                : `Publishing as ${mentor.name} · ${mentor.roleTitle}`}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close skill offer dialog"
            className="rounded-lg p-1.5 text-slate-500 dark:text-slate-400 hover:bg-slate-200/70 dark:hover:bg-slate-800 hover:text-slate-700 dark:hover:text-slate-200 transition-colors"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {previewStep && mode === 'create' ? (
          <form onSubmit={handleSubmit} className="p-6 space-y-5">
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <span>Marketplace Listing Preview</span>
              <span className="font-mono text-[#047857] dark:text-emerald-400 font-semibold">
                {sortedPreviewSlots.length}{' '}
                {sortedPreviewSlots.length === 1 ? 'valid slot' : 'valid slots'} ready
              </span>
            </div>

            {/* Preview Card */}
            <article
              data-testid="offer-preview-card"
              className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-950/60 p-5 sm:p-6 space-y-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <CategoryIcon category={category} size="md" />
                  <div className="min-w-0">
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {category} · {level}
                    </p>
                    <h3 className="mt-0.5 text-lg font-bold text-slate-900 dark:text-white">
                      {title.trim()}
                    </h3>
                  </div>
                </div>
                <span className="font-mono text-xs font-semibold text-slate-600 dark:text-slate-300 shrink-0">
                  New
                </span>
              </div>

              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {description.trim()}
              </p>

              <div className="pt-3 border-t border-slate-200/80 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
                <span className="inline-flex items-center gap-2 font-semibold text-slate-800 dark:text-slate-200">
                  <span
                    className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-bold ${mentor.avatarColor}`}
                    aria-hidden="true"
                  >
                    {mentor.initials}
                  </span>
                  {mentor.name}
                </span>

                <div className="flex items-center gap-4 font-mono tabular-nums">
                  <span className="inline-flex items-center gap-1 text-slate-600 dark:text-slate-300">
                    <Clock className="h-3.5 w-3.5 text-[#6366F1]" aria-hidden="true" />
                    {durationMinutes} min
                  </span>
                  <span className="inline-flex items-center gap-1 font-semibold text-[#4F46E5] dark:text-indigo-400">
                    <Coins className="h-3.5 w-3.5 text-[#8B5CF6]" aria-hidden="true" />
                    {Number(creditCost)} {Number(creditCost) === 1 ? 'credit' : 'credits'}
                  </span>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-200/80 dark:border-slate-800 space-y-2">
                <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Scheduled Availability ({sortedPreviewSlots.length})
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {sortedPreviewSlots.map((slot) => (
                    <div
                      key={slot.iso}
                      className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-mono text-slate-700 dark:text-slate-200 tabular-nums"
                    >
                      {formatDateTime(slot.iso)}
                    </div>
                  ))}
                </div>
              </div>
            </article>

            {submitError && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-xl border border-red-200 dark:border-red-500/30 bg-red-50 dark:bg-red-500/15 p-3.5 text-xs text-red-800 dark:text-red-200"
              >
                <AlertCircle className="h-4 w-4 text-red-600 dark:text-red-400 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{submitError}</span>
              </div>
            )}

            <div className="flex items-center justify-between gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setPreviewStep(false)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-2.5 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                <span>Back to Edit</span>
              </button>
              <button
                type="submit"
                data-testid="confirm-publish-offer"
                className="inline-flex items-center gap-2 rounded-xl bg-[#4F46E5] px-5 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-[#4338CA] transition-colors whitespace-nowrap"
              >
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                <span>Publish Offer</span>
              </button>
            </div>
          </form>
        ) : (
          <form noValidate onSubmit={handleSubmit} className="p-6 space-y-5">
            {/* Title */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="offer-title"
                  className="text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  Skill Title
                </label>
                <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                  {title.trim().length} / {MAX_TITLE_LENGTH}
                </span>
              </div>
              <input
                id="offer-title"
                type="text"
                maxLength={MAX_TITLE_LENGTH}
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  setSubmitError(null);
                }}
                onBlur={() => setTouched((p) => ({ ...p, title: true }))}
                placeholder="e.g., TypeScript Generics Workshop"
                className={`w-full rounded-xl border bg-white dark:bg-slate-950/60 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none ${
                  touched.title && validation.titleError
                    ? 'border-red-400 dark:border-red-500 focus:border-red-500'
                    : 'border-slate-200 dark:border-slate-700 focus:border-[#6366F1]'
                }`}
              />
              {touched.title && validation.titleError && (
                <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                  {validation.titleError}
                </p>
              )}
            </div>

            {/* Detailed Description */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="offer-description"
                  className="text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  Detailed Description
                </label>
                <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                  {description.trim().length} / {MAX_DESCRIPTION_LENGTH} (15+ min)
                </span>
              </div>
              <textarea
                id="offer-description"
                rows={3}
                maxLength={MAX_DESCRIPTION_LENGTH}
                value={description}
                onChange={(e) => {
                  setDescription(e.target.value);
                  setSubmitError(null);
                }}
                onBlur={() => setTouched((p) => ({ ...p, description: true }))}
                placeholder="Explain what learners will practice, prerequisites, and key session outcomes..."
                className={`w-full rounded-xl border bg-white dark:bg-slate-950/60 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none ${
                  touched.description && validation.descriptionError
                    ? 'border-red-400 dark:border-red-500 focus:border-red-500'
                    : 'border-slate-200 dark:border-slate-700 focus:border-[#6366F1]'
                }`}
              />
              {touched.description && validation.descriptionError && (
                <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                  {validation.descriptionError}
                </p>
              )}
            </div>

            {/* Category & Difficulty */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="offer-category"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  Category
                </label>
                <select
                  id="offer-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as SkillCategory)}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950/60 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:border-[#6366F1] focus:outline-none"
                >
                  {CATEGORIES.map((cat) => (
                    <option
                      key={cat}
                      value={cat}
                      className="bg-white text-slate-900 dark:bg-slate-900 dark:text-slate-100"
                    >
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="offer-level"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  Difficulty Level
                </label>
                <select
                  id="offer-level"
                  value={level}
                  onChange={(e) => setLevel(e.target.value as SkillLevel)}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950/60 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:border-[#6366F1] focus:outline-none"
                >
                  {LEVELS.map((lvl) => (
                    <option
                      key={lvl}
                      value={lvl}
                      className="bg-white text-slate-900 dark:bg-slate-900 dark:text-slate-100"
                    >
                      {lvl}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Duration (30 or 60 min) & Integer Credit Cost (1-5) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Session Duration
                </span>
                <div
                  role="group"
                  aria-label="Session duration"
                  className="grid grid-cols-2 gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-950/60 p-1"
                >
                  {([30, 60] as const).map((mins) => {
                    const selected = durationMinutes === mins;
                    return (
                      <button
                        key={mins}
                        type="button"
                        data-testid={`offer-duration-${mins}`}
                        aria-pressed={selected}
                        onClick={() => setDurationMinutes(mins)}
                        className={`rounded-lg py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                          selected
                            ? 'bg-[#4F46E5] text-white shadow-xs'
                            : 'text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800'
                        }`}
                      >
                        {mins} minutes
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label
                  htmlFor="offer-cost"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  Credit Cost (Integer 1–5)
                </label>
                <div className="flex items-center gap-2">
                  <div
                    role="group"
                    aria-label="Quick credit cost selection"
                    className="grid grid-cols-5 gap-1 flex-1"
                  >
                    {[1, 2, 3, 4, 5].map((n) => {
                      const active = creditCost === String(n);
                      return (
                        <button
                          key={n}
                          type="button"
                          onClick={() => {
                            setCreditCost(String(n));
                            setTouched((p) => ({ ...p, creditCost: true }));
                          }}
                          aria-pressed={active}
                          className={`rounded-lg py-2 font-mono text-xs font-bold border transition-colors ${
                            active
                              ? 'border-[#6366F1] bg-indigo-50 dark:bg-[#6366F1]/20 text-[#4F46E5] dark:text-indigo-300'
                              : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950/60 text-slate-600 dark:text-slate-300 hover:border-slate-300'
                          }`}
                        >
                          {n}
                        </button>
                      );
                    })}
                  </div>
                  <input
                    id="offer-cost"
                    type="number"
                    min={1}
                    max={5}
                    step={1}
                    value={creditCost}
                    onChange={(e) => setCreditCost(e.target.value)}
                    onBlur={() => setTouched((p) => ({ ...p, creditCost: true }))}
                    className="w-16 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950/60 px-2.5 py-2 text-center text-sm font-mono text-slate-900 dark:text-slate-100 focus:border-[#6366F1] focus:outline-none tabular-nums"
                  />
                </div>
                {touched.creditCost && validation.costError && (
                  <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                    {validation.costError}
                  </p>
                )}
              </div>
            </div>

            {/* Multiple Future Availability Slots (Create Mode) */}
            {mode === 'create' && (
              <div className="space-y-3 pt-1 border-t border-slate-100 dark:border-slate-800">
                <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                  <div>
                    <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                      Future Availability Slots (Required)
                    </span>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400">
                      At least 1 valid future slot required · {durationMinutes}-min non-overlapping slots
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleQuickAddSlot(24)}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-1 text-[11px] font-medium text-slate-700 dark:text-slate-200 hover:border-[#6366F1]/50 transition-colors whitespace-nowrap"
                    >
                      <CalendarPlus className="h-3 w-3 text-[#6366F1]" aria-hidden="true" />
                      <span>+24h</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleQuickAddSlot(48)}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-1 text-[11px] font-medium text-slate-700 dark:text-slate-200 hover:border-[#6366F1]/50 transition-colors whitespace-nowrap"
                    >
                      <CalendarPlus className="h-3 w-3 text-[#6366F1]" aria-hidden="true" />
                      <span>+48h</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleAddSlotField}
                      className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 dark:bg-[#6366F1]/15 px-2.5 py-1 text-xs font-semibold text-[#4F46E5] dark:text-indigo-400 hover:bg-indigo-100 dark:hover:bg-[#6366F1]/25 transition-colors whitespace-nowrap"
                    >
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Add Slot</span>
                    </button>
                  </div>
                </div>

                <div className="space-y-2.5">
                  {slotInputs.map((slotVal, index) => {
                    const slotErr =
                      touched.slots ? validation.slotErrors[index] : null;
                    return (
                      <div key={index} className="space-y-1">
                        <div className="flex items-center gap-2">
                          <label htmlFor={`offer-slot-${index}`} className="sr-only">
                            Future slot {index + 1}
                          </label>
                          <input
                            id={`offer-slot-${index}`}
                            type="datetime-local"
                            value={slotVal}
                            onChange={(e) => handleSlotChange(index, e.target.value)}
                            className={`min-w-0 flex-1 rounded-xl border bg-white dark:bg-slate-950/60 dark:[color-scheme:dark] px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none ${
                              slotErr
                                ? 'border-red-400 dark:border-red-500 focus:border-red-500'
                                : 'border-slate-200 dark:border-slate-700 focus:border-[#6366F1]'
                            }`}
                          />
                          <button
                            type="button"
                            onClick={() => handleRemoveSlotField(index)}
                            disabled={slotInputs.length <= 1}
                            aria-label={`Remove slot ${index + 1}`}
                            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-red-50 dark:hover:bg-red-500/15 hover:text-red-700 dark:hover:text-red-400 hover:border-red-200 dark:hover:border-red-500/30 disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            <span className="hidden sm:inline">Remove</span>
                          </button>
                        </div>
                        {slotErr && (
                          <p className="text-xs text-red-600 dark:text-red-400 pl-1">
                            {slotErr}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>

                {touched.slots && validation.slotsSummaryError && (
                  <p className="text-xs text-red-600 dark:text-red-400">
                    {validation.slotsSummaryError}
                  </p>
                )}
              </div>
            )}

            {submitError && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-xl border border-red-200 dark:border-red-500/30 bg-red-50 dark:bg-red-500/15 p-3.5 text-xs text-red-800 dark:text-red-200"
              >
                <AlertCircle
                  className="h-4 w-4 text-red-600 dark:text-red-400 shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <span>{submitError}</span>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-end gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-2.5 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
              >
                Cancel
              </button>

              {mode === 'create' ? (
                <>
                  <button
                    type="button"
                    data-testid="preview-offer-btn"
                    onClick={handleOpenPreview}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#6366F1]/40 bg-indigo-50/70 dark:bg-[#6366F1]/15 px-4 py-2.5 text-sm font-semibold text-[#4F46E5] dark:text-indigo-300 hover:bg-indigo-100/80 dark:hover:bg-[#6366F1]/25 transition-colors whitespace-nowrap"
                  >
                    <Eye className="h-4 w-4" aria-hidden="true" />
                    <span>Preview Offer</span>
                  </button>
                  <button
                    type="submit"
                    data-testid="publish-offer-btn"
                    className="rounded-xl bg-[#4F46E5] px-5 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-[#4338CA] transition-colors whitespace-nowrap"
                  >
                    Publish Offer
                  </button>
                </>
              ) : (
                <button
                  type="submit"
                  data-testid="save-offer-changes-btn"
                  className="rounded-xl bg-[#4F46E5] px-5 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-[#4338CA] transition-colors whitespace-nowrap"
                >
                  Save Changes
                </button>
              )}
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
