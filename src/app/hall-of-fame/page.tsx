import type { Metadata } from 'next';
import { Suspense } from 'react';
import { connection } from 'next/server';
import { HallOfFameClient } from '@/components/HallOfFameClient';
import { getHallOfFameOwners, getStats } from '@/lib/db';
import { OG_IMAGE } from '@/lib/seo';

export const metadata: Metadata = {
  title: 'হল অফ ফেম — সেরা ভালো মানুষদের তালিকা',
  description:
    'এখন পর্যন্ত BangladeshiValoManush বিলবোর্ডে থাকা সকল বাংলাদেশী ভালো মানুষের তালিকা, সময়কাল এবং রেকর্ড।',
  alternates: { canonical: '/hall-of-fame' },
  openGraph: {
    title: 'হল অফ ফেম | BangladeshiValoManush',
    description:
      'বাংলাদেশের সবচেয়ে ভালো মানুষদের হল অফ ফেম — দেখুন কে সবচেয়ে বেশি সময় বিলবোর্ডে ছিলেন।',
    images: [OG_IMAGE],
  },
};

async function HallOfFameContent() {
  await connection();
  const { owners, total } = getHallOfFameOwners('recent', 15, 0);
  const stats = getStats();
  return (
    <HallOfFameClient
      initialOwners={owners}
      initialTotal={total}
      initialStats={stats}
    />
  );
}

export default function HallOfFamePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#223044] text-white flex items-center justify-center font-display text-xl">
          হল অফ ফেম লোড হচ্ছে...
        </div>
      }
    >
      <HallOfFameContent />
    </Suspense>
  );
}
