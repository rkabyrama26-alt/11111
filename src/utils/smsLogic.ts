export type RegionCategory = 'arab' | 'foreign';
export type RegionFilter = 'all' | 'arab' | 'foreign' | 'favorites';

export type SocialPlatformId =
  | 'all'
  | 'whatsapp'
  | 'telegram'
  | 'instagram'
  | 'facebook'
  | 'tiktok'
  | 'google'
  | 'snapchat'
  | 'x'
  | 'discord';

export interface SocialPlatform {
  id: Exclude<SocialPlatformId, 'all'>;
  nameAr: string;
  senderName: string;
}

export type PlatformBadgeId = Exclude<SocialPlatformId, 'all'> | 'other';

export interface SmsMessage {
  id: string;
  numberId: string;
  sender: string;
  platformId: PlatformBadgeId;
  body: string;
  otpCode: string | null;
  receivedAt: number;
}

export interface VirtualNumber {
  id: string;
  countryId: string;
  displayNumber: string;
  e164: string;
  carrier: string;
  addedLabel: string;
  isFree: boolean;
  gatewaySource?: 'onlinesim' | 'asms';
  gatewayCountryCode?: number;
  gatewayLocalNumber?: string;
}

export interface Country {
  id: string;
  nameAr: string;
  nameEn: string;
  dialCode: string;
  iso: string;
  flag: string;
  region: RegionCategory;
  numbers: VirtualNumber[];
}

export const SOCIAL_PLATFORMS: SocialPlatform[] = [
  { id: 'whatsapp', nameAr: 'واتساب', senderName: 'WhatsApp' },
  { id: 'telegram', nameAr: 'تيليجرام', senderName: 'Telegram' },
  { id: 'instagram', nameAr: 'إنستغرام', senderName: 'Instagram' },
  { id: 'tiktok', nameAr: 'تيك توك', senderName: 'TikTok' },
  { id: 'facebook', nameAr: 'فيسبوك', senderName: 'Facebook' },
  { id: 'google', nameAr: 'جوجل', senderName: 'Google' },
  { id: 'snapchat', nameAr: 'سناب شات', senderName: 'Snapchat' },
  { id: 'x', nameAr: 'إكس (تويتر)', senderName: 'X' },
  { id: 'discord', nameAr: 'ديسكورد', senderName: 'Discord' },
];

export function detectSocialPlatform(sender: string, body: string): PlatformBadgeId {
  const haystack = `${sender} ${body}`.toLowerCase();
  if (haystack.includes('whatsapp')) return 'whatsapp';
  if (haystack.includes('telegram')) return 'telegram';
  if (haystack.includes('instagram')) return 'instagram';
  if (haystack.includes('tiktok')) return 'tiktok';
  if (haystack.includes('facebook') || haystack.includes('fb-')) return 'facebook';
  if (haystack.includes('google') || /\bg-\d{5,8}\b/i.test(body)) return 'google';
  if (haystack.includes('snapchat')) return 'snapchat';
  if (haystack.includes('discord')) return 'discord';
  if (haystack.includes('twitter') || /\bx\.com\b/.test(haystack) || sender.trim().toLowerCase() === 'x') {
    return 'x';
  }
  return 'other';
}

export function formatDisplayNumber(dialCode: string, localNumber: string): string {
  const cleanDial = dialCode.startsWith('+') ? dialCode : `+${dialCode}`;
  const digits = localNumber.replace(/[^\d]/g, '');
  if (!digits) return cleanDial;
  const groups = digits.match(/.{1,4}/g)?.join(' ') ?? digits;
  return `${cleanDial} ${groups}`;
}

export function normalizeArabicSearch(text: string): string {
  return text
    .trim()
    .toLowerCase()
    .replace(/[أإآ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/[\u064B-\u065F]/g, '');
}

export function filterCountries(
  countries: Country[],
  options: {
    search: string;
    region: RegionFilter;
    favoriteNumberIds?: string[];
  },
): Country[] {
  const { search, region, favoriteNumberIds = [] } = options;
  const favSet = new Set(favoriteNumberIds);
  const query = normalizeArabicSearch(search);
  const queryDigits = query.replace(/[^\d]/g, '');

  return countries
    .map((country) => {
      if (region === 'arab' && country.region !== 'arab') return null;
      if (region === 'foreign' && country.region !== 'foreign') return null;

      const matchingNumbers =
        region === 'favorites'
          ? country.numbers.filter((num) => favSet.has(num.id))
          : country.numbers;

      if (region === 'favorites' && matchingNumbers.length === 0) {
        return null;
      }

      if (!query) {
        return { ...country, numbers: matchingNumbers };
      }

      const nameArNorm = normalizeArabicSearch(country.nameAr);
      const nameEnNorm = country.nameEn.toLowerCase();
      const isoNorm = country.iso.toLowerCase();
      const dialNorm = country.dialCode.toLowerCase();
      const dialDigits = country.dialCode.replace(/[^\d]/g, '');

      const countryMatches =
        nameArNorm.includes(query) ||
        nameEnNorm.includes(query) ||
        isoNorm.includes(query) ||
        dialNorm.includes(query) ||
        (queryDigits.length > 0 && dialDigits.includes(queryDigits));

      const numberMatches = matchingNumbers.filter(
        (num) =>
          num.e164.includes(query) ||
          num.displayNumber.replace(/\s+/g, '').includes(query.replace(/\s+/g, '')) ||
          (queryDigits.length >= 3 && num.e164.replace(/[^\d]/g, '').includes(queryDigits)),
      );

      if (countryMatches) {
        return { ...country, numbers: matchingNumbers };
      }

      if (numberMatches.length > 0) {
        return { ...country, numbers: numberMatches };
      }

      return null;
    })
    .filter((item): item is Country => item !== null);
}

export function extractOtpCode(messageBody: string): string | null {
  if (!messageBody) return null;

  // Match prefix-tagged codes like G-842105 or hyphenated WhatsApp codes like 482-910
  const hyphenatedMatch = messageBody.match(/\b(\d{3}-\d{3})\b/);
  if (hyphenatedMatch) {
    return hyphenatedMatch[1].replace('-', '');
  }

  const googleMatch = messageBody.match(/\bG-(\d{5,8})\b/i);
  if (googleMatch) {
    return googleMatch[1];
  }

  // Match 4 to 8 digit standalone numeric codes
  const digitMatches = messageBody.match(/(?:^|[^\d])(\d{4,8})(?:[^\d]|$)/g);
  if (!digitMatches || digitMatches.length === 0) {
    return null;
  }

  // Prefer 6-digit codes, otherwise 5-digit or 4-digit
  const cleaned = digitMatches
    .map((m) => m.replace(/[^\d]/g, ''))
    .filter((d) => d.length >= 4 && d.length <= 8);

  const sixDigit = cleaned.find((d) => d.length === 6);
  if (sixDigit) return sixDigit;

  const fiveDigit = cleaned.find((d) => d.length === 5);
  if (fiveDigit) return fiveDigit;

  return cleaned[0] ?? null;
}

export function formatRelativeTimeAr(timestampMs: number, nowMs = Date.now()): string {
  const diffSec = Math.max(0, Math.floor((nowMs - timestampMs) / 1000));
  if (diffSec < 45) return 'الآن';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin === 1) return 'منذ دقيقة';
  if (diffMin === 2) return 'منذ دقيقتين';
  if (diffMin <= 10) return `منذ ${diffMin} دقائق`;
  if (diffMin < 60) return `منذ ${diffMin} دقيقة`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours === 1) return 'منذ ساعة';
  if (diffHours === 2) return 'منذ ساعتين';
  if (diffHours <= 10) return `منذ ${diffHours} ساعات`;
  if (diffHours < 24) return `منذ ${diffHours} ساعة`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays === 1) return 'منذ يوم';
  return `منذ ${diffDays} أيام`;
}

export interface ParsedWebhookSms {
  toDigits: string;
  from: string;
  body: string;
}

export function parseIncomingWebhookPayload(payload: unknown): ParsedWebhookSms | null {
  if (!payload || typeof payload !== 'object') return null;
  const record = payload as Record<string, unknown>;

  const rawTo =
    record.to ?? record.To ?? record.recipient ?? record.phone ?? record.number ?? '';
  const rawFrom =
    record.from ?? record.From ?? record.sender ?? record.title ?? '';
  const rawBody =
    record.body ?? record.Body ?? record.message ?? record.text ?? record.content ?? '';

  if (typeof rawTo !== 'string' || typeof rawBody !== 'string') return null;

  const toDigits = rawTo.replace(/[^\d]/g, '');
  const body = rawBody.trim().slice(0, 480);
  const from = typeof rawFrom === 'string' ? rawFrom.trim().slice(0, 64) : '';

  if (!toDigits || !body) return null;
  return { toDigits, from, body };
}

