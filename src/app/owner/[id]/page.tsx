import type { Metadata } from 'next';
import { Suspense } from 'react';
import { connection } from 'next/server';
import { notFound } from 'next/navigation';
import { OwnerDetailClient } from '@/components/OwnerDetailClient';
import { getPublicOwnerById } from '@/lib/db';
import { OG_IMAGE } from '@/lib/seo';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const numId = Number(id);
  if (!Number.isInteger(numId) || numId <= 0) {
    return { title: 'সনদ পাওয়া যায়নি' };
  }
  const owner = getPublicOwnerById(numId);
  if (!owner) {
    return { title: 'সনদ পাওয়া যায়নি' };
  }
  const title = `${owner.display_name} — সনদ #${owner.case_number}`;
  const description = `"${owner.message}" — এখন পর্যন্ত বাংলাদেশে সব থেকে ভালো মানুষ (BangladeshiValoManush)।`;
  return {
    title,
    description,
    alternates: { canonical: `/owner/${owner.case_number}` },
    openGraph: {
      title: `${title} | BangladeshiValoManush`,
      description,
      images: [OG_IMAGE],
    },
    twitter: {
      card: 'summary_large_image',
      title: `${title} | BangladeshiValoManush`,
      description,
      images: [OG_IMAGE.url],
    },
  };
}

async function OwnerContent({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  const { id } = await params;
  const numId = Number(id);
  if (!Number.isInteger(numId) || numId <= 0) {
    notFound();
  }
  const owner = getPublicOwnerById(numId);
  if (!owner) {
    notFound();
  }
  return <OwnerDetailClient owner={owner} />;
}

export default function OwnerPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#223044] text-white flex items-center justify-center font-display text-xl">
          লোড হচ্ছে...
        </div>
      }
    >
      <OwnerContent params={params} />
    </Suspense>
  );
}
