import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import {
  ADMIN_SECURITY_HEADERS,
  checkAdminOpRateLimit,
  getClientIp,
  isAdminAuthenticated,
  verifySameOrigin,
} from '@/lib/auth';
import {
  activateOwner,
  adminClearBlockedIp,
  adminCreateBillboard,
  adminDeleteOwner,
  adminMoveQueueItem,
  adminRejectOwner,
  adminRemoveFromQueue,
  adminRemoveOwner,
  adminToggleHideOwner,
  adminUnlockOwner,
  adminUpdateBillboard,
  adminUpdateReportStatus,
  approveOrQueueOwner,
  recordAdminAuditLog,
} from '@/lib/db';
import { sendApprovedEmail, sendReplacedOwnerEmail } from '@/lib/email';

const schema = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('approve_owner'),
    ownerId: z.number().int().positive(),
    forceReplace: z.boolean().optional(),
  }),
  z.object({ action: z.literal('reject_owner'), ownerId: z.number().int().positive() }),
  z.object({ action: z.literal('remove_owner'), ownerId: z.number().int().positive() }),
  z.object({ action: z.literal('unlock_owner'), ownerId: z.number().int().positive() }),
  z.object({ action: z.literal('delete_owner'), ownerId: z.number().int().positive() }),
  z.object({ action: z.literal('unblock_ip'), ip: z.string().trim().min(3).max(64) }),
  z.object({
    action: z.literal('move_queue'),
    ownerId: z.number().int().positive(),
    direction: z.enum(['up', 'down']),
  }),
  z.object({ action: z.literal('remove_from_queue'), ownerId: z.number().int().positive() }),
  z.object({
    action: z.literal('promote_owner'),
    ownerId: z.number().int().positive(),
    forceReplace: z.boolean().optional(),
  }),
  z.object({
    action: z.literal('toggle_hide'),
    ownerId: z.number().int().positive(),
    hidden: z.boolean(),
  }),
  z.object({
    action: z.literal('update_report'),
    reportId: z.number().int().positive(),
    status: z.enum(['open', 'resolved', 'dismissed']),
  }),
  z.object({
    action: z.literal('create_billboard'),
    displayName: z.string().trim().min(1).max(60),
    isAnonymous: z.boolean().optional().default(false),
    message: z.string().trim().min(1).max(140),
    giftBy: z.string().trim().max(60).optional().nullable(),
    linkUrl: z.string().trim().max(240).optional().nullable(),
    photoUrl: z.string().trim().max(300).optional().nullable(),
    billboardColor: z.enum(['yellow', 'red', 'blue', 'white', 'black']).default('blue'),
    sticker: z.enum(['none', 'crown', 'chili', 'rickshaw', 'smile', 'heart', 'rose']).default('none'),
    priceBdt: z.number().int().min(0).max(100000).default(20),
    bookingType: z.enum(['standard', 'locked']).default('standard'),
    lockHours: z.number().int().min(0).max(72).default(0),
    publishNow: z.boolean().default(true),
  }),
  z.object({
    action: z.literal('update_billboard'),
    ownerId: z.number().int().positive(),
    displayName: z.string().trim().min(1).max(60).optional(),
    isAnonymous: z.boolean().optional(),
    message: z.string().trim().min(1).max(140).optional(),
    giftBy: z.string().trim().max(60).optional().nullable(),
    linkUrl: z.string().trim().max(240).optional().nullable(),
    photoUrl: z.string().trim().max(300).optional().nullable(),
    billboardColor: z.enum(['yellow', 'red', 'blue', 'white', 'black']).optional(),
    sticker: z.enum(['none', 'crown', 'chili', 'rickshaw', 'smile', 'heart', 'rose']).optional(),
    priceBdt: z.number().int().min(0).max(100000).optional(),
    bookingType: z.enum(['standard', 'locked']).optional(),
    lockHours: z.number().int().min(0).max(72).optional(),
    setLockFromNowHours: z.number().int().min(0).max(72).optional(),
  }),
]);

export async function POST(req: NextRequest) {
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
  if (!checkAdminOpRateLimit(ip, 60, 60_000)) {
    return NextResponse.json(
      { error: 'Too many requests. Please slow down.' },
      { status: 429, headers: ADMIN_SECURITY_HEADERS }
    );
  }

  const body = await req.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Invalid moderation action', details: parsed.error.flatten().fieldErrors },
      { status: 400, headers: ADMIN_SECURITY_HEADERS }
    );
  }

  const appBaseUrl = process.env.NEXT_PUBLIC_APP_URL || req.nextUrl.origin;

  switch (parsed.data.action) {
    case 'approve_owner': {
      const outcome = approveOrQueueOwner(parsed.data.ownerId, {
        forceReplace: parsed.data.forceReplace,
      });
      if (outcome.result === 'not_found') {
        return NextResponse.json(
          { error: 'Submission not found' },
          { status: 404, headers: ADMIN_SECURITY_HEADERS }
        );
      }
      recordAdminAuditLog(
        ip,
        'approve_owner',
        `ownerId=${parsed.data.ownerId} -> ${outcome.result}${parsed.data.forceReplace ? ' (force)' : ''}`
      );
      if (outcome.replaced) await sendReplacedOwnerEmail(outcome.replaced, appBaseUrl);
      if (outcome.result === 'published' && outcome.activated) {
        await sendApprovedEmail(outcome.activated, appBaseUrl);
      }
      return NextResponse.json(
        {
          ok: true,
          result: outcome.result,
          queuePosition: outcome.queuePosition ?? null,
          lockedUntil: outcome.lockedUntil ?? null,
        },
        { headers: ADMIN_SECURITY_HEADERS }
      );
    }
    case 'promote_owner': {
      const { activated, replaced, blockedByLock } = activateOwner(parsed.data.ownerId, {
        forceReplace: parsed.data.forceReplace,
      });
      if (blockedByLock) {
        return NextResponse.json(
          {
            error: `Active billboard is locked until ${new Date(blockedByLock).toLocaleString()}. Unlock it first or force replace.`,
            blockedByLock,
          },
          { status: 409, headers: ADMIN_SECURITY_HEADERS }
        );
      }
      recordAdminAuditLog(ip, 'promote_owner', `ownerId=${parsed.data.ownerId}`);
      if (replaced) await sendReplacedOwnerEmail(replaced, appBaseUrl);
      if (activated) await sendApprovedEmail(activated, appBaseUrl);
      break;
    }
    case 'move_queue': {
      adminMoveQueueItem(parsed.data.ownerId, parsed.data.direction);
      recordAdminAuditLog(ip, 'move_queue', `ownerId=${parsed.data.ownerId} ${parsed.data.direction}`);
      break;
    }
    case 'remove_from_queue': {
      adminRemoveFromQueue(parsed.data.ownerId);
      recordAdminAuditLog(ip, 'remove_from_queue', `ownerId=${parsed.data.ownerId}`);
      break;
    }
    case 'reject_owner': {
      adminRejectOwner(parsed.data.ownerId);
      recordAdminAuditLog(ip, 'reject_owner', `ownerId=${parsed.data.ownerId}`);
      break;
    }
    case 'remove_owner': {
      adminRemoveOwner(parsed.data.ownerId);
      recordAdminAuditLog(ip, 'remove_owner', `ownerId=${parsed.data.ownerId}`);
      break;
    }
    case 'unlock_owner': {
      adminUnlockOwner(parsed.data.ownerId);
      recordAdminAuditLog(ip, 'unlock_owner', `ownerId=${parsed.data.ownerId}`);
      break;
    }
    case 'delete_owner': {
      adminDeleteOwner(parsed.data.ownerId);
      recordAdminAuditLog(ip, 'delete_owner', `ownerId=${parsed.data.ownerId}`);
      break;
    }
    case 'unblock_ip': {
      adminClearBlockedIp(parsed.data.ip);
      recordAdminAuditLog(ip, 'unblock_ip', parsed.data.ip);
      break;
    }
    case 'toggle_hide': {
      adminToggleHideOwner(parsed.data.ownerId, parsed.data.hidden);
      recordAdminAuditLog(ip, 'toggle_hide', `ownerId=${parsed.data.ownerId} hidden=${parsed.data.hidden}`);
      break;
    }
    case 'update_report': {
      adminUpdateReportStatus(parsed.data.reportId, parsed.data.status);
      recordAdminAuditLog(ip, 'update_report', `reportId=${parsed.data.reportId} -> ${parsed.data.status}`);
      break;
    }
    case 'create_billboard': {
      const created = adminCreateBillboard({
        display_name: parsed.data.displayName,
        is_anonymous: parsed.data.isAnonymous,
        message: parsed.data.message,
        gift_by: parsed.data.giftBy || null,
        link_url: parsed.data.linkUrl || null,
        email_private: 'admin@bangladeshivalomanush.online',
        photo_url: parsed.data.photoUrl || null,
        billboard_color: parsed.data.billboardColor,
        sticker: parsed.data.sticker,
        price_bdt: parsed.data.priceBdt,
        booking_type: parsed.data.bookingType,
        lock_hours: parsed.data.lockHours,
        publish_now: parsed.data.publishNow,
      });
      recordAdminAuditLog(
        ip,
        'create_billboard',
        `case=#${created.owner?.case_number ?? '?'} publishNow=${parsed.data.publishNow}`
      );
      break;
    }
    case 'update_billboard': {
      let lockedUntil: string | null | undefined = undefined;
      if (parsed.data.setLockFromNowHours !== undefined) {
        lockedUntil =
          parsed.data.setLockFromNowHours > 0
            ? new Date(Date.now() + parsed.data.setLockFromNowHours * 3600 * 1000).toISOString()
            : null;
      }
      adminUpdateBillboard({
        ownerId: parsed.data.ownerId,
        display_name: parsed.data.displayName,
        is_anonymous: parsed.data.isAnonymous,
        message: parsed.data.message,
        gift_by: parsed.data.giftBy,
        link_url: parsed.data.linkUrl,
        photo_url: parsed.data.photoUrl,
        billboard_color: parsed.data.billboardColor,
        sticker: parsed.data.sticker,
        price_bdt: parsed.data.priceBdt,
        booking_type: parsed.data.bookingType,
        lock_hours:
          parsed.data.setLockFromNowHours !== undefined
            ? parsed.data.setLockFromNowHours
            : parsed.data.lockHours,
        locked_until: lockedUntil,
      });
      recordAdminAuditLog(ip, 'update_billboard', `ownerId=${parsed.data.ownerId}`);
      break;
    }
  }

  return NextResponse.json({ ok: true }, { headers: ADMIN_SECURITY_HEADERS });
}
