import { NextRequest, NextResponse } from 'next/server';
import { getHallOfFameOwners, getStats } from '@/lib/db';

export async function GET(req: NextRequest) {
  const { searchParams } = req.nextUrl;
  const sortParam = searchParams.get('sort') === 'longest' ? 'longest' : 'recent';
  const limit = Math.min(60, Math.max(1, Number(searchParams.get('limit') || 18)));
  const offset = Math.max(0, Number(searchParams.get('offset') || 0));

  const { owners, total } = getHallOfFameOwners(sortParam, limit, offset);
  const stats = getStats();

  return NextResponse.json(
    { owners, total, stats, hasMore: offset + owners.length < total },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}
