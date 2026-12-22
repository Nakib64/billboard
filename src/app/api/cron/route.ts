import { NextRequest, NextResponse } from 'next/server';
import { isAdminAuthenticated } from '@/lib/auth';
import { runBillboardCronWithEmails } from '@/lib/cron';

async function authorizeCron(req: NextRequest): Promise<boolean> {
  const secret = process.env.CRON_SECRET;
  if (secret) {
    const authHeader = req.headers.get('authorization');
    if (authHeader === `Bearer ${secret}`) return true;
  }
  // Allow authenticated admin panel users to trigger manually
  if (await isAdminAuthenticated()) return true;
  // In local dev without CRON_SECRET, allow easy testing
  if (!secret && process.env.NODE_ENV !== 'production') return true;
  return false;
}

async function handleCron(req: NextRequest, trigger: string) {
  if (!(await authorizeCron(req))) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const result = await runBillboardCronWithEmails(trigger);
  return NextResponse.json(
    {
      ok: true,
      action: result.action,
      details: result.details,
      promotedCaseNumber: result.promoted?.case_number ?? null,
      replacedCaseNumber: result.replaced?.case_number ?? null,
      ranAt: new Date().toISOString(),
    },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}

export async function GET(req: NextRequest) {
  return handleCron(req, 'http_cron');
}

export async function POST(req: NextRequest) {
  return handleCron(req, 'admin_manual');
}
