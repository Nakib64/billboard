'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { formatDurationText, formatPrice } from '@/lib/constants';
import type { PublicOwner, ReportKind } from '@/lib/types';
import { Billboard } from './Billboard';
import { useLocale } from './LocaleProvider';
import { ReportModal } from './ReportModal';
import { SiteFooter } from './SiteFooter';
import { SiteHeader } from './SiteHeader';

export function OwnerDetailClient({ owner }: { owner: PublicOwner }) {
  const { locale, t } = useLocale();
  const [reportKind, setReportKind] = useState<ReportKind | null>(null);

  return (
    <div className="min-h-screen flex flex-col overflow-x-hidden">
      <SiteHeader />

      <main
        className="relative flex-1 bg-[#2b3f54] bg-cover bg-center"
        style={{ backgroundImage: "url('/images/hero-dusk-bg.jpg')" }}
      >
        <div className="absolute inset-0 bg-[#1a2738]/60 pointer-events-none" />

        <div className="relative z-10 mx-auto max-w-4xl px-4 sm:px-6 py-10 sm:py-14">
          <Link
            href="/hall-of-fame"
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-[#f4f1ea] hover:text-[#f4c41c] mb-6"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{t.navHallOfFame}</span>
          </Link>

          <Billboard
            layout="landscape"
            data={{
              displayName: owner.display_name,
              isAnonymous: owner.is_anonymous,
              caseNumber: owner.case_number,
              message: owner.message,
              giftBy: owner.gift_by,
              linkUrl: owner.link_url,
              photoUrl: owner.photo_url,
              billboardColor: owner.billboard_color,
              sticker: owner.sticker,
            }}
          />

          <div className="mt-6 max-w-[660px] mx-auto bg-[#f6f3ec] rounded-[3px] border border-black/20 p-5 flex flex-wrap items-center justify-between gap-4 shadow-xl">
            <div className="space-y-1">
              <div className="font-display text-lg font-extrabold text-[#14171c]">
                {owner.display_name}{' '}
                <span className="text-[#0d6e47] ml-2">{formatPrice(owner.price_bdt, locale)}</span>
              </div>
              <div className="text-xs font-bold text-[#4a443c]">
                {owner.status === 'active'
                  ? t.hofOnBillboardNow
                  : formatDurationText(owner.duration_seconds, locale)}{' '}
                • #{owner.case_number}
              </div>
            </div>

            <div className="inline-flex items-center rounded-full bg-[#151c26] px-3 py-1.5 text-[11px] font-bold text-[#e5e0d5]">
              <button
                type="button"
                onClick={() => setReportKind('remove_me')}
                className="hover:text-[#f4c41c] px-1.5 cursor-pointer"
              >
                {t.heroRemoveMe}
              </button>
              <span className="text-white/30">|</span>
              <button
                type="button"
                onClick={() => setReportKind('report')}
                className="hover:text-[#f4c41c] px-1.5 cursor-pointer"
              >
                {t.heroReport}
              </button>
            </div>
          </div>
        </div>
      </main>

      <SiteFooter />

      <ReportModal
        open={reportKind !== null}
        kind={reportKind ?? 'report'}
        ownerId={owner.id}
        ownerName={`${owner.display_name} (#${owner.case_number})`}
        onClose={() => setReportKind(null)}
      />
    </div>
  );
}
