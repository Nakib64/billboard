import type { Metadata } from 'next';
import { Suspense } from 'react';
import { connection } from 'next/server';
import { RulesClient } from '@/components/RulesClient';
import { getPriceBdt } from '@/lib/db';

export const metadata: Metadata = {
  title: 'নিয়মকানুন — কীভাবে কাজ করে',
  description:
    'BangladeshiValoManush (বাংলাদেশী ভালো মানুষ) বিলবোর্ড কীভাবে কাজ করে, বিকাশ/নগদ TrxID যাচাই, লকড ঘন্টা ও নীতিমালা জানুন।',
  alternates: { canonical: '/rules' },
};

async function RulesContent() {
  await connection();
  const priceBdt = getPriceBdt();
  return <RulesClient priceBdt={priceBdt} />;
}

export default function RulesPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#223044] text-white flex items-center justify-center font-display text-xl">
          নিয়মকানুন লোড হচ্ছে...
        </div>
      }
    >
      <RulesContent />
    </Suspense>
  );
}
