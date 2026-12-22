'use client';

import { BILLBOARD_COLORS, formatNumber, sanitizeExternalUrl } from '@/lib/constants';
import type { BillboardColor, Locale, StickerKey } from '@/lib/types';
import { useLocale } from './LocaleProvider';
import { StickerBadge } from './StickerBadge';

export interface BillboardData {
  displayName: string;
  isAnonymous?: boolean;
  caseNumber: number;
  message: string;
  giftBy?: string | null;
  linkUrl?: string | null;
  photoUrl?: string | null;
  billboardColor: BillboardColor;
  sticker: StickerKey;
}

function PoliceTape({ locale, className = '' }: { locale: Locale; className?: string }) {
  const chunk = 'সাবধান! এখানে একজন ভালো মানুষ আছেন  •  CAUTION: EXTREMELY GOOD PERSON  •  ';
  const repeated = chunk.repeat(4);

  return (
    <div
      className={`police-tape-wrap overflow-hidden whitespace-nowrap py-1.5 sm:py-2 font-display text-xs sm:text-sm font-extrabold tracking-wide ${className}`}
      aria-label={locale === 'bn' ? 'সাবধান! এখানে একজন ভালো মানুষ আছেন' : 'Caution: extremely good person'}
    >
      <div className="inline-block">{repeated}</div>
    </div>
  );
}

export function Billboard({
  data,
  layout = 'landscape',
  showMascot = true,
  showScaffold = true,
  exportRef,
}: {
  data: BillboardData;
  layout?: 'landscape' | 'portrait';
  showMascot?: boolean;
  showScaffold?: boolean;
  exportRef?: React.RefObject<HTMLDivElement | null>;
}) {
  const { locale, t } = useLocale();
  const colorMeta = BILLBOARD_COLORS[data.billboardColor] ?? BILLBOARD_COLORS.blue;
  const shownName = data.isAnonymous ? t.posterAnonymous : data.displayName || t.posterAnonymous;
  const caseText = `${t.posterCasePrefix} ${formatNumber(String(data.caseNumber).padStart(4, '0'), locale)}`;
  const safeHref = sanitizeExternalUrl(data.linkUrl);
  const shownMessage = data.message.trim() || t.posterPlaceholderMsg;

  const isPortrait = layout === 'portrait';
  const isDefaultBlue = data.billboardColor === 'blue';

  return (
    <div
      ref={exportRef}
      className={`relative w-full mx-auto select-none pt-12 sm:pt-20 ${
        isPortrait ? 'max-w-[460px]' : 'max-w-[820px]'
      }`}
    >
      {/* Thick weathered GREY METAL outer billboard frame */}
      <div
        className={`billboard-grey-frame relative z-10 rounded-[4px] ${
          isPortrait ? 'p-2.5 sm:p-3' : 'p-2 sm:p-3'
        }`}
      >
        {/* Real photographed horizontal rusty steel bar + 3 arched gooseneck pipe lamps */}
        <img
          src="/assets/billboard-lamps-real.png"
          alt=""
          aria-hidden="true"
          draggable={false}
          className={`pointer-events-none absolute z-30 h-auto object-contain drop-shadow-[0_6px_10px_rgba(0,0,0,0.55)] ${
            isPortrait
              ? 'bottom-[calc(100%-15px)] left-[6%] w-[78%]'
              : 'bottom-[calc(100%-14px)] sm:bottom-[calc(100%-24px)] left-[3%] sm:left-[6%] w-[76%] sm:w-[68%]'
          }`}
        />

        {/* Smaller 3D smug egg mascot seated flush on top-right corner of the grey metal frame (visible on mobile too!) */}
        {showMascot && (
          <div
            className={`absolute z-40 pointer-events-none ${
              isPortrait
                ? 'bottom-[calc(100%-6px)] -right-1 w-12 sm:w-14'
                : 'bottom-[calc(100%-8px)] right-1 sm:right-5 w-14 sm:w-16 md:w-[82px]'
            }`}
          >
            <img
              src="/assets/egg-3d-mascot.png"
              alt="BangladeshiValoManush ম্যাসকট"
              className="w-full h-auto drop-shadow-[0_6px_10px_rgba(0,0,0,0.72)]"
              draggable={false}
            />
          </div>
        )}

        {/* Outer frame corner bolts */}
        <span className="tin-screw" style={{ top: '5px', left: '5px' }} aria-hidden="true" />
        <span className="tin-screw" style={{ top: '5px', right: '5px' }} aria-hidden="true" />
        <span className="tin-screw" style={{ bottom: '5px', left: '5px' }} aria-hidden="true" />
        <span className="tin-screw" style={{ bottom: '5px', right: '5px' }} aria-hidden="true" />

        {/* Real weathered steel billboard panel inside frame */}
        <div
          className={`billboard-inner-panel relative w-full rounded-[2px] border border-black/55 overflow-visible ${
            isPortrait
              ? 'px-3.5 pt-10 pb-14 min-h-[520px] sm:min-h-[560px]'
              : 'px-3 sm:px-8 md:px-10 pt-5 sm:pt-10 pb-10 sm:pb-26 sm:min-h-[550px] flex flex-col justify-start'
          }`}
          style={{
            backgroundColor: colorMeta.hex,
            backgroundImage: isDefaultBlue ? "url('/assets/billboard-panel-blue.jpg')" : undefined,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
          }}
        >
          {/* Soft warm real-lamp glow falling across the upper metal panel */}
          <div
            className="pointer-events-none absolute top-0 inset-x-0 h-32 z-[1]"
            style={{
              background:
                'radial-gradient(ellipse 18% 90% at 18% 0%, rgba(255,220,145,0.28) 0%, transparent 100%), radial-gradient(ellipse 18% 90% at 40% 0%, rgba(255,220,145,0.28) 0%, transparent 100%), radial-gradient(ellipse 18% 90% at 62% 0%, rgba(255,220,145,0.26) 0%, transparent 100%)',
            }}
            aria-hidden="true"
          />

          {/* Slightly tilted wanted poster — paper image isolated behind un-filtered text so Chromium NEVER clips Bangla glyphs */}
          <div
            className={`relative z-20 mx-auto ${
              isPortrait
                ? 'w-full rotate-[-0.8deg]'
                : 'w-full max-w-[680px] rotate-[-1.2deg]'
            }`}
          >
            {/* Real torn stained paper image layer */}
            <img
              src="/assets/torn-poster-paper.png"
              alt=""
              aria-hidden="true"
              draggable={false}
              className="pointer-events-none select-none absolute inset-0 w-full h-full object-fill drop-shadow-[0_16px_26px_rgba(0,0,0,0.52)]"
            />

            {/* Crisp text & photo content layer (NO CSS filter on this element!) */}
            <div
              className={`relative z-10 text-[#17191c] ${
                isPortrait
                  ? 'px-5 sm:px-7 pt-8 pb-10'
                  : 'px-6 sm:px-11 md:px-14 pt-6 sm:pt-10 pb-8 sm:pb-12'
              }`}
            >
              {/* Poster headline — proud Bangladesh civic green */}
              <h2
                className={`font-display text-center font-extrabold text-[#0b6641] leading-[1.12] pt-0.5 text-balance ${
                  isPortrait ? 'text-[26px] sm:text-[31px]' : 'text-[26px] sm:text-[40px]'
                }`}
              >
                {t.posterHeadline}
              </h2>

              {/* Subline between two black rules */}
              <div className="mt-2 border-y-[3px] border-[#17191c] py-1.5 text-center">
                <p className="font-display text-sm sm:text-[19px] font-extrabold text-[#17191c] leading-snug">
                  {t.posterSubline}
                </p>
              </div>

              {isPortrait ? (
                <div className="mt-4 flex flex-col items-center">
                  <div className="relative flex items-stretch justify-center gap-2 w-full max-w-[270px]">
                    <div className="height-ruler w-5 shrink-0 opacity-80" aria-hidden="true" />
                    <div className="relative flex-1 bg-white p-1.5 shadow-[0_6px_14px_rgba(0,0,0,0.22)] border border-black/15">
                      <div className="relative aspect-[4/4.2] w-full overflow-hidden bg-[#f4f2ee] flex items-center justify-center">
                        {data.photoUrl ? (
                          <img
                            src={data.photoUrl}
                            alt={shownName}
                            className="w-full h-full object-cover object-center"
                          />
                        ) : (
                          <img
                            src="/assets/egg-3d-mascot.png"
                            alt="Default avatar"
                            className="w-3/4 h-auto object-contain py-3"
                          />
                        )}
                      </div>
                      {data.sticker !== 'none' && (
                        <div className="absolute -top-4 -left-4 z-20">
                          <StickerBadge sticker={data.sticker} />
                        </div>
                      )}
                      <div className="fugitive-stamp absolute top-2 -right-5 z-20 rotate-[12deg] px-3 py-0.5 font-display text-lg sm:text-xl font-extrabold leading-tight whitespace-nowrap">
                        {t.posterStamp}
                      </div>
                      <div className="-mt-7 relative z-10 mx-1 rounded-[2px] bg-[#2a2e33]/92 border border-white/25 px-3 py-1.5 text-center text-white shadow-md">
                        <div className="font-display text-sm sm:text-base font-extrabold uppercase tracking-wide leading-tight truncate">
                          {shownName}
                        </div>
                        <div className="text-[11px] font-semibold text-[#d7d3cb] leading-tight mt-0.5">
                          {caseText}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="mt-5 w-full text-center px-1">
                    <p className="text-xs font-semibold text-[#5a5043]">{t.posterLastHeard}</p>
                    <p className="font-display mt-1 text-xl font-extrabold text-[#16191e] leading-snug break-words">
                      {shownMessage}
                    </p>
                    <div className="mt-3 inline-flex items-center gap-1.5 rounded-[3px] bg-[#d6ccba] border border-[#9e937f] px-3 py-1 text-xs font-bold text-[#1f2328] shadow-inner">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#7c7263]" />
                      <span>{data.giftBy?.trim() ? `${t.posterGiftPrefix} ${data.giftBy.trim()}` : shownName}</span>
                      <span className="h-1.5 w-1.5 rounded-full bg-[#7c7263]" />
                    </div>
                    {safeHref && (
                      <div className="mt-2">
                        <a
                          href={safeHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs font-bold text-[#0b6641] underline underline-offset-2 hover:text-[#1b5699]"
                        >
                          {t.posterLinkCta}
                        </a>
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div className="mt-5 grid grid-cols-1 sm:grid-cols-[245px_1fr] gap-5 sm:gap-6 items-center">
                  <div className="relative flex items-stretch gap-2 mx-auto sm:mx-0 w-full max-w-[255px]">
                    <div className="height-ruler w-5 shrink-0 opacity-80" aria-hidden="true" />
                    <div className="relative flex-1 bg-white p-2 shadow-[0_6px_14px_rgba(0,0,0,0.26)] border border-black/15">
                      <div className="relative aspect-[4/4.3] w-full overflow-hidden bg-[#f2f0ec] flex items-center justify-center">
                        {data.photoUrl ? (
                          <img
                            src={data.photoUrl}
                            alt={shownName}
                            className="w-full h-full object-cover object-center"
                          />
                        ) : (
                          <img
                            src="/assets/egg-3d-mascot.png"
                            alt="Default avatar"
                            className="w-3/4 h-auto object-contain py-2"
                          />
                        )}
                      </div>
                      {data.sticker !== 'none' && (
                        <div className="absolute -top-5 -left-5 z-20 scale-110">
                          <StickerBadge sticker={data.sticker} />
                        </div>
                      )}
                      <div className="fugitive-stamp absolute top-1.5 -right-6 z-20 rotate-[12deg] px-3 py-0.5 font-display text-lg sm:text-xl font-extrabold leading-tight whitespace-nowrap">
                        {t.posterStamp}
                      </div>
                      <div className="-mt-8 relative z-10 mx-0.5 rounded-[2px] bg-[#262a2f]/94 border border-white/25 px-3 py-2 text-center text-white shadow-md">
                        <div className="font-display text-base sm:text-lg font-extrabold leading-tight truncate">
                          {shownName}
                        </div>
                        <div className="text-xs font-semibold text-[#d7d3cb] leading-tight mt-0.5">
                          {caseText}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col justify-center text-center sm:text-left sm:pl-7">
                    <p className="text-xs sm:text-sm font-semibold text-[#5b5245]">{t.posterLastHeard}</p>
                    <p className="font-display mt-1 text-[22px] sm:text-[32px] font-extrabold text-[#14171c] leading-[1.2] break-words">
                      {shownMessage}
                    </p>

                    <div className="relative mt-3 sm:mt-4 rounded-[3px] bg-[#d8cebb]/90 border border-[#9f937e] px-4 py-2.5 sm:py-3 text-left shadow-inner">
                      <span className="absolute left-1.5 top-1/2 -translate-y-1/2 h-1.5 w-1.5 rounded-full bg-[#6f6659]/70" aria-hidden="true" />
                      <span className="absolute right-1.5 top-1/2 -translate-y-1/2 h-1.5 w-1.5 rounded-full bg-[#6f6659]/70" aria-hidden="true" />
                      <div className="font-display text-base sm:text-lg font-extrabold text-[#14171c] truncate">
                        {shownName}
                      </div>
                      {data.giftBy?.trim() && (
                        <div className="mt-0.5 text-xs sm:text-sm font-semibold text-[#3f3930] truncate">
                          <span className="inline-block w-2 h-2 rounded-full bg-[#0d6e47] mr-1.5 align-middle" />
                          {t.posterGiftPrefix} {data.giftBy.trim()}
                        </div>
                      )}
                      {safeHref && (
                        <a
                          href={safeHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-1.5 inline-block text-xs sm:text-sm font-bold text-[#14171c] underline underline-offset-2 hover:text-[#0d6e47]"
                        >
                          {t.posterLinkCta}
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Yellow police tape crossing near bottom of billboard frame */}
        <PoliceTape
          locale={locale}
          className={`absolute -bottom-2.5 left-[-4%] right-[-4%] z-30 ${
            isPortrait ? 'rotate-[-1.8deg]' : 'rotate-[-2deg]'
          }`}
        />
      </div>

      {/* Real photographed 2 tall rusted cross-braced lattice steel scaffold towers */}
      {showScaffold && (
        <div className="relative z-0 mx-auto w-[78%] sm:w-[60%] -mt-1 pointer-events-none flex justify-center">
          <img
            src="/assets/billboard-scaffold-real.png"
            alt=""
            aria-hidden="true"
            draggable={false}
            className="w-full h-auto drop-shadow-[0_10px_14px_rgba(0,0,0,0.72)]"
          />
        </div>
      )}
    </div>
  );
}
