import type { Metadata } from 'next';
import Link from 'next/link';
import { SiteFooter } from '@/components/SiteFooter';
import { SiteHeader } from '@/components/SiteHeader';

export const metadata: Metadata = {
  title: 'শর্তাবলি',
  description: 'BangladeshiValoManush (বাংলাদেশী ভালো মানুষ) ব্যবহারের শর্তাবলি ও নীতিমালা।',
  alternates: { canonical: '/terms' },
};

export default function TermsPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#223044]">
      <SiteHeader />
      <main className="flex-1 px-4 sm:px-6 py-12">
        <div className="mx-auto max-w-2xl rounded-[3px] bg-[#f4f1ea] p-6 sm:p-9 text-[#17191c] shadow-2xl space-y-5">
          <h1 className="font-display text-3xl font-extrabold">শর্তাবলি / Terms of Service</h1>
          <p className="text-sm leading-relaxed text-[#33363c]">
            বাংলাদেশী ভালো মানুষ (BangladeshiValoManush) একটি বিনোদনমূলক ডিজিটাল বিলবোর্ড। নির্ধারিত ফি বিকাশ বা নগদে পরিশোধ করে TrxID জমা দিলে অ্যাডমিন ম্যানুয়ালি যাচাই করার পরেই আপনার ছবি ও ভালো কথা হোমপেজে দেখানো হয়।
          </p>
          <ul className="list-disc pl-5 space-y-2 text-sm text-[#33363c]">
            <li>সাধারণ প্যাকেজে পরের যাচাইকৃত ব্যক্তি না আসা পর্যন্ত বিলবোর্ড লাইভ থাকে।</li>
            <li>লকড সময় (Fixed Hours) প্যাকেজে নির্দিষ্ট সময় শেষ না হওয়া পর্যন্ত কেউ বিলবোর্ড পরিবর্তন করতে পারবে না।</li>
            <li>একবার লাইভ হয়ে গেলে টাকা ফেরতযোগ্য নয়। নিয়ম ভাঙায় বাদ পড়লে টাকা ফেরত দেওয়া হবে।</li>
            <li>অশ্লীল, বেটিং, রাজনৈতিক প্রচার, ঘৃণা ছড়ানো বা ফোন নম্বরযুক্ত কনটেন্ট সম্পূর্ণ নিষিদ্ধ।</li>
          </ul>
          <Link href="/rules" className="inline-block text-sm font-bold text-[#0d6e47] underline">
            ← নিয়মকানুনে ফিরে যান
          </Link>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
