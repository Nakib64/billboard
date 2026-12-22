import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import {
  ADMIN_COOKIE_NAME,
  ADMIN_SECURITY_HEADERS,
  createSessionCookieValue,
  getClientIp,
  isAdminAuthenticated,
  revokeSessionCookieValue,
  verifyPassword,
  verifySameOrigin,
} from '@/lib/auth';
import {
  clearLoginFailures,
  getLoginAttemptState,
  recordAdminAuditLog,
  recordLoginFailure,
} from '@/lib/db';

const loginSchema = z.object({
  password: z.string().min(1).max(200),
});

function formatRetryWait(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m ${s}s`;
  return `${s}s`;
}

export async function GET() {
  const authenticated = await isAdminAuthenticated();
  const attempt = authenticated ? null : getLoginAttemptState();
  return NextResponse.json(
    {
      authenticated,
      blocked: attempt?.blocked ?? false,
      retryAfterSeconds: attempt?.retryAfterSeconds ?? 0,
      remainingAttempts: attempt ? Math.max(0, 5 - attempt.failedCount) : 5,
    },
    { headers: ADMIN_SECURITY_HEADERS }
  );
}

export async function POST(req: NextRequest) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json(
      { error: 'Cross-site request blocked' },
      { status: 403, headers: ADMIN_SECURITY_HEADERS }
    );
  }

  const ip = getClientIp(req);
  const state = getLoginAttemptState();

  if (state.blocked) {
    return NextResponse.json(
      {
        error: `Admin panel is locked for ${formatRetryWait(state.retryAfterSeconds)}.`,
        blocked: true,
        blockedUntil: state.blockedUntil,
        retryAfterSeconds: state.retryAfterSeconds,
      },
      {
        status: 429,
        headers: {
          ...ADMIN_SECURITY_HEADERS,
          'Retry-After': String(state.retryAfterSeconds),
        },
      }
    );
  }

  if (state.rateLimited) {
    return NextResponse.json(
      {
        error: `Too many requests. Wait ${formatRetryWait(state.retryAfterSeconds)} and try again.`,
        blocked: false,
        retryAfterSeconds: state.retryAfterSeconds,
      },
      {
        status: 429,
        headers: {
          ...ADMIN_SECURITY_HEADERS,
          'Retry-After': String(state.retryAfterSeconds),
        },
      }
    );
  }

  try {
    const raw = await req.json();
    const parsed = loginSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Password is required' },
        { status: 400, headers: ADMIN_SECURITY_HEADERS }
      );
    }

    if (!verifyPassword(parsed.data.password)) {
      const fail = recordLoginFailure();
      recordAdminAuditLog(
        ip,
        fail.blocked ? 'admin_panel_locked_2h' : 'login_failed',
        `Global failed attempt ${fail.failedCount}/5`
      );

      // Small delay to deter rapid brute-forcing
      await new Promise((r) => setTimeout(r, 450));

      if (fail.blocked) {
        return NextResponse.json(
          {
            error: '5 wrong passwords. The admin panel is fully locked for 2 hours.',
            blocked: true,
            blockedUntil: fail.blockedUntil,
            retryAfterSeconds: fail.retryAfterSeconds,
            remainingAttempts: 0,
          },
          {
            status: 429,
            headers: {
              ...ADMIN_SECURITY_HEADERS,
              'Retry-After': String(fail.retryAfterSeconds),
            },
          }
        );
      }

      return NextResponse.json(
        {
          error: `Wrong password. ${fail.remainingAttempts} attempt${fail.remainingAttempts === 1 ? '' : 's'} left before the admin panel locks for 2 hours.`,
          blocked: false,
          remainingAttempts: fail.remainingAttempts,
        },
        { status: 401, headers: ADMIN_SECURITY_HEADERS }
      );
    }

    clearLoginFailures();
    const ua = req.headers.get('user-agent') || '';
    const { cookieValue } = createSessionCookieValue(ip, ua);
    recordAdminAuditLog(ip, 'login_success', ua.slice(0, 80));

    const isHttps =
      req.nextUrl.protocol === 'https:' ||
      req.headers.get('x-forwarded-proto')?.split(',')[0]?.trim() === 'https';

    const res = NextResponse.json({ ok: true }, { headers: ADMIN_SECURITY_HEADERS });
    res.cookies.set({
      name: ADMIN_COOKIE_NAME,
      value: cookieValue,
      httpOnly: true,
      sameSite: 'strict',
      secure: isHttps,
      path: '/',
      maxAge: 12 * 3600,
    });
    return res;
  } catch {
    return NextResponse.json(
      { error: 'Login failed' },
      { status: 400, headers: ADMIN_SECURITY_HEADERS }
    );
  }
}

export async function DELETE(req: NextRequest) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json(
      { error: 'Cross-site request blocked' },
      { status: 403, headers: ADMIN_SECURITY_HEADERS }
    );
  }

  const cookieVal = req.cookies.get(ADMIN_COOKIE_NAME)?.value;
  revokeSessionCookieValue(cookieVal);
  recordAdminAuditLog(getClientIp(req), 'logout', 'Session revoked');

  const res = NextResponse.json({ ok: true }, { headers: ADMIN_SECURITY_HEADERS });
  res.cookies.set({
    name: ADMIN_COOKIE_NAME,
    value: '',
    httpOnly: true,
    sameSite: 'strict',
    path: '/',
    maxAge: 0,
  });
  return res;
}
