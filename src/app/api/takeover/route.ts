import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { MAX_MESSAGE_LENGTH, sanitizeExternalUrl } from '@/lib/constants';
import {
  createManualSubmission,
  getActiveOwner,
  getSiteSettings,
  isOwnerCurrentlyLocked,
  trxIdExists,
} from '@/lib/db';
import { checkContentModeration } from '@/lib/moderation';
import type { BillboardColor, BookingType, StickerKey } from '@/lib/types';

const takeoverSchema = z.object({
  displayName: z.string().trim().max(60).optional().default(''),
  isAnonymous: z.boolean().optional().default(false),
  message: z.string().trim().min(1, 'Message is required').max(MAX_MESSAGE_LENGTH),
  giftBy: z.string().trim().max(60).optional().nullable(),
  linkUrl: z.string().trim().max(240).optional().nullable(),
  email: z.string().trim().email('Valid email is required').max(120),
  photoUrl: z.string().trim().max(300).optional().nullable(),
  photoOriginalName: z.string().trim().max(120).optional().nullable(),
  billboardColor: z.enum(['yellow', 'red', 'blue', 'white', 'black']).default('yellow'),
  sticker: z.enum(['none', 'crown', 'chili', 'rickshaw', 'smile', 'heart', 'rose']).default('none'),
  bookingType: z.enum(['standard', 'locked']).default('standard'),
  lockHours: z.number().int().min(1).max(72).optional().default(1),
  paymentMethod: z.enum(['bKash', 'Nagad']).default('bKash'),
  trxId: z
    .string()
    .trim()
    .min(4, 'Transaction ID (TrxID) is required')
    .max(40)
    .regex(/^[A-Za-z0-9-]+$/, 'TrxID can only contain letters, numbers, and dashes'),
  senderNumber: z.string().trim().max(25).optional().nullable(),
  agreeRules: z.literal(true),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = takeoverSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Please check your form fields (including TrxID).', details: parsed.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const settings = getSiteSettings();
    const active = getActiveOwner();

    // Prevent duplicate TrxID reuse
    if (trxIdExists(data.trxId)) {
      return NextResponse.json(
        { error: 'This TrxID has already been submitted. Please enter a unique TrxID.' },
        { status: 409 }
      );
    }

    const bookingType: BookingType = data.bookingType;
    const lockHours = bookingType === 'locked' ? Math.max(1, Math.min(72, data.lockHours)) : 0;
    const amountBdt =
      bookingType === 'locked'
        ? settings.lock_hourly_price_bdt * lockHours
        : settings.price_bdt;

    const cleanName = data.isAnonymous ? 'নাম গোপন' : data.displayName || 'নাম গোপন';
    const cleanLink = sanitizeExternalUrl(data.linkUrl);
    const safePhotoUrl =
      data.photoUrl && (data.photoUrl.startsWith('/uploads/') || data.photoUrl.startsWith('/images/'))
        ? data.photoUrl
        : null;

    const moderation = checkContentModeration({
      displayName: cleanName,
      message: data.message,
      giftBy: data.giftBy,
      photoFilename: data.photoOriginalName,
    });

    const lockNote = isOwnerCurrentlyLocked(active)
      ? `Submitted while active billboard is locked until ${active?.locked_until}`
      : null;

    const combinedNotes = [
      ...moderation.reasons,
      ...(lockNote ? [lockNote] : []),
    ];

    const { ownerId, caseNumber } = createManualSubmission({
      display_name: cleanName,
      is_anonymous: data.isAnonymous,
      message: data.message,
      gift_by: data.giftBy?.trim() || null,
      link_url: cleanLink,
      email_private: data.email,
      photo_url: safePhotoUrl,
      billboard_color: data.billboardColor as BillboardColor,
      sticker: data.sticker as StickerKey,
      amount_bdt: amountBdt,
      booking_type: bookingType,
      lock_hours: lockHours,
      payment_method: data.paymentMethod,
      trx_id: data.trxId.trim().toUpperCase(),
      sender_number: data.senderNumber?.trim() || null,
      moderation_notes: combinedNotes.length > 0 ? combinedNotes.join('; ') : null,
    });

    return NextResponse.json({
      ok: true,
      ownerId,
      caseNumber,
      trxId: data.trxId.trim().toUpperCase(),
      amountBdt,
      bookingType,
      lockHours,
      paymentMethod: data.paymentMethod,
      status: 'pending_verification',
    });
  } catch (err) {
    console.error('Takeover submission error:', err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Unable to submit request' },
      { status: 500 }
    );
  }
}
