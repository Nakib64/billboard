import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { createReport } from '@/lib/db';

const reportSchema = z.object({
  ownerId: z.number().int().positive(),
  kind: z.enum(['remove_me', 'report']),
  reason: z.string().trim().min(3).max(500),
  contactEmail: z.string().trim().email().optional().or(z.literal('')),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = reportSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid report request' }, { status: 400 });
    }
    const record = createReport({
      owner_id: parsed.data.ownerId,
      kind: parsed.data.kind,
      reason: parsed.data.reason,
      contact_email: parsed.data.contactEmail || null,
    });
    return NextResponse.json({ ok: true, id: record.id });
  } catch (err) {
    console.error('Report error:', err);
    return NextResponse.json({ error: 'Failed to submit report' }, { status: 500 });
  }
}
