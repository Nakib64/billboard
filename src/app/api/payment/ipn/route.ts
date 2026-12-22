import { NextResponse } from 'next/server';

export async function POST() {
  return NextResponse.json(
    { error: 'SSLCommerz is disabled. Manual bKash/Nagad TrxID verification is enabled.' },
    { status: 410 }
  );
}
