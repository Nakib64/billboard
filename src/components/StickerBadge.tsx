import type { StickerKey } from '@/lib/types';

export function StickerBadge({
  sticker,
  className = '',
}: {
  sticker: StickerKey;
  className?: string;
}) {
  if (sticker === 'none') return null;

  switch (sticker) {
    case 'heart':
      return (
        <span
          className={`inline-flex items-center justify-center rounded-full bg-white/95 p-1.5 shadow-lg border-2 border-[#16191e] rotate-[-10deg] ${className}`}
          aria-label="Heart sticker"
        >
          <svg viewBox="0 0 32 32" className="w-7 h-7" fill="#e02424">
            <path d="M16 28s-11-6.9-11-15a6.5 6.5 0 0 1 11-4.6A6.5 6.5 0 0 1 27 13c0 8.1-11 15-11 15z" />
          </svg>
        </span>
      );
    case 'rose':
      return (
        <span
          className={`inline-flex items-center justify-center rounded-full bg-white/95 p-1.5 shadow-lg border-2 border-[#16191e] rotate-[8deg] ${className}`}
          aria-label="Rose sticker"
        >
          <svg viewBox="0 0 32 32" className="w-7 h-7">
            {/* Stem */}
            <path d="M16 17 L16 28" stroke="#1d6e3f" strokeWidth="2.8" strokeLinecap="round" />
            {/* Leaves */}
            <path
              d="M16 23 C12 21 9 22 8 25 C11 26 14 25 16 23 Z"
              fill="#2a8f53"
              stroke="#16191e"
              strokeWidth="1.2"
              strokeLinejoin="round"
            />
            <path
              d="M16 21 C20 19 23 20 24 23 C21 24 18 23 16 21 Z"
              fill="#2a8f53"
              stroke="#16191e"
              strokeWidth="1.2"
              strokeLinejoin="round"
            />
            {/* Outer rose petals */}
            <path
              d="M9 11 C9 6.5 12.5 4.5 16 4.5 C19.5 4.5 23 6.5 23 11 C23 15.2 20 18 16 18 C12 18 9 15.2 9 11 Z"
              fill="#d62839"
              stroke="#16191e"
              strokeWidth="1.8"
            />
            {/* Inner swirled petals */}
            <path
              d="M12.5 10.5 C12.5 8 14.2 6.8 16.5 7.2 C18.5 7.6 19.6 9.5 18.8 11.4 C18 13.1 15.8 13.8 14.2 12.8 C13 12 13.3 10.1 14.8 9.8 C16 9.5 16.9 10.4 16.5 11.4"
              fill="none"
              stroke="#ffb3bd"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
            {/* Calyx sepals */}
            <path d="M12.5 17 L16 18.5 L19.5 17" fill="none" stroke="#1d6e3f" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
      );
    case 'crown':
      return (
        <span
          className={`inline-flex items-center justify-center rounded-full bg-white/95 p-1.5 shadow-lg border-2 border-[#16191e] rotate-[-8deg] ${className}`}
          aria-label="Crown sticker"
        >
          <svg viewBox="0 0 32 32" className="w-7 h-7">
            <path
              d="M4 24 L6 10 L13 16 L16 7 L19 16 L26 10 L28 24 Z"
              fill="#f4c41c"
              stroke="#16191e"
              strokeWidth="2"
              strokeLinejoin="round"
            />
            <rect x="4" y="24" width="24" height="4" rx="1" fill="#c92a25" stroke="#16191e" strokeWidth="1.5" />
          </svg>
        </span>
      );
    case 'chili':
      return (
        <span
          className={`inline-flex items-center justify-center rounded-full bg-white/95 p-1.5 shadow-lg border-2 border-[#16191e] rotate-[10deg] ${className}`}
          aria-label="Chili sticker"
        >
          <svg viewBox="0 0 32 32" className="w-7 h-7">
            <path
              d="M21 8 C26 12 24 23 11 27 C7 28 5 25 8 23 C14 19 16 14 17 8 Z"
              fill="#cf2a25"
              stroke="#16191e"
              strokeWidth="2"
              strokeLinejoin="round"
            />
            <path d="M18 8 C19 4 22 4 24 5" stroke="#2f7d32" strokeWidth="3" fill="none" strokeLinecap="round" />
          </svg>
        </span>
      );
    case 'rickshaw':
      return (
        <span
          className={`inline-flex items-center justify-center rounded-full bg-white/95 p-1.5 shadow-lg border-2 border-[#16191e] rotate-[-6deg] ${className}`}
          aria-label="Wheel sticker"
        >
          <svg viewBox="0 0 32 32" className="w-7 h-7">
            <circle cx="16" cy="16" r="11" fill="none" stroke="#cf2a25" strokeWidth="3" />
            <circle cx="16" cy="16" r="3.5" fill="#f4c41c" stroke="#16191e" strokeWidth="1.5" />
            <line x1="16" y1="5" x2="16" y2="27" stroke="#1c5ea8" strokeWidth="2" />
            <line x1="5" y1="16" x2="27" y2="16" stroke="#1c5ea8" strokeWidth="2" />
            <line x1="8.2" y1="8.2" x2="23.8" y2="23.8" stroke="#1c5ea8" strokeWidth="1.8" />
            <line x1="23.8" y1="8.2" x2="8.2" y2="23.8" stroke="#1c5ea8" strokeWidth="1.8" />
          </svg>
        </span>
      );
    case 'smile':
      return (
        <span
          className={`inline-flex items-center justify-center rounded-full bg-white/95 p-1.5 shadow-lg border-2 border-[#16191e] rotate-[6deg] ${className}`}
          aria-label="Smile sticker"
        >
          <svg viewBox="0 0 32 32" className="w-7 h-7">
            <circle cx="16" cy="16" r="12" fill="#f4c41c" stroke="#16191e" strokeWidth="2" />
            <circle cx="11.5" cy="13" r="1.8" fill="#16191e" />
            <circle cx="20.5" cy="13" r="1.8" fill="#16191e" />
            <path d="M10.5 19 Q16 24 21.5 19" fill="none" stroke="#16191e" strokeWidth="2.2" strokeLinecap="round" />
          </svg>
        </span>
      );
  }
}
