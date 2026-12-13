import test from 'node:test';
import assert from 'node:assert/strict';
import {
  detectSocialPlatform,
  extractOtpCode,
  filterCountries,
  formatDisplayNumber,
  formatRelativeTimeAr,
  parseIncomingWebhookPayload,
} from './smsLogic.ts';
import {
  extractAsmsPhoneNumbers,
  formatGatewayAgeAr,
  parseAsmsNumberHtml,
  parseGatewayAgeMinutes,
  parseOnlineSimMessages,
} from '../services/liveSmsGateway.ts';
import { urlBase64ToUint8Array } from './pushNotifications.ts';
import { INITIAL_COUNTRIES } from '../data/countriesAndNumbers.ts';

test('dataset includes all 22 Arab countries and at least 25 foreign countries', () => {
  const arabCount = INITIAL_COUNTRIES.filter((c) => c.region === 'arab').length;
  const foreignCount = INITIAL_COUNTRIES.filter((c) => c.region === 'foreign').length;

  assert.equal(arabCount, 22);
  assert.ok(foreignCount >= 25);
  for (const country of INITIAL_COUNTRIES) {
    assert.ok(country.numbers.length >= 2, `${country.nameEn} should have at least 2 numbers`);
    assert.ok(country.dialCode.startsWith('+'));
  }
});

test('filterCountries filters cleanly by region, Arabic search, English search, dial code, and favorites', () => {
  const arabOnly = filterCountries(INITIAL_COUNTRIES, { search: '', region: 'arab' });
  assert.equal(arabOnly.length, 22);
  assert.ok(arabOnly.every((c) => c.region === 'arab'));

  const foreignOnly = filterCountries(INITIAL_COUNTRIES, { search: '', region: 'foreign' });
  assert.ok(foreignOnly.every((c) => c.region === 'foreign'));

  const iraqByName = filterCountries(INITIAL_COUNTRIES, { search: 'العراق', region: 'all' });
  assert.equal(iraqByName.length, 1);
  assert.equal(iraqByName[0].id, 'iq');

  const saudiByCode = filterCountries(INITIAL_COUNTRIES, { search: '966', region: 'all' });
  assert.equal(saudiByCode.length, 1);
  assert.equal(saudiByCode[0].id, 'sa');

  const favOnly = filterCountries(INITIAL_COUNTRIES, {
    search: '',
    region: 'favorites',
    favoriteNumberIds: ['iq-1', 'us-2'],
  });
  assert.equal(favOnly.length, 2);
  assert.equal(favOnly[0].numbers.length, 1);
  assert.equal(favOnly[0].numbers[0].id, 'iq-1');
});

test('extractOtpCode extracts hyphenated, G-prefixed, and plain numeric codes', () => {
  assert.equal(extractOtpCode('كود واتساب الخاص بك: 482-910.'), '482910');
  assert.equal(extractOtpCode('G-842105 هو رمز التحقق من Google'), '842105');
  assert.equal(extractOtpCode('Telegram code: 59301. Do not share.'), '59301');
  assert.equal(extractOtpCode('No digits here'), null);
});

test('detectSocialPlatform and formatDisplayNumber handle real gateway messages and numbers', () => {
  assert.equal(
    detectSocialPlatform('Verify', '[#][TikTok] 955696 is your verification code'),
    'tiktok',
  );
  assert.equal(detectSocialPlatform('Facebook', '123456 is your Facebook code'), 'facebook');
  assert.equal(detectSocialPlatform('Verify', 'Din EVO Verifikasjonskode er: 402697'), 'other');
  assert.equal(formatDisplayNumber('+44', '7308707556'), '+44 7308 7075 56');
});

test('parseOnlineSimMessages filters by my_number and ignores non-numeric false codes', () => {
  const parsed = parseOnlineSimMessages(
    [
      {
        id: 101,
        in_number: 'Verify',
        my_number: '7869713728',
        text: '[#][TikTok] 955696 is your verification code',
        created_at: '2026-12-13T16:58:10.000000Z',
        code: '955696',
      },
      {
        id: 102,
        in_number: 'Verify',
        my_number: '7869713728',
        text: 'Dear S8, line cleaned 39 days ago',
        created_at: '2026-12-13T16:37:06.000000Z',
        code: 'S8',
      },
      {
        id: 103,
        in_number: 'Facebook',
        my_number: '9999999999',
        text: 'Facebook code 112233',
        created_at: '2026-12-13T16:59:10.000000Z',
        code: '112233',
      },
    ],
    'live-44-7869713728',
    '7869713728',
  );

  assert.equal(parsed.length, 2);
  assert.equal(parsed[0].platformId, 'tiktok');
  assert.equal(parsed[0].otpCode, '955696');
  assert.equal(parsed[1].otpCode, null);
});

test('formatRelativeTimeAr formats seconds, minutes, and hours cleanly', () => {
  const now = 1700000000000;
  assert.equal(formatRelativeTimeAr(now - 10_000, now), 'الآن');
  assert.equal(formatRelativeTimeAr(now - 120_000, now), 'منذ دقيقتين');
  assert.equal(formatRelativeTimeAr(now - 3600_000, now), 'منذ ساعة');
});

test('parseIncomingWebhookPayload parses JSON, Twilio, and forwarder payloads', () => {
  const jsonParsed = parseIncomingWebhookPayload({
    to: '+964 770 482 9103',
    from: 'WhatsApp',
    body: 'Your WhatsApp code: 123-456',
  });
  assert.deepEqual(jsonParsed, {
    toDigits: '9647704829103',
    from: 'WhatsApp',
    body: 'Your WhatsApp code: 123-456',
  });

  const twilioParsed = parseIncomingWebhookPayload({
    To: '+966508421930',
    From: 'Telegram',
    Body: 'Telegram code: 55109',
  });
  assert.deepEqual(twilioParsed, {
    toDigits: '966508421930',
    from: 'Telegram',
    body: 'Telegram code: 55109',
  });

  assert.equal(parseIncomingWebhookPayload({ to: '', body: 'hi' }), null);
  assert.equal(parseIncomingWebhookPayload(null), null);
});

test('parseGatewayAgeMinutes and formatGatewayAgeAr sort freshest SIM numbers first', () => {
  assert.ok(parseGatewayAgeMinutes('15 minutes ago') < parseGatewayAgeMinutes('5 hours ago'));
  assert.ok(parseGatewayAgeMinutes('5 hours ago') < parseGatewayAgeMinutes('6 days ago'));
  assert.ok(parseGatewayAgeMinutes('6 days ago') < parseGatewayAgeMinutes('1 week ago'));
  assert.equal(formatGatewayAgeAr('5 hours ago'), 'جديد منذ 5 س');
  assert.equal(formatGatewayAgeAr('6 days ago'), 'منذ 6 أيام');
});

test('urlBase64ToUint8Array converts URL-safe base64 strings cleanly', () => {
  const bytes = urlBase64ToUint8Array('SGVsbG8');
  assert.equal(Buffer.from(bytes).toString('utf8'), 'Hello');
});

test('extractAsmsPhoneNumbers and parseAsmsNumberHtml parse real ASMS HTML safely', () => {
  const dirHtml = `<a href="/number/447378946128">+447378946128</a><a href="/number/3584573997768">+3584573997768</a><a href="/number/447378946128">dup</a>`;
  assert.deepEqual(extractAsmsPhoneNumbers(dirHtml), ['447378946128', '3584573997768']);

  const inboxHtml = `<div class="ring-gradient"><div class="flex items-center justify-between text-xs"><a href="/whatsapp">WhatsApp</a><time dateTime="2026-12-13T17:54:38.491Z">now</time></div><p class="mt-2">&lt;#&gt; Your WhatsApp code: 480-715 Don&#x27;t share</p></div>`;
  const msgs = parseAsmsNumberHtml(inboxHtml, 'asms-447378946128');
  assert.equal(msgs.length, 1);
  assert.equal(msgs[0].sender, 'WhatsApp');
  assert.equal(msgs[0].platformId, 'whatsapp');
  assert.equal(msgs[0].otpCode, '480715');
  assert.ok(msgs[0].body.includes("Don't share"));
});


