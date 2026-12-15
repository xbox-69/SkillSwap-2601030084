import {
  BarChart3,
  Code2,
  Languages,
  MessageSquare,
  Music,
  Palette,
} from 'lucide-react';
import { SkillCategory } from '../types/skillswap';

const CATEGORY_CONFIG: Record<
  SkillCategory,
  {
    icon: React.ComponentType<{ className?: string }>;
    wrapperClass: string;
  }
> = {
  Programming: {
    icon: Code2,
    wrapperClass:
      'bg-indigo-50 text-[#4F46E5] dark:bg-[#6366F1]/15 dark:text-indigo-400',
  },
  Design: {
    icon: Palette,
    wrapperClass:
      'bg-violet-50 text-[#7C3AED] dark:bg-[#8B5CF6]/15 dark:text-violet-400',
  },
  'Music & Arts': {
    icon: Music,
    wrapperClass:
      'bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400',
  },
  'Data & Business': {
    icon: BarChart3,
    wrapperClass:
      'bg-emerald-50 text-[#059669] dark:bg-[#10B981]/15 dark:text-emerald-400',
  },
  Communication: {
    icon: MessageSquare,
    wrapperClass:
      'bg-sky-50 text-sky-600 dark:bg-sky-500/15 dark:text-sky-400',
  },
  Languages: {
    icon: Languages,
    wrapperClass:
      'bg-rose-50 text-rose-600 dark:bg-rose-500/15 dark:text-rose-400',
  },
};

export function CategoryIcon({
  category,
  size = 'md',
}: {
  category: SkillCategory;
  size?: 'sm' | 'md';
}) {
  const cfg = CATEGORY_CONFIG[category] ?? CATEGORY_CONFIG.Programming;
  const Icon = cfg.icon;
  const boxSize = size === 'sm' ? 'h-7 w-7 rounded-lg' : 'h-9 w-9 rounded-xl';
  const iconSize = size === 'sm' ? 'h-3.5 w-3.5' : 'h-4 w-4';

  return (
    <span
      className={`inline-flex ${boxSize} shrink-0 items-center justify-center ${cfg.wrapperClass}`}
      aria-hidden="true"
    >
      <Icon className={iconSize} />
    </span>
  );
}
