'use client';

import { useState } from 'react';
import { X } from 'lucide-react';
import type { ReportKind } from '@/lib/types';
import { useLocale } from './LocaleProvider';

export function ReportModal({
  open,
  kind,
  ownerId,
  ownerName,
  onClose,
}: {
  open: boolean;
  kind: ReportKind;
  ownerId: number;
  ownerName: string;
  onClose: () => void;
}) {
  const { locale } = useLocale();
  const [reason, setReason] = useState('');
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');

  if (!open) return null;

  const isRemove = kind === 'remove_me';
  const title = isRemove
    ? locale === 'bn'
      ? 'এটা আমি, ছবি সরান'
      : 'That’s me, remove this'
    : locale === 'bn'
      ? 'বিলবোর্ড রিপোর্ট করুন'
      : 'Report this billboard';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await fetch('/api/reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ownerId,
          kind,
          reason: reason.trim() || (isRemove ? 'Self removal request' : 'Rule violation report'),
          contactEmail: email.trim(),
        }),
      });
      if (!res.ok) {
        const data = (await res.json()) as { error?: string };
        throw new Error(data.error || 'Failed');
      }
      setDone(true);
      setReason('');
      setEmail('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-[2px]">
      <div className="relative w-full max-w-md rounded-md bg-[#f3eee3] text-[#17191c] shadow-2xl border-2 border-[#1a1d22] p-5">
        <button
          type="button"
          onClick={() => {
            setDone(false);
            setError('');
            onClose();
          }}
          className="absolute right-3 top-3 rounded-full p-1 hover:bg-black/10 cursor-pointer"
          aria-label="Close"
        >
          <X className="w-5 h-5" />
        </button>

        <h3 className="font-display text-xl font-extrabold pr-8">{title}</h3>
        <p className="mt-1 text-xs text-[#554e45]">{ownerName}</p>

        {done ? (
          <div className="mt-4 rounded bg-[#e1f5e5] border border-[#2d7a3c] p-3 text-sm font-semibold text-[#184f22]">
            {locale === 'bn'
              ? 'ধন্যবাদ! আপনার অনুরোধটি অ্যাডমিনের কাছে পাঠানো হয়েছে।'
              : 'Thanks! Your request has been sent to the admin team.'}
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-4 space-y-3">
            <div>
              <label className="block text-xs font-bold mb-1">
                {locale === 'bn' ? 'কারণ লিখুন' : 'Reason'}
              </label>
              <textarea
                required
                minLength={3}
                rows={3}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder={
                  isRemove
                    ? locale === 'bn'
                      ? 'এটা আমার ছবি, দয়া করে সরিয়ে দিন।'
                      : 'This is my photo, please remove it.'
                    : locale === 'bn'
                      ? 'কী সমস্যা দেখলেন লিখুন...'
                      : 'Describe what breaks the rules...'
                }
                className="w-full rounded border border-[#1a1d22] bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#cf2a25]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold mb-1">
                {locale === 'bn' ? 'ইমেইল (ঐচ্ছিক, গোপন থাকবে)' : 'Email (optional, kept private)'}
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded border border-[#1a1d22] bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#cf2a25]"
              />
            </div>

            {error && <p className="text-xs font-bold text-[#cf2a25]">{error}</p>}

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={onClose}
                className="rounded px-3 py-2 text-xs font-bold border border-black/20 hover:bg-black/5 cursor-pointer"
              >
                {locale === 'bn' ? 'বাতিল' : 'Cancel'}
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="rounded bg-[#cf2a25] px-4 py-2 text-xs font-bold text-white hover:bg-[#ad201b] disabled:opacity-60 cursor-pointer"
              >
                {submitting
                  ? locale === 'bn'
                    ? 'পাঠানো হচ্ছে...'
                    : 'Sending...'
                  : locale === 'bn'
                    ? 'পাঠান'
                    : 'Submit'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
