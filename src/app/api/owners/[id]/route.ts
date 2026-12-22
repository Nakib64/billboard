import { NextRequest, NextResponse } from 'next/server';
import { getPublicOwnerById } from '@/lib/db';

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const numId = Number(id);
  if (!Number.isInteger(numId) || numId <= 0) {
    return NextResponse.json({ error: 'Invalid owner ID' }, { status: 400 });
  }
  const owner = getPublicOwnerById(numId);
  if (!owner) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }
  return NextResponse.json({ owner }, { headers: { 'Cache-Control': 'no-store' } });
}
