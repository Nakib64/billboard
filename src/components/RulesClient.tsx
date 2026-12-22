'use client';

import Link from 'next/link';
import { formatPrice } from '@/lib/constants';
import { useLocale } from './LocaleProvider';
import { SiteFooter } from './SiteFooter';
import { SiteHeader } from './SiteHeader';
import { TinSign } from './TinSign';

export function RulesClient({ priceBdt }: { priceBdt: number }) {
  const { locale, t } = useLocale();
  const priceText = formatPrice(priceBdt, locale);

  return (
    <div className="min-h-screen flex flex-col overflow-x-hidden bg-[#223044]">
      <SiteHeader />

      <main className="flex-1 bg-[#223044] text-[#f4f1ea] px-4 sm:px-7 py-12 sm:py-16">
        <div className="mx-auto max-w-[800px]">
          <h1 className="font-display text-center text-4xl sm:text-6xl font-extrabold text-[#f4f1ea] leading-tight">
            {t.rulesTitle}
          </h1>

          <p className="mt-5 text-base sm:text-lg text-[#cfd6e0] leading-relaxed">{t.rulesIntro}</p>

          {/* 3 numbered paper strips */}
          <div className="mt-8 space-y-4">
            {[
              { n: 1, text: t.rulesStep1(priceText), tilt: '-rotate-[0.6deg]' },
              { n: 2, text: t.rulesStep2, tilt: 'rotate-[0.5deg]' },
              { n: 3, text: t.rulesStep3, tilt: '-rotate-[0.5deg]' },
            ].map((item) => (
              <div
                key={item.n}
                className={`paper-strip flex items-stretch overflow-hidden rounded-[2px] ${item.tilt}`}
              >
                <div className="w-14 sm:w-18 shrink-0 bg-[#14171c] flex items-center justify-center font-display text-3xl sm:text-4xl font-extrabold text-[#f4c41c]">
                  {item.n}
                </div>
                <div className="flex-1 px-5 sm:px-6 py-4 sm:py-5 font-display text-xl sm:text-2xl font-extrabold text-[#16191e] leading-snug flex items-center">
                  {item.text}
                </div>
              </div>
            ))}
          </div>

          {/* Single off-white rules sheet */}
          <article className="mt-9 rounded-[3px] bg-[#f4f1ea] text-[#17191c] px-6 sm:px-10 py-8 sm:py-10 shadow-[0_18px_36px_rgba(0,0,0,0.45)] border border-black/20 space-y-7">
            <section>
              <h2 className="font-display text-3xl sm:text-[34px] font-extrabold text-[#12151a]">
                {t.rulesBannedTitle}
              </h2>
              <ul className="mt-3 list-disc pl-6 space-y-2 text-base sm:text-[17px] text-[#2b2e33] leading-relaxed">
                {t.rulesBannedItems.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </section>

            <section>
              <h2 className="font-display text-3xl sm:text-[34px] font-extrabold text-[#12151a]">
                {t.rulesModTitle}
              </h2>
              <p className="mt-2.5 text-base sm:text-[17px] text-[#2b2e33] leading-relaxed">
                {t.rulesModBody}
              </p>
            </section>

            <section>
              <h2 className="font-display text-3xl sm:text-[34px] font-extrabold text-[#12151a]">
                {t.rulesRefundTitle}
              </h2>
              <p className="mt-2.5 text-base sm:text-[17px] text-[#2b2e33] leading-relaxed">
                {t.rulesRefundBody}
              </p>
            </section>

            <section>
              <h2 className="font-display text-3xl sm:text-[34px] font-extrabold text-[#12151a]">
                {t.rulesRemovalTitle}
              </h2>
              <p className="mt-2.5 text-base sm:text-[17px] text-[#2b2e33] leading-relaxed">
                {t.rulesRemovalBody}
              </p>
            </section>

            <section>
              <h2 className="font-display text-3xl sm:text-[34px] font-extrabold text-[#12151a]">
                {t.rulesPaymentTitle}
              </h2>
              <p className="mt-2.5 text-base sm:text-[17px] text-[#2b2e33] leading-relaxed">
                {t.rulesPaymentBody1}
              </p>
              <p className="mt-2.5 text-base sm:text-[17px] text-[#2b2e33] leading-relaxed">
                {t.rulesPaymentBody2}
              </p>
              <div className="mt-4 flex items-center gap-5 text-sm sm:text-base font-bold text-[#1c5ea8] underline underline-offset-2">
                <Link href="/terms">{t.navTerms}</Link>
                <Link href="/privacy">{t.navPrivacy}</Link>
              </div>
            </section>
          </article>

          {/* Red tin CTA at the end */}
          <div className="mt-7">
            <Link
              href="/takeover"
              className="block w-full transition-transform hover:-translate-y-0.5 active:translate-y-0"
            >
              <TinSign variant="green" className="px-7 py-4 text-center">
                <span className="font-display text-xl sm:text-2xl font-extrabold">
                  {t.heroTakeoverBtn(priceText)}
                </span>
              </TinSign>
            </Link>
          </div>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
