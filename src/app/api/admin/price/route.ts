import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import {
  ADMIN_SECURITY_HEADERS,
  checkAdminOpRateLimit,
  getClientIp,
  isAdminAuthenticated,
  verifySameOrigin,
} from '@/lib/auth';
import { recordAdminAuditLog, updateSiteSettings } from '@/lib/db';

const schema = z.object({
  priceBdt: z.number().int().min(1).max(100000).optional(),
  lockHourlyPriceBdt: z.number().int().min(1).max(100000).optional(),
  paymentBkashNumber: z.string().trim().max(40).optional(),
  paymentNagadNumber: z.string().trim().max(40).optional(),
  paymentInstructions: z.string().trim().max(500).optional(),
});

export async function PATCH(req: NextRequest) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json(
      { error: 'Cross-site request blocked' },
      { status: 403, headers: ADMIN_SECURITY_HEADERS }
    );
  }
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: ADMIN_SECURITY_HEADERS });
  }
  const ip = getClientIp(req);
  if (!checkAdminOpRateLimit(ip, 30, 60_000)) {
    return NextResponse.json(
      { error: 'Too many requests. Please slow down.' },
      { status: 429, headers: ADMIN_SECURITY_HEADERS }
    );
  }
  const body = await req.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Invalid settings input' },
      { status: 400, headers: ADMIN_SECURITY_HEADERS }
    );
  }
  const updated = updateSiteSettings({
    price_bdt: parsed.data.priceBdt,
    lock_hourly_price_bdt: parsed.data.lockHourlyPriceBdt,
    payment_bkash_number: parsed.data.paymentBkashNumber,
    payment_nagad_number: parsed.data.paymentNagadNumber,
    payment_instructions: parsed.data.paymentInstructions,
  });
  recordAdminAuditLog(
    ip,
    'update_settings',
    `std=৳${updated.price_bdt}, lock=৳${updated.lock_hourly_price_bdt}/h`
  );
  return NextResponse.json(
    { ok: true, priceBdt: updated.price_bdt, settings: updated },
    { headers: ADMIN_SECURITY_HEADERS }
  );
}
