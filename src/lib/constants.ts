import type { BillboardColor, Locale, StickerKey } from './types';

export const DEFAULT_PRICE_BDT = 20;
export const MAX_MESSAGE_LENGTH = 140;

export const BILLBOARD_COLORS: Record<
  BillboardColor,
  { hex: string; frameHex: string; labelBn: string; labelEn: string }
> = {
  yellow: {
    hex: '#f4c41c',
    frameHex: '#c99c0e',
    labelBn: 'হলুদ',
    labelEn: 'Mustard Yellow',
  },
  red: {
    hex: '#c92a2a',
    frameHex: '#8d1b1b',
    labelBn: 'লাল',
    labelEn: 'Signal Red',
  },
  blue: {
    hex: '#1c5ea8',
    frameHex: '#134176',
    labelBn: 'নীল',
    labelEn: 'Cobalt Blue',
  },
  white: {
    hex: '#efeae0',
    frameHex: '#bcb4a4',
    labelBn: 'সাদা',
    labelEn: 'Off-White',
  },
  black: {
    hex: '#1a1d22',
    frameHex: '#0f1216',
    labelBn: 'কালো',
    labelEn: 'Near Black',
  },
};

export const BILLBOARD_COLOR_ORDER: BillboardColor[] = [
  'yellow',
  'red',
  'blue',
  'white',
  'black',
];

export const STICKERS: Array<{
  key: StickerKey;
  emoji: string;
  labelBn: string;
  labelEn: string;
}> = [
  { key: 'none', emoji: '', labelBn: 'নেই', labelEn: 'None' },
  { key: 'crown', emoji: '👑', labelBn: 'মুকুট', labelEn: 'Crown' },
  { key: 'chili', emoji: '🌶️', labelBn: 'মরিচ', labelEn: 'Chili' },
  { key: 'rickshaw', emoji: '☸️', labelBn: 'চাকা', labelEn: 'Wheel' },
  { key: 'smile', emoji: '☺', labelBn: 'হাসি', labelEn: 'Smile' },
  { key: 'heart', emoji: '❤️', labelBn: 'লাভ', labelEn: 'Heart' },
  { key: 'rose', emoji: '🌹', labelBn: 'গোলাপ', labelEn: 'Rose' },
];

export const BANGLA_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];

export function toBanglaDigits(value: string | number): string {
  return String(value).replace(/\d/g, (d) => BANGLA_DIGITS[Number(d)] ?? d);
}

export function formatNumber(value: number | string, locale: Locale): string {
  return locale === 'bn' ? toBanglaDigits(value) : String(value);
}

export function formatPrice(amount: number, locale: Locale): string {
  return `৳${formatNumber(amount, locale)}`;
}

export function formatClockTimer(totalSeconds: number, locale: Locale): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = safe % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  const raw = `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
  return locale === 'bn' ? toBanglaDigits(raw) : raw;
}

export function formatDurationText(totalSeconds: number, locale: Locale): string {
  const safe = Math.max(1, Math.floor(totalSeconds));
  const days = Math.floor(safe / 86400);
  const hours = Math.floor((safe % 86400) / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = safe % 60;

  if (locale === 'bn') {
    if (days > 0) {
      return `${toBanglaDigits(days)} দিন ${toBanglaDigits(hours)} ঘন্টা`;
    }
    if (hours > 0) {
      return `${toBanglaDigits(hours)} ঘন্টা ${toBanglaDigits(minutes)} মিনিট`;
    }
    if (minutes > 0) {
      return `${toBanglaDigits(minutes)} মিনিট ${toBanglaDigits(seconds)} সেকেন্ড`;
    }
    return `${toBanglaDigits(seconds)} সেকেন্ড`;
  }

  if (days > 0) {
    return `${days}d ${hours}h`;
  }
  if (hours > 0) {
    return `${hours}h ${minutes}m`;
  }
  if (minutes > 0) {
    return `${minutes}m ${seconds}s`;
  }
  return `${seconds}s`;
}

export function sanitizeExternalUrl(raw?: string | null): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const withProtocol = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    const parsed = new URL(withProtocol);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

export function getDisplayHost(raw?: string | null): string {
  if (!raw) return '';
  try {
    const parsed = new URL(raw);
    return parsed.hostname.replace(/^www\./, '');
  } catch {
    return raw;
  }
}
