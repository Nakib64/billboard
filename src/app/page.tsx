import { Suspense } from 'react';
import { connection } from 'next/server';
import { HomeClient } from '@/components/HomeClient';
import { getActiveOwner, getRecentOwners, getStats } from '@/lib/db';

async function HomeContent({
  searchParams,
}: {
  searchParams: Promise<{ paid?: string }>;
}) {
  await connection();
  const params = await searchParams;
  const activeOwner = getActiveOwner();
  const recentOwners = getRecentOwners(4, true);
  const stats = getStats();

  if (!activeOwner) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#223044] text-white p-8">
        No billboard entries found.
      </div>
    );
  }

  return (
    <HomeClient
      activeOwner={activeOwner}
      recentOwners={recentOwners}
      stats={stats}
      justPaid={params.paid === '1'}
    />
  );
}

export default function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ paid?: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#223044] text-[#f4f1ea] flex items-center justify-center font-display text-xl">
          বাংলাদেশী ভালো মানুষ লোড হচ্ছে...
        </div>
      }
    >
      <HomeContent searchParams={searchParams} />
    </Suspense>
  );
}
