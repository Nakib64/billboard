import { NextRequest, NextResponse } from 'next/server';
import {
  ADMIN_SECURITY_HEADERS,
  checkAdminOpRateLimit,
  getClientIp,
  isAdminAuthenticated,
} from '@/lib/auth';
import {
  adminListAuditLogs,
  adminListBlockedIps,
  adminListCronLogs,
  adminListOwners,
  adminListPayments,
  adminListPendingQueue,
  adminListQueuedOwners,
  adminListReports,
  getActiveOwner,
  getSiteSettings,
} from '@/lib/db';

export async function GET(req: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: ADMIN_SECURITY_HEADERS });
  }

  if (!checkAdminOpRateLimit(getClientIp(req), 90, 60_000)) {
    return NextResponse.json(
      { error: 'Too many requests. Please slow down.' },
      { status: 429, headers: ADMIN_SECURITY_HEADERS }
    );
  }

  const settings = getSiteSettings();

  return NextResponse.json(
    {
      priceBdt: settings.price_bdt,
      settings,
      activeOwner: getActiveOwner(),
      pendingQueue: adminListPendingQueue(),
      upNextQueue: adminListQueuedOwners(),
      cronLogs: adminListCronLogs(),
      auditLogs: adminListAuditLogs(25),
      blockedIps: adminListBlockedIps(),
      reports: adminListReports(),
      owners: adminListOwners(),
      payments: adminListPayments(),
    },
    { headers: ADMIN_SECURITY_HEADERS }
  );
}
