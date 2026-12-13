import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CountryList } from './components/CountryList';
import { Header } from './components/Header';
import { HeroStrip } from './components/HeroStrip';
import { MobileBottomNav, type MobileTab } from './components/MobileBottomNav';
import { NumberList } from './components/NumberList';
import { OfflineIndicator } from './components/PWAInstallButton';
import { SmsInbox } from './components/SmsInbox';
import {
  playOtpAlertChime,
  showSystemNotification,
  subscribeNumberToWebPush,
  triggerDeviceVibration,
  unsubscribeNumberFromWebPush,
} from './utils/pushNotifications';
import {
  filterCountries,
  type Country,
  type RegionFilter,
  type SmsMessage,
  type SocialPlatformId,
  type VirtualNumber,
} from './utils/smsLogic';

const FAVORITES_STORAGE_KEY = 'arqami_favorite_numbers_v1';
const NOTIFIED_NUMBERS_KEY = 'arqami_notified_numbers_v1';

function loadStoredIds(key: string): string[] {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [countries, setCountries] = useState<Country[]>([]);
  const [isLoadingDirectory, setIsLoadingDirectory] = useState<boolean>(true);
  const [messageCounts, setMessageCounts] = useState<Record<string, number>>({});
  const [search, setSearch] = useState('');
  const [region, setRegion] = useState<RegionFilter>('all');
  const [selectedPlatform, setSelectedPlatform] = useState<SocialPlatformId>('all');
  const [favoriteNumberIds, setFavoriteNumberIds] = useState<string[]>(() =>
    loadStoredIds(FAVORITES_STORAGE_KEY),
  );
  const [notifiedNumberIds, setNotifiedNumberIds] = useState<string[]>(() =>
    loadStoredIds(NOTIFIED_NUMBERS_KEY),
  );
  const [isSubscribingAlerts, setIsSubscribingAlerts] = useState<boolean>(false);
  const [alertStatusMessage, setAlertStatusMessage] = useState<string | null>(null);

  const [selectedCountryId, setSelectedCountryId] = useState<string>('');
  const [selectedNumberId, setSelectedNumberId] = useState<string>('');

  const [messages, setMessages] = useState<SmsMessage[]>([]);
  const [isLoadingMessages, setIsLoadingMessages] = useState<boolean>(false);
  const [messagesError, setMessagesError] = useState<string | null>(null);
  const [isLiveConnected, setIsLiveConnected] = useState<boolean>(false);
  const [lastArrivedMessageId, setLastArrivedMessageId] = useState<string | null>(null);
  const [copiedNumberId, setCopiedNumberId] = useState<string | null>(null);
  const [mobileTab, setMobileTab] = useState<MobileTab>('countries');

  const notifiedSetRef = useRef<Set<string>>(new Set(notifiedNumberIds));
  useEffect(() => {
    notifiedSetRef.current = new Set(notifiedNumberIds);
  }, [notifiedNumberIds]);

  // Load live connected directory & message counts from Express API
  useEffect(() => {
    let active = true;
    setIsLoadingDirectory(true);
    fetch('/api/directory')
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error('Directory fetch failed'))))
      .then((data: { countries?: Country[]; messageCounts?: Record<string, number> }) => {
        if (!active) return;
        const nextCountries = Array.isArray(data.countries) ? data.countries : [];
        setCountries(nextCountries);
        if (data.messageCounts) {
          setMessageCounts(data.messageCounts);
        }
        if (nextCountries.length > 0) {
          setSelectedCountryId((prev) =>
            nextCountries.some((c) => c.id === prev) ? prev : nextCountries[0].id,
          );
          setSelectedNumberId((prev) => {
            const exists = nextCountries.some((c) => c.numbers.some((n) => n.id === prev));
            return exists ? prev : nextCountries[0].numbers[0]?.id ?? '';
          });
        }
      })
      .catch(() => {
        if (!active) return;
        setMessagesError('تعذر تحميل قائمة الأرقام المتصلة حالياً، حاول تحديث الصفحة.');
      })
      .finally(() => {
        if (active) setIsLoadingDirectory(false);
      });

    return () => {
      active = false;
    };
  }, []);

  // Persist favorites and alert subscriptions
  useEffect(() => {
    try {
      window.localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(favoriteNumberIds));
    } catch {
      // Ignore storage quota errors
    }
  }, [favoriteNumberIds]);

  useEffect(() => {
    try {
      window.localStorage.setItem(NOTIFIED_NUMBERS_KEY, JSON.stringify(notifiedNumberIds));
    } catch {
      // Ignore storage quota errors
    }
  }, [notifiedNumberIds]);

  const filteredCountries = useMemo(
    () =>
      filterCountries(countries, {
        search,
        region,
        favoriteNumberIds,
      }),
    [countries, search, region, favoriteNumberIds],
  );

  // Keep selectedCountryId valid when filters narrow the list
  const activeCountry = useMemo(() => {
    const found = filteredCountries.find((c) => c.id === selectedCountryId);
    return found ?? filteredCountries[0] ?? null;
  }, [filteredCountries, selectedCountryId]);

  const activeNumber = useMemo(() => {
    if (!activeCountry) return null;
    const found = activeCountry.numbers.find((n) => n.id === selectedNumberId);
    return found ?? activeCountry.numbers[0] ?? null;
  }, [activeCountry, selectedNumberId]);

  // Clear per-number status message when switching numbers
  useEffect(() => {
    setAlertStatusMessage(null);
  }, [activeNumber?.id]);

  // Fetch messages when activeNumber changes or user refreshes
  const fetchMessages = useCallback(async (numberId: string, forceRefresh = false) => {
    setIsLoadingMessages(true);
    setMessagesError(null);
    try {
      const qs = forceRefresh ? '?refresh=1' : '';
      const res = await fetch(`/api/numbers/${encodeURIComponent(numberId)}/messages${qs}`);
      if (!res.ok) {
        throw new Error('تعذر تحميل الرسائل لهذا الرقم');
      }
      const data: { messages: SmsMessage[]; totalCount: number } = await res.json();
      setMessages(data.messages);
      setMessageCounts((prev) => ({ ...prev, [numberId]: data.totalCount }));
    } catch {
      setMessagesError('تعذر الاتصال بالخادم لتحديث الرسائل، حاول مرة أخرى.');
    } finally {
      setIsLoadingMessages(false);
    }
  }, []);

  useEffect(() => {
    if (!activeNumber) {
      setMessages([]);
      setIsLoadingMessages(false);
      setIsLiveConnected(false);
      return;
    }
    fetchMessages(activeNumber.id);

    const es = new EventSource(`/api/numbers/${encodeURIComponent(activeNumber.id)}/stream`);
    es.addEventListener('connected', () => {
      setIsLiveConnected(true);
    });
    es.addEventListener('sms', (evt) => {
      try {
        const parsed = JSON.parse((evt as MessageEvent).data) as {
          message: SmsMessage;
          totalCount: number;
        };
        if (!parsed?.message) return;

        let isNewItem = false;
        setMessages((prev) => {
          if (prev.some((m) => m.id === parsed.message.id)) return prev;
          isNewItem = true;
          return [parsed.message, ...prev];
        });
        setMessageCounts((prev) => ({
          ...prev,
          [activeNumber.id]: parsed.totalCount,
        }));
        setLastArrivedMessageId(parsed.message.id);
        window.setTimeout(() => {
          setLastArrivedMessageId((curr) => (curr === parsed.message.id ? null : curr));
        }, 4500);

        // Fire phone sound + vibration + local notification if alerts are active
        if (isNewItem && notifiedSetRef.current.has(activeNumber.id)) {
          playOtpAlertChime();
          triggerDeviceVibration();
          const title = parsed.message.otpCode
            ? `وصل كود التفعيل ${parsed.message.otpCode} · ${parsed.message.sender}`
            : `رسالة جديدة من ${parsed.message.sender}`;
          void showSystemNotification(title, parsed.message.body, `sms-${parsed.message.id}`);
        }
      } catch {
        // Ignore malformed SSE payload
      }
    });
    es.onerror = () => {
      setIsLiveConnected(false);
    };

    return () => {
      es.close();
      setIsLiveConnected(false);
    };
  }, [activeNumber, fetchMessages]);

  const handleToggleAlerts = async (numberId: string) => {
    const currentlyEnabled = notifiedNumberIds.includes(numberId);
    if (currentlyEnabled) {
      setNotifiedNumberIds((prev) => prev.filter((id) => id !== numberId));
      setAlertStatusMessage('تم إيقاف إشعارات الهاتف لهذا الرقم.');
      void unsubscribeNumberFromWebPush(numberId);
      return;
    }

    setIsSubscribingAlerts(true);
    setAlertStatusMessage(null);
    try {
      if (typeof window !== 'undefined' && 'Notification' in window) {
        const perm =
          Notification.permission === 'default'
            ? await Notification.requestPermission()
            : Notification.permission;

        if (perm === 'denied') {
          setAlertStatusMessage(
            'تم حظر الإشعارات في المتصفح — فعّل الإذن من إعدادات الموقع في شريط العنوان.',
          );
          return;
        }
      }

      const pushResult = await subscribeNumberToWebPush(numberId);
      setNotifiedNumberIds((prev) => (prev.includes(numberId) ? prev : [...prev, numberId]));
      playOtpAlertChime();
      triggerDeviceVibration();

      if (pushResult.ok) {
        setAlertStatusMessage(
          'تم ربط إشعارات الهاتف بنجاح — سيصلك تنبيه فوري حتى لو أغلقت الصفحة.',
        );
      } else {
        setAlertStatusMessage(
          'تم تفعيل التنبيه الصوتي والاهتزاز والإشعار الفوري عند بقاء المتصفح مفتوحاً.',
        );
      }

      void showSystemNotification(
        'أرقامي — الإشعارات مفعّلة بنجاح',
        'سيصلك تنبيه فوري على هاتفك بمجرد وصول أي رمز تفعيل لهذا الرقم.',
        `enabled-${numberId}`,
      );
    } finally {
      setIsSubscribingAlerts(false);
    }
  };

  const handleTestNotification = async (numberId: string) => {
    playOtpAlertChime();
    triggerDeviceVibration();

    let sentServerPush = false;
    if ('serviceWorker' in navigator) {
      try {
        const reg = await navigator.serviceWorker.getRegistration();
        const sub = await reg?.pushManager?.getSubscription();
        if (sub) {
          const res = await fetch('/api/push/test', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ numberId, subscription: sub.toJSON() }),
          });
          sentServerPush = res.ok;
        }
      } catch {
        // Fallback to local notification below
      }
    }

    if (!sentServerPush) {
      const shown = await showSystemNotification(
        'أرقامي — تجربة الإشعار الفوري',
        'الإشعارات تعمل بنجاح! ستظهر رموز التفعيل القادمة بنفس هذه الطريقة.',
        `test-${numberId}`,
      );
      setAlertStatusMessage(
        shown
          ? 'تم إرسال إشعار تجريبي إلى جهازك الآن.'
          : 'تم تشغيل الصوت والاهتزاز — تأكد من السماح بالإشعارات في المتصفح.',
      );
    } else {
      setAlertStatusMessage('تم إرسال إشعار Push تجريبي إلى هاتفك الآن.');
    }
  };

  const handleSelectRegion = (nextRegion: RegionFilter) => {
    setRegion(nextRegion);
    if (nextRegion === 'favorites') {
      setMobileTab('countries');
    }
  };

  const handleSelectCountry = (countryId: string) => {
    setSelectedCountryId(countryId);
    const target = filteredCountries.find((c) => c.id === countryId);
    if (target && target.numbers.length > 0) {
      setSelectedNumberId(target.numbers[0].id);
    }
    setMobileTab('numbers');
  };

  const handleSelectNumber = (numberId: string) => {
    setSelectedNumberId(numberId);
    setMobileTab('inbox');
  };

  const handleCopyNumber = async (num: VirtualNumber) => {
    try {
      await navigator.clipboard.writeText(num.e164);
    } catch {
      // Clipboard may be restricted in headless contexts
    }
    setCopiedNumberId(num.id);
    window.setTimeout(() => {
      setCopiedNumberId((prev) => (prev === num.id ? null : prev));
    }, 2000);
  };

  const handleToggleFavorite = (numberId: string) => {
    setFavoriteNumberIds((prev) =>
      prev.includes(numberId) ? prev.filter((id) => id !== numberId) : [...prev, numberId],
    );
  };

  const handlePickRandomNumber = () => {
    const pool = countries.flatMap((c) => c.numbers.map((n) => ({ country: c, num: n })));
    if (pool.length === 0) return;
    const picked = pool[Math.floor(Math.random() * pool.length)];
    setRegion('all');
    setSearch('');
    setSelectedCountryId(picked.country.id);
    setSelectedNumberId(picked.num.id);
    setMobileTab('inbox');
  };

  const handleMobileTabChange = (tab: MobileTab) => {
    setMobileTab(tab);
    if (tab === 'favorites') {
      setRegion('favorites');
    } else if (region === 'favorites') {
      setRegion('all');
    }
  };

  const handleResetFilters = () => {
    setSearch('');
    setRegion('all');
    setSelectedPlatform('all');
  };

  const counts = useMemo(() => {
    const arab = countries.filter((c) => c.region === 'arab').length;
    const foreign = countries.filter((c) => c.region === 'foreign').length;
    const totalNumbers = countries.reduce((acc, c) => acc + c.numbers.length, 0);
    return {
      all: countries.length,
      arab,
      foreign,
      favorites: favoriteNumberIds.length,
      totalNumbers,
    };
  }, [countries, favoriteNumberIds]);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 pb-20 lg:pb-0">
      <Header
        activeRegion={region}
        onSelectRegion={handleSelectRegion}
        onPickRandomNumber={handlePickRandomNumber}
      />

      <HeroStrip
        search={search}
        onSearchChange={setSearch}
        region={region}
        onRegionChange={handleSelectRegion}
        selectedPlatform={selectedPlatform}
        onSelectPlatform={setSelectedPlatform}
        counts={counts}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-5 sm:py-6">
        {region === 'favorites' && favoriteNumberIds.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-8 sm:p-12 text-center max-w-xl mx-auto">
            <h2 className="font-display text-lg font-bold text-slate-900">
              قائمة المفضلة فارغة حالياً
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              اضغط على أيقونة النجمة بجانب أي رقم لحفظه والرجوع إليه سريعاً.
            </p>
            <button
              type="button"
              onClick={handleResetFilters}
              className="mt-5 min-h-[44px] px-5 py-2 text-sm font-semibold text-white bg-teal-600 hover:bg-teal-700 rounded-xl transition-colors"
            >
              استعراض جميع الدول والأرقام
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* Countries Sidebar Column */}
            <div
              className={`lg:col-span-4 ${
                mobileTab === 'countries' || mobileTab === 'favorites' ? 'block' : 'hidden lg:block'
              }`}
            >
              <CountryList
                countries={filteredCountries}
                selectedCountryId={activeCountry?.id ?? ''}
                region={region}
                isLoading={isLoadingDirectory}
                onSelectCountry={handleSelectCountry}
                onResetFilters={handleResetFilters}
              />
            </div>

            {/* Workspace Column: Selected Country Numbers + Live SMS Inbox */}
            <div
              className={`lg:col-span-8 space-y-5 ${
                mobileTab === 'numbers' || mobileTab === 'inbox' ? 'block' : 'hidden lg:block'
              }`}
            >
              <div className={mobileTab === 'numbers' ? 'block' : 'hidden lg:block'}>
                <NumberList
                  country={activeCountry}
                  selectedNumberId={activeNumber?.id ?? ''}
                  favoriteNumberIds={favoriteNumberIds}
                  messageCounts={messageCounts}
                  copiedNumberId={copiedNumberId}
                  onSelectNumber={handleSelectNumber}
                  onCopyNumber={handleCopyNumber}
                  onToggleFavorite={handleToggleFavorite}
                  onBackToCountries={() => setMobileTab('countries')}
                />
              </div>

              <div className={mobileTab === 'inbox' ? 'block' : 'hidden lg:block'}>
                <SmsInbox
                  country={activeCountry}
                  selectedNumber={activeNumber}
                  messages={messages}
                  isLoading={isLoadingMessages}
                  error={messagesError}
                  selectedPlatform={selectedPlatform}
                  isFavorite={
                    activeNumber ? favoriteNumberIds.includes(activeNumber.id) : false
                  }
                  isAlertsEnabled={
                    activeNumber ? notifiedNumberIds.includes(activeNumber.id) : false
                  }
                  isSubscribingAlerts={isSubscribingAlerts}
                  alertStatusMessage={alertStatusMessage}
                  copiedNumberId={copiedNumberId}
                  isLiveConnected={isLiveConnected}
                  lastArrivedMessageId={lastArrivedMessageId}
                  onRefresh={() => activeNumber && fetchMessages(activeNumber.id, true)}
                  onCopyNumber={handleCopyNumber}
                  onToggleFavorite={handleToggleFavorite}
                  onToggleAlerts={handleToggleAlerts}
                  onTestNotification={handleTestNotification}
                  onBackToNumbers={() => setMobileTab('numbers')}
                />
              </div>
            </div>
          </div>
        )}
      </main>

      <footer className="bg-white border-t border-slate-200 py-5 px-4 sm:px-6 text-center text-xs text-slate-500">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
          <p>أرقامي — أرقام مجانية متصلة لاستقبال رسائل التفعيل مباشرة داخل الموقع</p>
          <p className="text-slate-400">مجاني بالكامل · إشعارات فورية · متوافق مع الهاتف</p>
        </div>
      </footer>

      <MobileBottomNav
        activeTab={mobileTab}
        onSelectTab={handleMobileTabChange}
        inboxCount={messages.length}
        favoritesCount={favoriteNumberIds.length}
      />

      <OfflineIndicator />
    </div>
  );
}
