import crypto from 'node:crypto';
import { cookies } from 'next/headers';
import type { NextRequest } from 'next/server';
import {
  isAdminSessionValidInDb,
  revokeAdminSession,
  storeAdminSession,
} from './db';

export const ADMIN_COOKIE_NAME = 'gd_admin_session';
const SESSION_TTL_MS = 12 * 3600 * 1000;

function getSecret(): string {
  return process.env.ADMIN_SESSION_SECRET || 'dev-ghorardim-secret-change-in-production';
}

export function getAdminPassword(): string {
  return process.env.ADMIN_PASSWORD || 'admin123';
}

export function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export function getClientIp(req: NextRequest): string {
  const xff = req.headers.get('x-forwarded-for');
  if (xff) {
    const first = xff.split(',')[0]?.trim();
    if (first && /^[0-9a-fA-F.:]+$/.test(first)) return first;
  }
  const realIp = req.headers.get('x-real-ip')?.trim();
  if (realIp && /^[0-9a-fA-F.:]+$/.test(realIp)) return realIp;
  return '127.0.0.1';
}

/**
 * Verifies Origin/Referer matches the request host to block CSRF attacks on admin mutations.
 */
export function verifySameOrigin(req: NextRequest): boolean {
  const origin = req.headers.get('origin');
  const referer = req.headers.get('referer');
  const host = (req.headers.get('x-forwarded-host') || req.headers.get('host') || '')
    .split(',')[0]
    ?.trim()
    .toLowerCase();

  // If neither header is sent (e.g. direct non-browser CLI/curl test), allow only if no cross-site hint
  if (!origin && !referer) {
    const secFetchSite = req.headers.get('sec-fetch-site');
    return secFetchSite !== 'cross-site';
  }

  try {
    if (origin) {
      return new URL(origin).host.toLowerCase() === host;
    }
    if (referer) {
      return new URL(referer).host.toLowerCase() === host;
    }
  } catch {
    return false;
  }
  return false;
}

/**
 * Constant-time SHA-256 digest comparison (prevents leaking password length via timing).
 */
export function verifyPassword(input: string): boolean {
  const expected = getAdminPassword();
  const a = crypto.createHash('sha256').update(input, 'utf8').digest();
  const b = crypto.createHash('sha256').update(expected, 'utf8').digest();
  return crypto.timingSafeEqual(a, b);
}

function signToken(payload: string): string {
  const mac = crypto.createHmac('sha256', getSecret()).update(payload).digest('hex');
  return `${payload}.${mac}`;
}

export function createSessionCookieValue(ip: string, userAgent: string): {
  cookieValue: string;
  expiresAt: number;
} {
  const expiresAt = Date.now() + SESSION_TTL_MS;
  const nonce = crypto.randomBytes(24).toString('hex');
  const cookieValue = signToken(`${expiresAt}.${nonce}`);
  storeAdminSession({
    tokenHash: hashToken(cookieValue),
    ip,
    userAgent,
    expiresAt,
  });
  return { cookieValue, expiresAt };
}

export function verifySessionCookieValue(value?: string | null): boolean {
  if (!value) return false;
  const parts = value.split('.');
  if (parts.length !== 3) return false;
  const [expiresStr, nonce, mac] = parts;
  const payload = `${expiresStr}.${nonce}`;
  const expectedMac = crypto.createHmac('sha256', getSecret()).update(payload).digest('hex');

  const macBuf = Buffer.from(mac, 'utf8');
  const expectedBuf = Buffer.from(expectedMac, 'utf8');
  if (macBuf.length !== expectedBuf.length) return false;
  if (!crypto.timingSafeEqual(macBuf, expectedBuf)) return false;

  const expiresAt = Number(expiresStr);
  if (!Number.isFinite(expiresAt) || expiresAt <= Date.now()) return false;

  // Verify session is active and not revoked in SQLite
  return isAdminSessionValidInDb(hashToken(value));
}

export function revokeSessionCookieValue(value?: string | null) {
  if (!value) return;
  revokeAdminSession(hashToken(value));
}

export async function isAdminAuthenticated(): Promise<boolean> {
  const store = await cookies();
  const value = store.get(ADMIN_COOKIE_NAME)?.value;
  return verifySessionCookieValue(value);
}

// Lightweight in-memory per-IP rate limiter for admin operation endpoints (60 ops / min)
const opBuckets = new Map<string, { count: number; resetAt: number }>();

export function checkAdminOpRateLimit(ip: string, limit = 60, windowMs = 60_000): boolean {
  const now = Date.now();
  const cur = opBuckets.get(ip);
  if (!cur || cur.resetAt <= now) {
    opBuckets.set(ip, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (cur.count >= limit) return false;
  cur.count += 1;
  return true;
}

export const ADMIN_SECURITY_HEADERS: Record<string, string> = {
  'Cache-Control': 'no-store, no-cache, must-revalidate, private',
  'X-Frame-Options': 'DENY',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
};
