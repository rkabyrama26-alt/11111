import express from 'express';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer as createViteServer } from 'vite';
import type { PushSubscription } from 'web-push';

const require = createRequire(import.meta.url);
const webpush = require('web-push') as typeof import('web-push');
import {
  fetchLiveDirectory,
  fetchLiveNumberMessages,
} from './src/services/liveSmsGateway.ts';
import {
  detectSocialPlatform,
  extractOtpCode,
  parseIncomingWebhookPayload,
  type Country,
  type SmsMessage,
  type VirtualNumber,
} from './src/utils/smsLogic.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProd = process.env.NODE_ENV === 'production';

const DIRECTORY_TTL_MS = 60_000;
const NUMBER_MESSAGES_TTL_MS = 1_000;
const LIVE_POLL_INTERVAL_MS = 1_500;

let cachedCountries: Country[] = [];
let directoryLastFetchedAt = 0;
let directoryRefreshPromise: Promise<void> | null = null;

const webhookMessagesStore: Record<string, SmsMessage[]> = {};
const gatewayMessagesStore: Record<string, SmsMessage[]> = {};
const numberLastFetchedAt = new Map<string, number>();
const initializedNumberFeeds = new Set<string>();

const numberIndexById = new Map<string, VirtualNumber>();
const numberIndexByE164 = new Map<string, string>();

const sseSubscribers = new Map<string, Set<express.Response>>();
const pushSubscribers = new Map<string, Map<string, PushSubscription>>();
const activeWatchers = new Map<string, NodeJS.Timeout>();

function getOrCreateVapidKeys(): { publicKey: string; privateKey: string } {
  const envPub = process.env.VAPID_PUBLIC_KEY;
  const envPriv = process.env.VAPID_PRIVATE_KEY;
  if (envPub && envPriv) {
    return { publicKey: envPub, privateKey: envPriv };
  }

  const keyFile = path.resolve(__dirname, '.vapid-keys.json');
  try {
    if (fs.existsSync(keyFile)) {
      const saved = JSON.parse(fs.readFileSync(keyFile, 'utf8')) as {
        publicKey?: string;
        privateKey?: string;
      };
      if (saved.publicKey && saved.privateKey) {
        return { publicKey: saved.publicKey, privateKey: saved.privateKey };
      }
    }
  } catch {
    // Generate fresh VAPID keys below if unreadable
  }

  const generated = webpush.generateVAPIDKeys();
  try {
    fs.writeFileSync(keyFile, JSON.stringify(generated, null, 2), 'utf8');
  } catch {
    // Continue with in-memory VAPID keys if filesystem is read-only
  }
  return generated;
}

const vapidKeys = getOrCreateVapidKeys();
webpush.setVapidDetails('mailto:alerts@arqami.local', vapidKeys.publicKey, vapidKeys.privateKey);

function rebuildIndexes(countries: Country[]) {
  numberIndexById.clear();
  numberIndexByE164.clear();
  for (const country of countries) {
    for (const num of country.numbers) {
      numberIndexById.set(num.id, num);
      numberIndexByE164.set(num.e164.replace(/[^\d]/g, ''), num.id);
    }
  }
}

function getMergedMessages(numberId: string): SmsMessage[] {
  const wh = webhookMessagesStore[numberId] ?? [];
  const gw = gatewayMessagesStore[numberId] ?? [];
  const seen = new Set<string>();
  const combined: SmsMessage[] = [];

  for (const msg of [...wh, ...gw]) {
    if (seen.has(msg.id)) continue;
    seen.add(msg.id);
    combined.push(msg);
  }

  return combined.sort((a, b) => b.receivedAt - a.receivedAt).slice(0, 50);
}

function getMessageCounts(): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const numId of numberIndexById.keys()) {
    const merged = getMergedMessages(numId);
    if (merged.length > 0) {
      counts[numId] = merged.length;
    }
  }
  return counts;
}

function hasActiveSubscribers(numberId: string): boolean {
  const sseCount = sseSubscribers.get(numberId)?.size ?? 0;
  const pushCount = pushSubscribers.get(numberId)?.size ?? 0;
  return sseCount > 0 || pushCount > 0;
}

function stopWatcherIfIdle(numberId: string) {
  if (hasActiveSubscribers(numberId)) return;
  const watcher = activeWatchers.get(numberId);
  if (watcher) {
    clearInterval(watcher);
    activeWatchers.delete(numberId);
  }
}

async function sendWebPushAlert(numberId: string, message: SmsMessage) {
  const subs = pushSubscribers.get(numberId);
  if (!subs || subs.size === 0) return;

  const title = message.otpCode
    ? `وصل كود التفعيل ${message.otpCode} · ${message.sender}`
    : `رسالة جديدة من ${message.sender}`;
  const payload = JSON.stringify({
    title,
    body: message.body,
    otpCode: message.otpCode,
    numberId,
  });

  await Promise.allSettled(
    Array.from(subs.entries()).map(async ([endpoint, sub]) => {
      try {
        await webpush.sendNotification(sub, payload);
      } catch (err: unknown) {
        const statusCode =
          typeof err === 'object' && err !== null && 'statusCode' in err
            ? Number((err as { statusCode?: number }).statusCode)
            : 0;
        if (statusCode === 404 || statusCode === 410) {
          subs.delete(endpoint);
          if (subs.size === 0) {
            pushSubscribers.delete(numberId);
            stopWatcherIfIdle(numberId);
          }
        }
      }
    }),
  );
}

function broadcastSms(numberId: string, message: SmsMessage, totalCount: number) {
  const clients = sseSubscribers.get(numberId);
  if (clients && clients.size > 0) {
    const payload = JSON.stringify({ message, totalCount });
    for (const client of clients) {
      client.write(`event: sms\ndata: ${payload}\n\n`);
    }
  }
  void sendWebPushAlert(numberId, message);
}

async function ensureDirectoryFresh(force = false): Promise<Country[]> {
  const now = Date.now();
  if (!force && cachedCountries.length > 0 && now - directoryLastFetchedAt < DIRECTORY_TTL_MS) {
    return cachedCountries;
  }

  if (!directoryRefreshPromise) {
    directoryRefreshPromise = (async () => {
      try {
        const { countries, initialMessages } = await fetchLiveDirectory();
        if (countries.length > 0) {
          cachedCountries = countries;
          directoryLastFetchedAt = Date.now();
          rebuildIndexes(countries);
          for (const [numberId, msgs] of Object.entries(initialMessages)) {
            if (!gatewayMessagesStore[numberId] || gatewayMessagesStore[numberId].length === 0) {
              gatewayMessagesStore[numberId] = msgs;
              initializedNumberFeeds.add(numberId);
            }
          }
        }
      } catch (err) {
        console.error('Live SMS directory refresh error:', err);
      } finally {
        directoryRefreshPromise = null;
      }
    })();
  }

  await directoryRefreshPromise;
  return cachedCountries;
}

async function syncNumberMessages(numberId: string, force = false): Promise<SmsMessage[]> {
  const meta = numberIndexById.get(numberId);
  if (!meta) return [];

  const now = Date.now();
  const lastFetched = numberLastFetchedAt.get(numberId) ?? 0;
  const hasGateway =
    (meta.gatewaySource === 'asms' && Boolean(meta.gatewayLocalNumber)) ||
    Boolean(meta.gatewayCountryCode && meta.gatewayLocalNumber);

  if (hasGateway && (force || now - lastFetched >= NUMBER_MESSAGES_TTL_MS)) {
    try {
      const fresh = await fetchLiveNumberMessages(meta);
      numberLastFetchedAt.set(numberId, Date.now());

      const prevList = gatewayMessagesStore[numberId] ?? [];
      const prevIds = new Set(prevList.map((m) => m.id));
      const newArrivals = fresh.filter((m) => !prevIds.has(m.id));
      const wasInitialized = initializedNumberFeeds.has(numberId);

      gatewayMessagesStore[numberId] = fresh;
      initializedNumberFeeds.add(numberId);

      if (wasInitialized && newArrivals.length > 0) {
        const merged = getMergedMessages(numberId);
        for (const msg of [...newArrivals].reverse()) {
          broadcastSms(numberId, msg, merged.length);
        }
      }
    } catch (err) {
      console.error(`Failed live SMS fetch for ${numberId}:`, err);
    }
  }

  return getMergedMessages(numberId);
}

function ensureNumberWatcher(numberId: string) {
  if (activeWatchers.has(numberId)) return;
  const meta = numberIndexById.get(numberId);
  const hasGateway =
    meta &&
    ((meta.gatewaySource === 'asms' && Boolean(meta.gatewayLocalNumber)) ||
      Boolean(meta.gatewayCountryCode && meta.gatewayLocalNumber));
  if (!hasGateway) return;

  const timer = setInterval(() => {
    if (!hasActiveSubscribers(numberId)) {
      stopWatcherIfIdle(numberId);
      return;
    }
    void syncNumberMessages(numberId, true);
  }, LIVE_POLL_INTERVAL_MS);

  activeWatchers.set(numberId, timer);
}

async function startServer() {
  const warmupPromise = Promise.race([
    ensureDirectoryFresh(true),
    new Promise((resolve) => setTimeout(resolve, 2500)),
  ]);

  const app = express();
  app.use(express.json({ limit: '64kb' }));
  app.use(express.urlencoded({ extended: false }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, countries: cachedCountries.length, numbers: numberIndexById.size });
  });

  app.get('/api/directory', async (req, res) => {
    const force = req.query.refresh === '1';
    const countries = await ensureDirectoryFresh(force);
    res.json({
      countries,
      messageCounts: getMessageCounts(),
    });
  });

  app.get('/api/push/vapid-public-key', (_req, res) => {
    res.json({ publicKey: vapidKeys.publicKey });
  });

  app.post('/api/push/subscribe', async (req, res) => {
    await ensureDirectoryFresh(false);
    const { numberId, subscription } = (req.body ?? {}) as {
      numberId?: string;
      subscription?: PushSubscription;
    };

    if (
      !numberId ||
      !numberIndexById.has(numberId) ||
      !subscription ||
      typeof subscription.endpoint !== 'string' ||
      !subscription.keys?.p256dh ||
      !subscription.keys?.auth
    ) {
      res.status(400).json({ error: 'بيانات الاشتراك غير صالحة' });
      return;
    }

    let mapForNumber = pushSubscribers.get(numberId);
    if (!mapForNumber) {
      mapForNumber = new Map();
      pushSubscribers.set(numberId, mapForNumber);
    }
    mapForNumber.set(subscription.endpoint, subscription);
    ensureNumberWatcher(numberId);

    res.status(201).json({ ok: true, subscribedCount: mapForNumber.size });
  });

  app.post('/api/push/unsubscribe', (req, res) => {
    const { numberId, endpoint } = (req.body ?? {}) as {
      numberId?: string;
      endpoint?: string;
    };
    if (numberId && endpoint) {
      const subs = pushSubscribers.get(numberId);
      subs?.delete(endpoint);
      if (subs && subs.size === 0) {
        pushSubscribers.delete(numberId);
        stopWatcherIfIdle(numberId);
      }
    }
    res.json({ ok: true });
  });

  app.post('/api/push/test', async (req, res) => {
    const { subscription, numberId } = (req.body ?? {}) as {
      subscription?: PushSubscription;
      numberId?: string;
    };
    if (!subscription || typeof subscription.endpoint !== 'string') {
      res.status(400).json({ error: 'بيانات الاشتراك مطلوبة لاختبار الإشعار' });
      return;
    }
    try {
      await webpush.sendNotification(
        subscription,
        JSON.stringify({
          title: 'أرقامي — إشعارات الهاتف مفعّلة بنجاح',
          body: 'ستصلك رسالة إشعار فورية على هاتفك بمجرد وصول أي رمز تفعيل.',
          otpCode: null,
          numberId: numberId ?? null,
        }),
      );
      res.json({ ok: true });
    } catch {
      res.status(502).json({ error: 'تعذر إرسال الإشعار التجريبي عبر المتصفح' });
    }
  });

  app.get('/api/numbers/:id/messages', async (req, res) => {
    const { id } = req.params;
    await ensureDirectoryFresh(false);
    if (!numberIndexById.has(id)) {
      res.status(404).json({ error: 'الرقم غير موجود في الدليل' });
      return;
    }

    const force = req.query.refresh === '1';
    const messages = await syncNumberMessages(id, force);
    res.json({
      numberId: id,
      messages,
      totalCount: messages.length,
    });
  });

  // Real-time Server-Sent Events stream for instant incoming SMS delivery
  app.get('/api/numbers/:id/stream', async (req, res) => {
    const { id } = req.params;
    await ensureDirectoryFresh(false);
    if (!numberIndexById.has(id)) {
      res.status(404).json({ error: 'الرقم غير موجود في الدليل' });
      return;
    }

    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    res.write(`event: connected\ndata: ${JSON.stringify({ numberId: id })}\n\n`);

    let clients = sseSubscribers.get(id);
    if (!clients) {
      clients = new Set();
      sseSubscribers.set(id, clients);
    }
    clients.add(res);
    ensureNumberWatcher(id);

    const keepaliveTimer = setInterval(() => {
      res.write(': keepalive\n\n');
    }, 25000);

    req.on('close', () => {
      clearInterval(keepaliveTimer);
      clients?.delete(res);
      if (clients && clients.size === 0) {
        sseSubscribers.delete(id);
        stopWatcherIfIdle(id);
      }
    });
  });

  // Real SMS Webhook receiver (compatible with Twilio, Vonage, and Android SMS Forwarders)
  app.post('/api/webhook/sms', async (req, res) => {
    await ensureDirectoryFresh(false);
    const parsed = parseIncomingWebhookPayload(req.body);
    if (!parsed) {
      res.status(400).json({ error: 'الحقول المطلوبة: to و body' });
      return;
    }

    const numberId = numberIndexByE164.get(parsed.toDigits);
    if (!numberId) {
      res.status(404).json({ error: 'رقم الوجهة غير مسجل في قائمة الموقع' });
      return;
    }

    const sender = parsed.from || 'SMS';
    const sms: SmsMessage = {
      id: `wh-${numberId}-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      numberId,
      sender,
      platformId: detectSocialPlatform(sender, parsed.body),
      body: parsed.body,
      otpCode: extractOtpCode(parsed.body),
      receivedAt: Date.now(),
    };

    const current = webhookMessagesStore[numberId] ?? [];
    webhookMessagesStore[numberId] = [sms, ...current].slice(0, 50);

    const merged = getMergedMessages(numberId);
    broadcastSms(numberId, sms, merged.length);

    res.status(201).json({
      ok: true,
      message: sms,
    });
  });

  if (!isProd) {
    const [vite] = await Promise.all([
      createViteServer({
        server: { middlewareMode: true, hmr: false, ws: false },
        appType: 'spa',
      }),
      warmupPromise,
    ]);
    // In Cloud Run dev previews, Vite's detached HMR WebSocket (port 24678) is unreachable
    // over the HTTPS proxy. Keep Vite's style/HMR runtime exports intact while skipping WS connect.
    app.get('/@vite/client', async (_req, res, next) => {
      try {
        const result = await vite.transformRequest('/@vite/client');
        if (!result) return next();
        const patchedCode = result.code
          .replace('console.debug("[vite] connecting...");', '')
          .replace(
            'async connect(handlers) {',
            'async connect() { return; },\n\t\tasync _disabledConnect(handlers) {',
          )
          .replace('await wsTransport.disconnect();', '/* HMR disabled */')
          .replace('wsTransport.send(data);', '/* HMR disabled */');
        res.setHeader('Content-Type', 'application/javascript');
        res.setHeader('Cache-Control', 'no-cache');
        res.send(patchedCode);
      } catch (err) {
        next(err);
      }
    });
    app.use(vite.middlewares);
  } else {
    await warmupPromise;
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
