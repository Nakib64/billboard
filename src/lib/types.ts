export type Locale = 'bn' | 'en';

export type BillboardColor = 'yellow' | 'red' | 'blue' | 'white' | 'black';

export type StickerKey = 'none' | 'crown' | 'chili' | 'rickshaw' | 'smile' | 'heart' | 'rose';

export type OwnerStatus = 'active' | 'queued' | 'archived' | 'pending_review' | 'rejected' | 'removed';

export type BookingType = 'standard' | 'locked';

export type PaymentStatus = 'pending_verification' | 'initiated' | 'validated' | 'rejected' | 'failed' | 'cancelled' | 'refunded';

export type ReportKind = 'remove_me' | 'report';

export type ReportStatus = 'open' | 'resolved' | 'dismissed';

export interface SiteSettings {
  price_bdt: number;
  lock_hourly_price_bdt: number;
  payment_bkash_number: string;
  payment_nagad_number: string;
  payment_instructions: string;
}

/** Public owner record — NEVER includes email_private or sender_number */
export interface PublicOwner {
  id: number;
  case_number: number;
  display_name: string;
  is_anonymous: boolean;
  message: string;
  gift_by: string | null;
  link_url: string | null;
  photo_url: string | null;
  billboard_color: BillboardColor;
  sticker: StickerKey;
  price_bdt: number;
  booking_type: BookingType;
  lock_hours: number;
  locked_until: string | null;
  started_at: string;
  ended_at: string | null;
  queued_at?: string | null;
  duration_seconds: number;
  status: OwnerStatus;
  is_hidden: boolean;
  created_at: string;
}

export interface CronLogRecord {
  id: number;
  ran_at: string;
  trigger_source: string;
  action_taken: string;
  details: string | null;
}

export interface AuditLogRecord {
  id: number;
  created_at: string;
  ip: string;
  action: string;
  details: string | null;
}

/** Admin owner record — includes private email for moderation/support */
export interface AdminOwner extends PublicOwner {
  email_private: string;
  moderation_notes?: string | null;
}

export interface HallOfFameStats {
  longest_seconds: number;
  shortest_seconds: number;
  total_count: number;
  today_count: number;
  price_bdt: number;
  lock_hourly_price_bdt: number;
}

export interface PaymentRecord {
  id: number;
  owner_id: number | null;
  tran_id: string;
  val_id: string | null;
  amount_bdt: number;
  status: PaymentStatus;
  payment_method: string | null;
  sender_number: string | null;
  booking_type: BookingType;
  lock_hours: number;
  email_private: string;
  created_at: string;
  updated_at: string;
  display_name?: string;
  case_number?: number;
}

export interface ReportRecord {
  id: number;
  owner_id: number;
  kind: ReportKind;
  reason: string;
  contact_email: string | null;
  status: ReportStatus;
  created_at: string;
  owner_name?: string;
  owner_case_number?: number;
}
