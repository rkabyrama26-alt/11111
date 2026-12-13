import { useState } from 'react';
import {
  ArrowRight,
  Bell,
  BellRing,
  Check,
  Copy,
  Inbox,
  Radio,
  RefreshCw,
  Star,
} from 'lucide-react';
import {
  formatRelativeTimeAr,
  type Country,
  type SmsMessage,
  type SocialPlatformId,
  type VirtualNumber,
} from '../utils/smsLogic';

interface SmsInboxProps {
  country: Country | null;
  selectedNumber: VirtualNumber | null;
  messages: SmsMessage[];
  isLoading: boolean;
  error: string | null;
  selectedPlatform: SocialPlatformId;
  isFavorite: boolean;
  isAlertsEnabled: boolean;
  isSubscribingAlerts?: boolean;
  alertStatusMessage?: string | null;
  copiedNumberId: string | null;
  isLiveConnected: boolean;
  lastArrivedMessageId: string | null;
  onRefresh: () => void;
  onCopyNumber: (num: VirtualNumber) => void;
  onToggleFavorite: (numberId: string) => void;
  onToggleAlerts: (numberId: string) => void;
  onTestNotification: (numberId: string) => void;
  onBackToNumbers?: () => void;
}

export function SmsInbox({
  country,
  selectedNumber,
  messages,
  isLoading,
  error,
  selectedPlatform,
  isFavorite,
  isAlertsEnabled,
  isSubscribingAlerts = false,
  alertStatusMessage = null,
  copiedNumberId,
  isLiveConnected,
  lastArrivedMessageId,
  onRefresh,
  onCopyNumber,
  onToggleFavorite,
  onToggleAlerts,
  onTestNotification,
  onBackToNumbers,
}: SmsInboxProps) {
  const [copiedOtpId, setCopiedOtpId] = useState<string | null>(null);

  const visibleMessages =
    selectedPlatform === 'all'
      ? messages
      : messages.filter((msg) => msg.platformId === selectedPlatform);

  const handleCopyOtp = async (msg: SmsMessage) => {
    if (!msg.otpCode) return;
    try {
      await navigator.clipboard.writeText(msg.otpCode);
    } catch {
      // Fallback ignored if clipboard blocked in headless context
    }
    setCopiedOtpId(msg.id);
    window.setTimeout(() => {
      setCopiedOtpId((current) => (current === msg.id ? null : current));
    }, 2000);
  };

  if (!selectedNumber || !country) {
    return (
      <section
        aria-label="صندوق الرسائل الوارد"
        className="bg-white border border-slate-200 rounded-2xl p-8 text-center"
      >
        <Inbox className="w-8 h-8 text-slate-400 mx-auto mb-3" aria-hidden="true" />
        <h2 className="font-display text-base font-bold text-slate-900">
          اختر رقماً لعرض الرسائل الواردة
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          ستظهر جميع رسائل التفعيل وأكواد التحقق هنا فور وصولها.
        </p>
      </section>
    );
  }

  const isNumberCopied = copiedNumberId === selectedNumber.id;

  return (
    <section
      aria-label="صندوق الرسائل الوارد"
      className="bg-white border border-slate-200 rounded-2xl overflow-hidden"
    >
      {/* Selected Number Header */}
      <div className="p-4 sm:p-5 border-b border-slate-100 bg-slate-50/70 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-3 min-w-0">
            {onBackToNumbers && (
              <button
                type="button"
                onClick={onBackToNumbers}
                aria-label="العودة إلى الأرقام"
                className="lg:hidden min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 shrink-0"
              >
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
            <div className="min-w-0">
              <div className="flex items-center flex-wrap gap-x-2 gap-y-0.5 text-xs text-slate-500">
                <span aria-hidden="true">{country.flag}</span>
                <span>{country.nameAr}</span>
                <span aria-hidden="true">·</span>
                <span className="text-slate-600 font-medium">{selectedNumber.addedLabel}</span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 text-teal-700 font-medium">
                  <Radio className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{isLiveConnected ? 'استقبال فوري (كل 1.5 ثانية)' : 'جاري الاتصال المباشر'}</span>
                </span>
              </div>
              <p className="mt-1 text-right">
                <span
                  dir="ltr"
                  className="inline-block font-mono tabular-nums text-xl sm:text-2xl font-bold text-slate-900"
                >
                  {selectedNumber.displayNumber}
                </span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 flex-wrap sm:flex-nowrap">
            <button
              type="button"
              onClick={() => onCopyNumber(selectedNumber)}
              className={`min-h-[44px] flex-1 sm:flex-initial px-4 py-2 text-sm font-semibold rounded-xl transition-colors flex items-center justify-center gap-2 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 ${
                isNumberCopied
                  ? 'bg-teal-600 text-white'
                  : 'bg-slate-900 text-white hover:bg-slate-800'
              }`}
            >
              {isNumberCopied ? (
                <>
                  <Check className="w-4 h-4" aria-hidden="true" />
                  <span>تم نسخ الرقم</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" aria-hidden="true" />
                  <span>نسخ الرقم</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => onToggleAlerts(selectedNumber.id)}
              disabled={isSubscribingAlerts}
              aria-pressed={isAlertsEnabled}
              className={`min-h-[44px] px-3.5 py-2 text-sm font-medium rounded-xl border transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 disabled:opacity-60 ${
                isAlertsEnabled
                  ? 'bg-teal-50 border-teal-600 text-teal-800 hover:bg-teal-100'
                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              {isAlertsEnabled ? (
                <>
                  <BellRing className="w-4 h-4 text-teal-700 shrink-0" aria-hidden="true" />
                  <span>الإشعارات مفعّلة</span>
                </>
              ) : (
                <>
                  <Bell className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>إشعارات الهاتف</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onRefresh}
              disabled={isLoading}
              aria-label="تحديث الرسائل الواردة"
              className="min-h-[44px] px-3.5 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-xl transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 disabled:opacity-60"
            >
              <RefreshCw
                className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>تحديث</span>
            </button>

            <button
              type="button"
              onClick={() => onToggleFavorite(selectedNumber.id)}
              aria-label={isFavorite ? 'إزالة من المفضلة' : 'حفظ في المفضلة'}
              aria-pressed={isFavorite}
              className={`min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 ${
                isFavorite
                  ? 'bg-amber-50 border-amber-300 text-amber-600'
                  : 'bg-white border-slate-200 text-slate-500 hover:text-slate-800'
              }`}
            >
              <Star className={`w-4 h-4 ${isFavorite ? 'fill-amber-500' : ''}`} />
            </button>
          </div>
        </div>

        {(isAlertsEnabled || alertStatusMessage) && (
          <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl bg-white border border-slate-200/80 text-xs">
            <span className="text-slate-700">
              {alertStatusMessage ||
                'إشعارات الهاتف الفورية مفعّلة لهذا الرقم — سيصلك تنبيه فور وصول أي رمز.'}
            </span>
            {isAlertsEnabled && (
              <button
                type="button"
                onClick={() => onTestNotification(selectedNumber.id)}
                className="min-h-[32px] px-2.5 py-1 font-semibold text-teal-800 bg-teal-50 hover:bg-teal-100 rounded-lg transition-colors whitespace-nowrap"
              >
                تجربة الإشعار
              </button>
            )}
          </div>
        )}
      </div>

      {/* Inbox Messages Feed */}
      <div className="p-4 sm:p-5">
        <div className="flex items-center justify-between gap-3 mb-3">
          <h3 className="font-display text-sm font-bold text-slate-900">
            الرسائل الواردة
          </h3>
          <span className="text-xs text-slate-500 tabular-nums">
            {visibleMessages.length} رسالة
          </span>
        </div>

        {error && (
          <div
            role="alert"
            className="p-4 rounded-xl border border-red-200 bg-red-50 text-red-800 text-sm flex items-center justify-between gap-3 mb-4"
          >
            <span>{error}</span>
            <button
              type="button"
              onClick={onRefresh}
              className="px-3 py-1.5 text-xs font-semibold bg-white border border-red-200 rounded-lg hover:bg-red-100 whitespace-nowrap"
            >
              إعادة المحاولة
            </button>
          </div>
        )}

        {isLoading ? (
          <div className="space-y-3" aria-busy="true" aria-label="جاري تحميل الرسائل">
            {[1, 2].map((item) => (
              <div
                key={item}
                className="p-4 rounded-xl border border-slate-100 bg-slate-50 animate-pulse space-y-2.5"
              >
                <div className="flex justify-between">
                  <div className="h-4 w-24 bg-slate-200 rounded" />
                  <div className="h-3 w-16 bg-slate-200 rounded" />
                </div>
                <div className="h-4 w-3/4 bg-slate-200 rounded" />
              </div>
            ))}
          </div>
        ) : visibleMessages.length === 0 ? (
          <div className="py-12 px-4 text-center border border-dashed border-slate-200 rounded-xl bg-slate-50/50">
            <Inbox className="w-8 h-8 text-slate-400 mx-auto mb-2.5" aria-hidden="true" />
            <p className="text-sm font-semibold text-slate-800">
              في انتظار وصول رسالة التفعيل...
            </p>
            <p className="mt-1 text-xs text-slate-500 max-w-sm mx-auto">
              عند طلب الرمز على هذا الرقم، ستظهر الرسالة هنا مباشرة فور وصولها.
            </p>
          </div>
        ) : (
          <div className="space-y-3" data-testid="sms-messages-list" aria-live="polite">
            {visibleMessages.map((msg) => {
              const isOtpCopied = copiedOtpId === msg.id;
              const isJustArrived = lastArrivedMessageId === msg.id;
              const ageMs = Math.max(0, Date.now() - msg.receivedAt);
              const isFreshCode = isJustArrived || ageMs < 2 * 60 * 1000;
              const isOlderCode = ageMs > 5 * 60 * 1000;
              return (
                <article
                  key={msg.id}
                  className={`p-4 rounded-xl border transition-colors ${
                    isFreshCode
                      ? 'border-teal-500 bg-teal-50/50'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <div className="flex items-center flex-wrap gap-x-2 gap-y-0.5 text-xs">
                      <span className="font-semibold text-slate-900 text-sm">
                        {msg.sender}
                      </span>
                      <span aria-hidden="true" className="text-slate-300">
                        ·
                      </span>
                      <span
                        className={`tabular-nums ${
                          isFreshCode ? 'text-teal-700 font-semibold' : 'text-slate-500'
                        }`}
                      >
                        {isJustArrived
                          ? 'وصلت الآن · صالح'
                          : isFreshCode
                            ? `${formatRelativeTimeAr(msg.receivedAt)} · حديث`
                            : isOlderCode
                              ? `${formatRelativeTimeAr(msg.receivedAt)} · قديمة`
                              : formatRelativeTimeAr(msg.receivedAt)}
                      </span>
                    </div>

                    {msg.otpCode && (
                      <button
                        type="button"
                        onClick={() => handleCopyOtp(msg)}
                        aria-label={`نسخ كود التفعيل ${msg.otpCode}`}
                        className={`min-h-[36px] px-3 py-1 text-xs font-semibold rounded-lg border transition-colors flex items-center gap-1.5 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 ${
                          isOtpCopied
                            ? 'bg-teal-600 border-teal-600 text-white'
                            : 'bg-teal-50 border-teal-200 text-teal-800 hover:bg-teal-100'
                        }`}
                      >
                        {isOtpCopied ? (
                          <>
                            <Check className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>تم نسخ الكود</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>نسخ الكود:</span>
                            <span dir="ltr" className="font-mono tabular-nums font-bold">
                              {msg.otpCode}
                            </span>
                          </>
                        )}
                      </button>
                    )}
                  </div>

                  <p className="text-sm text-slate-700 leading-relaxed break-words">
                    {msg.body}
                  </p>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
