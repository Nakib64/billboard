'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { toPng } from 'html-to-image';
import { Download, Lock } from 'lucide-react';
import { formatClockTimer, formatNumber, formatPrice } from '@/lib/constants';
import type { HallOfFameStats, PublicOwner, ReportKind } from '@/lib/types';
import { Billboard } from './Billboard';
import { InkFillWordmark } from './InkFillWordmark';
import { useLocale } from './LocaleProvider';
import { ReportModal } from './ReportModal';
import { SiteFooter } from './SiteFooter';
import { SiteHeader } from './SiteHeader';
import { TinSign } from './TinSign';

export function HomeClient({
  activeOwner,
  recentOwners,
  stats,
  justPaid,
}: {
  activeOwner: PublicOwner;
  recentOwners: PublicOwner[];
  stats: HallOfFameStats;
  justPaid: boolean;
}) {
  const { locale, t } = useLocale();
  const exportRef = useRef<HTMLDivElement | null>(null);
  const [elapsedSeconds, setElapsedSeconds] = useState(activeOwner.duration_seconds);
  const [lockRemainingSeconds, setLockRemainingSeconds] = useState(() =>
    activeOwner.locked_until
      ? Math.max(0, Math.floor((Date.parse(activeOwner.locked_until) - Date.now()) / 1000))
      : 0
  );
  const [downloading, setDownloading] = useState(false);
  const [reportKind, setReportKind] = useState<ReportKind | null>(null);

  useEffect(() => {
    const startMs = Date.parse(activeOwner.started_at);
    const lockEndMs = activeOwner.locked_until ? Date.parse(activeOwner.locked_until) : 0;
    const update = () => {
      const now = Date.now();
      setElapsedSeconds(Math.max(0, Math.floor((now - startMs) / 1000)));
      setLockRemainingSeconds(lockEndMs > now ? Math.max(0, Math.floor((lockEndMs - now) / 1000)) : 0);
    };
    update();
    const id = window.setInterval(update, 1000);
    return () => window.clearInterval(id);
  }, [activeOwner.started_at, activeOwner.locked_until]);

  const handleDownload = async () => {
    if (!exportRef.current || downloading) return;
    setDownloading(true);
    try {
      const dataUrl = await toPng(exportRef.current, {
        cacheBust: true,
        pixelRatio: 2,
      });
      const link = document.createElement('a');
      link.download = `bangladeshi-valo-manush-cert-${activeOwner.case_number}.png`;
      link.href = dataUrl;
      link.click();
    } catch (err) {
      console.error('Download failed:', err);
    } finally {
      setDownloading(false);
    }
  };

  const priceText = formatPrice(stats.price_bdt, locale);
  const cardTilts = ['-rotate-3', 'rotate-2', '-rotate-2', 'rotate-3'];
  const cardOffsets = ['sm:translate-y-1', 'sm:-translate-y-3', 'sm:translate-y-2', 'sm:-translate-y-1'];

  return (
    <div className="min-h-screen flex flex-col overflow-x-hidden">
      <SiteHeader />

      {/* Success banner after returning from validated payment */}
      {justPaid && (
        <div className="bg-[#1b6d34] text-white text-center py-2.5 px-4 text-xs sm:text-sm font-bold border-b border-black/20">
          {locale === 'bn'
            ? 'পেমেন্ট সফল! আপনার বিলবোর্ড এখন লাইভ।'
            : 'Payment verified! Your billboard is now live.'}
        </div>
      )}

      {/* SECTION 1: HERO */}
      <section
        className="relative w-full overflow-hidden bg-[#375068] bg-cover bg-bottom bg-no-repeat"
        style={{ backgroundImage: "url('/assets/hero-dusk-pink.jpg')" }}
      >
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'linear-gradient(180deg, rgba(32,50,70,0.12) 0%, rgba(30,40,56,0.04) 55%, rgba(14,20,30,0.52) 100%)',
          }}
        />

        <div className="relative z-10 mx-auto max-w-[1380px] px-3 sm:px-7 pt-3 sm:pt-7 pb-0">
          <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_340px] gap-0 lg:gap-8 items-center">
            {/* Billboard + Wanted Poster + Tall Rusty Scaffold */}
            <div className="w-full">
              <Billboard
                exportRef={exportRef}
                layout="landscape"
                data={{
                  displayName: activeOwner.display_name,
                  isAnonymous: activeOwner.is_anonymous,
                  caseNumber: activeOwner.case_number,
                  message: activeOwner.message,
                  giftBy: activeOwner.gift_by,
                  linkUrl: activeOwner.link_url,
                  photoUrl: activeOwner.photo_url,
                  billboardColor: activeOwner.billboard_color,
                  sticker: activeOwner.sticker,
                }}
              />
            </div>

            {/* Right-side chipped rust metal control signs (pulled gently over scaffold towers on mobile, clear of police tape) */}
            <div className="relative z-20 -mt-[62px] lg:mt-0 flex flex-col items-stretch gap-3 sm:gap-4 w-full max-w-[356px] mx-auto lg:mx-0 pb-8 lg:pb-20">
              {/* Blue tin live timer (shows Lock countdown if locked!) */}
              <TinSign variant="blue" className="px-4 sm:px-5 py-2.5 sm:py-4 text-center">
                <div className="flex flex-row sm:flex-col items-center justify-center gap-3 sm:gap-0">
                  <div className="font-display text-lg sm:text-2xl font-extrabold leading-tight drop-shadow-[0_1px_2px_rgba(0,0,0,0.55)] inline-flex items-center gap-1.5">
                    {lockRemainingSeconds > 0 && <Lock className="w-4 h-4 sm:w-5 sm:h-5 text-[#ffdb4d]" />}
                    <span>
                      {lockRemainingSeconds > 0
                        ? locale === 'bn'
                          ? 'লকড আছে'
                          : 'Locked for'
                        : t.heroTimerLabel}
                    </span>
                  </div>
                  <div className="sm:mt-1 font-display text-[26px] sm:text-[42px] font-extrabold tracking-wider text-[#ffdb4d] leading-none drop-shadow-[0_2px_3px_rgba(0,0,0,0.8)]">
                    {formatClockTimer(
                      lockRemainingSeconds > 0 ? lockRemainingSeconds : elapsedSeconds,
                      locale
                    )}
                  </div>
                </div>
              </TinSign>

              {/* Emerald green tin primary CTA button */}
              <Link href="/takeover" className="block transition-transform hover:-translate-y-0.5 active:translate-y-0">
                <TinSign variant="green" className="px-5 sm:px-6 py-3 sm:py-4 text-center">
                  <span className="font-display text-[20px] sm:text-[25px] font-extrabold leading-[1.15] block drop-shadow-[0_2px_3px_rgba(0,0,0,0.55)]">
                    {t.heroTakeoverBtn(priceText)}
                  </span>
                </TinSign>
              </Link>

              {/* Yellow tin download/share button */}
              <button
                type="button"
                onClick={handleDownload}
                disabled={downloading}
                className="w-full text-left transition-transform hover:-translate-y-0.5 active:translate-y-0 cursor-pointer disabled:opacity-70"
              >
                <TinSign variant="yellow" className="px-4 sm:px-5 py-3 sm:py-3.5">
                  <div className="flex items-center justify-center sm:justify-start gap-3 sm:gap-3.5">
                    <Download className="w-7 h-7 sm:w-8 sm:h-8 shrink-0 text-[#14171c]" strokeWidth={2.8} />
                    <div className="min-w-0">
                      <div className="font-display text-lg sm:text-[23px] font-extrabold leading-tight text-[#14171c]">
                        {downloading
                          ? locale === 'bn'
                            ? 'তৈরি হচ্ছে...'
                            : 'Preparing...'
                          : t.heroDownloadTitle}
                      </div>
                      <div className="text-[11px] sm:text-xs font-bold text-[#2b2210] leading-tight mt-0.5">
                        {t.heroDownloadSub}
                      </div>
                    </div>
                  </div>
                </TinSign>
              </button>

              {/* Small remove / report pill */}
              <div className="mx-auto mt-0.5 inline-flex items-center rounded-full bg-[#151c26]/92 border border-white/20 px-4 py-1.5 sm:py-2 text-xs sm:text-sm font-bold text-[#e5e0d5] shadow-md">
                <button
                  type="button"
                  onClick={() => setReportKind('remove_me')}
                  className="hover:text-[#f4c41c] underline-offset-2 hover:underline cursor-pointer px-1.5"
                >
                  {t.heroRemoveMe}
                </button>
                <span className="text-white/30">|</span>
                <button
                  type="button"
                  onClick={() => setReportKind('report')}
                  className="hover:text-[#f4c41c] underline-offset-2 hover:underline cursor-pointer px-1.5"
                >
                  {t.heroReport}
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 2: WALL OF PEELING POSTERS */}
      <section
        className="relative w-full overflow-hidden bg-[#5a503f] bg-cover bg-center"
        style={{ backgroundImage: "url('/images/peeling-wall-bg.jpg')" }}
      >
        <div className="absolute inset-0 bg-black/26 pointer-events-none" />

        <div className="relative z-10 mx-auto max-w-[1320px] px-3 sm:px-7 pt-10 sm:pt-22 pb-12 sm:pb-24">
          {/* 3 tilted chipped-paint rusted tin stat signs — 3-column horizontal row on mobile too! */}
          <div className="grid grid-cols-3 gap-2.5 sm:gap-7 max-w-[900px] mx-auto items-center">
            <TinSign variant="yellow" className="px-2 sm:px-6 py-3 sm:py-5 text-center -rotate-3">
              <div className="font-display text-[26px] sm:text-[56px] font-extrabold leading-none text-[#14171c]">
                {t.wallYouTitle}
              </div>
              <div className="mt-1 sm:mt-2.5 text-[10px] sm:text-[15px] font-bold text-[#2b2210] leading-tight">
                {t.wallYouSub}
              </div>
            </TinSign>

            <TinSign variant="blue" className="px-2 sm:px-6 py-3 sm:py-5 text-center translate-y-1 sm:translate-y-2">
              <div className="font-display text-[26px] sm:text-[56px] font-extrabold leading-none drop-shadow-[0_2px_3px_rgba(0,0,0,0.55)]">
                {formatNumber(stats.today_count, locale)}
              </div>
              <div className="mt-1 sm:mt-2.5 text-[10px] sm:text-[15px] font-bold text-[#eef3fa] leading-tight drop-shadow-[0_1px_2px_rgba(0,0,0,0.45)]">
                {stats.today_count === 0 ? t.wallTodaySubEmpty : t.wallTodaySubCount}
              </div>
            </TinSign>

            <TinSign variant="green" className="px-2 sm:px-6 py-3 sm:py-5 text-center rotate-3">
              <div className="font-display text-[26px] sm:text-[56px] font-extrabold leading-none drop-shadow-[0_2px_3px_rgba(0,0,0,0.55)]">
                {formatNumber(stats.total_count, locale)}
              </div>
              <div className="mt-1 sm:mt-2.5 text-[10px] sm:text-[15px] font-bold text-[#eafff2] leading-tight drop-shadow-[0_1px_2px_rgba(0,0,0,0.45)]">
                {t.wallTotalSub}
              </div>
            </TinSign>
          </div>

          {/* Much taller wrinkled blue tarpaulin banner with ropes & generous space around it */}
          <div className="my-10 sm:my-26 flex justify-center relative">
            <div className="relative w-full max-w-[330px] sm:max-w-[560px]">
              {/* Ropes tying tarp corners to the wall */}
              <svg
                viewBox="0 0 600 180"
                className="pointer-events-none absolute -inset-x-7 sm:-inset-x-12 -inset-y-5 sm:-inset-y-7 w-[calc(100%+56px)] sm:w-[calc(100%+96px)] h-[calc(100%+40px)] sm:h-[calc(100%+56px)] z-0 drop-shadow-[0_4px_4px_rgba(0,0,0,0.65)]"
                preserveAspectRatio="none"
                aria-hidden="true"
              >
                <line x1="0" y1="8" x2="62" y2="34" stroke="#d1c2a3" strokeWidth="4" strokeLinecap="round" />
                <line x1="600" y1="10" x2="538" y2="34" stroke="#d1c2a3" strokeWidth="4" strokeLinecap="round" />
                <line x1="0" y1="170" x2="62" y2="146" stroke="#c2b290" strokeWidth="4" strokeLinecap="round" />
                <line x1="600" y1="168" x2="538" y2="146" stroke="#c2b290" strokeWidth="4" strokeLinecap="round" />
              </svg>

              <div className="blue-tarp relative z-10 w-full px-6 sm:px-10 py-8 sm:py-16 text-center -rotate-[1.2deg] rounded-[3px]">
                <span className="tarp-eyelet top-2.5 left-2.5 sm:top-3 sm:left-3" aria-hidden="true" />
                <span className="tarp-eyelet top-2.5 left-1/2 -translate-x-1/2 sm:top-3" aria-hidden="true" />
                <span className="tarp-eyelet top-2.5 right-2.5 sm:top-3 sm:right-3" aria-hidden="true" />
                <span className="tarp-eyelet bottom-2.5 left-2.5 sm:bottom-3 sm:left-3" aria-hidden="true" />
                <span className="tarp-eyelet bottom-2.5 left-1/2 -translate-x-1/2 sm:bottom-3" aria-hidden="true" />
                <span className="tarp-eyelet bottom-2.5 right-2.5 sm:bottom-3 sm:right-3" aria-hidden="true" />

                <h2 className="font-display text-[36px] sm:text-[62px] font-extrabold text-[#f7f2e8] leading-none drop-shadow-[0_3px_6px_rgba(0,0,0,0.62)]">
                  {t.wallTarpTitle}
                </h2>
              </div>
            </div>
          </div>

          {/* 4 overlapping torn-paper taped photo cards — crisp 2x2 overlapping grid on mobile, 4-in-a-row on desktop */}
          <div className="mt-6 sm:mt-12 grid grid-cols-2 sm:flex sm:flex-nowrap items-center justify-center justify-items-center gap-y-5 sm:gap-y-0 px-1 sm:px-2">
            {recentOwners.slice(0, 4).map((owner, idx) => (
              <Link
                key={owner.id}
                href={`/owner/${owner.case_number}`}
                className={`group wall-photo-mount relative block w-[178px] sm:w-[235px] md:w-[274px] p-3.5 sm:p-6 pb-7 sm:pb-10 transition-transform duration-200 hover:z-50 hover:scale-105 ${
                  cardTilts[idx % cardTilts.length]
                } ${cardOffsets[idx % cardOffsets.length]} ${
                  idx % 2 === 1 ? '-ml-2 sm:-ml-3' : '-mr-1 sm:mr-0'
                } ${idx > 0 ? 'sm:-ml-3' : ''}`}
                style={{ zIndex: idx + 1 }}
              >
                {/* Masking tape strip */}
                <span
                  className="masking-tape top-0 left-1/2 -translate-x-1/2 w-14 sm:w-20 rotate-[-2deg] z-30"
                  aria-hidden="true"
                />

                <div className="relative aspect-[3/3.65] w-full overflow-hidden bg-[#ddd6c7] border border-black/15 shadow-sm">
                  {owner.photo_url ? (
                    <img
                      src={owner.photo_url}
                      alt={owner.display_name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-[#efeae0] p-4">
                      <img src="/assets/egg-3d-mascot.png" alt="Owner" className="w-3/4 h-auto" />
                    </div>
                  )}
                </div>

                {/* Emerald green honor price tag positioned cleanly on exposed bottom edge */}
                <span className="absolute bottom-2 sm:bottom-2.5 left-1/2 -translate-x-1/2 z-40 rotate-[-4deg] rounded-[2px] bg-[#0d6e47] px-3 sm:px-3.5 py-0.5 sm:py-1 font-display text-sm sm:text-lg font-extrabold text-white shadow-[0_4px_8px_rgba(0,0,0,0.45)] border border-[#063824] whitespace-nowrap">
                  {formatPrice(owner.price_bdt, locale)}
                </span>
              </Link>
            ))}
          </div>

          <div className="mt-10 sm:mt-14 text-center">
            <Link
              href="/hall-of-fame"
              className="inline-block font-display text-base sm:text-xl font-extrabold text-white drop-shadow-[0_2px_5px_rgba(0,0,0,0.9)] underline underline-offset-4 decoration-[#f4c41c] decoration-2 hover:text-[#f4c41c] transition-colors"
            >
              {t.wallFullHofLink}
            </Link>
          </div>
        </div>
      </section>

      {/* SECTION 3: NAVY HOW TO BUY */}
      <section className="relative w-full overflow-hidden bg-[#223044] text-white">
        {/* Vertical grey metal pole behind the center */}
        <div
          className="pointer-events-none absolute inset-y-0 left-1/2 -translate-x-1/2 w-10 sm:w-12"
          style={{
            background:
              'linear-gradient(90deg, #3c434d 0%, #7d8590 38%, #a2abb5 52%, #59616c 78%, #2c3138 100%)',
            boxShadow: '0 0 24px rgba(0,0,0,0.45)',
          }}
          aria-hidden="true"
        />

        <div className="relative z-10 mx-auto max-w-[820px] px-4 sm:px-6 py-20 sm:py-26 text-center">
          <h2 className="font-display text-5xl sm:text-[74px] font-extrabold leading-[1.02] text-[#f4f1ea] drop-shadow-[0_3px_10px_rgba(0,0,0,0.5)]">
            {locale === 'bn' ? (
              <>
                <span className="block">ভালো মানুষ</span>
                <span className="block">কীভাবে হবেন</span>
              </>
            ) : (
              <>
                <span className="block">How to become</span>
                <span className="block">a Valo Manush</span>
              </>
            )}
          </h2>

          <div className="mt-10 space-y-5 text-left">
            {[
              { n: 1, text: t.howToStep1(priceText), tilt: '-rotate-[0.8deg]' },
              { n: 2, text: t.howToStep2, tilt: 'rotate-[0.6deg]' },
              { n: 3, text: t.howToStep3, tilt: '-rotate-[0.5deg]' },
            ].map((step) => (
              <div
                key={step.n}
                className={`paper-strip flex items-stretch overflow-hidden rounded-[2px] ${step.tilt}`}
              >
                <div className="w-16 sm:w-20 shrink-0 bg-[#14171c] flex items-center justify-center font-display text-3xl sm:text-4xl font-extrabold text-[#f4c41c]">
                  {step.n}
                </div>
                <div className="flex-1 px-6 sm:px-7 py-5 sm:py-6 font-display text-2xl sm:text-[29px] font-extrabold text-[#14171c] leading-tight flex items-center">
                  {step.text}
                </div>
              </div>
            ))}
          </div>

          <div className="mt-9">
            <Link
              href="/rules"
              className="inline-block font-display text-base sm:text-lg font-extrabold text-[#f4f1ea] underline underline-offset-4 decoration-[#0d6e47] decoration-2 hover:text-[#f4c41c] transition-colors"
            >
              {t.howToRulesLink}
            </Link>
          </div>
        </div>
      </section>

      {/* SECTION 4: YELLOW CLOSER — large outlined brand name slowly blooms with black ink in an oval from center */}
      <section className="relative w-full overflow-hidden bg-[#f4c41c] text-[#14171c] py-20 sm:py-30 px-4">
        <div className="relative z-10 mx-auto max-w-[1360px] text-center flex flex-col items-center">
          <InkFillWordmark text={t.brandName} />

          <h2 className="font-display text-[26px] sm:text-[48px] font-extrabold text-[#12151a] leading-tight">
            {t.yellowSlogan}
          </h2>

          <div className="mt-6 sm:mt-7 w-full max-w-[620px]">
            <Link
              href="/takeover"
              className="block w-full transition-transform hover:-translate-y-0.5 active:translate-y-0"
            >
              <TinSign variant="green" className="px-5 sm:px-7 py-3.5 sm:py-4 text-center">
                <div className="flex sm:block items-center justify-between gap-3">
                  <span className="font-display text-lg sm:text-[26px] font-extrabold leading-tight text-left sm:text-center drop-shadow-[0_2px_3px_rgba(0,0,0,0.55)]">
                    {locale === 'bn'
                      ? 'বিলবোর্ডে নিজেকে ভালো মানুষ ঘোষণা করুন'
                      : 'Claim the Good Person billboard'}
                  </span>
                  <span className="font-display text-2xl sm:text-[26px] font-extrabold sm:ml-2 shrink-0 drop-shadow-[0_2px_3px_rgba(0,0,0,0.55)]">
                    {priceText}
                  </span>
                </div>
              </TinSign>
            </Link>
          </div>
        </div>
      </section>

      <SiteFooter />

      <ReportModal
        open={reportKind !== null}
        kind={reportKind ?? 'report'}
        ownerId={activeOwner.id}
        ownerName={`${activeOwner.display_name} (#${activeOwner.case_number})`}
        onClose={() => setReportKind(null)}
      />
    </div>
  );
}
