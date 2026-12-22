import type { Metadata } from 'next';
import Link from 'next/link';
import { SiteFooter } from '@/components/SiteFooter';
import { SiteHeader } from '@/components/SiteHeader';

export const metadata: Metadata = {
  title: 'প্রাইভেসি নীতি',
  description: 'BangladeshiValoManush আপনার ইমেইল, ছবি ও ব্যক্তিগত তথ্যের গোপনীয়তা কীভাবে রক্ষা করে।',
  alternates: { canonical: '/privacy' },
};

export default function PrivacyPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#223044]">
      <SiteHeader />
      <main className="flex-1 px-4 sm:px-6 py-12">
        <div className="mx-auto max-w-2xl rounded-[3px] bg-[#f4f1ea] p-6 sm:p-9 text-[#17191c] shadow-2xl space-y-5">
          <h1 className="font-display text-3xl font-extrabold">প্রাইভেসি নীতি / Privacy Policy</h1>
          <p className="text-sm leading-relaxed text-[#33363c]">
            BangladeshiValoManush আপনার গোপনীয়তাকে সর্বোচ্চ গুরুত্ব দেয়। ইমেইল, প্রেরকের বিকাশ/নগদ নম্বর এবং TrxID কখনোই পাবলিক ওয়েবসাইটে দেখানো হয় না।
          </p>
          <ul className="list-disc pl-5 space-y-2 text-sm text-[#33363c]">
            <li>ইমেইল শুধুমাত্র পেমেন্ট যাচাই আপডেট এবং আপনার সময় শেষ হলে জানানোর জন্য ব্যবহৃত হয়।</li>
            <li>আপলোড করা ছবি থেকে EXIF/লোকেশন মেটাডেটা স্বয়ংক্রিয়ভাবে মুছে ফেলা হয়।</li>
            <li>TrxID ও প্রেরকের নম্বর শুধুমাত্র অ্যাডমিন প্যানেলে ম্যানুয়াল পেমেন্ট যাচাইয়ের জন্য সংরক্ষিত থাকে।</li>
            <li>অনুমতি ছাড়া আপনার ছবি ব্যবহৃত হলে “এটা আমি, সরান” বাটনে ক্লিক করে দ্রুত অপসারণের অনুরোধ করতে পারবেন।</li>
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
