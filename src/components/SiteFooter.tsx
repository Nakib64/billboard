'use client';

import Link from 'next/link';
import { EggLogo } from './EggLogo';
import { useLocale } from './LocaleProvider';

export function SiteFooter() {
  const { locale, t } = useLocale();

  return (
    <footer className="bg-[#121820] text-[#e7e2d7] border-t border-white/10">
      <div className="mx-auto max-w-[1300px] px-6 py-11 sm:py-14">
        <Link href="/" className="group inline-flex items-center gap-2.5 hover:opacity-90 transition-opacity">
          <EggLogo variant="light" locale={locale} className="h-8 w-8 shrink-0 group-hover:rotate-0" />
          <span className="font-display text-xl sm:text-2xl font-extrabold leading-none text-white">
            {t.brandName}
          </span>
        </Link>

        <nav className="mt-6 flex flex-wrap items-center gap-x-4 sm:gap-x-6 gap-y-2.5 text-[13px] sm:text-base font-medium text-[#d4cfc4]">
          <Link href="/takeover" className="hover:text-[#f4c41c] transition-colors">
            {t.navTakeover}
          </Link>
          <Link href="/hall-of-fame" className="hover:text-[#f4c41c] transition-colors">
            {t.navHallOfFame}
          </Link>
          <Link href="/rules" className="hover:text-[#f4c41c] transition-colors">
            {t.navRules}
          </Link>
          <Link href="/terms" className="hover:text-[#f4c41c] transition-colors">
            {t.navTerms}
          </Link>
          <Link href="/privacy" className="hover:text-[#f4c41c] transition-colors">
            {t.navPrivacy}
          </Link>
        </nav>

        <p className="mt-5 text-xs sm:text-sm text-[#8f98a6]">{t.footerSslNote}</p>
      </div>
    </footer>
  );
}
