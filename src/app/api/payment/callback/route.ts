import { NextResponse } from 'next/server';

export async function GET() {
  return NextResponse.json(
    { error: 'SSLCommerz is disabled. Manual bKash/Nagad TrxID verification is enabled.' },
    { status: 410 }
  );
}

export async function POST() {
  return NextResponse.json(
    { error: 'SSLCommerz is disabled. Manual bKash/Nagad TrxID verification is enabled.' },
    { status: 410 }
  );
}
