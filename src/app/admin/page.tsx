import type { Metadata } from 'next';
import { Suspense } from 'react';
import { connection } from 'next/server';
import { AdminClient } from '@/components/AdminClient';
import { isAdminAuthenticated } from '@/lib/auth';

export const metadata: Metadata = {
  title: 'Admin',
  robots: { index: false, follow: false },
};

async function AdminContent() {
  await connection();
  const authenticated = await isAdminAuthenticated();
  return <AdminClient initialAuthenticated={authenticated} />;
}

export default function AdminPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-slate-50 p-8 text-sm text-slate-500">Loading admin...</div>}>
      <AdminContent />
    </Suspense>
  );
}
