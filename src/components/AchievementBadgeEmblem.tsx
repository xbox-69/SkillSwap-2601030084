import {
  Award,
  BookOpen,
  Coins,
  Compass,
  Flame,
  GraduationCap,
  HeartHandshake,
  Lock,
  ShieldCheck,
  Star,
} from 'lucide-react';
import { AchievementId } from '../types/skillswap';

interface AchievementBadgeEmblemProps {
  id: AchievementId;
  unlocked: boolean;
  size?: 'sm' | 'md' | 'lg';
}

const BADGE_PALETTES: Record<
  AchievementId,
  {
    bg: string;
    ring: string;
    icon: string;
    accentHex: string;
  }
> = {
  'first-learner': {
    bg: 'bg-indigo-50 dark:bg-[#6366F1]/20',
    ring: 'border-indigo-200 dark:border-[#6366F1]/40',
    icon: 'text-[#4F46E5] dark:text-indigo-300',
    accentHex: '#6366F1',
  },
  'first-mentor': {
    bg: 'bg-emerald-50 dark:bg-emerald-500/20',
    ring: 'border-emerald-200 dark:border-emerald-500/40',
    icon: 'text-[#10B981] dark:text-emerald-300',
    accentHex: '#10B981',
  },
  'expert-mentor': {
    bg: 'bg-violet-50 dark:bg-[#8B5CF6]/20',
    ring: 'border-violet-200 dark:border-[#8B5CF6]/40',
    icon: 'text-[#8B5CF6] dark:text-violet-300',
    accentHex: '#8B5CF6',
  },
  'skill-champion': {
    bg: 'bg-amber-50 dark:bg-amber-500/20',
    ring: 'border-amber-200 dark:border-amber-500/40',
    icon: 'text-amber-600 dark:text-amber-300',
    accentHex: '#D97706',
  },
  'credit-master': {
    bg: 'bg-emerald-50 dark:bg-emerald-500/20',
    ring: 'border-emerald-200 dark:border-emerald-500/40',
    icon: 'text-emerald-600 dark:text-emerald-300',
    accentHex: '#059669',
  },
  'learning-streak': {
    bg: 'bg-orange-50 dark:bg-orange-500/20',
    ring: 'border-orange-200 dark:border-orange-500/40',
    icon: 'text-orange-600 dark:text-orange-300',
    accentHex: '#EA580C',
  },
  'top-rated': {
    bg: 'bg-amber-50 dark:bg-amber-500/20',
    ring: 'border-amber-200 dark:border-amber-500/40',
    icon: 'text-amber-500 dark:text-amber-300',
    accentHex: '#F59E0B',
  },
  'knowledge-explorer': {
    bg: 'bg-sky-50 dark:bg-sky-500/20',
    ring: 'border-sky-200 dark:border-sky-500/40',
    icon: 'text-sky-600 dark:text-sky-300',
    accentHex: '#0284C7',
  },
  'community-hero': {
    bg: 'bg-indigo-50 dark:bg-[#6366F1]/20',
    ring: 'border-indigo-200 dark:border-[#6366F1]/40',
    icon: 'text-[#4F46E5] dark:text-indigo-300',
    accentHex: '#4F46E5',
  },
};

function renderBadgeIcon(id: AchievementId, className: string) {
  switch (id) {
    case 'first-learner':
      return <BookOpen className={className} aria-hidden="true" />;
    case 'first-mentor':
      return <GraduationCap className={className} aria-hidden="true" />;
    case 'expert-mentor':
      return <Award className={className} aria-hidden="true" />;
    case 'skill-champion':
      return <ShieldCheck className={className} aria-hidden="true" />;
    case 'credit-master':
      return <Coins className={className} aria-hidden="true" />;
    case 'learning-streak':
      return <Flame className={className} aria-hidden="true" />;
    case 'top-rated':
      return <Star className={`${className} fill-current`} aria-hidden="true" />;
    case 'knowledge-explorer':
      return <Compass className={className} aria-hidden="true" />;
    case 'community-hero':
      return <HeartHandshake className={className} aria-hidden="true" />;
  }
}

export function AchievementBadgeEmblem({
  id,
  unlocked,
  size = 'md',
}: AchievementBadgeEmblemProps) {
  const palette = BADGE_PALETTES[id];
  const dims =
    size === 'sm'
      ? { box: 'h-10 w-10', icon: 'h-4 w-4', lock: 'h-3 w-3' }
      : size === 'lg'
        ? { box: 'h-16 w-16', icon: 'h-7 w-7', lock: 'h-3.5 w-3.5' }
        : { box: 'h-12 w-12', icon: 'h-5 w-5', lock: 'h-3 w-3' };

  return (
    <div
      className={`relative inline-flex ${dims.box} shrink-0 items-center justify-center rounded-2xl border transition-transform duration-150 ${
        unlocked
          ? `${palette.bg} ${palette.ring}`
          : 'border-dashed border-slate-300 dark:border-slate-700 bg-slate-100/70 dark:bg-slate-800/60'
      }`}
    >
      {/* Subtle geometric laurel/crest SVG ring */}
      <svg
        viewBox="0 0 48 48"
        className="pointer-events-none absolute inset-0 h-full w-full"
        aria-hidden="true"
      >
        <polygon
          points="24,4 41,13.5 41,34.5 24,44 7,34.5 7,13.5"
          fill="none"
          stroke={unlocked ? palette.accentHex : 'currentColor'}
          strokeOpacity={unlocked ? 0.28 : 0.14}
          strokeWidth="1.5"
          className={unlocked ? '' : 'text-slate-400 dark:text-slate-600'}
        />
      </svg>

      {renderBadgeIcon(
        id,
        `${dims.icon} ${
          unlocked
            ? palette.icon
            : 'text-slate-400 dark:text-slate-500 opacity-70'
        }`,
      )}

      {!unlocked && (
        <span
          className="absolute -bottom-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-500 dark:text-slate-400"
          aria-hidden="true"
        >
          <Lock className={dims.lock} />
        </span>
      )}
    </div>
  );
}
