import { FormEvent, useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  ChevronDown,
  HelpCircle,
  MessageSquareText,
  RotateCcw,
  Search,
  Send,
  ShieldCheck,
} from 'lucide-react';
import { useSkillSwap } from '../context/SkillSwapContext';
import {
  answerSkillSwapAssistantQuery,
  AssistantActionLink,
  AssistantReply,
  HELP_FAQ_ITEMS,
  HelpFaqEntry,
} from '../utils/skillSwapEngine';

type FaqCategoryFilter = 'All' | HelpFaqEntry['category'];

const FAQ_CATEGORIES: FaqCategoryFilter[] = [
  'All',
  'Credits',
  'Booking',
  'Cancellations',
  'Mentoring',
  'Discovery',
  'Achievements',
];

const QUICK_PROMPTS: string[] = [
  'How many credits do I have?',
  'What is the cancellation refund policy?',
  'Why might a booking be blocked?',
  'How are skills recommended?',
  'Why can I not complete a session yet?',
  'Do badges award extra wallet credits?',
];

interface ChatTurn {
  id: string;
  query: string;
  reply: AssistantReply;
}

interface HelpCentreSectionProps {
  inModal?: boolean;
  onNavigate?: () => void;
}

export function HelpCentreSection({
  inModal = false,
  onNavigate,
}: HelpCentreSectionProps) {
  const {
    state,
    currentMember,
    currentBalance,
    memberProgress,
    currentPreferences,
    setActivePage,
    openSessionsTab,
  } = useSkillSwap();

  const [faqQuery, setFaqQuery] = useState('');
  const [faqCategory, setFaqCategory] = useState<FaqCategoryFilter>('All');
  const [openFaqId, setOpenFaqId] = useState<string | null>(
    HELP_FAQ_ITEMS[0]?.id ?? null,
  );

  const [assistantInput, setAssistantInput] = useState('');
  const [chatHistory, setChatHistory] = useState<ChatTurn[]>([]);

  const activeBookingsCount = useMemo(
    () =>
      state.bookings.filter(
        (b) => b.learnerId === currentMember.id && b.status === 'Booked',
      ).length,
    [state.bookings, currentMember.id],
  );

  const filteredFaqs = useMemo(() => {
    const q = faqQuery.trim().toLowerCase();
    return HELP_FAQ_ITEMS.filter((item) => {
      if (faqCategory !== 'All' && item.category !== faqCategory) {
        return false;
      }
      if (!q) return true;
      return (
        item.question.toLowerCase().includes(q) ||
        item.answer.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.keywords.some((kw) => kw.toLowerCase().includes(q))
      );
    });
  }, [faqQuery, faqCategory]);

  const askAssistant = (rawQuestion: string) => {
    const trimmed = rawQuestion.trim();
    if (!trimmed) return;
    const reply = answerSkillSwapAssistantQuery(trimmed, {
      state,
      member: currentMember,
      balance: currentBalance,
      activeBookingsCount,
      unlockedBadgesCount: memberProgress.unlockedCount,
      totalBadgesCount: memberProgress.totalAchievements,
      preferences: currentPreferences,
    });
    setChatHistory((prev) => [
      ...prev,
      {
        id: `turn-${Date.now()}-${prev.length}`,
        query: trimmed,
        reply,
      },
    ]);
    setAssistantInput('');
  };

  const handleAssistantSubmit = (e: FormEvent) => {
    e.preventDefault();
    askAssistant(assistantInput);
  };

  const handleActionLink = (action: AssistantActionLink) => {
    if (action.sessionsTab) {
      openSessionsTab(action.sessionsTab);
    } else {
      setActivePage(action.page);
    }
    onNavigate?.();
  };

  const content = (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      {/* Left Column: Searchable Help Centre & FAQs */}
      <div className="lg:col-span-7 space-y-5">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#4F46E5] dark:text-indigo-400">
            <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Help Centre &amp; Platform Guide</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            Frequently Asked Questions
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            Search transparent rules covering time credits, bookings, 2-hour
            cancellation refunds, Mentor Desk controls, and achievements.
          </p>
        </div>

        {/* Search & Category Filter */}
        <div className="space-y-3">
          <div className="relative">
            <label htmlFor="faq-search-input" className="sr-only">
              Search Help Centre FAQs
            </label>
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 dark:text-slate-500"
              aria-hidden="true"
            />
            <input
              id="faq-search-input"
              data-testid="faq-search-input"
              type="search"
              value={faqQuery}
              onChange={(e) => setFaqQuery(e.target.value)}
              placeholder="Search FAQs (e.g. refund, 3 bookings, credits, pause offer)..."
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-950/60 pl-10 pr-4 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-[#6366F1] focus:bg-white dark:focus:bg-slate-950 focus:outline-none transition-colors"
            />
          </div>

          <div
            role="tablist"
            aria-label="Filter FAQs by category"
            className="flex flex-wrap items-center gap-1.5"
          >
            {FAQ_CATEGORIES.map((category) => {
              const active = faqCategory === category;
              return (
                <button
                  key={category}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setFaqCategory(category)}
                  className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-[#6366F1] text-white'
                      : 'border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  {category}
                </button>
              );
            })}
          </div>
        </div>

        {/* FAQ Accordion List */}
        {filteredFaqs.length === 0 ? (
          <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-950/60 p-6 text-center space-y-3">
            <p className="text-sm font-semibold text-slate-900 dark:text-white">
              No FAQ entries matched &ldquo;{faqQuery}&rdquo;
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setFaqQuery('');
                  setFaqCategory('All');
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Reset Search</span>
              </button>
              {faqQuery.trim() && (
                <button
                  type="button"
                  onClick={() => askAssistant(faqQuery)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#6366F1] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#4F46E5]"
                >
                  <MessageSquareText className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Ask SkillSwap Assistant</span>
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="divide-y divide-slate-200/80 dark:divide-slate-800 border-y border-slate-200/80 dark:border-slate-800">
            {filteredFaqs.map((item, idx) => {
              const isOpen = openFaqId === item.id;
              const panelId = `faq-panel-${inModal ? 'modal-' : ''}${item.id}`;
              const buttonId = `faq-button-${inModal ? 'modal-' : ''}${item.id}`;

              return (
                <div key={item.id} data-testid={`faq-item-${idx}`}>
                  <h3>
                    <button
                      id={buttonId}
                      type="button"
                      aria-expanded={isOpen}
                      aria-controls={panelId}
                      onClick={() => setOpenFaqId(isOpen ? null : item.id)}
                      className="w-full flex items-center justify-between gap-4 py-4 text-left text-sm sm:text-base font-semibold text-slate-900 dark:text-white hover:text-[#4F46E5] dark:hover:text-indigo-400 transition-colors"
                    >
                      <span className="min-w-0">
                        <span className="block text-[11px] font-medium text-[#4F46E5] dark:text-indigo-400">
                          {item.category}
                        </span>
                        <span>{item.question}</span>
                      </span>
                      <ChevronDown
                        className={`h-4 w-4 shrink-0 text-slate-400 transition-transform duration-150 ${
                          isOpen
                            ? 'rotate-180 text-[#6366F1] dark:text-indigo-400'
                            : ''
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                  </h3>
                  {isOpen && (
                    <div
                      id={panelId}
                      role="region"
                      aria-labelledby={buttonId}
                      className="pb-4 pr-6 text-sm text-slate-600 dark:text-slate-300 leading-relaxed"
                    >
                      {item.answer}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Right Column: Rule-Based SkillSwap Assistant */}
      <div
        data-testid="skillswap-assistant-panel"
        className="lg:col-span-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-950/70 p-5 space-y-4"
      >
        <div className="flex items-start justify-between gap-3 border-b border-slate-200/80 dark:border-slate-800 pb-3.5">
          <div className="flex items-start gap-2.5 min-w-0">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-50 dark:bg-[#6366F1]/20 text-[#4F46E5] dark:text-indigo-300">
              <HelpCircle className="h-4 w-4" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                SkillSwap Assistant
              </h3>
              <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 flex items-center gap-1 mt-0.5">
                <ShieldCheck className="h-3 w-3 text-[#10B981] shrink-0" aria-hidden="true" />
                <span>Rule-based platform logic · No generative AI</span>
              </p>
            </div>
          </div>

          {chatHistory.length > 0 && (
            <button
              type="button"
              onClick={() => setChatHistory([])}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1 text-[11px] font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 shrink-0"
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              <span>Clear</span>
            </button>
          )}
        </div>

        {/* Quick Questions */}
        <div className="space-y-2">
          <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
            Common Questions
          </p>
          <div className="flex flex-wrap gap-1.5">
            {QUICK_PROMPTS.map((prompt) => (
              <button
                key={prompt}
                type="button"
                onClick={() => askAssistant(prompt)}
                className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-[11px] font-medium text-slate-700 dark:text-slate-200 hover:border-[#6366F1]/50 hover:text-[#4F46E5] dark:hover:text-indigo-300 transition-colors text-left"
              >
                {prompt}
              </button>
            ))}
          </div>
        </div>

        {/* Response Stream */}
        <div
          data-testid="assistant-messages"
          aria-live="polite"
          className="space-y-3 max-h-80 overflow-y-auto pr-1"
        >
          {/* Baseline Context Card */}
          <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 text-xs space-y-1.5">
            <p className="font-semibold text-[#4F46E5] dark:text-indigo-400">
              Rule-Based Guide for {currentMember.name}
            </p>
            <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
              Ask about credits ({currentBalance} available), booking limits (
              {activeBookingsCount}/3 active), 2-hour cancellation refunds,
              Mentor Desk rules, or personalized recommendations.
            </p>
          </div>

          {chatHistory.map((turn) => (
            <div key={turn.id} className="space-y-2">
              <div className="ml-6 rounded-xl bg-[#6366F1] px-3.5 py-2.5 text-xs font-medium text-white">
                {turn.query}
              </div>
              <div className="mr-4 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 text-xs space-y-2.5">
                <p className="font-semibold text-[#4F46E5] dark:text-indigo-400">
                  {turn.reply.matchedTopic}
                </p>
                <p className="text-slate-700 dark:text-slate-200 leading-relaxed">
                  {turn.reply.answer}
                </p>
                {turn.reply.actions.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {turn.reply.actions.map((action) => (
                      <button
                        key={`${turn.id}-${action.label}`}
                        type="button"
                        onClick={() => handleActionLink(action)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-950/60 px-2.5 py-1 text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:border-[#6366F1]/50 hover:text-[#4F46E5] dark:hover:text-indigo-300 transition-colors"
                      >
                        <span>{action.label}</span>
                        <ArrowRight className="h-3 w-3" aria-hidden="true" />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Input Form */}
        <form onSubmit={handleAssistantSubmit} className="flex items-center gap-2 pt-1">
          <label htmlFor="assistant-query-input" className="sr-only">
            Ask SkillSwap Assistant a question
          </label>
          <input
            id="assistant-query-input"
            data-testid="assistant-input"
            type="text"
            value={assistantInput}
            onChange={(e) => setAssistantInput(e.target.value)}
            placeholder="Ask a platform question..."
            className="flex-1 min-w-0 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-xs sm:text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-[#6366F1] focus:outline-none"
          />
          <button
            type="submit"
            data-testid="assistant-submit-btn"
            disabled={!assistantInput.trim()}
            aria-label="Send question to SkillSwap Assistant"
            className={`inline-flex h-10 items-center gap-1.5 rounded-xl px-4 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              assistantInput.trim()
                ? 'bg-[#6366F1] text-white hover:bg-[#4F46E5]'
                : 'bg-slate-200 dark:bg-slate-800 text-slate-400 cursor-not-allowed'
            }`}
          >
            <Send className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Ask</span>
          </button>
        </form>
      </div>
    </div>
  );

  if (inModal) {
    return content;
  }

  return (
    <section
      id="faq"
      data-testid="help-centre-section"
      aria-label="Help Centre and Rule-Based SkillSwap Assistant"
      className="scroll-mt-20 rounded-3xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 lg:p-10"
    >
      {content}
    </section>
  );
}
