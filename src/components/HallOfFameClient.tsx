'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  formatDurationText,
  formatNumber,
  formatPrice,
} from '@/lib/constants';
import type { HallOfFameStats, PublicOwner } from '@/lib/types';
import { useLocale } from './LocaleProvider';
import { SiteFooter } from './SiteFooter';
import { SiteHeader } from './SiteHeader';

/** 3D glossy cylindrical bar shading matching target Hall of Fame spines */
function getCylinderStyle(colorKey: string) {
  switch (colorKey) {
    case 'yellow':
      return {
        background:
          'linear-gradient(90deg, #b88908 0%, #f7cb24 28%, #ffe36b 46%, #e0ab0c 78%, #8f6804 100%)',
        text: '#14171c',
      };
    case 'red':
      return {
        background:
          'linear-gradient(90deg, #7d1613 0%, #d42b26 28%, #ef5a54 46%, #b8211c 78%, #630f0c 100%)',
        text: '#fffaf4',
      };
    case 'white':
      return {
        background:
          'linear-gradient(90deg, #aba598 0%, #ebe6dc 28%, #fbf9f4 46%, #d5cec0 78%, #8c8578 100%)',
        text: '#14171c',
      };
    case 'black':
      return {
        background:
          'linear-gradient(90deg, #090b0f 0%, #262b33 28%, #474f5c 46%, #181b21 78%, #050709 100%)',
        text: '#f5c61e',
      };
    case 'green':
      return {
        background:
          'linear-gradient(90deg, #063824 0%, #0f7d51 28%, #21a66f 46%, #0b5d3c 78%, #04291a 100%)',
        text: '#f6fff9',
      };
    case 'blue':
    default:
      return {
        background:
          'linear-gradient(90deg, #0c3163 0%, #1d64bd 28%, #468ce0 46%, #154e96 78%, #09264d 100%)',
        text: '#ffffff',
      };
  }
}

export function HallOfFameClient({
  initialOwners,
  initialTotal,
  initialStats,
}: {
  initialOwners: PublicOwner[];
  initialTotal: number;
  initialStats: HallOfFameStats;
}) {
  const { locale, t } = useLocale();
  const [sort, setSort] = useState<'recent' | 'longest'>('recent');
  const [owners, setOwners] = useState<PublicOwner[]>(initialOwners);
  const [total, setTotal] = useState(initialTotal);
  const [stats, setStats] = useState<HallOfFameStats>(initialStats);
  const [selectedId, setSelectedId] = useState<number>(initialOwners[0]?.id ?? 0);
  const [loading, setLoading] = useState(false);

  const selected = owners.find((o) => o.id === selectedId) ?? owners[0] ?? null;

  const fetchList = async (nextSort: 'recent' | 'longest', offset = 0, append = false) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/hall-of-fame?sort=${nextSort}&limit=15&offset=${offset}`, {
        cache: 'no-store',
      });
      if (!res.ok) return;
      const data = (await res.json()) as {
        owners: PublicOwner[];
        total: number;
        stats: HallOfFameStats;
      };
      setStats(data.stats);
      setTotal(data.total);
      if (append) {
        setOwners((prev) => {
          const existing = new Set(prev.map((p) => p.id));
          return [...prev, ...data.owners.filter((o) => !existing.has(o.id))];
        });
      } else {
        setOwners(data.owners);
        if (data.owners[0]) setSelectedId(data.owners[0].id);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSortChange = (nextSort: 'recent' | 'longest') => {
    if (nextSort === sort) return;
    setSort(nextSort);
    void fetchList(nextSort, 0, false);
  };

  // Compute varied, realistic heights using log scale AND guaranteeing every vertical label fits completely inside its bar!
  const getBarHeightPx = (durationSeconds: number, label: string) => {
    const safe = Math.max(1, durationSeconds);
    const maxLog = Math.log10(Math.max(60, stats.longest_seconds) + 1);
    const valLog = Math.log10(safe + 1);
    const ratio = Math.min(1, Math.max(0, valLog / maxLog));
    const logHeight = Math.round(150 + ratio * 155);
    const minForText = Math.max(145, label.length * 8.2 + 44);
    return Math.min(320, Math.max(logHeight, Math.round(minForText)));
  };

  return (
    <div className="min-h-screen flex flex-col overflow-x-hidden">
      <SiteHeader />

      {/* Full-bleed dusk sky + Dhaka rooftops spanning smoothly all the way behind card and Load More button */}
      <main
        className="relative flex-1 bg-[#2e4359] bg-cover bg-center bg-no-repeat"
        style={{ backgroundImage: "url('/assets/hero-dusk-pink.jpg')" }}
      >
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'linear-gradient(180deg, rgba(36,54,74,0.22) 0%, rgba(28,42,58,0.28) 55%, rgba(12,18,26,0.58) 100%)',
          }}
        />

        <div className="relative z-10 mx-auto max-w-[1160px] px-4 sm:px-6 pt-11 sm:pt-14 pb-16 sm:pb-20">
          {/* Big off-white title */}
          <h1 className="font-display text-center text-5xl sm:text-[68px] font-extrabold text-[#f5f2eb] leading-none drop-shadow-[0_4px_14px_rgba(0,0,0,0.48)]">
            {t.hofTitle}
          </h1>

          {/* 4 aged-paper stat cards */}
          <div className="mt-8 grid grid-cols-2 md:grid-cols-4 gap-3.5 sm:gap-4 max-w-[920px] mx-auto items-stretch">
            {[
              { label: t.hofLongest, value: formatDurationText(stats.longest_seconds, locale) },
              { label: t.hofShortest, value: formatDurationText(stats.shortest_seconds, locale) },
              { label: t.hofTotal, value: formatNumber(stats.total_count, locale) },
              { label: t.hofToday, value: formatNumber(stats.today_count, locale) },
            ].map((item) => (
              <div
                key={item.label}
                className="paper-strip rounded-[3px] px-4 py-4 sm:py-5 text-center flex flex-col justify-center"
              >
                <div className="text-xs sm:text-[13px] font-bold text-[#3a342c]">{item.label}</div>
                <div className="font-display mt-1.5 text-2xl sm:text-[34px] font-extrabold text-[#0d6e47] leading-[1.08]">
                  {item.value}
                </div>
              </div>
            ))}
          </div>

          {/* Toggle pills */}
          <div className="mt-7 flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => handleSortChange('recent')}
              className={`rounded-full px-5 py-2 font-display text-sm sm:text-base font-extrabold border-2 border-[#14171c] shadow-md transition-colors cursor-pointer ${
                sort === 'recent'
                  ? 'bg-[#f4c41c] text-[#14171c]'
                  : 'bg-[#15181e] text-[#f4f1ea] hover:bg-[#232833]'
              }`}
            >
              {t.hofSortRecent}
            </button>
            <button
              type="button"
              onClick={() => handleSortChange('longest')}
              className={`rounded-full px-5 py-2 font-display text-sm sm:text-base font-extrabold border-2 border-[#14171c] shadow-md transition-colors cursor-pointer ${
                sort === 'longest'
                  ? 'bg-[#f4c41c] text-[#14171c]'
                  : 'bg-[#15181e] text-[#f4f1ea] hover:bg-[#232833]'
              }`}
            >
              {t.hofSortLongest}
            </button>
          </div>

          {/* 3D glossy cylindrical rounded bars standing directly on a slim brushed-metal pipe shelf (hidden scrollbar) */}
          <div className="mt-10 max-w-[940px] mx-auto">
            <div className="no-scrollbar overflow-x-auto overflow-y-hidden -mx-2 px-2">
              <div className="inline-flex min-w-full items-end justify-start sm:justify-center gap-1 sm:gap-1.5 px-2 pt-7 pb-0">
                {owners.map((owner, idx) => {
                  const isSelected = selected?.id === owner.id;
                  const durationLabel = formatDurationText(owner.duration_seconds, locale);
                  const heightPx = getBarHeightPx(owner.duration_seconds, durationLabel);
                  const cyl = getCylinderStyle(owner.billboard_color);

                  return (
                    <button
                      key={owner.id}
                      type="button"
                      onClick={() => setSelectedId(owner.id)}
                      title={`${owner.display_name} — ${durationLabel}`}
                      className={`hof-bar-enter relative shrink-0 w-[40px] sm:w-[46px] rounded-t-full overflow-hidden flex items-end justify-center border-x border-t border-black/35 transition-transform duration-150 cursor-pointer ${
                        isSelected
                          ? '-translate-y-4 shadow-[0_12px_20px_rgba(0,0,0,0.6),0_0_0_2px_#f4c41c] z-20'
                          : 'hover:-translate-y-2 shadow-[0_6px_12px_rgba(0,0,0,0.45)] z-10'
                      }`}
                      style={{
                        height: `${heightPx}px`,
                        background: cyl.background,
                        animationDelay: `${Math.min(idx * 30, 420)}ms`,
                      }}
                    >
                      {/* Glossy domed top cap highlight */}
                      <span
                        className="pointer-events-none absolute top-0 inset-x-0 h-8 bg-gradient-to-b from-white/35 to-transparent"
                        aria-hidden="true"
                      />

                      <span
                        className="relative z-10 font-display text-[13px] sm:text-[15px] font-extrabold leading-none whitespace-nowrap pb-3 pt-4 select-none overflow-hidden text-ellipsis max-h-full"
                        style={{
                          color: cyl.text,
                          writingMode: 'vertical-rl',
                          transform: 'rotate(180deg)',
                          textShadow:
                            cyl.text === '#14171c' ? 'none' : '0 1px 2px rgba(0,0,0,0.45)',
                        }}
                      >
                        {durationLabel}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Slim brushed grey cylindrical metal shelf sitting flush under the bars */}
            <div className="metal-shelf h-4 w-full rounded-full" aria-hidden="true" />
          </div>

          {/* Selected owner off-white card — drops down cleanly from the shelf whenever opened */}
          {selected && (
            <div
              key={selected.id}
              className="hof-card-enter relative z-10 mt-7 max-w-[940px] mx-auto bg-[#f6f3ec] rounded-[3px] border border-black/25 shadow-[0_18px_36px_rgba(0,0,0,0.52)] p-6 sm:p-8"
            >
              <div className="grid grid-cols-1 sm:grid-cols-[240px_1fr] gap-6 sm:gap-8 items-center">
                <div className="mx-auto sm:mx-0 w-[210px] sm:w-full bg-white p-2.5 shadow-[0_10px_20px_rgba(0,0,0,0.22)] border border-black/15 -rotate-2">
                  <div className="aspect-square w-full overflow-hidden bg-[#eae4d8]">
                    {selected.photo_url ? (
                      <img
                        src={selected.photo_url}
                        alt={selected.display_name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center p-4">
                        <img src="/assets/egg-3d-mascot.png" alt="Owner" className="w-3/4 h-auto" />
                      </div>
                    )}
                  </div>
                </div>

                <div className="min-w-0">
                  <h2 className="font-display text-3xl sm:text-[42px] font-extrabold text-[#12151a] leading-tight break-words">
                    {selected.display_name}
                  </h2>
                  <p className="mt-2 font-display text-xl sm:text-[26px] font-bold text-[#22252b] leading-snug break-words">
                    {selected.message}
                  </p>

                  <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-1 text-sm sm:text-base font-bold">
                    <span className="font-display text-2xl sm:text-3xl font-extrabold text-[#0d6e47]">
                      {formatPrice(selected.price_bdt, locale)}
                    </span>
                    <span className="text-[#3f3a32]">
                      {selected.status === 'active'
                        ? t.hofOnBillboardNow
                        : formatDurationText(selected.duration_seconds, locale)}
                    </span>
                    <span className="text-[#6a6358]">#{selected.case_number}</span>
                  </div>

                  <div className="mt-5">
                    <Link
                      href={`/owner/${selected.case_number}`}
                      className="inline-block font-display text-base sm:text-lg font-extrabold text-[#14171c] underline underline-offset-4 decoration-[#0d6e47] decoration-2 hover:text-[#0d6e47]"
                    >
                      {t.hofViewFull}
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Centered off-white Load more button */}
          {owners.length < total && (
            <div className="mt-8 text-center">
              <button
                type="button"
                disabled={loading}
                onClick={() => void fetchList(sort, owners.length, true)}
                className="rounded-[3px] bg-[#f5f2eb] px-8 py-3 font-display text-base sm:text-lg font-extrabold text-[#14171c] border border-black/25 shadow-[0_8px_18px_rgba(0,0,0,0.42)] hover:bg-[#f4c41c] transition-colors cursor-pointer disabled:opacity-60"
              >
                {loading ? (locale === 'bn' ? 'লোড হচ্ছে...' : 'Loading...') : t.hofLoadMore}
              </button>
            </div>
          )}
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
