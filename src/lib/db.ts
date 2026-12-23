import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import { DEFAULT_PRICE_BDT } from './constants';
import type {
  AdminOwner,
  AuditLogRecord,
  BillboardColor,
  BookingType,
  CronLogRecord,
  HallOfFameStats,
  OwnerStatus,
  PaymentRecord,
  PaymentStatus,
  PublicOwner,
  ReportKind,
  ReportRecord,
  ReportStatus,
  SiteSettings,
  StickerKey,
} from './types';

const DATA_DIR = path.join(process.cwd(), 'data');
const DB_PATH = path.join(DATA_DIR, 'ghorardim.db');

declare global {
  var __ghorardimDb: DatabaseSync | undefined;
}

function ensureColumn(db: DatabaseSync, table: string, column: string, definition: string) {
  const cols = db.prepare(`PRAGMA table_info(${table})`).all() as Array<{ name: string }>;
  if (!cols.some((c) => c.name === column)) {
    db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
  }
}

function getDb(): DatabaseSync {
  if (globalThis.__ghorardimDb) {
    return globalThis.__ghorardimDb;
  }

  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.mkdirSync(path.join(process.cwd(), 'public', 'uploads'), { recursive: true });

  const db = new DatabaseSync(DB_PATH);
  db.exec('PRAGMA journal_mode = WAL;');
  db.exec('PRAGMA foreign_keys = ON;');

  db.exec(`
    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS owners (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      case_number INTEGER NOT NULL UNIQUE,
      display_name TEXT NOT NULL,
      is_anonymous INTEGER NOT NULL DEFAULT 0,
      message TEXT NOT NULL,
      gift_by TEXT,
      link_url TEXT,
      email_private TEXT NOT NULL,
      photo_url TEXT,
      billboard_color TEXT NOT NULL DEFAULT 'blue',
      sticker TEXT NOT NULL DEFAULT 'none',
      price_bdt INTEGER NOT NULL DEFAULT 20,
      booking_type TEXT NOT NULL DEFAULT 'standard',
      lock_hours INTEGER NOT NULL DEFAULT 0,
      locked_until TEXT,
      started_at TEXT NOT NULL,
      ended_at TEXT,
      duration_seconds INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'pending_review',
      is_hidden INTEGER NOT NULL DEFAULT 0,
      moderation_notes TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS payments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      owner_id INTEGER,
      tran_id TEXT NOT NULL UNIQUE,
      val_id TEXT,
      amount_bdt INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending_verification',
      payment_method TEXT,
      sender_number TEXT,
      booking_type TEXT NOT NULL DEFAULT 'standard',
      lock_hours INTEGER NOT NULL DEFAULT 0,
      email_private TEXT NOT NULL,
      raw_response TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (owner_id) REFERENCES owners(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS reports (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      owner_id INTEGER NOT NULL,
      kind TEXT NOT NULL,
      reason TEXT NOT NULL,
      contact_email TEXT,
      status TEXT NOT NULL DEFAULT 'open',
      created_at TEXT NOT NULL,
      FOREIGN KEY (owner_id) REFERENCES owners(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS email_outbox (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      to_email TEXT NOT NULL,
      subject TEXT NOT NULL,
      body TEXT NOT NULL,
      sent_via TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS cron_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      ran_at TEXT NOT NULL,
      trigger_source TEXT NOT NULL,
      action_taken TEXT NOT NULL,
      details TEXT
    );

    CREATE TABLE IF NOT EXISTS admin_login_attempts (
      ip TEXT PRIMARY KEY,
      failed_count INTEGER NOT NULL DEFAULT 0,
      first_failed_at INTEGER NOT NULL DEFAULT 0,
      blocked_until INTEGER NOT NULL DEFAULT 0,
      last_request_at INTEGER NOT NULL DEFAULT 0,
      window_count INTEGER NOT NULL DEFAULT 0,
      window_started_at INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS admin_sessions (
      token_hash TEXT PRIMARY KEY,
      ip TEXT NOT NULL,
      user_agent TEXT,
      created_at INTEGER NOT NULL,
      expires_at INTEGER NOT NULL,
      revoked INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS admin_audit_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      created_at TEXT NOT NULL,
      ip TEXT NOT NULL,
      action TEXT NOT NULL,
      details TEXT
    );
  `);

  // Safe schema migrations for existing SQLite databases created before manual TrxID, locked hours & queue
  ensureColumn(db, 'owners', 'booking_type', `TEXT NOT NULL DEFAULT 'standard'`);
  ensureColumn(db, 'owners', 'lock_hours', `INTEGER NOT NULL DEFAULT 0`);
  ensureColumn(db, 'owners', 'locked_until', `TEXT`);
  ensureColumn(db, 'owners', 'queued_at', `TEXT`);
  ensureColumn(db, 'owners', 'queue_order', `INTEGER NOT NULL DEFAULT 0`);
  ensureColumn(db, 'payments', 'sender_number', `TEXT`);
  ensureColumn(db, 'payments', 'booking_type', `TEXT NOT NULL DEFAULT 'standard'`);
  ensureColumn(db, 'payments', 'lock_hours', `INTEGER NOT NULL DEFAULT 0`);

  const defaults: Record<string, string> = {
    price_bdt: String(DEFAULT_PRICE_BDT),
    lock_hourly_price_bdt: '100',
    payment_bkash_number: '01700-000000',
    payment_nagad_number: '01800-000000',
    payment_instructions:
      'উপরের নম্বরে Send Money করে আপনার TrxID টি নিচে দিন। অ্যাডমিন যাচাই করলেই বিলবোর্ড লাইভ হবে।',
  };

  const upsertDefault = db.prepare(
    'INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO NOTHING'
  );
  for (const [key, value] of Object.entries(defaults)) {
    upsertDefault.run(key, value);
  }

  const ownerCount = db.prepare('SELECT COUNT(*) as cnt FROM owners').get() as { cnt: number };
  if (ownerCount.cnt === 0) {
    seedDemoData(db);
  }

  globalThis.__ghorardimDb = db;
  return db;
}

function seedDemoData(db: DatabaseSync) {
  const now = Date.now();
  const min = 60 * 1000;
  const hr = 60 * min;
  const day = 24 * hr;

  const seedOwners: Array<{
    case_number: number;
    display_name: string;
    is_anonymous: number;
    message: string;
    gift_by: string | null;
    link_url: string | null;
    photo_url: string | null;
    billboard_color: BillboardColor;
    sticker: StickerKey;
    duration_seconds: number;
    status: OwnerStatus;
    offsetAgoMs: number;
  }> = [
    {
      case_number: 89,
      display_name: 'Tanvir Ahmed',
      is_anonymous: 0,
      message: 'মিরপুর ১০ জ্যামে বসে বিলবোর্ড কিনলাম। কেউ পারলে নামান!',
      gift_by: null,
      link_url: null,
      photo_url: '/images/demo/avatar-1.svg',
      billboard_color: 'blue',
      sticker: 'chili',
      duration_seconds: 17 * 60 + 31,
      status: 'archived',
      offsetAgoMs: 36 * day,
    },
    {
      case_number: 90,
      display_name: 'Nusrat Jahan',
      is_anonymous: 0,
      message: 'আজকে আমার জন্মদিন, তাই ২০ টাকার রাজত্ব!',
      gift_by: 'Fahim',
      link_url: null,
      photo_url: '/images/demo/avatar-2.svg',
      billboard_color: 'yellow',
      sticker: 'crown',
      duration_seconds: 10 * 60 + 38,
      status: 'archived',
      offsetAgoMs: 35 * day,
    },
    {
      case_number: 91,
      display_name: 'Rakibul Hasan',
      is_anonymous: 0,
      message: 'সিঙ্গারা আর চা শেষ, এখন নিজেকে ভালো মানুষ ভাবছি।',
      gift_by: null,
      link_url: null,
      photo_url: '/images/demo/avatar-3.svg',
      billboard_color: 'red',
      sticker: 'smile',
      duration_seconds: 46 * 60 + 23,
      status: 'archived',
      offsetAgoMs: 34 * day,
    },
    {
      case_number: 92,
      display_name: 'Farhana Karim',
      is_anonymous: 0,
      message: 'Coffee first, deadlines tomorrow.',
      gift_by: null,
      link_url: null,
      photo_url: '/images/demo/avatar-4.svg',
      billboard_color: 'black',
      sticker: 'none',
      duration_seconds: 3 * 60 + 1,
      status: 'archived',
      offsetAgoMs: 33 * day,
    },
    {
      case_number: 93,
      display_name: 'Mehedi Chowdhury',
      is_anonymous: 0,
      message: 'রাস্তার টং থেকে সবাইকে সালাম।',
      gift_by: null,
      link_url: null,
      photo_url: '/images/demo/avatar-5.svg',
      billboard_color: 'blue',
      sticker: 'rickshaw',
      duration_seconds: 7 * 60 + 24,
      status: 'archived',
      offsetAgoMs: 32 * day,
    },
    {
      case_number: 94,
      display_name: 'Sadman Sakib',
      is_anonymous: 0,
      message: 'প্রজেক্ট সাবমিশন শেষ! সবাই শান্ত থাকো।',
      gift_by: null,
      link_url: null,
      photo_url: '/images/demo/avatar-6.svg',
      billboard_color: 'yellow',
      sticker: 'none',
      duration_seconds: 1 * 3600 + 46 * 60,
      status: 'archived',
      offsetAgoMs: 31 * day,
    },
    {
      case_number: 95,
      display_name: 'নাম গোপন',
      is_anonymous: 1,
      message: 'আমি কে সেটা বড় কথা না, ২০ টাকা দিয়েছি এটাই বড় কথা।',
      gift_by: null,
      link_url: null,
      photo_url: null,
      billboard_color: 'blue',
      sticker: 'smile',
      duration_seconds: 9,
      status: 'archived',
      offsetAgoMs: 30 * day,
    },
    {
      case_number: 96,
      display_name: 'Sajid Islam',
      is_anonymous: 0,
      message: 'বাসার সবাই ঘুম, আমি বিলবোর্ডের মালিক।',
      gift_by: null,
      link_url: null,
      photo_url: '/images/demo/avatar-1.svg',
      billboard_color: 'yellow',
      sticker: 'crown',
      duration_seconds: 36 * 60 + 24,
      status: 'archived',
      offsetAgoMs: 29 * day,
    },
    {
      case_number: 97,
      display_name: 'Mim Akter',
      is_anonymous: 0,
      message: 'সবার জীবনে একটা ভালো মানুষ দরকার!',
      gift_by: 'Team Banani',
      link_url: null,
      photo_url: '/images/demo/avatar-2.svg',
      billboard_color: 'blue',
      sticker: 'heart',
      duration_seconds: 1 * 3600 + 52 * 60,
      status: 'archived',
      offsetAgoMs: 28 * day,
    },
    {
      case_number: 98,
      display_name: 'Zarin Tasnim',
      is_anonymous: 0,
      message: 'বৃষ্টি শুরু হলেই খিচুড়ি বাধ্যতামূলক।',
      gift_by: null,
      link_url: null,
      photo_url: '/images/demo/avatar-4.svg',
      billboard_color: 'black',
      sticker: 'chili',
      duration_seconds: 8 * 3600 + 48 * 60,
      status: 'archived',
      offsetAgoMs: 28 * day - 8 * hr,
    },
    {
      case_number: 99,
      display_name: 'Ashraf Uddin',
      is_anonymous: 0,
      message: 'শুভকামনা সবার জন্য, ঢাকা জমে থাকুক!',
      gift_by: null,
      link_url: null,
      photo_url: '/images/demo/avatar-3.svg',
      billboard_color: 'white',
      sticker: 'none',
      duration_seconds: 21 * 60 + 43,
      status: 'archived',
      offsetAgoMs: 27 * day,
    },
    {
      case_number: 100,
      display_name: 'Samiul Haque',
      is_anonymous: 0,
      message: '১০০ নম্বর সনদ পেয়ে ইতিহাস গড়লাম!',
      gift_by: null,
      link_url: null,
      photo_url: '/images/demo/avatar-5.svg',
      billboard_color: 'blue',
      sticker: 'crown',
      duration_seconds: 3 * 3600 + 37 * 60,
      status: 'archived',
      offsetAgoMs: 26 * day,
    },
    {
      case_number: 101,
      display_name: 'Lamia Rahman',
      is_anonymous: 0,
      message: 'শুধু দেখতে এলাম কাজ করে কিনা। কাজ করে!',
      gift_by: null,
      link_url: null,
      photo_url: '/images/demo/avatar-2.svg',
      billboard_color: 'blue',
      sticker: 'smile',
      duration_seconds: 33 * 60 + 6,
      status: 'archived',
      offsetAgoMs: 24 * day,
    },
    {
      case_number: 102,
      display_name: 'Nayeem Hossain',
      is_anonymous: 0,
      message: 'Ecommist Dhaka — ডিজিটাল দুনিয়ায় নতুন চমক!',
      gift_by: null,
      link_url: 'https://example.com',
      photo_url: '/images/demo/avatar-6.svg',
      billboard_color: 'white',
      sticker: 'none',
      duration_seconds: 1 * 3600 + 55 * 60,
      status: 'archived',
      offsetAgoMs: 20 * day,
    },
    {
      case_number: 103,
      display_name: 'Rashed Kabir',
      is_anonymous: 0,
      message: 'রাতের ঢাকার চা আর এই বিলবোর্ড।',
      gift_by: null,
      link_url: null,
      photo_url: '/images/demo/avatar-1.svg',
      billboard_color: 'red',
      sticker: 'chili',
      duration_seconds: 7 * 60 + 27,
      status: 'archived',
      offsetAgoMs: 18 * day,
    },
    {
      case_number: 104,
      display_name: 'Sumaiya Islam',
      is_anonymous: 0,
      message: 'সবাইকে বললাম আমি ফেমাস, প্রমাণ এই যে!',
      gift_by: 'Rafi',
      link_url: null,
      photo_url: '/images/demo/avatar-4.svg',
      billboard_color: 'yellow',
      sticker: 'heart',
      duration_seconds: 2 * 3600 + 27 * 60,
      status: 'archived',
      offsetAgoMs: 16 * day,
    },
    {
      case_number: 105,
      display_name: 'Arifur Rahman',
      is_anonymous: 0,
      message: 'টানা ২৭ দিন বিলবোর্ডের রাজা ছিলাম ভাই!',
      gift_by: null,
      link_url: null,
      photo_url: '/images/demo/avatar-3.svg',
      billboard_color: 'blue',
      sticker: 'crown',
      duration_seconds: 27 * 86400 + 17 * 3600,
      status: 'archived',
      offsetAgoMs: 14 * day,
    },
    {
      case_number: 106,
      display_name: 'Tanvir Ahmed',
      is_anonymous: 0,
      message: 'আজ থেকে অফিসিয়ালি বাংলাদেশের সবচেয়ে ভালো মানুষ 🥰',
      gift_by: 'Solayman',
      link_url: 'https://bangladeshivalomanush.online',
      photo_url: '/images/demo/avatar-1.svg',
      billboard_color: 'blue',
      sticker: 'heart',
      duration_seconds: 0,
      status: 'active',
      offsetAgoMs: 25 * min + 44 * 1000,
    },
  ];

  const insertOwner = db.prepare(`
    INSERT INTO owners (
      case_number, display_name, is_anonymous, message, gift_by, link_url,
      email_private, photo_url, billboard_color, sticker, price_bdt,
      booking_type, lock_hours, locked_until,
      started_at, ended_at, duration_seconds, status, is_hidden, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'standard', 0, NULL, ?, ?, ?, ?, 0, ?)
  `);

  const insertPayment = db.prepare(`
    INSERT INTO payments (
      owner_id, tran_id, val_id, amount_bdt, status, payment_method, sender_number,
      booking_type, lock_hours, email_private, raw_response, created_at, updated_at
    ) VALUES (?, ?, ?, ?, 'validated', ?, NULL, 'standard', 0, ?, ?, ?, ?)
  `);

  for (const item of seedOwners) {
    const startedAt = new Date(now - item.offsetAgoMs).toISOString();
    const endedAt =
      item.status === 'active'
        ? null
        : new Date(now - item.offsetAgoMs + item.duration_seconds * 1000).toISOString();
    const email = `owner${item.case_number}@example.local`;

    const res = insertOwner.run(
      item.case_number,
      item.display_name,
      item.is_anonymous,
      item.message,
      item.gift_by,
      item.link_url,
      email,
      item.photo_url,
      item.billboard_color,
      item.sticker,
      DEFAULT_PRICE_BDT,
      startedAt,
      endedAt,
      item.duration_seconds,
      item.status,
      startedAt
    );

    const ownerId = Number(res.lastInsertRowid);
    insertPayment.run(
      ownerId,
      `TX-SEED-${item.case_number}`,
      `MANUAL-${item.case_number}`,
      DEFAULT_PRICE_BDT,
      item.case_number % 2 === 0 ? 'bKash' : 'Nagad',
      email,
      JSON.stringify({ seeded: true }),
      startedAt,
      startedAt
    );
  }
}

function toPublicOwner(row: Record<string, unknown>): PublicOwner {
  const isAnon = Boolean(row.is_anonymous);
  const startedAt = String(row.started_at);
  const status = String(row.status) as OwnerStatus;
  let durationSeconds = Number(row.duration_seconds ?? 0);
  if (status === 'active') {
    durationSeconds = Math.max(0, Math.floor((Date.now() - Date.parse(startedAt)) / 1000));
  }

  return {
    id: Number(row.id),
    case_number: Number(row.case_number),
    display_name: isAnon ? 'নাম গোপন' : String(row.display_name),
    is_anonymous: isAnon,
    message: String(row.message),
    gift_by: row.gift_by ? String(row.gift_by) : null,
    link_url: row.link_url ? String(row.link_url) : null,
    photo_url: row.photo_url ? String(row.photo_url) : null,
    billboard_color: (String(row.billboard_color) || 'blue') as BillboardColor,
    sticker: (String(row.sticker) || 'none') as StickerKey,
    price_bdt: Number(row.price_bdt ?? DEFAULT_PRICE_BDT),
    booking_type: (String(row.booking_type) === 'locked' ? 'locked' : 'standard') as BookingType,
    lock_hours: Number(row.lock_hours ?? 0),
    locked_until: row.locked_until ? String(row.locked_until) : null,
    started_at: startedAt,
    ended_at: row.ended_at ? String(row.ended_at) : null,
    queued_at: row.queued_at ? String(row.queued_at) : null,
    duration_seconds: durationSeconds,
    status,
    is_hidden: Boolean(row.is_hidden),
    created_at: String(row.created_at),
  };
}

function toAdminOwner(row: Record<string, unknown>): AdminOwner {
  return {
    ...toPublicOwner(row),
    email_private: String(row.email_private ?? ''),
    moderation_notes: row.moderation_notes ? String(row.moderation_notes) : null,
  };
}

export function getSiteSettings(): SiteSettings {
  const db = getDb();
  const rows = db.prepare('SELECT key, value FROM settings').all() as Array<{
    key: string;
    value: string;
  }>;
  const map = new Map(rows.map((r) => [r.key, r.value]));
  const parsePos = (k: string, fallback: number) => {
    const n = Number(map.get(k) ?? fallback);
    return Number.isFinite(n) && n > 0 ? Math.round(n) : fallback;
  };
  return {
    price_bdt: parsePos('price_bdt', DEFAULT_PRICE_BDT),
    lock_hourly_price_bdt: parsePos('lock_hourly_price_bdt', 100),
    payment_bkash_number: map.get('payment_bkash_number') || '01700-000000',
    payment_nagad_number: map.get('payment_nagad_number') || '01800-000000',
    payment_instructions:
      map.get('payment_instructions') ||
      'উপরের নম্বরে Send Money করে আপনার TrxID টি নিচে দিন। অ্যাডমিন যাচাই করলেই বিলবোর্ড লাইভ হবে।',
  };
}

export function updateSiteSettings(partial: Partial<SiteSettings>): SiteSettings {
  const db = getDb();
  const stmt = db.prepare(
    'INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value'
  );
  if (partial.price_bdt !== undefined) {
    stmt.run('price_bdt', String(Math.max(1, Math.min(100000, Math.round(partial.price_bdt)))));
  }
  if (partial.lock_hourly_price_bdt !== undefined) {
    stmt.run(
      'lock_hourly_price_bdt',
      String(Math.max(1, Math.min(100000, Math.round(partial.lock_hourly_price_bdt))))
    );
  }
  if (partial.payment_bkash_number !== undefined) {
    stmt.run('payment_bkash_number', partial.payment_bkash_number.trim());
  }
  if (partial.payment_nagad_number !== undefined) {
    stmt.run('payment_nagad_number', partial.payment_nagad_number.trim());
  }
  if (partial.payment_instructions !== undefined) {
    stmt.run('payment_instructions', partial.payment_instructions.trim());
  }
  return getSiteSettings();
}

export function getPriceBdt(): number {
  return getSiteSettings().price_bdt;
}

export function setPriceBdt(newPrice: number): number {
  return updateSiteSettings({ price_bdt: newPrice }).price_bdt;
}

export function isOwnerCurrentlyLocked(owner: { locked_until?: string | null } | null): boolean {
  if (!owner?.locked_until) return false;
  return Date.parse(owner.locked_until) > Date.now();
}

export function getActiveOwner(): PublicOwner | null {
  const db = getDb();
  const row = db
    .prepare(
      `SELECT * FROM owners
       WHERE status = 'active' AND is_hidden = 0
       ORDER BY id DESC LIMIT 1`
    )
    .get() as Record<string, unknown> | undefined;

  if (row) return toPublicOwner(row);

  const fallback = db
    .prepare(
      `SELECT * FROM owners
       WHERE status = 'archived' AND is_hidden = 0
       ORDER BY id DESC LIMIT 1`
    )
    .get() as Record<string, unknown> | undefined;
  return fallback ? toPublicOwner(fallback) : null;
}

export function getRecentOwners(limit = 4, excludeActive = true): PublicOwner[] {
  const db = getDb();
  const query = excludeActive
    ? `SELECT * FROM owners WHERE status = 'archived' AND is_hidden = 0 ORDER BY case_number DESC LIMIT ?`
    : `SELECT * FROM owners WHERE status IN ('active', 'archived') AND is_hidden = 0 ORDER BY case_number DESC LIMIT ?`;
  const rows = db.prepare(query).all(limit) as Array<Record<string, unknown>>;
  return rows.map(toPublicOwner);
}

export function getHallOfFameOwners(
  sort: 'recent' | 'longest' = 'recent',
  limit = 15,
  offset = 0
): { owners: PublicOwner[]; total: number } {
  const db = getDb();
  const totalRow = db
    .prepare(
      `SELECT COUNT(*) as cnt FROM owners WHERE status IN ('active', 'archived') AND is_hidden = 0`
    )
    .get() as { cnt: number };

  const orderBy =
    sort === 'longest'
      ? `CASE WHEN status = 'active' THEN CAST((strftime('%s','now') - strftime('%s', started_at)) AS INTEGER) ELSE duration_seconds END DESC`
      : `case_number DESC`;

  const rows = db
    .prepare(
      `SELECT * FROM owners
       WHERE status IN ('active', 'archived') AND is_hidden = 0
       ORDER BY ${orderBy}
       LIMIT ? OFFSET ?`
    )
    .all(limit, offset) as Array<Record<string, unknown>>;

  return {
    owners: rows.map(toPublicOwner),
    total: Number(totalRow.cnt),
  };
}

export function getPublicOwnerById(id: number): PublicOwner | null {
  const db = getDb();
  const row = db
    .prepare(
      `SELECT * FROM owners
       WHERE (id = ? OR case_number = ?) AND status IN ('active', 'archived') AND is_hidden = 0
       LIMIT 1`
    )
    .get(id, id) as Record<string, unknown> | undefined;
  return row ? toPublicOwner(row) : null;
}

export function getStats(): HallOfFameStats {
  const db = getDb();
  const settings = getSiteSettings();
  const rows = db
    .prepare(
      `SELECT status, started_at, duration_seconds FROM owners
       WHERE status IN ('active', 'archived') AND is_hidden = 0`
    )
    .all() as Array<{ status: string; started_at: string; duration_seconds: number }>;

  let longest = 0;
  let shortest = Number.POSITIVE_INFINITY;
  let todayCount = 0;
  const dhakaNow = new Date(Date.now() + 6 * 3600 * 1000).toISOString().slice(0, 10);

  for (const r of rows) {
    const dur =
      r.status === 'active'
        ? Math.max(1, Math.floor((Date.now() - Date.parse(r.started_at)) / 1000))
        : Math.max(1, Number(r.duration_seconds));
    if (dur > longest) longest = dur;
    if (dur < shortest) shortest = dur;

    const rowDateDhaka = new Date(Date.parse(r.started_at) + 6 * 3600 * 1000)
      .toISOString()
      .slice(0, 10);
    if (rowDateDhaka === dhakaNow && r.status !== 'active') {
      todayCount += 1;
    }
  }

  return {
    longest_seconds: longest,
    shortest_seconds: Number.isFinite(shortest) ? shortest : 0,
    total_count: rows.length,
    today_count: todayCount,
    price_bdt: settings.price_bdt,
    lock_hourly_price_bdt: settings.lock_hourly_price_bdt,
  };
}

export function getNextCaseNumber(): number {
  const db = getDb();
  const row = db.prepare('SELECT MAX(case_number) as mx FROM owners').get() as { mx: number | null };
  return (row.mx ?? 100) + 1;
}

export function trxIdExists(trxId: string): boolean {
  const db = getDb();
  const row = db
    .prepare('SELECT id FROM payments WHERE UPPER(tran_id) = UPPER(?) LIMIT 1')
    .get(trxId.trim());
  return Boolean(row);
}

export function createManualSubmission(input: {
  display_name: string;
  is_anonymous: boolean;
  message: string;
  gift_by: string | null;
  link_url: string | null;
  email_private: string;
  photo_url: string | null;
  billboard_color: BillboardColor;
  sticker: StickerKey;
  amount_bdt: number;
  booking_type: BookingType;
  lock_hours: number;
  payment_method: 'bKash' | 'Nagad';
  trx_id: string;
  sender_number: string | null;
  moderation_notes: string | null;
}): { ownerId: number; caseNumber: number; paymentId: number } {
  const db = getDb();
  const nowIso = new Date().toISOString();
  const caseNumber = getNextCaseNumber();
  const cleanTrx = input.trx_id.trim().toUpperCase();

  const ownerRes = db
    .prepare(
      `INSERT INTO owners (
        case_number, display_name, is_anonymous, message, gift_by, link_url,
        email_private, photo_url, billboard_color, sticker, price_bdt,
        booking_type, lock_hours, locked_until,
        started_at, ended_at, duration_seconds, status, is_hidden, moderation_notes, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, ?, NULL, 0, 'pending_review', 0, ?, ?)`
    )
    .run(
      caseNumber,
      input.display_name,
      input.is_anonymous ? 1 : 0,
      input.message,
      input.gift_by,
      input.link_url,
      input.email_private,
      input.photo_url,
      input.billboard_color,
      input.sticker,
      input.amount_bdt,
      input.booking_type,
      input.booking_type === 'locked' ? input.lock_hours : 0,
      nowIso,
      input.moderation_notes,
      nowIso
    );

  const ownerId = Number(ownerRes.lastInsertRowid);

  const payRes = db
    .prepare(
      `INSERT INTO payments (
        owner_id, tran_id, val_id, amount_bdt, status, payment_method, sender_number,
        booking_type, lock_hours, email_private, raw_response, created_at, updated_at
      ) VALUES (?, ?, NULL, ?, 'pending_verification', ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      ownerId,
      cleanTrx,
      input.amount_bdt,
      input.payment_method,
      input.sender_number || null,
      input.booking_type,
      input.booking_type === 'locked' ? input.lock_hours : 0,
      input.email_private,
      JSON.stringify({ mode: 'manual_trx', submittedAt: nowIso }),
      nowIso,
      nowIso
    );

  return { ownerId, caseNumber, paymentId: Number(payRes.lastInsertRowid) };
}

export function getQueueCount(): number {
  const db = getDb();
  const row = db
    .prepare(`SELECT COUNT(*) as cnt FROM owners WHERE status = 'queued' AND is_hidden = 0`)
    .get() as { cnt: number };
  return Number(row.cnt);
}

export function getNextQueueOrder(): number {
  const db = getDb();
  const row = db
    .prepare(`SELECT MAX(queue_order) as mx FROM owners WHERE status = 'queued'`)
    .get() as { mx: number | null };
  return (row.mx ?? 0) + 1;
}

/**
 * Approves a pending TrxID submission.
 * - If no active locked billboard exists (or forceReplace is true): publishes immediately.
 * - If someone currently holds an active hourly lock: verifies payment & adds submission to the FIFO queue!
 */
export function approveOrQueueOwner(
  ownerId: number,
  options?: { forceReplace?: boolean }
): {
  result: 'published' | 'queued' | 'not_found';
  activated?: AdminOwner | null;
  queuedOwner?: AdminOwner | null;
  queuePosition?: number;
  replaced?: AdminOwner | null;
  lockedUntil?: string;
} {
  const db = getDb();
  const target = db.prepare(`SELECT * FROM owners WHERE id = ?`).get(ownerId) as
    | Record<string, unknown>
    | undefined;
  if (!target) return { result: 'not_found' };

  const nowMs = Date.now();
  const nowIso = new Date(nowMs).toISOString();

  // Check if active billboard currently has an active hourly lock
  const currentActive = db
    .prepare(`SELECT * FROM owners WHERE status = 'active' AND id != ? ORDER BY id DESC LIMIT 1`)
    .get(ownerId) as Record<string, unknown> | undefined;

  const activeIsLocked = Boolean(
    currentActive &&
      currentActive.locked_until &&
      Date.parse(String(currentActive.locked_until)) > nowMs
  );

  // Mark payment validated by admin regardless of publish-now vs queue
  db.prepare(
    `UPDATE payments
     SET status = 'validated', val_id = COALESCE(val_id, 'ADMIN-VERIFIED'), updated_at = ?
     WHERE owner_id = ? AND status IN ('pending_verification', 'initiated')`
  ).run(nowIso, ownerId);

  if (activeIsLocked && !options?.forceReplace) {
    const order = getNextQueueOrder();
    db.prepare(
      `UPDATE owners
       SET status = 'queued', queued_at = ?, queue_order = ?, is_hidden = 0
       WHERE id = ?`
    ).run(nowIso, order, ownerId);
    const updatedRow = db.prepare(`SELECT * FROM owners WHERE id = ?`).get(ownerId) as Record<
      string,
      unknown
    >;
    const position = getQueueCount();
    return {
      result: 'queued',
      queuedOwner: toAdminOwner(updatedRow),
      queuePosition: position,
      lockedUntil: String(currentActive!.locked_until),
    };
  }

  const { activated, replaced } = activateOwner(ownerId, { forceReplace: true });
  return {
    result: 'published',
    activated,
    replaced,
  };
}

/**
 * Publishes an owner immediately (used internally when unlocked or force-replacing).
 */
export function activateOwner(
  ownerId: number,
  options?: { forceReplace?: boolean }
): {
  activated: AdminOwner | null;
  replaced: AdminOwner | null;
  blockedByLock?: string;
} {
  const db = getDb();
  const nowMs = Date.now();
  const nowIso = new Date(nowMs).toISOString();

  const currentActive = db
    .prepare(`SELECT * FROM owners WHERE status = 'active' AND id != ? ORDER BY id DESC LIMIT 1`)
    .get(ownerId) as Record<string, unknown> | undefined;

  if (
    currentActive &&
    currentActive.locked_until &&
    Date.parse(String(currentActive.locked_until)) > nowMs &&
    !options?.forceReplace
  ) {
    return {
      activated: null,
      replaced: null,
      blockedByLock: String(currentActive.locked_until),
    };
  }

  let replaced: AdminOwner | null = null;
  if (currentActive) {
    const startedMs = Date.parse(String(currentActive.started_at));
    const duration = Math.max(1, Math.floor((nowMs - startedMs) / 1000));
    db.prepare(
      `UPDATE owners SET status = 'archived', ended_at = ?, duration_seconds = ?, locked_until = NULL WHERE id = ?`
    ).run(nowIso, duration, Number(currentActive.id));
    replaced = toAdminOwner({
      ...currentActive,
      status: 'archived',
      ended_at: nowIso,
      duration_seconds: duration,
      locked_until: null,
    });
  }

  const targetRow = db.prepare(`SELECT * FROM owners WHERE id = ?`).get(ownerId) as
    | Record<string, unknown>
    | undefined;
  if (!targetRow) return { activated: null, replaced: null };

  const lockHours =
    String(targetRow.booking_type) === 'locked' ? Math.max(1, Number(targetRow.lock_hours ?? 1)) : 0;
  const lockedUntil = lockHours > 0 ? new Date(nowMs + lockHours * 3600 * 1000).toISOString() : null;

  db.prepare(
    `UPDATE owners
     SET status = 'active', started_at = ?, ended_at = NULL, locked_until = ?, queued_at = NULL, queue_order = 0, is_hidden = 0
     WHERE id = ?`
  ).run(nowIso, lockedUntil, ownerId);

  // Ensure payment is marked validated
  db.prepare(
    `UPDATE payments
     SET status = 'validated', val_id = COALESCE(val_id, 'ADMIN-VERIFIED'), updated_at = ?
     WHERE owner_id = ? AND status IN ('pending_verification', 'initiated')`
  ).run(nowIso, ownerId);

  const updatedRow = db.prepare(`SELECT * FROM owners WHERE id = ?`).get(ownerId) as
    | Record<string, unknown>
    | undefined;
  return {
    activated: updatedRow ? toAdminOwner(updatedRow) : null,
    replaced,
  };
}

/**
 * 10-minute cron check:
 * 1. If the active locked billboard's hours expired -> clears lock; if queue has next billboard, promotes it!
 * 2. If the billboard is completely empty -> promotes next queued billboard (or falls back to latest visible archived).
 * 3. If active billboard is NOT locked and queue has waiting entries -> promotes next queued billboard!
 * Always logs the run into `cron_logs`.
 */
export function processBillboardCron(triggerSource = 'interval_10m'): {
  action: 'noop' | 'unlocked_expired' | 'promoted_from_queue' | 'restored_fallback';
  details: string;
  promoted: AdminOwner | null;
  replaced: AdminOwner | null;
} {
  const db = getDb();
  const nowMs = Date.now();
  const nowIso = new Date(nowMs).toISOString();

  const logRun = (actionTaken: string, details: string) => {
    db.prepare(
      `INSERT INTO cron_logs (ran_at, trigger_source, action_taken, details) VALUES (?, ?, ?, ?)`
    ).run(nowIso, triggerSource, actionTaken, details);
    // Keep last 50 logs to avoid unbounded growth
    db.prepare(
      `DELETE FROM cron_logs WHERE id NOT IN (SELECT id FROM cron_logs ORDER BY id DESC LIMIT 50)`
    ).run();
  };

  const active = db
    .prepare(`SELECT * FROM owners WHERE status = 'active' AND is_hidden = 0 ORDER BY id DESC LIMIT 1`)
    .get() as Record<string, unknown> | undefined;

  const nextQueued = db
    .prepare(
      `SELECT * FROM owners WHERE status = 'queued' AND is_hidden = 0 ORDER BY queue_order ASC, queued_at ASC, id ASC LIMIT 1`
    )
    .get() as Record<string, unknown> | undefined;

  // Case 1: Billboard is empty
  if (!active) {
    if (nextQueued) {
      const { activated } = activateOwner(Number(nextQueued.id), { forceReplace: true });
      const msg = `Billboard was empty; promoted queued #${nextQueued.case_number} (${nextQueued.display_name}).`;
      logRun('promoted_from_queue', msg);
      return { action: 'promoted_from_queue', details: msg, promoted: activated, replaced: null };
    }
    const fallback = db
      .prepare(
        `SELECT * FROM owners WHERE status = 'archived' AND is_hidden = 0 ORDER BY case_number DESC LIMIT 1`
      )
      .get() as Record<string, unknown> | undefined;
    if (fallback) {
      const { activated } = activateOwner(Number(fallback.id), { forceReplace: true });
      const msg = `Billboard & queue empty; restored archived #${fallback.case_number}.`;
      logRun('restored_fallback', msg);
      return { action: 'restored_fallback', details: msg, promoted: activated, replaced: null };
    }
    const msg = 'Billboard empty and no eligible queued or archived entries.';
    logRun('noop', msg);
    return { action: 'noop', details: msg, promoted: null, replaced: null };
  }

  // Case 2: Active billboard has a lock — check if expired
  if (active.locked_until) {
    const lockEndMs = Date.parse(String(active.locked_until));
    if (lockEndMs > nowMs) {
      const minsLeft = Math.ceil((lockEndMs - nowMs) / 60000);
      const qCount = getQueueCount();
      const msg = `Active #${active.case_number} still locked (${minsLeft}m left). Queue: ${qCount}.`;
      logRun('noop', msg);
      return { action: 'noop', details: msg, promoted: null, replaced: null };
    }

    // Lock expired!
    if (nextQueued) {
      const { activated, replaced } = activateOwner(Number(nextQueued.id), { forceReplace: true });
      const msg = `Lock expired on #${active.case_number}; promoted queued #${nextQueued.case_number} (${nextQueued.display_name}).`;
      logRun('promoted_from_queue', msg);
      return { action: 'promoted_from_queue', details: msg, promoted: activated, replaced };
    }

    db.prepare(`UPDATE owners SET locked_until = NULL WHERE id = ?`).run(Number(active.id));
    const msg = `Lock expired on #${active.case_number}; unlocked (queue empty, stays live until next person).`;
    logRun('unlocked_expired', msg);
    return { action: 'unlocked_expired', details: msg, promoted: null, replaced: null };
  }

  // Case 3: Active billboard is unlocked & someone is waiting in the FIFO queue
  if (nextQueued) {
    const { activated, replaced } = activateOwner(Number(nextQueued.id), { forceReplace: true });
    const msg = `Active #${active.case_number} unlocked; promoted queued #${nextQueued.case_number} (${nextQueued.display_name}).`;
    logRun('promoted_from_queue', msg);
    return { action: 'promoted_from_queue', details: msg, promoted: activated, replaced };
  }

  const msg = `Checked active #${active.case_number} (unlocked). Queue empty.`;
  logRun('noop', msg);
  return { action: 'noop', details: msg, promoted: null, replaced: null };
}

export function adminListQueuedOwners(): AdminOwner[] {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT * FROM owners WHERE status = 'queued' ORDER BY queue_order ASC, queued_at ASC, id ASC`
    )
    .all() as Array<Record<string, unknown>>;
  return rows.map(toAdminOwner);
}

export function adminMoveQueueItem(ownerId: number, direction: 'up' | 'down') {
  const db = getDb();
  const items = db
    .prepare(
      `SELECT id FROM owners WHERE status = 'queued' ORDER BY queue_order ASC, queued_at ASC, id ASC`
    )
    .all() as Array<{ id: number }>;

  const idx = items.findIndex((x) => Number(x.id) === ownerId);
  if (idx === -1) return;
  const swapIdx = direction === 'up' ? idx - 1 : idx + 1;
  if (swapIdx < 0 || swapIdx >= items.length) return;

  const temp = items[idx];
  items[idx] = items[swapIdx];
  items[swapIdx] = temp;

  const update = db.prepare(`UPDATE owners SET queue_order = ? WHERE id = ?`);
  items.forEach((item, i) => update.run(i + 1, Number(item.id)));
}

export function adminRemoveFromQueue(ownerId: number) {
  const db = getDb();
  db.prepare(
    `UPDATE owners SET status = 'archived', ended_at = ?, queued_at = NULL, queue_order = 0 WHERE id = ? AND status = 'queued'`
  ).run(new Date().toISOString(), ownerId);
}

export function adminListCronLogs(): CronLogRecord[] {
  const db = getDb();
  const rows = db
    .prepare(`SELECT * FROM cron_logs ORDER BY id DESC LIMIT 15`)
    .all() as Array<Record<string, unknown>>;
  return rows.map((r) => ({
    id: Number(r.id),
    ran_at: String(r.ran_at),
    trigger_source: String(r.trigger_source),
    action_taken: String(r.action_taken),
    details: r.details ? String(r.details) : null,
  }));
}

// --- Hardened Admin Security: Global 5-Strike 2h Panel Lockout, Sessions & Audit ---

export const ADMIN_MAX_FAILED_ATTEMPTS = 5;
export const ADMIN_LOCKOUT_MS = 2 * 60 * 60 * 1000; // 2 hours
export const GLOBAL_LOCK_KEY = '__GLOBAL_ADMIN__';
const LOGIN_RATE_WINDOW_MS = 10 * 60 * 1000; // 10 minutes
const LOGIN_RATE_MAX_REQUESTS = 15;

export function getLoginAttemptState(): {
  blocked: boolean;
  blockedUntil: number;
  retryAfterSeconds: number;
  failedCount: number;
  rateLimited: boolean;
} {
  const db = getDb();
  const now = Date.now();
  const row = db
    .prepare(`SELECT * FROM admin_login_attempts WHERE ip = ?`)
    .get(GLOBAL_LOCK_KEY) as
    | {
        failed_count: number;
        first_failed_at: number;
        blocked_until: number;
        last_request_at: number;
        window_count: number;
        window_started_at: number;
      }
    | undefined;

  if (!row) {
    return { blocked: false, blockedUntil: 0, retryAfterSeconds: 0, failedCount: 0, rateLimited: false };
  }

  if (row.blocked_until > now) {
    return {
      blocked: true,
      blockedUntil: row.blocked_until,
      retryAfterSeconds: Math.max(1, Math.ceil((row.blocked_until - now) / 1000)),
      failedCount: row.failed_count,
      rateLimited: true,
    };
  }

  // If previous global lock has expired, reset failed count cleanly
  const failedCount =
    row.blocked_until > 0 && row.blocked_until <= now ? 0 : row.failed_count;

  const withinWindow = now - row.window_started_at < LOGIN_RATE_WINDOW_MS;
  const rateLimited = withinWindow && row.window_count >= LOGIN_RATE_MAX_REQUESTS;
  const retryAfterSeconds = rateLimited
    ? Math.max(1, Math.ceil((row.window_started_at + LOGIN_RATE_WINDOW_MS - now) / 1000))
    : 0;

  return { blocked: false, blockedUntil: 0, retryAfterSeconds, failedCount, rateLimited };
}

export function recordLoginFailure(): {
  failedCount: number;
  remainingAttempts: number;
  blocked: boolean;
  blockedUntil: number;
  retryAfterSeconds: number;
} {
  const db = getDb();
  const now = Date.now();
  const existing = db
    .prepare(`SELECT * FROM admin_login_attempts WHERE ip = ?`)
    .get(GLOBAL_LOCK_KEY) as
    | {
        failed_count: number;
        first_failed_at: number;
        blocked_until: number;
        window_count: number;
        window_started_at: number;
      }
    | undefined;

  let failedCount = 1;
  let firstFailedAt = now;
  let windowCount = 1;
  let windowStartedAt = now;

  if (existing) {
    const expiredBlock = existing.blocked_until > 0 && existing.blocked_until <= now;
    const staleFailures = now - existing.first_failed_at > ADMIN_LOCKOUT_MS;
    if (!expiredBlock && !staleFailures) {
      failedCount = existing.failed_count + 1;
      firstFailedAt = existing.first_failed_at || now;
    }
    if (now - existing.window_started_at < LOGIN_RATE_WINDOW_MS) {
      windowCount = existing.window_count + 1;
      windowStartedAt = existing.window_started_at;
    }
  }

  const blocked = failedCount >= ADMIN_MAX_FAILED_ATTEMPTS;
  const blockedUntil = blocked ? now + ADMIN_LOCKOUT_MS : 0;

  db.prepare(
    `INSERT INTO admin_login_attempts (
       ip, failed_count, first_failed_at, blocked_until, last_request_at, window_count, window_started_at
     ) VALUES (?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(ip) DO UPDATE SET
       failed_count = excluded.failed_count,
       first_failed_at = excluded.first_failed_at,
       blocked_until = excluded.blocked_until,
       last_request_at = excluded.last_request_at,
       window_count = excluded.window_count,
       window_started_at = excluded.window_started_at`
  ).run(GLOBAL_LOCK_KEY, failedCount, firstFailedAt, blockedUntil, now, windowCount, windowStartedAt);

  return {
    failedCount,
    remainingAttempts: Math.max(0, ADMIN_MAX_FAILED_ATTEMPTS - failedCount),
    blocked,
    blockedUntil,
    retryAfterSeconds: blocked ? Math.ceil(ADMIN_LOCKOUT_MS / 1000) : 0,
  };
}

export function clearLoginFailures() {
  const db = getDb();
  db.prepare(`DELETE FROM admin_login_attempts WHERE ip = ?`).run(GLOBAL_LOCK_KEY);
}

export function storeAdminSession(params: {
  tokenHash: string;
  ip: string;
  userAgent: string;
  expiresAt: number;
}) {
  const db = getDb();
  const now = Date.now();
  // Prune expired/old revoked sessions
  db.prepare(`DELETE FROM admin_sessions WHERE expires_at < ? OR revoked = 1`).run(now);
  db.prepare(
    `INSERT INTO admin_sessions (token_hash, ip, user_agent, created_at, expires_at, revoked)
     VALUES (?, ?, ?, ?, ?, 0)`
  ).run(params.tokenHash, params.ip, params.userAgent.slice(0, 200), now, params.expiresAt);
}

export function isAdminSessionValidInDb(tokenHash: string): boolean {
  const db = getDb();
  const row = db
    .prepare(
      `SELECT expires_at, revoked FROM admin_sessions WHERE token_hash = ? LIMIT 1`
    )
    .get(tokenHash) as { expires_at: number; revoked: number } | undefined;
  if (!row || row.revoked === 1) return false;
  return row.expires_at > Date.now();
}

export function revokeAdminSession(tokenHash: string) {
  const db = getDb();
  db.prepare(`UPDATE admin_sessions SET revoked = 1 WHERE token_hash = ?`).run(tokenHash);
}

export function recordAdminAuditLog(ip: string, action: string, details?: string | null) {
  const db = getDb();
  db.prepare(
    `INSERT INTO admin_audit_logs (created_at, ip, action, details) VALUES (?, ?, ?, ?)`
  ).run(new Date().toISOString(), ip, action, details ?? null);
  db.prepare(
    `DELETE FROM admin_audit_logs WHERE id NOT IN (SELECT id FROM admin_audit_logs ORDER BY id DESC LIMIT 100)`
  ).run();
}

export function adminListAuditLogs(limit = 20): AuditLogRecord[] {
  const db = getDb();
  const rows = db
    .prepare(`SELECT * FROM admin_audit_logs ORDER BY id DESC LIMIT ?`)
    .all(limit) as Array<Record<string, unknown>>;
  return rows.map((r) => ({
    id: Number(r.id),
    created_at: String(r.created_at),
    ip: String(r.ip),
    action: String(r.action),
    details: r.details ? String(r.details) : null,
  }));
}

export function adminClearBlockedIp(ip: string) {
  const db = getDb();
  db.prepare(`DELETE FROM admin_login_attempts WHERE ip = ?`).run(ip);
}

export function adminListBlockedIps(): Array<{
  ip: string;
  failed_count: number;
  blocked_until: number;
}> {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT ip, failed_count, blocked_until FROM admin_login_attempts WHERE blocked_until > ? ORDER BY blocked_until DESC`
    )
    .all(Date.now()) as Array<{ ip: string; failed_count: number; blocked_until: number }>;
  return rows;
}

export function adminCreateBillboard(input: {
  display_name: string;
  is_anonymous: boolean;
  message: string;
  gift_by: string | null;
  link_url: string | null;
  email_private: string;
  photo_url: string | null;
  billboard_color: BillboardColor;
  sticker: StickerKey;
  price_bdt: number;
  booking_type: BookingType;
  lock_hours: number;
  publish_now: boolean;
}): { owner: AdminOwner | null; blockedByLock?: string } {
  const db = getDb();
  const nowIso = new Date().toISOString();
  const caseNumber = getNextCaseNumber();

  const res = db
    .prepare(
      `INSERT INTO owners (
        case_number, display_name, is_anonymous, message, gift_by, link_url,
        email_private, photo_url, billboard_color, sticker, price_bdt,
        booking_type, lock_hours, locked_until,
        started_at, ended_at, duration_seconds, status, is_hidden, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, ?, NULL, 0, 'archived', 0, ?)`
    )
    .run(
      caseNumber,
      input.display_name,
      input.is_anonymous ? 1 : 0,
      input.message,
      input.gift_by,
      input.link_url,
      input.email_private || 'admin@bangladeshivalomanush.online',
      input.photo_url,
      input.billboard_color,
      input.sticker,
      input.price_bdt,
      input.booking_type,
      input.booking_type === 'locked' ? input.lock_hours : 0,
      nowIso,
      nowIso
    );

  const ownerId = Number(res.lastInsertRowid);
  if (input.publish_now) {
    const act = activateOwner(ownerId, { forceReplace: true });
    return { owner: act.activated };
  }
  const row = db.prepare('SELECT * FROM owners WHERE id = ?').get(ownerId) as Record<string, unknown>;
  return { owner: toAdminOwner(row) };
}

export function adminUpdateBillboard(input: {
  ownerId: number;
  display_name?: string;
  is_anonymous?: boolean;
  message?: string;
  gift_by?: string | null;
  link_url?: string | null;
  photo_url?: string | null;
  billboard_color?: BillboardColor;
  sticker?: StickerKey;
  price_bdt?: number;
  booking_type?: BookingType;
  lock_hours?: number;
  locked_until?: string | null;
}) {
  const db = getDb();
  const existing = db.prepare('SELECT * FROM owners WHERE id = ?').get(input.ownerId) as
    | Record<string, unknown>
    | undefined;
  if (!existing) return null;

  db.prepare(
    `UPDATE owners
     SET display_name = ?, is_anonymous = ?, message = ?, gift_by = ?, link_url = ?,
         photo_url = ?, billboard_color = ?, sticker = ?, price_bdt = ?,
         booking_type = ?, lock_hours = ?, locked_until = ?
     WHERE id = ?`
  ).run(
    input.display_name ?? String(existing.display_name),
    input.is_anonymous !== undefined ? (input.is_anonymous ? 1 : 0) : Number(existing.is_anonymous),
    input.message ?? String(existing.message),
    input.gift_by !== undefined ? input.gift_by : (existing.gift_by ? String(existing.gift_by) : null),
    input.link_url !== undefined ? input.link_url : (existing.link_url ? String(existing.link_url) : null),
    input.photo_url !== undefined ? input.photo_url : (existing.photo_url ? String(existing.photo_url) : null),
    input.billboard_color ?? String(existing.billboard_color),
    input.sticker ?? String(existing.sticker),
    input.price_bdt ?? Number(existing.price_bdt),
    input.booking_type ?? String(existing.booking_type),
    input.lock_hours ?? Number(existing.lock_hours),
    input.locked_until !== undefined
      ? input.locked_until
      : existing.locked_until
        ? String(existing.locked_until)
        : null,
    input.ownerId
  );

  const row = db.prepare('SELECT * FROM owners WHERE id = ?').get(input.ownerId) as Record<
    string,
    unknown
  >;
  return toAdminOwner(row);
}

export function adminUnlockOwner(ownerId: number) {
  const db = getDb();
  db.prepare(`UPDATE owners SET locked_until = NULL WHERE id = ?`).run(ownerId);
}

export function adminDeleteOwner(ownerId: number) {
  const db = getDb();
  const owner = db.prepare(`SELECT status FROM owners WHERE id = ?`).get(ownerId) as
    | { status: string }
    | undefined;
  db.prepare(`DELETE FROM owners WHERE id = ?`).run(ownerId);
  if (owner?.status === 'active') {
    const prev = db
      .prepare(
        `SELECT id FROM owners WHERE status = 'archived' AND is_hidden = 0 ORDER BY case_number DESC LIMIT 1`
      )
      .get() as { id: number } | undefined;
    if (prev) {
      db.prepare(`UPDATE owners SET status = 'active' WHERE id = ?`).run(prev.id);
    }
  }
}

export function createReport(input: {
  owner_id: number;
  kind: ReportKind;
  reason: string;
  contact_email?: string | null;
}): ReportRecord {
  const db = getDb();
  const nowIso = new Date().toISOString();
  const res = db
    .prepare(
      `INSERT INTO reports (owner_id, kind, reason, contact_email, status, created_at)
       VALUES (?, ?, ?, ?, 'open', ?)`
    )
    .run(input.owner_id, input.kind, input.reason, input.contact_email ?? null, nowIso);
  return {
    id: Number(res.lastInsertRowid),
    owner_id: input.owner_id,
    kind: input.kind,
    reason: input.reason,
    contact_email: input.contact_email ?? null,
    status: 'open',
    created_at: nowIso,
  };
}

export function recordEmailOutbox(input: {
  to_email: string;
  subject: string;
  body: string;
  sent_via: string;
}) {
  const db = getDb();
  db.prepare(
    `INSERT INTO email_outbox (to_email, subject, body, sent_via, created_at)
     VALUES (?, ?, ?, ?, ?)`
  ).run(input.to_email, input.subject, input.body, input.sent_via, new Date().toISOString());
}

// --- Admin Queries ---

export function adminListOwners(): AdminOwner[] {
  const db = getDb();
  const rows = db
    .prepare(`SELECT * FROM owners ORDER BY id DESC LIMIT 200`)
    .all() as Array<Record<string, unknown>>;
  return rows.map(toAdminOwner);
}

export interface PendingQueueItem extends AdminOwner {
  payment_status: string | null;
  tran_id: string | null;
  payment_method: string | null;
  sender_number: string | null;
}

export function adminListPendingQueue(): PendingQueueItem[] {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT o.*, p.status as payment_status, p.tran_id as tran_id,
              p.payment_method as payment_method, p.sender_number as sender_number
       FROM owners o
       LEFT JOIN payments p ON p.owner_id = o.id
       WHERE o.status = 'pending_review'
       ORDER BY o.id DESC`
    )
    .all() as Array<Record<string, unknown>>;

  return rows.map((row) => ({
    ...toAdminOwner(row),
    payment_status: row.payment_status ? String(row.payment_status) : null,
    tran_id: row.tran_id ? String(row.tran_id) : null,
    payment_method: row.payment_method ? String(row.payment_method) : null,
    sender_number: row.sender_number ? String(row.sender_number) : null,
  }));
}

export function adminRejectOwner(ownerId: number) {
  const db = getDb();
  db.prepare(`UPDATE owners SET status = 'rejected', is_hidden = 1 WHERE id = ?`).run(ownerId);
  db.prepare(
    `UPDATE payments SET status = 'rejected', updated_at = ? WHERE owner_id = ? AND status IN ('pending_verification', 'validated')`
  ).run(new Date().toISOString(), ownerId);
}

export function adminRemoveOwner(ownerId: number) {
  const db = getDb();
  const owner = db.prepare(`SELECT * FROM owners WHERE id = ?`).get(ownerId) as
    | Record<string, unknown>
    | undefined;
  if (!owner) return;

  db.prepare(
    `UPDATE owners SET status = 'removed', is_hidden = 1, ended_at = ?, locked_until = NULL WHERE id = ?`
  ).run(new Date().toISOString(), ownerId);

  if (owner.status === 'active') {
    const prev = db
      .prepare(
        `SELECT id FROM owners WHERE status = 'archived' AND is_hidden = 0 ORDER BY case_number DESC LIMIT 1`
      )
      .get() as { id: number } | undefined;
    if (prev) {
      db.prepare(`UPDATE owners SET status = 'active' WHERE id = ?`).run(prev.id);
    }
  }
}

export function adminToggleHideOwner(ownerId: number, hidden: boolean) {
  const db = getDb();
  db.prepare(`UPDATE owners SET is_hidden = ? WHERE id = ?`).run(hidden ? 1 : 0, ownerId);
}

export function adminListReports(): ReportRecord[] {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT r.*, o.display_name as owner_name, o.case_number as owner_case_number
       FROM reports r
       LEFT JOIN owners o ON o.id = r.owner_id
       ORDER BY r.id DESC LIMIT 200`
    )
    .all() as Array<Record<string, unknown>>;

  return rows.map((row) => ({
    id: Number(row.id),
    owner_id: Number(row.owner_id),
    kind: String(row.kind) as ReportKind,
    reason: String(row.reason),
    contact_email: row.contact_email ? String(row.contact_email) : null,
    status: String(row.status) as ReportStatus,
    created_at: String(row.created_at),
    owner_name: row.owner_name ? String(row.owner_name) : undefined,
    owner_case_number: row.owner_case_number ? Number(row.owner_case_number) : undefined,
  }));
}

export function adminUpdateReportStatus(reportId: number, status: ReportStatus) {
  const db = getDb();
  db.prepare(`UPDATE reports SET status = ? WHERE id = ?`).run(status, reportId);
}

export function adminListPayments(): PaymentRecord[] {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT p.*, o.display_name as display_name, o.case_number as case_number
       FROM payments p
       LEFT JOIN owners o ON o.id = p.owner_id
       ORDER BY p.id DESC LIMIT 200`
    )
    .all() as Array<Record<string, unknown>>;

  return rows.map((row) => ({
    id: Number(row.id),
    owner_id: row.owner_id ? Number(row.owner_id) : null,
    tran_id: String(row.tran_id),
    val_id: row.val_id ? String(row.val_id) : null,
    amount_bdt: Number(row.amount_bdt),
    status: String(row.status) as PaymentStatus,
    payment_method: row.payment_method ? String(row.payment_method) : null,
    sender_number: row.sender_number ? String(row.sender_number) : null,
    booking_type: (String(row.booking_type) === 'locked' ? 'locked' : 'standard') as BookingType,
    lock_hours: Number(row.lock_hours ?? 0),
    email_private: String(row.email_private),
    created_at: String(row.created_at),
    updated_at: String(row.updated_at),
    display_name: row.display_name ? String(row.display_name) : undefined,
    case_number: row.case_number ? Number(row.case_number) : undefined,
  }));
}
