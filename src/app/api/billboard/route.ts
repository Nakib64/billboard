import { NextResponse } from 'next/server';
import {
  getActiveOwner,
  getQueueCount,
  getRecentOwners,
  getSiteSettings,
  getStats,
  isOwnerCurrentlyLocked,
} from '@/lib/db';

export async function GET() {
  const active = getActiveOwner();
  const recent = getRecentOwners(4, true);
  const stats = getStats();
  const settings = getSiteSettings();
  return NextResponse.json(
    {
      active,
      isLocked: isOwnerCurrentlyLocked(active),
      queueCount: getQueueCount(),
      recent,
      stats,
      paymentInfo: {
        price_bdt: settings.price_bdt,
        lock_hourly_price_bdt: settings.lock_hourly_price_bdt,
        payment_bkash_number: settings.payment_bkash_number,
        payment_nagad_number: settings.payment_nagad_number,
        payment_instructions: settings.payment_instructions,
      },
    },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}
