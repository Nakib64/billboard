'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { EggLogo } from './EggLogo';
import { useLocale } from './LocaleProvider';

export function SiteHeader() {
  const pathname = usePathname();
  const { locale, setLocale, t } = useLocale();

  const isHof = pathname?.startsWith('/hall-of-fame');
  const isRules = pathname?.startsWith('/rules');

  return (
    <header className="paper-bar sticky top-0 z-50 w-full">
      <div className="mx-auto flex h-14 max-w-[1400px] items-center justify-between px-4 sm:px-7">
        <Link
          href="/"
          className="group flex items-center gap-2.5 text-[#12151a] hover:opacity-90 transition-opacity shrink-0"
        >
          <EggLogo variant="dark" locale={locale} className="h-8 w-8 shrink-0 group-hover:rotate-0" />
          <span className="font-display text-lg sm:text-2xl font-extrabold leading-none tracking-tight whitespace-nowrap">
            {t.brandName}
          </span>
        </Link>

        <nav className="flex items-center gap-3 sm:gap-6 text-sm sm:text-base font-bold text-[#1a1d22]">
          <Link
            href="/hall-of-fame"
            className={`hidden sm:inline-block relative py-1 whitespace-nowrap transition-opacity hover:opacity-80 ${
              isHof ? 'after:absolute after:inset-x-0 after:-bottom-0.5 after:h-[2.5px] after:bg-[#0d6e47]' : ''
            }`}
          >
            {t.navHallOfFame}
          </Link>
          <Link
            href="/rules"
            className={`hidden sm:inline-block relative py-1 whitespace-nowrap transition-opacity hover:opacity-80 ${
              isRules ? 'after:absolute after:inset-x-0 after:-bottom-0.5 after:h-[2.5px] after:bg-[#0d6e47]' : ''
            }`}
          >
            {t.navRules}
          </Link>

          <div
            role="group"
            aria-label="Language switch"
            className="flex items-center rounded-full bg-[#13161b] p-0.5 shadow-inner shrink-0"
          >
            <button
              type="button"
              onClick={() => setLocale('bn')}
              className={`rounded-full px-3 py-1.5 text-xs sm:text-sm font-bold leading-none transition-colors cursor-pointer ${
                locale === 'bn'
                  ? 'bg-[#f4c41c] text-[#111418]'
                  : 'text-[#d9d4ca] hover:text-white'
              }`}
            >
              বাং
            </button>
            <button
              type="button"
              onClick={() => setLocale('en')}
              className={`rounded-full px-3 py-1.5 text-xs sm:text-sm font-bold leading-none transition-colors cursor-pointer ${
                locale === 'en'
                  ? 'bg-[#f4c41c] text-[#111418]'
                  : 'text-[#d9d4ca] hover:text-white'
              }`}
            >
              EN
            </button>
          </div>
        </nav>
      </div>
    </header>
  );
}
