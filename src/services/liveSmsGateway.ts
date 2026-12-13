import {
  detectSocialPlatform,
  extractOtpCode,
  formatDisplayNumber,
  type Country,
  type RegionCategory,
  type SmsMessage,
  type VirtualNumber,
} from '../utils/smsLogic.ts';

interface CountryMeta {
  id: string;
  nameAr: string;
  nameEn: string;
  iso: string;
  flag: string;
  dialCode: string;
  region: RegionCategory;
  carrier: string;
  priority: number;
}

const GATEWAY_COUNTRY_META: Record<string, CountryMeta> = {
  united_kingdom: {
    id: 'gb',
    nameAr: 'بريطانيا',
    nameEn: 'United Kingdom',
    iso: 'GB',
    flag: '🇬🇧',
    dialCode: '+44',
    region: 'foreign',
    carrier: 'UK Live SIM',
    priority: 1,
  },
  usa: {
    id: 'us',
    nameAr: 'أمريكا',
    nameEn: 'United States',
    iso: 'US',
    flag: '🇺🇸',
    dialCode: '+1',
    region: 'foreign',
    carrier: 'USA Live SIM',
    priority: 2,
  },
  canada: {
    id: 'ca',
    nameAr: 'كندا',
    nameEn: 'Canada',
    iso: 'CA',
    flag: '🇨🇦',
    dialCode: '+1',
    region: 'foreign',
    carrier: 'CA Live SIM',
    priority: 2.5,
  },
  germany: {
    id: 'de',
    nameAr: 'ألمانيا',
    nameEn: 'Germany',
    iso: 'DE',
    flag: '🇩🇪',
    dialCode: '+49',
    region: 'foreign',
    carrier: 'DE Live SIM',
    priority: 3,
  },
  netherlands: {
    id: 'nl',
    nameAr: 'هولندا',
    nameEn: 'Netherlands',
    iso: 'NL',
    flag: '🇳🇱',
    dialCode: '+31',
    region: 'foreign',
    carrier: 'NL Live SIM',
    priority: 4,
  },
  france: {
    id: 'fr',
    nameAr: 'فرنسا',
    nameEn: 'France',
    iso: 'FR',
    flag: '🇫🇷',
    dialCode: '+33',
    region: 'foreign',
    carrier: 'FR Live SIM',
    priority: 5,
  },
  spain: {
    id: 'es',
    nameAr: 'إسبانيا',
    nameEn: 'Spain',
    iso: 'ES',
    flag: '🇪🇸',
    dialCode: '+34',
    region: 'foreign',
    carrier: 'ES Live SIM',
    priority: 6,
  },
  italy: {
    id: 'it',
    nameAr: 'إيطاليا',
    nameEn: 'Italy',
    iso: 'IT',
    flag: '🇮🇹',
    dialCode: '+39',
    region: 'foreign',
    carrier: 'IT Live SIM',
    priority: 7,
  },
  sweden: {
    id: 'se',
    nameAr: 'السويد',
    nameEn: 'Sweden',
    iso: 'SE',
    flag: '🇸🇪',
    dialCode: '+46',
    region: 'foreign',
    carrier: 'SE Live SIM',
    priority: 8,
  },
  finland: {
    id: 'fi',
    nameAr: 'فنلندا',
    nameEn: 'Finland',
    iso: 'FI',
    flag: '🇫🇮',
    dialCode: '+358',
    region: 'foreign',
    carrier: 'FI Live SIM',
    priority: 8.5,
  },
  switzerland: {
    id: 'ch',
    nameAr: 'سويسرا',
    nameEn: 'Switzerland',
    iso: 'CH',
    flag: '🇨🇭',
    dialCode: '+41',
    region: 'foreign',
    carrier: 'CH Live SIM',
    priority: 9,
  },
  belgium: {
    id: 'be',
    nameAr: 'بلجيكا',
    nameEn: 'Belgium',
    iso: 'BE',
    flag: '🇧🇪',
    dialCode: '+32',
    region: 'foreign',
    carrier: 'BE Live SIM',
    priority: 10,
  },
  australia: {
    id: 'au',
    nameAr: 'أستراليا',
    nameEn: 'Australia',
    iso: 'AU',
    flag: '🇦🇺',
    dialCode: '+61',
    region: 'foreign',
    carrier: 'AU Live SIM',
    priority: 10.5,
  },
  austria: {
    id: 'at',
    nameAr: 'النمسا',
    nameEn: 'Austria',
    iso: 'AT',
    flag: '🇦🇹',
    dialCode: '+43',
    region: 'foreign',
    carrier: 'AT Live SIM',
    priority: 11,
  },
  denmark: {
    id: 'dk',
    nameAr: 'الدنمارك',
    nameEn: 'Denmark',
    iso: 'DK',
    flag: '🇩🇰',
    dialCode: '+45',
    region: 'foreign',
    carrier: 'DK Live SIM',
    priority: 12,
  },
  portugal: {
    id: 'pt',
    nameAr: 'البرتغال',
    nameEn: 'Portugal',
    iso: 'PT',
    flag: '🇵🇹',
    dialCode: '+351',
    region: 'foreign',
    carrier: 'PT Live SIM',
    priority: 13,
  },
  ireland: {
    id: 'ie',
    nameAr: 'أيرلندا',
    nameEn: 'Ireland',
    iso: 'IE',
    flag: '🇮🇪',
    dialCode: '+353',
    region: 'foreign',
    carrier: 'IE Live SIM',
    priority: 14,
  },
  poland: {
    id: 'pl',
    nameAr: 'بولندا',
    nameEn: 'Poland',
    iso: 'PL',
    flag: '🇵🇱',
    dialCode: '+48',
    region: 'foreign',
    carrier: 'PL Live SIM',
    priority: 14.5,
  },
  hungary: {
    id: 'hu',
    nameAr: 'المجر',
    nameEn: 'Hungary',
    iso: 'HU',
    flag: '🇭🇺',
    dialCode: '+36',
    region: 'foreign',
    carrier: 'HU Live SIM',
    priority: 15,
  },
  czech: {
    id: 'cz',
    nameAr: 'التشيك',
    nameEn: 'Czech Republic',
    iso: 'CZ',
    flag: '🇨🇿',
    dialCode: '+420',
    region: 'foreign',
    carrier: 'CZ Live SIM',
    priority: 16,
  },
  hongkong: {
    id: 'hk',
    nameAr: 'هونغ كونغ',
    nameEn: 'Hong Kong',
    iso: 'HK',
    flag: '🇭🇰',
    dialCode: '+852',
    region: 'foreign',
    carrier: 'HK Live SIM',
    priority: 17,
  },
  estonia: {
    id: 'ee',
    nameAr: 'إستونيا',
    nameEn: 'Estonia',
    iso: 'EE',
    flag: '🇪🇪',
    dialCode: '+372',
    region: 'foreign',
    carrier: 'EE Live SIM',
    priority: 18,
  },
  croatia: {
    id: 'hr',
    nameAr: 'كرواتيا',
    nameEn: 'Croatia',
    iso: 'HR',
    flag: '🇭🇷',
    dialCode: '+385',
    region: 'foreign',
    carrier: 'HR Live SIM',
    priority: 19,
  },
  moldova: {
    id: 'md',
    nameAr: 'مولدوفا',
    nameEn: 'Moldova',
    iso: 'MD',
    flag: '🇲🇩',
    dialCode: '+373',
    region: 'foreign',
    carrier: 'MD Live SIM',
    priority: 20,
  },
  cyprus: {
    id: 'cy',
    nameAr: 'قبرص',
    nameEn: 'Cyprus',
    iso: 'CY',
    flag: '🇨🇾',
    dialCode: '+357',
    region: 'foreign',
    carrier: 'CY Live SIM',
    priority: 21,
  },
  colombia: {
    id: 'co',
    nameAr: 'كولومبيا',
    nameEn: 'Colombia',
    iso: 'CO',
    flag: '🇨🇴',
    dialCode: '+57',
    region: 'foreign',
    carrier: 'CO Live SIM',
    priority: 22,
  },
  georgia: {
    id: 'ge',
    nameAr: 'جورجيا',
    nameEn: 'Georgia',
    iso: 'GE',
    flag: '🇬🇪',
    dialCode: '+995',
    region: 'foreign',
    carrier: 'GE Live SIM',
    priority: 23,
  },
  ukraine: {
    id: 'ua',
    nameAr: 'أوكرانيا',
    nameEn: 'Ukraine',
    iso: 'UA',
    flag: '🇺🇦',
    dialCode: '+380',
    region: 'foreign',
    carrier: 'UA Live SIM',
    priority: 24,
  },
  slovenia: {
    id: 'si',
    nameAr: 'سلوفينيا',
    nameEn: 'Slovenia',
    iso: 'SI',
    flag: '🇸🇮',
    dialCode: '+386',
    region: 'foreign',
    carrier: 'SI Live SIM',
    priority: 25,
  },
  russia: {
    id: 'ru',
    nameAr: 'روسيا',
    nameEn: 'Russia',
    iso: 'RU',
    flag: '🇷🇺',
    dialCode: '+7',
    region: 'foreign',
    carrier: 'RU Live SIM',
    priority: 26,
  },
  morocco: {
    id: 'ma',
    nameAr: 'المغرب',
    nameEn: 'Morocco',
    iso: 'MA',
    flag: '🇲🇦',
    dialCode: '+212',
    region: 'arab',
    carrier: 'MA Live SIM',
    priority: 0.5,
  },
  egypt: {
    id: 'eg',
    nameAr: 'مصر',
    nameEn: 'Egypt',
    iso: 'EG',
    flag: '🇪🇬',
    dialCode: '+20',
    region: 'arab',
    carrier: 'EG Live SIM',
    priority: 0.4,
  },
};

const CANADIAN_AREA_CODES = new Set([
  '204', '226', '236', '249', '250', '289', '306', '343', '365', '367', '382',
  '403', '416', '418', '431', '437', '438', '450', '506', '514', '519', '548',
  '579', '581', '587', '604', '613', '639', '647', '672', '705', '709', '742',
  '753', '778', '780', '782', '807', '819', '825', '867', '873', '902', '905',
]);

const ASMS_COUNTRY_SLUGS: Array<{ slug: string; metaKey: string }> = [
  { slug: 'uk', metaKey: 'united_kingdom' },
  { slug: 'us', metaKey: 'usa' },
  { slug: 'de', metaKey: 'germany' },
  { slug: 'nl', metaKey: 'netherlands' },
  { slug: 'fr', metaKey: 'france' },
  { slug: 'es', metaKey: 'spain' },
  { slug: 'se', metaKey: 'sweden' },
  { slug: 'fi', metaKey: 'finland' },
  { slug: 'be', metaKey: 'belgium' },
  { slug: 'au', metaKey: 'australia' },
  { slug: 'ge', metaKey: 'georgia' },
  { slug: 'ua', metaKey: 'ukraine' },
  { slug: 'intl', metaKey: 'slovenia' },
  { slug: 'ru', metaKey: 'russia' },
];

export interface OnlineSimCountryItem {
  country: number;
  country_original: string;
}

export interface OnlineSimNumberEntry {
  country: number;
  country_original: string;
  full_number: string;
  data_humans?: string;
  is_archive?: boolean;
}

export interface OnlineSimRawMessage {
  id: number | string;
  text?: string;
  in_number?: string;
  my_number?: string;
  created_at?: string;
  code?: string;
}

interface OnlineSimFreeListResponse {
  response?: number;
  countries?: OnlineSimCountryItem[];
  numbers?: Record<string, OnlineSimNumberEntry>;
  messages?: {
    data?: OnlineSimRawMessage[];
  };
}

const ONLINESIM_ENDPOINT = 'https://onlinesim.io/api/getFreeList';
const ASMS_BASE_URL = 'https://asms.ai';
const REQUEST_HEADERS = {
  'User-Agent':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
  Accept: 'application/json,text/html;q=0.9',
};

function resolveCountryMeta(slug: string, dialCodeNum: number): CountryMeta {
  const known = GATEWAY_COUNTRY_META[slug.toLowerCase()];
  if (known) return known;
  const formattedName = slug
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
  return {
    id: `c-${dialCodeNum}`,
    nameAr: formattedName,
    nameEn: formattedName,
    iso: String(dialCodeNum),
    flag: '🌐',
    dialCode: `+${dialCodeNum}`,
    region: 'foreign',
    carrier: 'Live SIM',
    priority: 99,
  };
}

export function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#x27;/g, "'")
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, ' ');
}

export function extractAsmsPhoneNumbers(html: string): string[] {
  const matches = html.match(/href="\/number\/(\d+)"/g) ?? [];
  const seen = new Set<string>();
  const numbers: string[] = [];
  for (const m of matches) {
    const digits = m.replace(/href="\/number\/(\d+)"/, '$1');
    if (digits.length >= 8 && !seen.has(digits)) {
      seen.add(digits);
      numbers.push(digits);
    }
  }
  return numbers;
}

export function parseAsmsNumberHtml(html: string, numberId: string): SmsMessage[] {
  const cardRegex =
    /<div class="flex items-center justify-between[^"]*">(?:<a[^>]*>|<span[^>]*>)([^<]+)(?:<\/a>|<\/span>)<time dateTime="([^"]+)"[^>]*>[^<]*<\/time><\/div><p[^>]*>([\s\S]*?)<\/p>/g;
  const results: SmsMessage[] = [];
  const seen = new Set<string>();

  for (const match of html.matchAll(cardRegex)) {
    const sender = decodeHtmlEntities(match[1]).trim() || 'SMS';
    const isoTime = match[2];
    const body = decodeHtmlEntities(match[3].replace(/<[^>]+>/g, ' ')).trim();
    if (!body) continue;

    const parsedTime = Date.parse(isoTime);
    const receivedAt = Number.isFinite(parsedTime) ? parsedTime : Date.now();
    const dedupKey = `${sender}|${isoTime}|${body.slice(0, 48)}`;
    if (seen.has(dedupKey)) continue;
    seen.add(dedupKey);

    const safeHash = Buffer.from(dedupKey).toString('base64url').slice(0, 16);
    results.push({
      id: `asms-${numberId}-${safeHash}`,
      numberId,
      sender,
      platformId: detectSocialPlatform(sender, body),
      body,
      otpCode: extractOtpCode(body),
      receivedAt,
    });
  }

  return results.sort((a, b) => b.receivedAt - a.receivedAt);
}

export function parseOnlineSimMessages(
  rawMessages: OnlineSimRawMessage[] | undefined,
  numberId: string,
  expectedLocalNumber?: string,
): SmsMessage[] {
  if (!Array.isArray(rawMessages)) return [];

  const results: SmsMessage[] = [];
  const seenIds = new Set<string>();

  for (const raw of rawMessages) {
    if (!raw || typeof raw.text !== 'string' || !raw.text.trim()) continue;

    if (
      expectedLocalNumber &&
      raw.my_number &&
      String(raw.my_number).replace(/[^\d]/g, '') !== expectedLocalNumber.replace(/[^\d]/g, '')
    ) {
      continue;
    }

    const msgId = `os-${numberId}-${String(raw.id)}`;
    if (seenIds.has(msgId)) continue;
    seenIds.add(msgId);

    const body = raw.text.trim();
    const sender = (raw.in_number || 'SMS').trim();
    const extracted = extractOtpCode(body);
    const fallbackCode =
      typeof raw.code === 'string' && /^\d{4,8}$/.test(raw.code.trim())
        ? raw.code.trim()
        : null;
    const parsedTime = raw.created_at ? Date.parse(raw.created_at) : NaN;

    results.push({
      id: msgId,
      numberId,
      sender,
      platformId: detectSocialPlatform(sender, body),
      body,
      otpCode: extracted ?? fallbackCode,
      receivedAt: Number.isFinite(parsedTime) ? parsedTime : Date.now(),
    });
  }

  return results.sort((a, b) => b.receivedAt - a.receivedAt);
}

async function fetchJsonWithTimeout(url: string, timeoutMs = 6000): Promise<OnlineSimFreeListResponse> {
  const res = await fetch(url, {
    headers: REQUEST_HEADERS,
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!res.ok) {
    throw new Error(`Live SMS gateway HTTP ${res.status}`);
  }
  return (await res.json()) as OnlineSimFreeListResponse;
}

async function fetchTextWithTimeout(url: string, timeoutMs = 6000): Promise<string> {
  const res = await fetch(url, {
    headers: REQUEST_HEADERS,
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!res.ok) {
    throw new Error(`Live SMS page HTTP ${res.status}`);
  }
  return await res.text();
}

export function parseGatewayAgeMinutes(dataHumans?: string): number {
  if (!dataHumans || typeof dataHumans !== 'string') return Number.MAX_SAFE_INTEGER;
  const normalized = dataHumans.trim().toLowerCase();
  const match = normalized.match(/(\d+)\s*(second|minute|hour|day|week|month|year)/);
  if (!match) return Number.MAX_SAFE_INTEGER;
  const value = Number(match[1]);
  const unit = match[2];
  if (unit === 'second') return Math.max(0.1, value / 60);
  if (unit === 'minute') return value;
  if (unit === 'hour') return value * 60;
  if (unit === 'day') return value * 60 * 24;
  if (unit === 'week') return value * 60 * 24 * 7;
  if (unit === 'month') return value * 60 * 24 * 30;
  return value * 60 * 24 * 365;
}

export function formatGatewayAgeAr(dataHumans?: string): string {
  if (!dataHumans || typeof dataHumans !== 'string') return 'نشط الآن';
  const normalized = dataHumans.trim().toLowerCase();
  const match = normalized.match(/(\d+)\s*(second|minute|hour|day|week|month)/);
  if (!match) return 'نشط الآن';
  const n = Number(match[1]);
  const unit = match[2];
  if (unit === 'second' || unit === 'minute') return n <= 1 ? 'مضاف الآن' : `مضاف منذ ${n} د`;
  if (unit === 'hour') return n === 1 ? 'جديد منذ ساعة' : n === 2 ? 'جديد منذ ساعتين' : `جديد منذ ${n} س`;
  if (unit === 'day') return n === 1 ? 'منذ يوم' : n === 2 ? 'منذ يومين' : `منذ ${n} أيام`;
  if (unit === 'week') return n === 1 ? 'منذ أسبوع' : `منذ ${n} أسابيع`;
  return `منذ ${n} شهر`;
}

function classifyAsmsNumberCountry(fullDigits: string, fallbackMeta: CountryMeta): CountryMeta {
  // Split North America (+1) Canadian area codes cleanly into Canada
  if (fallbackMeta.id === 'us' && fullDigits.startsWith('1') && fullDigits.length === 11) {
    const areaCode = fullDigits.slice(1, 4);
    if (CANADIAN_AREA_CODES.has(areaCode)) {
      return GATEWAY_COUNTRY_META.canada;
    }
  }
  if (fallbackMeta.id === 'si' && !fullDigits.startsWith('386')) {
    if (fullDigits.startsWith('48')) return GATEWAY_COUNTRY_META.poland;
  }
  return fallbackMeta;
}

export async function fetchLiveDirectory(): Promise<{
  countries: Country[];
  initialMessages: Record<string, SmsMessage[]>;
}> {
  const initialMessages: Record<string, SmsMessage[]> = {};
  const countryBuckets = new Map<string, { meta: CountryMeta; numbers: VirtualNumber[] }>();
  const seenFullDigits = new Set<string>();

  const ensureBucket = (meta: CountryMeta, dialCodeOverride?: string) => {
    let bucket = countryBuckets.get(meta.id);
    if (!bucket) {
      bucket = {
        meta: dialCodeOverride ? { ...meta, dialCode: dialCodeOverride } : meta,
        numbers: [],
      };
      countryBuckets.set(meta.id, bucket);
    }
    return bucket;
  };

  // Fetch OnlineSim and ASMS directories in parallel
  const onlineSimTask = (async () => {
    const root = await fetchJsonWithTimeout(`${ONLINESIM_ENDPOINT}?country=44&lang=en`, 6500);
    const countryItems = Array.isArray(root.countries) ? root.countries : [];
    const settled = await Promise.allSettled(
      countryItems.map(async (item) => {
        const payload =
          item.country === 44
            ? root
            : await fetchJsonWithTimeout(
                `${ONLINESIM_ENDPOINT}?country=${encodeURIComponent(String(item.country))}&lang=en`,
                6000,
              );
        return { item, payload };
      }),
    );

    for (const entry of settled) {
      if (entry.status !== 'fulfilled') continue;
      const { item, payload } = entry.value;
      const rawNumbers = payload.numbers ?? {};
      const numberEntries = Object.entries(rawNumbers).filter(([, info]) => !info?.is_archive);
      if (numberEntries.length === 0) continue;

      const meta = resolveCountryMeta(item.country_original, item.country);
      const dialCode = `+${item.country}`;
      const bucket = ensureBucket(meta, dialCode);

      const numbersWithAge = numberEntries.map(([localKey, info]) => {
        const cleanLocal = localKey.replace(/[^\d]/g, '');
        const cleanFull = (info.full_number || `${item.country}${cleanLocal}`).replace(/[^\d]/g, '');
        const numberId = `live-${item.country}-${cleanLocal}`;

        const parsedMsgs = parseOnlineSimMessages(payload.messages?.data, numberId, cleanLocal);
        if (parsedMsgs.length > 0) {
          initialMessages[numberId] = parsedMsgs;
        }

        return {
          cleanFull,
          ageMinutes: parseGatewayAgeMinutes(info.data_humans),
          num: {
            id: numberId,
            countryId: meta.id,
            displayNumber: formatDisplayNumber(dialCode, cleanLocal),
            e164: `+${cleanFull}`,
            carrier: meta.carrier,
            addedLabel: formatGatewayAgeAr(info.data_humans),
            isFree: true,
            gatewaySource: 'onlinesim' as const,
            gatewayCountryCode: item.country,
            gatewayLocalNumber: cleanLocal,
          } satisfies VirtualNumber,
        };
      });

      numbersWithAge.sort((a, b) => a.ageMinutes - b.ageMinutes);
      for (const itemNum of numbersWithAge) {
        if (!seenFullDigits.has(itemNum.cleanFull)) {
          seenFullDigits.add(itemNum.cleanFull);
          bucket.numbers.push(itemNum.num);
        }
      }
    }
  })();

  const asmsTask = (async () => {
    const settled = await Promise.allSettled(
      ASMS_COUNTRY_SLUGS.map(async ({ slug, metaKey }) => {
        const html = await fetchTextWithTimeout(
          `${ASMS_BASE_URL}/free-phone-numbers?country=${encodeURIComponent(slug)}`,
          6500,
        );
        return { metaKey, digitsList: extractAsmsPhoneNumbers(html) };
      }),
    );

    for (const entry of settled) {
      if (entry.status !== 'fulfilled') continue;
      const { metaKey, digitsList } = entry.value;
      const defaultMeta = GATEWAY_COUNTRY_META[metaKey];
      if (!defaultMeta) continue;

      for (const fullDigits of digitsList) {
        if (seenFullDigits.has(fullDigits)) continue;
        const targetMeta = classifyAsmsNumberCountry(fullDigits, defaultMeta);
        const dialDigits = targetMeta.dialCode.replace(/[^\d]/g, '');
        if (!fullDigits.startsWith(dialDigits)) continue;

        seenFullDigits.add(fullDigits);
        const localNumber = fullDigits.slice(dialDigits.length);
        const bucket = ensureBucket(targetMeta);

        bucket.numbers.push({
          id: `asms-${fullDigits}`,
          countryId: targetMeta.id,
          displayNumber: formatDisplayNumber(targetMeta.dialCode, localNumber),
          e164: `+${fullDigits}`,
          carrier: targetMeta.carrier,
          addedLabel: 'نشط · تحديث فوري',
          isFree: true,
          gatewaySource: 'asms',
          gatewayLocalNumber: fullDigits,
        });
      }
    }
  })();

  await Promise.allSettled([onlineSimTask, asmsTask]);

  const sortedBuckets = Array.from(countryBuckets.values())
    .filter((b) => b.numbers.length > 0)
    .sort((a, b) => a.meta.priority - b.meta.priority);

  if (sortedBuckets.length === 0) {
    throw new Error('Live SMS gateways returned zero active numbers');
  }

  const countries: Country[] = sortedBuckets.map(({ meta, numbers }) => ({
    id: meta.id,
    nameAr: meta.nameAr,
    nameEn: meta.nameEn,
    dialCode: meta.dialCode,
    iso: meta.iso,
    flag: meta.flag,
    region: meta.region,
    numbers,
  }));

  return {
    countries,
    initialMessages,
  };
}

export async function fetchLiveNumberMessages(
  meta: VirtualNumber,
): Promise<SmsMessage[]> {
  if (meta.gatewaySource === 'asms' && meta.gatewayLocalNumber) {
    const html = await fetchTextWithTimeout(
      `${ASMS_BASE_URL}/number/${encodeURIComponent(meta.gatewayLocalNumber)}`,
      5500,
    );
    return parseAsmsNumberHtml(html, meta.id);
  }

  if (meta.gatewayCountryCode && meta.gatewayLocalNumber) {
    const url = `${ONLINESIM_ENDPOINT}?country=${encodeURIComponent(
      String(meta.gatewayCountryCode),
    )}&number=${encodeURIComponent(meta.gatewayLocalNumber)}&lang=en`;
    const payload = await fetchJsonWithTimeout(url, 5500);
    return parseOnlineSimMessages(payload.messages?.data, meta.id, meta.gatewayLocalNumber);
  }

  return [];
}
