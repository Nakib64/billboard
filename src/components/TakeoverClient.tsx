'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Check, CheckCircle2, Copy, Lock, Upload, X } from 'lucide-react';
import {
  BILLBOARD_COLORS,
  BILLBOARD_COLOR_ORDER,
  MAX_MESSAGE_LENGTH,
  STICKERS,
  formatClockTimer,
  formatNumber,
  formatPrice,
} from '@/lib/constants';
import type { BillboardColor, BookingType, SiteSettings, StickerKey } from '@/lib/types';
import { Billboard } from './Billboard';
import { useLocale } from './LocaleProvider';
import { SiteFooter } from './SiteFooter';
import { SiteHeader } from './SiteHeader';
import { StickerBadge } from './StickerBadge';
import { TinSign } from './TinSign';

const LOCK_HOUR_PRESETS = [1, 2, 3, 6, 12, 24];

export function TakeoverClient({
  settings,
  nextCaseNumber,
  activeLockedUntil,
  queueCount,
}: {
  settings: SiteSettings;
  nextCaseNumber: number;
  activeLockedUntil: string | null;
  queueCount: number;
}) {
  const { locale, t } = useLocale();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [photoOriginalName, setPhotoOriginalName] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [dragActive, setDragActive] = useState(false);

  const [message, setMessage] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [giftBy, setGiftBy] = useState('');
  const [linkUrl, setLinkUrl] = useState('');
  const [email, setEmail] = useState('');
  const [billboardColor, setBillboardColor] = useState<BillboardColor>('yellow');
  const [sticker, setSticker] = useState<StickerKey>('none');

  // Booking type & manual payment fields
  const [bookingType, setBookingType] = useState<BookingType>('standard');
  const [lockHours, setLockHours] = useState<number>(2);
  const [paymentMethod, setPaymentMethod] = useState<'bKash' | 'Nagad'>('bKash');
  const [trxId, setTrxId] = useState('');
  const [senderNumber, setSenderNumber] = useState('');
  const [copied, setCopied] = useState(false);
  const [agreeRules, setAgreeRules] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState<{
    caseNumber: number;
    trxId: string;
    amountBdt: number;
    paymentMethod: string;
    bookingType: BookingType;
    lockHours: number;
  } | null>(null);

  // Live countdown if active billboard is currently locked
  const [lockRemainingSec, setLockRemainingSec] = useState(0);
  useEffect(() => {
    if (!activeLockedUntil) return;
    const endMs = Date.parse(activeLockedUntil);
    const tick = () => {
      setLockRemainingSec(Math.max(0, Math.floor((endMs - Date.now()) / 1000)));
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [activeLockedUntil]);

  const totalAmount =
    bookingType === 'locked'
      ? settings.lock_hourly_price_bdt * Math.max(1, lockHours)
      : settings.price_bdt;
  const priceText = formatPrice(totalAmount, locale);
  const payNumber =
    paymentMethod === 'bKash' ? settings.payment_bkash_number : settings.payment_nagad_number;

  const handleCopyNumber = async () => {
    try {
      await navigator.clipboard.writeText(payNumber);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {}
  };

  const uploadFile = async (file: File) => {
    setError('');
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await fetch('/api/upload', { method: 'POST', body: formData });
      const data = (await res.json()) as { url?: string; originalName?: string; error?: string };
      if (!res.ok || !data.url) {
        throw new Error(data.error || 'Upload failed');
      }
      setPhotoUrl(data.url);
      setPhotoOriginalName(data.originalName ?? file.name);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Image upload failed');
    } finally {
      setUploading(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragActive(false);
    const file = e.dataTransfer.files?.[0];
    if (file) void uploadFile(file);
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setError('');

    if (!message.trim()) {
      setError(locale === 'bn' ? 'একটি ভালো কথা লিখুন।' : 'Please enter a message.');
      return;
    }
    if (!email.trim() || !email.includes('@')) {
      setError(locale === 'bn' ? 'সঠিক ইমেইল দিন।' : 'Please enter a valid email address.');
      return;
    }
    if (trxId.trim().length < 4) {
      setError(
        locale === 'bn'
          ? 'পেমেন্ট করার পর সঠিক TrxID লিখুন।'
          : 'Please enter a valid Transaction ID (TrxID).'
      );
      return;
    }
    if (!agreeRules) {
      setError(
        locale === 'bn' ? 'জমা দেওয়ার আগে নিয়মে টিক দিন।' : 'Please agree to the rules first.'
      );
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/takeover', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          displayName: displayName.trim(),
          isAnonymous,
          message: message.trim(),
          giftBy: giftBy.trim() || null,
          linkUrl: linkUrl.trim() || null,
          email: email.trim(),
          photoUrl,
          photoOriginalName,
          billboardColor,
          sticker,
          bookingType,
          lockHours: bookingType === 'locked' ? lockHours : 1,
          paymentMethod,
          trxId: trxId.trim().toUpperCase(),
          senderNumber: senderNumber.trim() || null,
          agreeRules: true,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        caseNumber?: number;
        trxId?: string;
        amountBdt?: number;
        paymentMethod?: string;
        bookingType?: BookingType;
        lockHours?: number;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        throw new Error(data.error || 'Could not submit request');
      }
      setSubmitted({
        caseNumber: data.caseNumber ?? nextCaseNumber,
        trxId: data.trxId ?? trxId.trim().toUpperCase(),
        amountBdt: data.amountBdt ?? totalAmount,
        paymentMethod: data.paymentMethod ?? paymentMethod,
        bookingType: data.bookingType ?? bookingType,
        lockHours: data.lockHours ?? lockHours,
      });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to submit');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col overflow-x-clip">
      <SiteHeader />

      <main
        className="relative flex-1 bg-[#32465a] bg-cover bg-center"
        style={{ backgroundImage: "url('/images/takeover-pole-bg.jpg')" }}
      >
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'linear-gradient(180deg, rgba(28,42,58,0.28) 0%, rgba(20,30,44,0.48) 100%)',
          }}
        />

        <div className="relative z-10 mx-auto max-w-[1260px] px-4 sm:px-7 pt-8 sm:pt-10">
          {/* Active lock notice if someone locked the current billboard */}
          {lockRemainingSec > 0 && !submitted && (
            <div className="mb-6 mx-auto max-w-[760px] rounded-md border-2 border-[#f4c41c] bg-[#162130]/95 px-4 py-3 text-center text-[#f4c41c] shadow-lg flex flex-wrap items-center justify-center gap-2 text-xs sm:text-sm font-bold">
              <Lock className="w-4 h-4 shrink-0" />
              <span>
                {locale === 'bn'
                  ? `বর্তমান বিলবোর্ডটি আরও ${formatClockTimer(lockRemainingSec, locale)} পর্যন্ত লক করা আছে${queueCount > 0 ? ` • কিউতে আছেন ${formatNumber(queueCount, locale)} জন` : ''}। এখন আবেদন করলে TrxID যাচাইয়ের পর আপনি পরের সিরিয়ালে থাকবেন।`
                  : `The current billboard is locked for ${formatClockTimer(lockRemainingSec, locale)}${queueCount > 0 ? ` • ${queueCount} waiting in queue` : ''}. Once your TrxID is verified, you will be queued next automatically.`}
              </span>
            </div>
          )}

          {/* Yellow title plate */}
          <div className="mx-auto max-w-[540px] tin-sign tin-yellow px-6 py-4 text-center shadow-[0_14px_28px_rgba(0,0,0,0.48)]">
            <h1 className="font-display text-4xl sm:text-5xl font-extrabold leading-tight text-[#14171c]">
              {t.takeoverTitle}
            </h1>
            <p className="mt-1 text-sm sm:text-base font-bold text-[#2f2814]">
              {t.takeoverSub(formatPrice(settings.price_bdt, locale))}
            </p>
          </div>

          {submitted ? (
            /* Confirmation screen after submitting manual TrxID */
            <div className="mx-auto mt-10 max-w-xl rounded-md bg-[#f5f2eb] border-2 border-[#0d6e47] p-6 sm:p-8 text-[#14171c] shadow-2xl text-center space-y-4">
              <CheckCircle2 className="w-14 h-14 text-[#0d6e47] mx-auto" />
              <h2 className="font-display text-3xl font-extrabold text-[#0d6e47]">
                {locale === 'bn' ? 'আবেদন জমা হয়েছে!' : 'Submission Received!'}
              </h2>
              <p className="text-sm sm:text-base font-semibold text-[#33363c] leading-relaxed">
                {locale === 'bn'
                  ? 'ধন্যবাদ! আপনার পেমেন্ট TrxID টি অ্যাডমিনের কাছে পাঠানো হয়েছে। ম্যানুয়ালি যাচাই করার পরেই আপনার ছবি ও ভালো কথা বিলবোর্ডে লাইভ হবে।'
                  : 'Thanks! Your TrxID has been sent for manual verification. Once the admin verifies it, your billboard will go live.'}
              </p>

              <div className="rounded border border-black/15 bg-white p-4 text-left text-sm space-y-1.5">
                <div className="flex justify-between gap-3">
                  <span className="text-[#5c554b]">{t.posterCasePrefix}</span>
                  <span className="font-mono font-bold">#{submitted.caseNumber}</span>
                </div>
                <div className="flex justify-between gap-3">
                  <span className="text-[#5c554b]">{locale === 'bn' ? 'প্যাকেজ' : 'Package'}</span>
                  <span className="font-bold">
                    {submitted.bookingType === 'locked'
                      ? locale === 'bn'
                        ? `লকড (${formatNumber(submitted.lockHours, locale)} ঘন্টা)`
                        : `Locked (${submitted.lockHours}h)`
                      : locale === 'bn'
                        ? 'সাধারণ (Standard)'
                        : 'Standard'}
                  </span>
                </div>
                <div className="flex justify-between gap-3">
                  <span className="text-[#5c554b]">{locale === 'bn' ? 'মাধ্যম' : 'Method'}</span>
                  <span className="font-bold">{submitted.paymentMethod}</span>
                </div>
                <div className="flex justify-between gap-3">
                  <span className="text-[#5c554b]">TrxID</span>
                  <span className="font-mono font-bold text-[#0d6e47]">{submitted.trxId}</span>
                </div>
                <div className="flex justify-between gap-3">
                  <span className="text-[#5c554b]">{locale === 'bn' ? 'মোট টাকা' : 'Amount'}</span>
                  <span className="font-bold">{formatPrice(submitted.amountBdt, locale)}</span>
                </div>
              </div>

              <div className="pt-2 flex flex-wrap justify-center gap-3">
                <Link
                  href="/"
                  className="rounded bg-[#0d6e47] px-5 py-2.5 font-display text-base font-extrabold text-white hover:bg-[#0a5a3a]"
                >
                  {locale === 'bn' ? 'হোমপেজে ফিরুন' : 'Back to Home'}
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    setSubmitted(null);
                    setTrxId('');
                    setMessage('');
                  }}
                  className="rounded border border-black/25 bg-white px-5 py-2.5 font-display text-base font-extrabold hover:bg-black/5 cursor-pointer"
                >
                  {locale === 'bn' ? 'আরেকটি আবেদন' : 'Submit Another'}
                </button>
              </div>
            </div>
          ) : (
            /* Form + Live Preview (Preview appears above form on mobile) */
            <div className="mt-9 grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_470px] gap-9 items-start">
              {/* LIVE PREVIEW */}
              <div className="order-1 lg:order-2 lg:sticky lg:top-16">
                <div className="mb-2 text-center">
                  <span className="inline-block rounded-full bg-black/55 px-3 py-1 text-[11px] font-bold text-[#f4efe4] border border-white/15 backdrop-blur-[2px]">
                    {t.takeoverPreviewBadge}
                  </span>
                </div>
                <Billboard
                  layout="portrait"
                  showMascot={false}
                  showScaffold={false}
                  data={{
                    displayName: displayName || t.posterAnonymous,
                    isAnonymous,
                    caseNumber: nextCaseNumber,
                    message,
                    giftBy,
                    linkUrl,
                    photoUrl,
                    billboardColor,
                    sticker,
                  }}
                />
              </div>

              {/* YELLOW FORM CARD */}
              <form
                id="takeover-form"
                onSubmit={handleSubmit}
                className="order-2 lg:order-1 rounded-[4px] bg-[#f4c41c] text-[#14171c] p-4 sm:p-6 shadow-[0_18px_36px_rgba(0,0,0,0.52)] border-2 border-[#b58d0b] space-y-4"
              >
                {/* Photo upload drop zone */}
                <div>
                  <label className="block font-display text-xs sm:text-sm font-extrabold mb-1.5">
                    {t.takeoverPhotoLabel}
                  </label>

                  <div
                    onDragOver={(e) => {
                      e.preventDefault();
                      setDragActive(true);
                    }}
                    onDragLeave={() => setDragActive(false)}
                    onDrop={handleDrop}
                    onClick={() => fileInputRef.current?.click()}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') fileInputRef.current?.click();
                    }}
                    className={`relative flex flex-col items-center justify-center rounded-[4px] border-2 border-dashed p-5 text-center transition-colors cursor-pointer ${
                      dragActive
                        ? 'border-[#0d6e47] bg-[#f2fff7]'
                        : 'border-[#1f2228]/80 bg-[#f6f3ec] hover:bg-white'
                    }`}
                  >
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) void uploadFile(f);
                      }}
                    />

                    {photoUrl ? (
                      <div className="relative">
                        <img
                          src={photoUrl}
                          alt="Uploaded preview"
                          className="h-28 w-28 object-cover rounded border-2 border-[#14171c] shadow"
                        />
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setPhotoUrl(null);
                            setPhotoOriginalName(null);
                          }}
                          className="absolute -top-2 -right-2 rounded-full bg-[#cf2a25] text-white p-1 shadow cursor-pointer"
                          aria-label="Remove photo"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ) : (
                      <>
                        <img
                          src="/assets/egg-3d-mascot.png"
                          alt="Mascot"
                          className="w-14 h-auto mb-2 drop-shadow"
                        />
                        <div className="flex items-center gap-1.5 font-display text-sm font-extrabold text-[#14171c]">
                          <Upload className="w-4 h-4" />
                          <span>
                            {uploading
                              ? locale === 'bn'
                                ? 'আপলোড হচ্ছে...'
                                : 'Uploading...'
                              : t.takeoverDropTitle}
                          </span>
                        </div>
                        <p className="mt-1 text-[11px] font-semibold text-[#554f44]">
                          {t.takeoverDropHint}
                        </p>
                      </>
                    )}
                  </div>
                </div>

                {/* Message textarea */}
                <div>
                  <label className="block font-display text-xs sm:text-sm font-extrabold mb-1">
                    {t.takeoverMsgLabel}
                  </label>
                  <textarea
                    rows={3}
                    required
                    maxLength={MAX_MESSAGE_LENGTH}
                    value={message}
                    onChange={(e) => setMessage(e.target.value.slice(0, MAX_MESSAGE_LENGTH))}
                    className="w-full rounded-[3px] border-2 border-[#171a1f] bg-white px-3 py-2 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-[#0d6e47]"
                  />
                  <div className="mt-0.5 text-right text-[11px] font-bold text-[#2b2514]">
                    {formatNumber(message.length, locale)}/{formatNumber(MAX_MESSAGE_LENGTH, locale)}
                  </div>
                </div>

                {/* Name + Anonymous | Gift By */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 items-start">
                  <div>
                    <label className="block font-display text-xs font-extrabold mb-1">
                      {t.takeoverNameLabel}
                    </label>
                    <input
                      type="text"
                      maxLength={60}
                      disabled={isAnonymous}
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      className="w-full h-11 rounded-[3px] border-2 border-[#171a1f] bg-white px-3 text-sm font-semibold disabled:bg-[#e2ddd0] focus:outline-none focus:ring-2 focus:ring-[#0d6e47]"
                    />
                    <label className="mt-1.5 inline-flex items-center gap-2 text-xs font-bold cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={isAnonymous}
                        onChange={(e) => setIsAnonymous(e.target.checked)}
                        className="h-4 w-4 accent-[#14171c]"
                      />
                      <span>{t.takeoverAnonLabel}</span>
                    </label>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold leading-snug mb-1">
                      {t.takeoverGiftLabel}
                    </label>
                    <input
                      type="text"
                      maxLength={60}
                      value={giftBy}
                      onChange={(e) => setGiftBy(e.target.value)}
                      className="w-full h-11 rounded-[3px] border-2 border-[#171a1f] bg-white px-3 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-[#0d6e47]"
                    />
                  </div>
                </div>

                {/* Link | Email */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 items-start">
                  <div>
                    <label className="block text-[11px] font-bold leading-snug mb-1">
                      {t.takeoverLinkLabel}
                    </label>
                    <input
                      type="text"
                      maxLength={240}
                      placeholder="https://"
                      value={linkUrl}
                      onChange={(e) => setLinkUrl(e.target.value)}
                      className="w-full h-11 rounded-[3px] border-2 border-[#171a1f] bg-white px-3 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-[#0d6e47]"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold leading-snug mb-1">
                      {t.takeoverEmailLabel}
                    </label>
                    <input
                      type="email"
                      required
                      maxLength={120}
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full h-11 rounded-[3px] border-2 border-[#171a1f] bg-white px-3 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-[#0d6e47]"
                    />
                  </div>
                </div>

                {/* Billboard color swatches */}
                <div className="rounded-[3px] border border-black/15 p-3 bg-black/5">
                  <span className="block font-display text-xs font-extrabold mb-2">
                    {t.takeoverColorLabel}
                  </span>
                  <div className="flex flex-wrap items-center gap-2.5">
                    {BILLBOARD_COLOR_ORDER.map((colorKey) => {
                      const meta = BILLBOARD_COLORS[colorKey];
                      const active = billboardColor === colorKey;
                      return (
                        <button
                          key={colorKey}
                          type="button"
                          onClick={() => setBillboardColor(colorKey)}
                          aria-label={locale === 'bn' ? meta.labelBn : meta.labelEn}
                          className={`h-10 w-10 rounded-[4px] border-2 transition-transform cursor-pointer ${
                            active
                              ? 'border-[#14171c] ring-2 ring-white ring-offset-2 ring-offset-[#14171c] scale-105'
                              : 'border-[#14171c]/70 hover:scale-105'
                          }`}
                          style={{ backgroundColor: meta.hex }}
                        />
                      );
                    })}
                  </div>
                </div>

                {/* Sticker choices */}
                <div className="rounded-[3px] border border-black/15 p-3 bg-black/5">
                  <span className="block font-display text-xs font-extrabold mb-2">
                    {t.takeoverStickerLabel}
                  </span>
                  <div className="grid grid-cols-4 sm:grid-cols-7 gap-2">
                    {STICKERS.map((item) => {
                      const active = sticker === item.key;
                      return (
                        <button
                          key={item.key}
                          type="button"
                          onClick={() => setSticker(item.key)}
                          className={`h-11 rounded-[4px] border-2 bg-white flex items-center justify-center font-display text-xs font-extrabold transition-transform cursor-pointer ${
                            active
                              ? 'border-[#14171c] ring-2 ring-[#0d6e47] scale-105'
                              : 'border-[#14171c]/60 hover:bg-[#fff9e6]'
                          }`}
                          aria-label={locale === 'bn' ? item.labelBn : item.labelEn}
                        >
                          {item.key === 'none' ? (
                            <span>{locale === 'bn' ? item.labelBn : item.labelEn}</span>
                          ) : (
                            <StickerBadge
                              sticker={item.key}
                              className="p-0.5 border-0 shadow-none bg-transparent !rotate-0 scale-90"
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* PACKAGE SELECTION: Standard vs Locked Fixed Hours */}
                <div className="rounded-[4px] border-2 border-[#171a1f] bg-[#f7f4ec] p-3.5 space-y-3">
                  <span className="block font-display text-sm font-extrabold">
                    {locale === 'bn' ? 'কতক্ষণ বিলবোর্ডে থাকতে চান?' : 'Choose your slot type'}
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => setBookingType('standard')}
                      className={`rounded-[4px] border-2 p-3 text-left transition-colors cursor-pointer ${
                        bookingType === 'standard'
                          ? 'border-[#0d6e47] bg-[#e6f7ee] ring-1 ring-[#0d6e47]'
                          : 'border-black/20 bg-white hover:bg-black/5'
                      }`}
                    >
                      <div className="font-display text-sm font-extrabold flex items-center justify-between">
                        <span>{locale === 'bn' ? 'সাধারণ (Standard)' : 'Standard'}</span>
                        <span className="text-[#0d6e47]">
                          {formatPrice(settings.price_bdt, locale)}
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] font-semibold text-[#474139]">
                        {locale === 'bn'
                          ? 'পরের ভালো মানুষ না আসা পর্যন্ত লাইভ থাকবে।'
                          : 'Stays live until the next verified person claims it.'}
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => setBookingType('locked')}
                      className={`rounded-[4px] border-2 p-3 text-left transition-colors cursor-pointer ${
                        bookingType === 'locked'
                          ? 'border-[#0d6e47] bg-[#e6f7ee] ring-1 ring-[#0d6e47]'
                          : 'border-black/20 bg-white hover:bg-black/5'
                      }`}
                    >
                      <div className="font-display text-sm font-extrabold flex items-center justify-between gap-1">
                        <span className="inline-flex items-center gap-1">
                          <Lock className="w-3.5 h-3.5 text-[#0d6e47]" />
                          {locale === 'bn' ? 'লকড সময় (Fixed)' : 'Locked Hours'}
                        </span>
                        <span className="text-[#0d6e47]">
                          {formatPrice(settings.lock_hourly_price_bdt, locale)}/h
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] font-semibold text-[#474139]">
                        {locale === 'bn'
                          ? 'নির্দিষ্ট সময় শেষ না হওয়া পর্যন্ত কেউ বদলাতে পারবে না।'
                          : 'Nobody can replace you until your locked hours finish.'}
                      </p>
                    </button>
                  </div>

                  {bookingType === 'locked' && (
                    <div className="pt-1 space-y-2 border-t border-black/10">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
                        <span>
                          {locale === 'bn' ? 'কত ঘন্টা লক করবেন?' : 'How many hours to lock?'}
                        </span>
                        <span className="text-[#0d6e47]">
                          {formatPrice(settings.lock_hourly_price_bdt, locale)} ×{' '}
                          {formatNumber(lockHours, locale)} = {priceText}
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {LOCK_HOUR_PRESETS.map((h) => (
                          <button
                            key={h}
                            type="button"
                            onClick={() => setLockHours(h)}
                            className={`rounded px-2.5 py-1 text-xs font-bold border cursor-pointer ${
                              lockHours === h
                                ? 'bg-[#0d6e47] text-white border-[#0d6e47]'
                                : 'bg-white text-[#14171c] border-black/25 hover:bg-black/5'
                            }`}
                          >
                            {locale === 'bn' ? `${formatNumber(h, locale)} ঘন্টা` : `${h}h`}
                          </button>
                        ))}
                        <input
                          type="number"
                          min={1}
                          max={72}
                          value={lockHours}
                          onChange={(e) =>
                            setLockHours(Math.max(1, Math.min(72, Number(e.target.value) || 1)))
                          }
                          aria-label="Custom lock hours"
                          className="w-16 rounded border border-black/30 bg-white px-2 py-1 text-xs font-bold"
                        />
                      </div>
                    </div>
                  )}
                </div>

                {/* Price display */}
                <div className="flex items-baseline justify-between gap-3 px-1">
                  <div>
                    <div className="text-xs font-bold">{t.takeoverPriceLabel}</div>
                    <div className="flex items-baseline gap-2">
                      <span className="font-display text-3xl font-extrabold text-[#0d6e47]">
                        {priceText}
                      </span>
                      <span className="text-xs font-bold text-[#2b2514]">
                        {bookingType === 'locked'
                          ? locale === 'bn'
                            ? `${formatNumber(lockHours, locale)} ঘন্টা লক`
                            : `Locked for ${lockHours}h`
                          : t.takeoverPriceNote}
                      </span>
                    </div>
                  </div>
                </div>

                {/* MANUAL bKash / Nagad PAYMENT BOX + TrxID INPUT */}
                <div className="rounded-[4px] border-2 border-[#171a1f] bg-[#f7f4ec] p-4 space-y-3 shadow-inner">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="font-display text-sm font-extrabold text-[#12151a]">
                      {t.takeoverPayMethodTitle}
                    </span>
                    <div className="inline-flex rounded-full bg-[#171a1f] p-0.5">
                      {(['bKash', 'Nagad'] as const).map((m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => setPaymentMethod(m)}
                          className={`rounded-full px-3 py-1 text-xs font-bold cursor-pointer transition-colors ${
                            paymentMethod === m
                              ? 'bg-[#f4c41c] text-[#14171c]'
                              : 'text-white/80 hover:text-white'
                          }`}
                        >
                          {m}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Admin number + copy button */}
                  <div className="flex items-center justify-between gap-2 rounded border border-black/20 bg-white px-3 py-2.5">
                    <div>
                      <div className="text-[11px] font-semibold text-[#5b5347]">
                        {paymentMethod} {locale === 'bn' ? 'নম্বর (Send Money)' : 'Number (Send Money)'}
                      </div>
                      <div className="font-mono text-base sm:text-lg font-extrabold text-[#14171c]">
                        {payNumber}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleCopyNumber()}
                      className="inline-flex items-center gap-1 rounded bg-[#0d6e47] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#0a5a3a] cursor-pointer"
                    >
                      {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copied ? (locale === 'bn' ? 'কপি হয়েছে' : 'Copied') : locale === 'bn' ? 'কপি' : 'Copy'}</span>
                    </button>
                  </div>

                  <p className="text-[11px] sm:text-xs font-semibold text-[#474139] leading-relaxed">
                    {settings.payment_instructions}
                  </p>

                  {/* TrxID & optional sender number */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                    <div>
                      <label className="block text-xs font-extrabold mb-1">
                        {locale === 'bn' ? 'Transaction ID (TrxID) *' : 'Transaction ID (TrxID) *'}
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={40}
                        placeholder="e.g. BKX92A81KL"
                        value={trxId}
                        onChange={(e) => setTrxId(e.target.value.toUpperCase())}
                        className="w-full h-11 rounded-[3px] border-2 border-[#171a1f] bg-white px-3 font-mono text-sm font-bold uppercase focus:outline-none focus:ring-2 focus:ring-[#0d6e47]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold mb-1">
                        {locale === 'bn'
                          ? 'প্রেরকের নম্বর (ঐচ্ছিক, গোপন)'
                          : 'Sender number (optional, private)'}
                      </label>
                      <input
                        type="text"
                        maxLength={25}
                        placeholder="01XXXXXXXXX"
                        value={senderNumber}
                        onChange={(e) => setSenderNumber(e.target.value)}
                        className="w-full h-11 rounded-[3px] border-2 border-[#171a1f] bg-white px-3 font-mono text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-[#0d6e47]"
                      />
                    </div>
                  </div>
                </div>

                {/* Rules agreement checkbox */}
                <label className="flex items-start gap-2.5 text-xs font-bold cursor-pointer select-none pt-1">
                  <input
                    type="checkbox"
                    checked={agreeRules}
                    onChange={(e) => setAgreeRules(e.target.checked)}
                    className="mt-0.5 h-4 w-4 accent-[#14171c] shrink-0"
                  />
                  <span>
                    {t.takeoverAgreeLabel}{' '}
                    <Link href="/rules" target="_blank" className="underline text-[#0d6e47]">
                      {t.navRules}
                    </Link>
                  </span>
                </label>

                {error && (
                  <div className="rounded border border-[#cf2a25] bg-[#ffe7e5] px-3 py-2 text-xs font-bold text-[#9c1915]">
                    {error}
                  </div>
                )}
              </form>
            </div>
          )}
        </div>

        {/* Sticky emerald submit button docked cleanly inside main (never covers footer) */}
        {!submitted && (
          <div className="sticky bottom-0 z-40 mt-8 bg-[#141a23]/92 border-t border-white/15 backdrop-blur-sm px-4 py-3">
            <div className="mx-auto max-w-3xl">
              <button
                type="button"
                disabled={submitting}
                onClick={() => void handleSubmit()}
                className="w-full cursor-pointer disabled:opacity-70 transition-transform active:translate-y-0.5"
              >
                <TinSign variant="green" className="w-full py-3.5 px-5 text-center" screws={false}>
                  <span className="font-display text-lg sm:text-xl font-extrabold">
                    {submitting ? t.takeoverSubmitting : t.takeoverStickyBtn(priceText)}
                  </span>
                </TinSign>
              </button>
            </div>
          </div>
        )}
      </main>

      <SiteFooter />
    </div>
  );
}
