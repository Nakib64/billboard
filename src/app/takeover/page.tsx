import type { Metadata } from 'next';
import { Suspense } from 'react';
import { connection } from 'next/server';
import { TakeoverClient } from '@/components/TakeoverClient';
import {
  getActiveOwner,
  getNextCaseNumber,
  getQueueCount,
  getSiteSettings,
  isOwnerCurrentlyLocked,
} from '@/lib/db';
import { OG_IMAGE } from '@/lib/seo';

export const metadata: Metadata = {
  title: 'বিলবোর্ডে নাম লেখান — ভালো মানুষ হোন',
  description:
    'নিজের ছবি ও ভালো কথা দিয়ে BangladeshiValoManush-এর হোমপেজ বিলবোর্ড দখল করুন। সাধারণ বা নির্দিষ্ট ঘন্টার লকড স্লট নিন।',
  alternates: { canonical: '/takeover' },
  openGraph: {
    title: 'বিলবোর্ডে নাম লেখান | BangladeshiValoManush',
    description:
      'মাত্র ৳20 দিয়ে নিজেকে এখন পর্যন্ত বাংলাদেশে সব থেকে ভালো মানুষ ঘোষণা করুন।',
    images: [OG_IMAGE],
  },
};

async function TakeoverContent() {
  await connection();
  const settings = getSiteSettings();
  const nextCaseNumber = getNextCaseNumber();
  const active = getActiveOwner();
  const activeLockedUntil = isOwnerCurrentlyLocked(active) ? active?.locked_until ?? null : null;
  const queueCount = getQueueCount();

  return (
    <TakeoverClient
      settings={settings}
      nextCaseNumber={nextCaseNumber}
      activeLockedUntil={activeLockedUntil}
      queueCount={queueCount}
    />
  );
}

export default function TakeoverPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#223044] text-white flex items-center justify-center font-display text-xl">
          লোড হচ্ছে...
        </div>
      }
    >
      <TakeoverContent />
    </Suspense>
  );
}
