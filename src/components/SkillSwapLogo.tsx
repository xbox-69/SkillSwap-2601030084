interface SkillSwapLogoProps {
  size?: 'sm' | 'md';
}

export function SkillSwapLogo({ size = 'md' }: SkillSwapLogoProps) {
  const dimensions = size === 'sm' ? 'h-8 w-8 rounded-lg' : 'h-9 w-9 rounded-xl';

  return (
    <span
      className={`inline-flex ${dimensions} shrink-0 items-center justify-center bg-[#6366F1] shadow-sm shadow-indigo-500/25 overflow-hidden`}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 64 64"
        fill="none"
        className="h-full w-full"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <linearGradient
            id="skillswap-mark-grad"
            x1="8"
            y1="8"
            x2="56"
            y2="56"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#6366F1" />
            <stop offset="100%" stopColor="#8B5CF6" />
          </linearGradient>
        </defs>
        <rect width="64" height="64" rx="16" fill="url(#skillswap-mark-grad)" />
        <path
          d="M19 24.5H41.5L35.5 18.5"
          stroke="#FFFFFF"
          strokeWidth="4.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M45 39.5H22.5L28.5 45.5"
          stroke="#FFFFFF"
          strokeWidth="4.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="20.5" cy="39.5" r="2.3" fill="#E0E7FF" />
        <circle cx="43.5" cy="24.5" r="2.3" fill="#E0E7FF" />
      </svg>
    </span>
  );
}
