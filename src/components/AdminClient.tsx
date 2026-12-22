'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { BILLBOARD_COLOR_ORDER, STICKERS } from '@/lib/constants';
import type {
  AdminOwner,
  AuditLogRecord,
  BillboardColor,
  BookingType,
  CronLogRecord,
  PaymentRecord,
  ReportRecord,
  SiteSettings,
  StickerKey,
} from '@/lib/types';

interface PendingOwner extends AdminOwner {
  payment_status: string | null;
  tran_id: string | null;
  payment_method: string | null;
  sender_number: string | null;
}

interface BlockedIpRecord {
  ip: string;
  failed_count: number;
  blocked_until: number;
}

interface AdminData {
  priceBdt: number;
  settings: SiteSettings;
  activeOwner: AdminOwner | null;
  pendingQueue: PendingOwner[];
  upNextQueue: AdminOwner[];
  cronLogs: CronLogRecord[];
  auditLogs: AuditLogRecord[];
  blockedIps: BlockedIpRecord[];
  reports: ReportRecord[];
  owners: AdminOwner[];
  payments: PaymentRecord[];
}

type Tab = 'overview' | 'queue' | 'upnext' | 'billboards' | 'reports' | 'payments';

interface EditFormState {
  ownerId: number | null; // null = creating new billboard
  displayName: string;
  isAnonymous: boolean;
  message: string;
  giftBy: string;
  linkUrl: string;
  photoUrl: string;
  billboardColor: BillboardColor;
  sticker: StickerKey;
  priceBdt: string;
  bookingType: BookingType;
  lockHours: string;
  publishNow: boolean;
}

const EMPTY_FORM: EditFormState = {
  ownerId: null,
  displayName: '',
  isAnonymous: false,
  message: '',
  giftBy: '',
  linkUrl: '',
  photoUrl: '',
  billboardColor: 'blue',
  sticker: 'none',
  priceBdt: '20',
  bookingType: 'standard',
  lockHours: '0',
  publishNow: true,
};

function isLockedFuture(iso?: string | null): boolean {
  return Boolean(iso && Date.parse(iso) > Date.now());
}

export function AdminClient({ initialAuthenticated }: { initialAuthenticated: boolean }) {
  const [authenticated, setAuthenticated] = useState(initialAuthenticated);
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);
  const [loginBlocked, setLoginBlocked] = useState(false);
  const [retryAfterSec, setRetryAfterSec] = useState(0);
  const [remainingAttempts, setRemainingAttempts] = useState(5);

  const [tab, setTab] = useState<Tab>('overview');
  const [data, setData] = useState<AdminData | null>(null);
  const [loadingData, setLoadingData] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Settings form state
  const [stdPrice, setStdPrice] = useState('20');
  const [lockPrice, setLockPrice] = useState('100');
  const [bkashNum, setBkashNum] = useState('');
  const [nagadNum, setNagadNum] = useState('');
  const [instructions, setInstructions] = useState('');

  // Create / Edit billboard modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<EditFormState>(EMPTY_FORM);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  const applyData = (json: AdminData) => {
    setData(json);
    setStdPrice(String(json.settings.price_bdt));
    setLockPrice(String(json.settings.lock_hourly_price_bdt));
    setBkashNum(json.settings.payment_bkash_number);
    setNagadNum(json.settings.payment_nagad_number);
    setInstructions(json.settings.payment_instructions);
  };

  const loadData = async () => {
    setLoadingData(true);
    try {
      const res = await fetch('/api/admin/data', { cache: 'no-store' });
      if (res.status === 401) {
        setAuthenticated(false);
        return;
      }
      if (!res.ok) return;
      const json = (await res.json()) as AdminData;
      applyData(json);
    } finally {
      setLoadingData(false);
    }
  };

  useEffect(() => {
    if (!authenticated) return;
    let active = true;
    fetch('/api/admin/data', { cache: 'no-store' })
      .then(async (res) => {
        if (!active) return;
        if (res.status === 401) {
          setAuthenticated(false);
          return;
        }
        if (!res.ok) return;
        const json = (await res.json()) as AdminData;
        if (!active) return;
        applyData(json);
      })
      .finally(() => {
        if (active) setLoadingData(false);
      });
    return () => {
      active = false;
    };
  }, [authenticated]);

  useEffect(() => {
    if (authenticated) return;
    let active = true;
    fetch('/api/admin/login', { cache: 'no-store' })
      .then((res) => res.json())
      .then((json: { blocked?: boolean; retryAfterSeconds?: number; remainingAttempts?: number }) => {
        if (!active) return;
        if (json.blocked) {
          setLoginBlocked(true);
          setRetryAfterSec(json.retryAfterSeconds ?? 0);
        }
        if (typeof json.remainingAttempts === 'number') {
          setRemainingAttempts(json.remainingAttempts);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [authenticated]);

  useEffect(() => {
    if (!loginBlocked || retryAfterSec <= 0) return;
    const id = window.setInterval(() => {
      setRetryAfterSec((s) => {
        if (s <= 1) {
          setLoginBlocked(false);
          setLoginError('');
          setRemainingAttempts(5);
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [loginBlocked, retryAfterSec]);

  const formatCountdown = (sec: number) => {
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = sec % 60;
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loginBlocked) return;
    setLoginError('');
    setLoggingIn(true);
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        error?: string;
        blocked?: boolean;
        retryAfterSeconds?: number;
        remainingAttempts?: number;
      };
      if (!res.ok) {
        setLoginError(json.error || 'Wrong password');
        if (json.blocked) {
          setLoginBlocked(true);
          setRetryAfterSec(json.retryAfterSeconds ?? 7200);
        }
        if (typeof json.remainingAttempts === 'number') {
          setRemainingAttempts(json.remainingAttempts);
        }
        return;
      }
      setAuthenticated(true);
      setLoginBlocked(false);
      setRemainingAttempts(5);
      setPassword('');
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    await fetch('/api/admin/login', { method: 'DELETE' });
    setAuthenticated(false);
    setData(null);
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setStatusMsg('');
    const res = await fetch('/api/admin/price', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        priceBdt: Math.round(Number(stdPrice) || 20),
        lockHourlyPriceBdt: Math.round(Number(lockPrice) || 100),
        paymentBkashNumber: bkashNum.trim(),
        paymentNagadNumber: nagadNum.trim(),
        paymentInstructions: instructions.trim(),
      }),
    });
    if (!res.ok) {
      setErrorMsg('Failed to save settings.');
      return;
    }
    setStatusMsg('Saved pricing and payment settings.');
    await loadData();
  };

  const handleAction = async (payload: Record<string, unknown>, message: string) => {
    setErrorMsg('');
    setStatusMsg('');
    const res = await fetch('/api/admin/moderation', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const json = (await res.json()) as {
      error?: string;
      result?: 'published' | 'queued';
      queuePosition?: number | null;
    };
    if (!res.ok) {
      setErrorMsg(json.error || 'Action failed.');
      return;
    }
    if (json.result === 'queued') {
      setStatusMsg(
        `TrxID verified! Active billboard is locked, so this entry was placed in Up Next Queue (#${json.queuePosition ?? 1}).`
      );
    } else {
      setStatusMsg(message);
    }
    await loadData();
  };

  const handleRunCronNow = async () => {
    setErrorMsg('');
    setStatusMsg('');
    const res = await fetch('/api/cron', { method: 'POST' });
    const json = (await res.json()) as { ok?: boolean; action?: string; details?: string; error?: string };
    if (!res.ok) {
      setErrorMsg(json.error || 'Cron run failed.');
      return;
    }
    setStatusMsg(`Cron (${json.action}): ${json.details}`);
    await loadData();
  };

  const openCreateModal = () => {
    setForm({ ...EMPTY_FORM, priceBdt: String(data?.settings.price_bdt ?? 20) });
    setModalOpen(true);
  };

  const openEditModal = (o: AdminOwner) => {
    setForm({
      ownerId: o.id,
      displayName: o.is_anonymous ? '' : o.display_name,
      isAnonymous: o.is_anonymous,
      message: o.message,
      giftBy: o.gift_by || '',
      linkUrl: o.link_url || '',
      photoUrl: o.photo_url || '',
      billboardColor: o.billboard_color,
      sticker: o.sticker,
      priceBdt: String(o.price_bdt),
      bookingType: o.booking_type,
      lockHours: String(o.lock_hours || 0),
      publishNow: o.status === 'active',
    });
    setModalOpen(true);
  };

  const handlePhotoUpload = async (file: File) => {
    setUploadingPhoto(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await fetch('/api/upload', { method: 'POST', body: fd });
      const json = (await res.json()) as { url?: string };
      if (res.ok && json.url) {
        setForm((f) => ({ ...f, photoUrl: json.url! }));
      }
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleSaveBillboard = async (e: React.FormEvent) => {
    e.preventDefault();
    const hours = Math.max(0, Math.min(72, Math.round(Number(form.lockHours) || 0)));
    if (form.ownerId === null) {
      await handleAction(
        {
          action: 'create_billboard',
          displayName: form.isAnonymous ? 'নাম গোপন' : form.displayName || 'নাম গোপন',
          isAnonymous: form.isAnonymous,
          message: form.message,
          giftBy: form.giftBy || null,
          linkUrl: form.linkUrl || null,
          photoUrl: form.photoUrl || null,
          billboardColor: form.billboardColor,
          sticker: form.sticker,
          priceBdt: Math.max(0, Math.round(Number(form.priceBdt) || 0)),
          bookingType: hours > 0 ? 'locked' : 'standard',
          lockHours: hours,
          publishNow: form.publishNow,
        },
        form.publishNow ? 'Created and published new billboard!' : 'Created billboard draft.'
      );
    } else {
      await handleAction(
        {
          action: 'update_billboard',
          ownerId: form.ownerId,
          displayName: form.isAnonymous ? 'নাম গোপন' : form.displayName || 'নাম গোপন',
          isAnonymous: form.isAnonymous,
          message: form.message,
          giftBy: form.giftBy || null,
          linkUrl: form.linkUrl || null,
          photoUrl: form.photoUrl || null,
          billboardColor: form.billboardColor,
          sticker: form.sticker,
          priceBdt: Math.max(0, Math.round(Number(form.priceBdt) || 0)),
          bookingType: hours > 0 ? 'locked' : 'standard',
          setLockFromNowHours: hours,
        },
        `Updated billboard #${form.ownerId}.`
      );
    }
    setModalOpen(false);
  };

  const copyText = (text: string) => {
    void navigator.clipboard.writeText(text);
    setStatusMsg(`Copied: ${text}`);
  };

  if (!authenticated) {
    return (
      <div className="min-h-screen bg-slate-100 text-slate-900 flex items-center justify-center p-4 font-sans">
        <div className="w-full max-w-sm bg-white border border-slate-200 rounded-lg p-6 shadow-sm">
          <h1 className="text-xl font-bold">BangladeshiValoManush Admin</h1>
          <p className="text-xs text-slate-500 mt-1">
            Sign in to verify TrxIDs, manage locked hours, pricing, and billboards.
          </p>

          <form onSubmit={handleLogin} className="mt-5 space-y-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Password</label>
              <input
                type="password"
                required
                disabled={loginBlocked}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900 disabled:bg-slate-100"
              />
            </div>

            {loginBlocked && (
              <div className="rounded border border-red-300 bg-red-50 px-3 py-2 text-xs text-red-800 space-y-0.5">
                <div className="font-bold">Admin Panel Locked (5 wrong password attempts)</div>
                <div>
                  All logins are locked for{' '}
                  <span className="font-mono font-bold">{formatCountdown(retryAfterSec)}</span>
                </div>
              </div>
            )}

            {!loginBlocked && loginError && (
              <p className="text-xs font-semibold text-red-600">{loginError}</p>
            )}

            {!loginBlocked && remainingAttempts < 5 && (
              <p className="text-[11px] font-semibold text-amber-700">
                Warning: {remainingAttempts} attempt{remainingAttempts === 1 ? '' : 's'} remaining
                before the entire admin panel locks for 2 hours.
              </p>
            )}

            <button
              type="submit"
              disabled={loggingIn || loginBlocked}
              className="w-full rounded bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 cursor-pointer disabled:opacity-50"
            >
              {loginBlocked ? 'Blocked for 2 hours' : loggingIn ? 'Signing in...' : 'Sign in'}
            </button>
          </form>

          <p className="mt-4 text-[11px] text-slate-400">
            Configure <code>ADMIN_PASSWORD</code> in <code>.env.local</code> for production.
          </p>
        </div>
      </div>
    );
  }

  const activeLocked = isLockedFuture(data?.activeOwner?.locked_until);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans">
      <header className="bg-white border-b border-slate-200 px-4 sm:px-6 h-14 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <h1 className="text-base font-bold">BangladeshiValoManush Admin</h1>
          <Link href="/" className="text-xs text-emerald-700 font-semibold hover:underline">
            View live site
          </Link>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="text-xs font-semibold text-slate-600 hover:text-slate-900 border border-slate-300 rounded px-3 py-1.5 cursor-pointer"
        >
          Sign out
        </button>
      </header>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6">
        {/* Tabs */}
        <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3 mb-6">
          {(
            [
              ['overview', 'Pricing & Cron'],
              ['queue', `TrxID Queue (${data?.pendingQueue.length ?? 0})`],
              ['upnext', `Up Next (${data?.upNextQueue.length ?? 0})`],
              ['billboards', `Billboards (${data?.owners.length ?? 0})`],
              ['reports', `Reports (${data?.reports.filter((r) => r.status === 'open').length ?? 0})`],
              ['payments', 'Payments Ledger'],
            ] as Array<[Tab, string]>
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={`rounded px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                tab === key
                  ? 'bg-slate-900 text-white'
                  : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {statusMsg && (
          <div className="mb-4 rounded border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800 flex items-center justify-between">
            <span>{statusMsg}</span>
            <button type="button" onClick={() => setStatusMsg('')} className="underline cursor-pointer">
              Dismiss
            </button>
          </div>
        )}
        {errorMsg && (
          <div className="mb-4 rounded border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-800 flex items-center justify-between">
            <span>{errorMsg}</span>
            <button type="button" onClick={() => setErrorMsg('')} className="underline cursor-pointer">
              Dismiss
            </button>
          </div>
        )}

        {loadingData && !data ? (
          <p className="text-sm text-slate-500">Loading admin data...</p>
        ) : data ? (
          <>
            {tab === 'overview' && (
              <div className="space-y-6">
                {/* Summary KPIs */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                  <div className="bg-white border border-slate-200 rounded-lg p-4">
                    <div className="text-xs text-slate-500">Standard Fee</div>
                    <div className="text-2xl font-bold mt-1">৳{data.settings.price_bdt}</div>
                  </div>
                  <div className="bg-white border border-slate-200 rounded-lg p-4">
                    <div className="text-xs text-slate-500">Locked Hour Fee</div>
                    <div className="text-2xl font-bold mt-1">
                      ৳{data.settings.lock_hourly_price_bdt}/h
                    </div>
                  </div>
                  <div className="bg-white border border-slate-200 rounded-lg p-4">
                    <div className="text-xs text-slate-500">Pending TrxIDs</div>
                    <div className="text-2xl font-bold mt-1 text-amber-700">
                      {data.pendingQueue.length}
                    </div>
                  </div>
                  <div className="bg-white border border-slate-200 rounded-lg p-4">
                    <div className="text-xs text-slate-500">Verified Payments</div>
                    <div className="text-2xl font-bold mt-1 text-emerald-700">
                      {data.payments.filter((p) => p.status === 'validated').length}
                    </div>
                  </div>
                </div>

                {/* Live Billboard Lock Status */}
                {data.activeOwner && (
                  <div className="bg-white border border-slate-200 rounded-lg p-4 flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <div className="text-xs text-slate-500 font-semibold">Current Live Billboard</div>
                      <div className="text-sm font-bold mt-0.5">
                        #{data.activeOwner.case_number} — {data.activeOwner.display_name}
                      </div>
                      <div className="text-xs text-slate-600 mt-0.5">{data.activeOwner.message}</div>
                      {activeLocked && data.activeOwner.locked_until && (
                        <div className="mt-1 inline-block rounded bg-amber-100 text-amber-900 px-2 py-0.5 text-[11px] font-bold">
                          LOCKED until {new Date(data.activeOwner.locked_until).toLocaleString()}
                        </div>
                      )}
                    </div>
                    <div className="flex gap-2">
                      {activeLocked && (
                        <button
                          type="button"
                          onClick={() =>
                            void handleAction(
                              { action: 'unlock_owner', ownerId: data.activeOwner!.id },
                              'Unlocked active billboard immediately.'
                            )
                          }
                          className="rounded bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-700 cursor-pointer"
                        >
                          Unlock Now
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => openEditModal(data.activeOwner!)}
                        className="rounded border border-slate-300 px-3 py-1.5 text-xs font-semibold hover:bg-slate-100 cursor-pointer"
                      >
                        Edit Live
                      </button>
                    </div>
                  </div>
                )}

                {/* Pricing & Manual Payment Settings */}
                <form
                  onSubmit={handleSaveSettings}
                  className="bg-white border border-slate-200 rounded-lg p-5 max-w-2xl space-y-4"
                >
                  <h2 className="text-sm font-bold">Pricing & Manual bKash / Nagad Settings</h2>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Standard Fee (BDT)
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={100000}
                        value={stdPrice}
                        onChange={(e) => setStdPrice(e.target.value)}
                        className="w-full rounded border border-slate-300 px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Locked Hour Fee (BDT / hour)
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={100000}
                        value={lockPrice}
                        onChange={(e) => setLockPrice(e.target.value)}
                        className="w-full rounded border border-slate-300 px-3 py-2 text-sm"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        bKash Number
                      </label>
                      <input
                        type="text"
                        value={bkashNum}
                        onChange={(e) => setBkashNum(e.target.value)}
                        className="w-full rounded border border-slate-300 px-3 py-2 font-mono text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Nagad Number
                      </label>
                      <input
                        type="text"
                        value={nagadNum}
                        onChange={(e) => setNagadNum(e.target.value)}
                        className="w-full rounded border border-slate-300 px-3 py-2 font-mono text-sm"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Payment Instructions (shown on /takeover)
                    </label>
                    <textarea
                      rows={3}
                      value={instructions}
                      onChange={(e) => setInstructions(e.target.value)}
                      className="w-full rounded border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>

                  <button
                    type="submit"
                    className="rounded bg-slate-900 px-5 py-2 text-sm font-semibold text-white hover:bg-slate-800 cursor-pointer"
                  >
                    Save Settings
                  </button>
                </form>

                {/* 10-Minute Cron Job Monitor */}
                <div className="bg-white border border-slate-200 rounded-lg p-5 max-w-3xl space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="text-sm font-bold">10-Minute Billboard Cron Job</h2>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Runs automatically every 10 minutes inside the server (and via{' '}
                        <code>/api/cron</code>) to promote the next queued billboard when a lock expires or the board is empty.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleRunCronNow()}
                      className="rounded bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-800 cursor-pointer"
                    >
                      Run Cron Check Now
                    </button>
                  </div>

                  {data.cronLogs.length === 0 ? (
                    <p className="text-xs text-slate-500">No cron runs logged yet.</p>
                  ) : (
                    <div className="border border-slate-200 rounded overflow-hidden">
                      <table className="w-full text-left text-[11px]">
                        <thead className="bg-slate-50 border-b text-slate-500">
                          <tr>
                            <th className="p-2">Time</th>
                            <th className="p-2">Source</th>
                            <th className="p-2">Action</th>
                            <th className="p-2">Details</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {data.cronLogs.slice(0, 8).map((log) => (
                            <tr key={log.id}>
                              <td className="p-2 whitespace-nowrap font-mono">
                                {new Date(log.ran_at).toLocaleTimeString()}
                              </td>
                              <td className="p-2 whitespace-nowrap">{log.trigger_source}</td>
                              <td className="p-2 whitespace-nowrap font-semibold">
                                {log.action_taken}
                              </td>
                              <td className="p-2 text-slate-600">{log.details}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                {/* Security: Blocked IPs & Admin Audit Log */}
                <div className="bg-white border border-slate-200 rounded-lg p-5 max-w-3xl space-y-4">
                  <div>
                    <h2 className="text-sm font-bold">Security &amp; Audit Log</h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      5 wrong passwords lock the entire admin panel globally for 2 hours (across all
                      IPs). Every admin action is logged below, protected by DB-backed sessions,
                      Same-Origin CSRF checks, and rate limits.
                    </p>
                  </div>

                  {data.blockedIps.length > 0 && (
                    <div className="rounded border border-red-200 bg-red-50 p-3 space-y-2">
                      <div className="text-xs font-bold text-red-900">Active Panel Lockout</div>
                      {data.blockedIps.map((b) => (
                        <div key={b.ip} className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-mono text-red-800">
                            {b.ip === '__GLOBAL_ADMIN__' ? 'Entire Admin Panel' : b.ip} (
                            {b.failed_count} fails, locked until{' '}
                            {new Date(b.blocked_until).toLocaleTimeString()})
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              void handleAction(
                                { action: 'unblock_ip', ip: b.ip },
                                `Unlocked admin panel.`
                              )
                            }
                            className="rounded bg-white border border-red-300 px-2.5 py-1 font-semibold text-red-700 hover:bg-red-100 cursor-pointer"
                          >
                            Unlock Now
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  {data.auditLogs.length === 0 ? (
                    <p className="text-xs text-slate-500">No audit events recorded yet.</p>
                  ) : (
                    <div className="border border-slate-200 rounded overflow-hidden">
                      <table className="w-full text-left text-[11px]">
                        <thead className="bg-slate-50 border-b text-slate-500">
                          <tr>
                            <th className="p-2">Time</th>
                            <th className="p-2">IP</th>
                            <th className="p-2">Action</th>
                            <th className="p-2">Details</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {data.auditLogs.slice(0, 12).map((log) => (
                            <tr key={log.id}>
                              <td className="p-2 whitespace-nowrap font-mono">
                                {new Date(log.created_at).toLocaleTimeString()}
                              </td>
                              <td className="p-2 whitespace-nowrap font-mono">{log.ip}</td>
                              <td className="p-2 whitespace-nowrap font-semibold">{log.action}</td>
                              <td className="p-2 text-slate-600">{log.details || '—'}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            )}

            {tab === 'upnext' && (
              <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
                <div className="px-4 py-3 border-b bg-slate-50 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-700">
                    Verified billboards waiting for the active hourly lock to finish (FIFO order).
                  </span>
                  <button
                    type="button"
                    onClick={() => void handleRunCronNow()}
                    className="rounded border border-slate-300 bg-white px-3 py-1 text-xs font-semibold hover:bg-slate-100 cursor-pointer"
                  >
                    Check Queue Now
                  </button>
                </div>
                {data.upNextQueue.length === 0 ? (
                  <p className="p-6 text-sm text-slate-500">
                    The Up Next queue is currently empty.
                  </p>
                ) : (
                  <div className="divide-y divide-slate-200">
                    {data.upNextQueue.map((item, idx) => (
                      <div key={item.id} className="p-4 flex flex-col sm:flex-row gap-4 items-center">
                        <div className="w-9 h-9 rounded-full bg-slate-900 text-amber-400 font-bold text-sm flex items-center justify-center shrink-0">
                          #{idx + 1}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="font-bold text-sm">
                            Cert #{item.case_number} — {item.display_name}{' '}
                            {item.booking_type === 'locked' ? (
                              <span className="ml-1 rounded bg-amber-100 text-amber-900 px-2 py-0.5 text-[11px] font-bold">
                                Locked {item.lock_hours}h
                              </span>
                            ) : (
                              <span className="ml-1 rounded bg-slate-100 text-slate-700 px-2 py-0.5 text-[11px]">
                                Standard
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-slate-600 mt-0.5">{item.message}</p>
                        </div>
                        <div className="flex flex-wrap gap-2 shrink-0 text-xs">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() =>
                              void handleAction(
                                { action: 'move_queue', ownerId: item.id, direction: 'up' },
                                'Moved up in queue.'
                              )
                            }
                            className="rounded border border-slate-300 px-2 py-1 font-semibold disabled:opacity-40 cursor-pointer"
                          >
                            Up
                          </button>
                          <button
                            type="button"
                            disabled={idx === data.upNextQueue.length - 1}
                            onClick={() =>
                              void handleAction(
                                { action: 'move_queue', ownerId: item.id, direction: 'down' },
                                'Moved down in queue.'
                              )
                            }
                            className="rounded border border-slate-300 px-2 py-1 font-semibold disabled:opacity-40 cursor-pointer"
                          >
                            Down
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              void handleAction(
                                { action: 'promote_owner', ownerId: item.id, forceReplace: true },
                                `Pushed #${item.case_number} live!`
                              )
                            }
                            className="rounded bg-emerald-700 px-2.5 py-1 font-semibold text-white hover:bg-emerald-800 cursor-pointer"
                          >
                            Push Live Now
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              void handleAction(
                                { action: 'remove_from_queue', ownerId: item.id },
                                `Removed #${item.case_number} from queue.`
                              )
                            }
                            className="rounded bg-red-50 text-red-700 border border-red-200 px-2.5 py-1 font-semibold hover:bg-red-100 cursor-pointer"
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {tab === 'queue' && (
              <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
                {data.pendingQueue.length === 0 ? (
                  <p className="p-6 text-sm text-slate-500">
                    No pending TrxID submissions waiting for verification.
                  </p>
                ) : (
                  <div className="divide-y divide-slate-200">
                    {data.pendingQueue.map((item) => (
                      <div key={item.id} className="p-4 flex flex-col md:flex-row gap-4 items-start">
                        <div className="w-20 h-20 rounded border bg-slate-100 overflow-hidden shrink-0">
                          {item.photo_url ? (
                            <img
                              src={item.photo_url}
                              alt={item.display_name}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-[10px] text-slate-400">
                              No photo
                            </div>
                          )}
                        </div>
                        <div className="flex-1 min-w-0 space-y-1">
                          <div className="font-bold text-sm flex flex-wrap items-center gap-2">
                            <span>
                              #{item.case_number} — {item.display_name}
                            </span>
                            {item.booking_type === 'locked' ? (
                              <span className="rounded bg-amber-100 text-amber-900 px-2 py-0.5 text-[11px] font-bold">
                                LOCKED {item.lock_hours}h
                              </span>
                            ) : (
                              <span className="rounded bg-slate-100 text-slate-700 px-2 py-0.5 text-[11px] font-semibold">
                                Standard
                              </span>
                            )}
                          </div>
                          <p className="text-sm text-slate-700">{item.message}</p>

                          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs pt-1">
                            <span>
                              <strong>Method:</strong> {item.payment_method || '—'}
                            </span>
                            <span>
                              <strong>Amount:</strong> ৳{item.price_bdt}
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <strong>TrxID:</strong>{' '}
                              <code className="bg-emerald-50 text-emerald-900 border border-emerald-200 px-1.5 py-0.5 rounded font-bold">
                                {item.tran_id || '—'}
                              </code>
                              {item.tran_id && (
                                <button
                                  type="button"
                                  onClick={() => copyText(item.tran_id!)}
                                  className="text-blue-600 underline text-[11px] cursor-pointer"
                                >
                                  Copy
                                </button>
                              )}
                            </span>
                            <span>
                              <strong>Sender:</strong> {item.sender_number || '—'}
                            </span>
                            <span className="text-slate-500">Email: {item.email_private}</span>
                          </div>

                          {item.moderation_notes && (
                            <div className="inline-block rounded bg-amber-100 text-amber-900 px-2 py-0.5 text-[11px] font-semibold">
                              Note: {item.moderation_notes}
                            </div>
                          )}
                        </div>
                        <div className="flex flex-wrap gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() =>
                              void handleAction(
                                { action: 'approve_owner', ownerId: item.id },
                                `Verified TrxID & published case #${item.case_number}!`
                              )
                            }
                            className="rounded bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 cursor-pointer"
                          >
                            {activeLocked ? 'Verify & Queue Next' : 'Verify TrxID & Publish'}
                          </button>
                          {activeLocked && (
                            <button
                              type="button"
                              onClick={() =>
                                void handleAction(
                                  { action: 'approve_owner', ownerId: item.id, forceReplace: true },
                                  `Force-published case #${item.case_number}!`
                                )
                              }
                              className="rounded bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-700 cursor-pointer"
                            >
                              Force Replace
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() =>
                              void handleAction(
                                { action: 'reject_owner', ownerId: item.id },
                                `Rejected case #${item.case_number}.`
                              )
                            }
                            className="rounded bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-700 cursor-pointer"
                          >
                            Reject
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {tab === 'billboards' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <p className="text-xs text-slate-600">
                    Create, edit, lock/unlock, promote, hide, remove, or permanently delete any billboard.
                  </p>
                  <button
                    type="button"
                    onClick={openCreateModal}
                    className="rounded bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-800 cursor-pointer"
                  >
                    + Create Billboard
                  </button>
                </div>

                <div className="bg-white border border-slate-200 rounded-lg overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
                      <tr>
                        <th className="p-3">Cert #</th>
                        <th className="p-3">Name</th>
                        <th className="p-3">Message</th>
                        <th className="p-3">Fee</th>
                        <th className="p-3">Slot / Lock</th>
                        <th className="p-3">Status</th>
                        <th className="p-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {data.owners.map((o) => {
                        const lockedNow = isLockedFuture(o.locked_until);
                        return (
                          <tr key={o.id} className={o.is_hidden ? 'opacity-55 bg-slate-50' : ''}>
                            <td className="p-3 font-mono font-semibold">#{o.case_number}</td>
                            <td className="p-3 font-semibold">{o.display_name}</td>
                            <td className="p-3 max-w-[220px] truncate">{o.message}</td>
                            <td className="p-3">৳{o.price_bdt}</td>
                            <td className="p-3 whitespace-nowrap">
                              {lockedNow ? (
                                <span className="rounded bg-amber-100 text-amber-900 px-1.5 py-0.5 font-bold">
                                  Locked
                                </span>
                              ) : o.booking_type === 'locked' ? (
                                <span className="text-slate-600">{o.lock_hours}h lock</span>
                              ) : (
                                <span className="text-slate-500">Standard</span>
                              )}
                            </td>
                            <td className="p-3 font-semibold">{o.status}</td>
                            <td className="p-3 text-right space-x-2 whitespace-nowrap">
                              <button
                                type="button"
                                onClick={() => openEditModal(o)}
                                className="text-slate-800 font-semibold hover:underline cursor-pointer"
                              >
                                Edit
                              </button>
                              {o.status !== 'active' && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    void handleAction(
                                      { action: 'promote_owner', ownerId: o.id, forceReplace: true },
                                      `Set #${o.case_number} live.`
                                    )
                                  }
                                  className="text-emerald-700 font-semibold hover:underline cursor-pointer"
                                >
                                  Make Live
                                </button>
                              )}
                              {lockedNow && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    void handleAction(
                                      { action: 'unlock_owner', ownerId: o.id },
                                      `Unlocked #${o.case_number}.`
                                    )
                                  }
                                  className="text-amber-700 font-semibold hover:underline cursor-pointer"
                                >
                                  Unlock
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() =>
                                  void handleAction(
                                    { action: 'toggle_hide', ownerId: o.id, hidden: !o.is_hidden },
                                    `${o.is_hidden ? 'Unhid' : 'Hid'} #${o.case_number}`
                                  )
                                }
                                className="text-blue-600 font-semibold hover:underline cursor-pointer"
                              >
                                {o.is_hidden ? 'Show' : 'Hide'}
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  void handleAction(
                                    { action: 'delete_owner', ownerId: o.id },
                                    `Deleted #${o.case_number}`
                                  )
                                }
                                className="text-red-600 font-semibold hover:underline cursor-pointer"
                              >
                                Delete
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {tab === 'reports' && (
              <div className="bg-white border border-slate-200 rounded-lg overflow-x-auto">
                {data.reports.length === 0 ? (
                  <p className="p-6 text-sm text-slate-500">No reports submitted.</p>
                ) : (
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
                      <tr>
                        <th className="p-3">Kind</th>
                        <th className="p-3">Owner</th>
                        <th className="p-3">Reason</th>
                        <th className="p-3">Contact</th>
                        <th className="p-3">Status</th>
                        <th className="p-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {data.reports.map((r) => (
                        <tr key={r.id}>
                          <td className="p-3 font-semibold">{r.kind}</td>
                          <td className="p-3">
                            #{r.owner_case_number} {r.owner_name}
                          </td>
                          <td className="p-3 max-w-xs">{r.reason}</td>
                          <td className="p-3">{r.contact_email || '—'}</td>
                          <td className="p-3">
                            <span className="rounded bg-slate-100 px-2 py-0.5 font-semibold">
                              {r.status}
                            </span>
                          </td>
                          <td className="p-3 text-right space-x-2 whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() =>
                                void handleAction(
                                  { action: 'remove_owner', ownerId: r.owner_id },
                                  `Removed owner #${r.owner_case_number}`
                                )
                              }
                              className="text-red-600 font-semibold hover:underline cursor-pointer"
                            >
                              Remove listing
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                void handleAction(
                                  { action: 'update_report', reportId: r.id, status: 'resolved' },
                                  `Marked report #${r.id} resolved`
                                )
                              }
                              className="text-emerald-700 font-semibold hover:underline cursor-pointer"
                            >
                              Resolve
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                void handleAction(
                                  { action: 'update_report', reportId: r.id, status: 'dismissed' },
                                  `Dismissed report #${r.id}`
                                )
                              }
                              className="text-slate-600 font-semibold hover:underline cursor-pointer"
                            >
                              Dismiss
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            )}

            {tab === 'payments' && (
              <div className="bg-white border border-slate-200 rounded-lg overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
                    <tr>
                      <th className="p-3">TrxID</th>
                      <th className="p-3">Method</th>
                      <th className="p-3">Sender</th>
                      <th className="p-3">Cert / Name</th>
                      <th className="p-3">Type</th>
                      <th className="p-3">Amount</th>
                      <th className="p-3">Status</th>
                      <th className="p-3">Email</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {data.payments.map((p) => (
                      <tr key={p.id}>
                        <td className="p-3 font-mono font-bold text-[11px]">{p.tran_id}</td>
                        <td className="p-3">{p.payment_method || '—'}</td>
                        <td className="p-3 font-mono text-[11px]">{p.sender_number || '—'}</td>
                        <td className="p-3">
                          {p.case_number ? `#${p.case_number} ` : ''}
                          {p.display_name || '—'}
                        </td>
                        <td className="p-3">
                          {p.booking_type === 'locked' ? `Locked (${p.lock_hours}h)` : 'Standard'}
                        </td>
                        <td className="p-3 font-semibold">৳{p.amount_bdt}</td>
                        <td className="p-3">
                          <span
                            className={`rounded px-2 py-0.5 font-semibold ${
                              p.status === 'validated'
                                ? 'bg-emerald-100 text-emerald-800'
                                : p.status === 'pending_verification'
                                  ? 'bg-amber-100 text-amber-800'
                                  : p.status === 'rejected'
                                    ? 'bg-red-100 text-red-800'
                                    : 'bg-slate-100 text-slate-700'
                            }`}
                          >
                            {p.status}
                          </span>
                        </td>
                        <td className="p-3 font-mono text-[11px]">{p.email_private}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        ) : null}
      </div>

      {/* Create / Edit Billboard Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 overflow-y-auto">
          <div className="w-full max-w-lg rounded-lg bg-white p-5 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold">
                {form.ownerId === null ? 'Create New Billboard' : `Edit Billboard (ID #${form.ownerId})`}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="text-xs font-semibold text-slate-500 hover:text-slate-900 cursor-pointer"
              >
                Close
              </button>
            </div>

            <form onSubmit={handleSaveBillboard} className="space-y-3 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1">Display Name</label>
                  <input
                    type="text"
                    required={!form.isAnonymous}
                    disabled={form.isAnonymous}
                    value={form.displayName}
                    onChange={(e) => setForm({ ...form, displayName: e.target.value })}
                    className="w-full rounded border border-slate-300 px-2.5 py-2"
                  />
                  <label className="mt-1 inline-flex items-center gap-1.5">
                    <input
                      type="checkbox"
                      checked={form.isAnonymous}
                      onChange={(e) => setForm({ ...form, isAnonymous: e.target.checked })}
                    />
                    Anonymous
                  </label>
                </div>
                <div>
                  <label className="block font-semibold mb-1">Nominated / Gift By</label>
                  <input
                    type="text"
                    value={form.giftBy}
                    onChange={(e) => setForm({ ...form, giftBy: e.target.value })}
                    className="w-full rounded border border-slate-300 px-2.5 py-2"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold mb-1">Message (max 140 chars)</label>
                <textarea
                  rows={2}
                  required
                  maxLength={140}
                  value={form.message}
                  onChange={(e) => setForm({ ...form, message: e.target.value })}
                  className="w-full rounded border border-slate-300 px-2.5 py-2"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1">Link URL</label>
                  <input
                    type="text"
                    value={form.linkUrl}
                    onChange={(e) => setForm({ ...form, linkUrl: e.target.value })}
                    className="w-full rounded border border-slate-300 px-2.5 py-2"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Photo (URL or upload)</label>
                  <input
                    type="text"
                    value={form.photoUrl}
                    onChange={(e) => setForm({ ...form, photoUrl: e.target.value })}
                    placeholder="/uploads/..."
                    className="w-full rounded border border-slate-300 px-2.5 py-2 mb-1"
                  />
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) void handlePhotoUpload(f);
                    }}
                    className="text-[11px]"
                  />
                  {uploadingPhoto && <span className="ml-1 text-slate-500">Uploading...</span>}
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block font-semibold mb-1">Color</label>
                  <select
                    value={form.billboardColor}
                    onChange={(e) =>
                      setForm({ ...form, billboardColor: e.target.value as BillboardColor })
                    }
                    className="w-full rounded border border-slate-300 px-2 py-2"
                  >
                    {BILLBOARD_COLOR_ORDER.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold mb-1">Sticker</label>
                  <select
                    value={form.sticker}
                    onChange={(e) => setForm({ ...form, sticker: e.target.value as StickerKey })}
                    className="w-full rounded border border-slate-300 px-2 py-2"
                  >
                    {STICKERS.map((s) => (
                      <option key={s.key} value={s.key}>
                        {s.labelEn}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold mb-1">Fee (BDT)</label>
                  <input
                    type="number"
                    min={0}
                    value={form.priceBdt}
                    onChange={(e) => setForm({ ...form, priceBdt: e.target.value })}
                    className="w-full rounded border border-slate-300 px-2 py-2"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Lock Hours (0=none)</label>
                  <input
                    type="number"
                    min={0}
                    max={72}
                    value={form.lockHours}
                    onChange={(e) => setForm({ ...form, lockHours: e.target.value })}
                    className="w-full rounded border border-slate-300 px-2 py-2"
                  />
                </div>
              </div>

              {form.ownerId === null && (
                <label className="inline-flex items-center gap-2 font-semibold">
                  <input
                    type="checkbox"
                    checked={form.publishNow}
                    onChange={(e) => setForm({ ...form, publishNow: e.target.checked })}
                  />
                  Publish live immediately (replaces current billboard)
                </label>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded border border-slate-300 px-4 py-2 font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded bg-emerald-700 px-4 py-2 font-semibold text-white hover:bg-emerald-800 cursor-pointer"
                >
                  Save Billboard
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
