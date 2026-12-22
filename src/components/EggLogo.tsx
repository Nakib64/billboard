import type { Locale } from '@/lib/types';

/**
 * Compact 1-letter brand monogram badge for BangladeshiValoManush (বাংলাদেশী ভালো মানুষ).
 * Uses the loaded condensed extra-bold Anek Bangla display font so the glyph matches the site.
 */
export function EggLogo({
  variant = 'dark',
  locale = 'bn',
  className = 'h-8 w-8',
}: {
  variant?: 'dark' | 'light';
  locale?: Locale;
  className?: string;
}) {
  const letter = locale === 'en' ? 'V' : 'ভ';

  const palette =
    variant === 'dark'
      ? 'bg-[#0d6e47] text-[#f4c41c] border-[#12151a] shadow-[0_2px_0_rgba(18,21,26,0.9)]'
      : 'bg-[#f4c41c] text-[#0b5235] border-[#f4f1ea]/20 shadow-[0_2px_8px_rgba(0,0,0,0.45)]';

  return (
    <span
      aria-hidden="true"
      className={`inline-flex items-center justify-center rounded-[7px] border-2 font-display font-extrabold leading-none select-none -rotate-3 transition-transform duration-150 ${palette} ${className}`}
    >
      <span className={locale === 'en' ? 'text-[19px] tracking-tight' : 'text-[21px] -mt-[1px]'}>
        {letter}
      </span>
    </span>
  );
}
