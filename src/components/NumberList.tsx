import { Check, Copy, Phone, Star, ArrowRight } from 'lucide-react';
import type { Country, VirtualNumber } from '../utils/smsLogic';

interface NumberListProps {
  country: Country | null;
  selectedNumberId: string;
  favoriteNumberIds: string[];
  messageCounts: Record<string, number>;
  copiedNumberId: string | null;
  onSelectNumber: (numberId: string) => void;
  onCopyNumber: (num: VirtualNumber) => void;
  onToggleFavorite: (numberId: string) => void;
  onBackToCountries?: () => void;
}

export function NumberList({
  country,
  selectedNumberId,
  favoriteNumberIds,
  messageCounts,
  copiedNumberId,
  onSelectNumber,
  onCopyNumber,
  onToggleFavorite,
  onBackToCountries,
}: NumberListProps) {
  const favSet = new Set(favoriteNumberIds);

  if (!country) {
    return (
      <section
        aria-label="أرقام الدولة"
        className="bg-white border border-slate-200 rounded-2xl p-6 text-center"
      >
        <p className="text-sm text-slate-600">
          اختر دولة من القائمة لعرض الأرقام المجانية المتاحة.
        </p>
      </section>
    );
  }

  return (
    <section
      aria-label={`أرقام ${country.nameAr}`}
      className="bg-white border border-slate-200 rounded-2xl overflow-hidden"
    >
      <div className="px-4 py-3.5 border-b border-slate-100 flex items-center justify-between gap-3 bg-slate-50/70">
        <div className="flex items-center gap-2.5 min-w-0">
          {onBackToCountries && (
            <button
              type="button"
              onClick={onBackToCountries}
              aria-label="العودة إلى قائمة الدول"
              className="lg:hidden min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
            >
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
          <span className="text-xl shrink-0" aria-hidden="true">
            {country.flag}
          </span>
          <div className="min-w-0">
            <h2 className="font-display text-sm sm:text-base font-bold text-slate-900 truncate">
              أرقام {country.nameAr} المتاحة
            </h2>
            <p className="text-xs text-slate-500 tabular-nums">
              {country.numbers.length} أرقام مجانية · اضغط على الرقم لفتح صندوق الرسائل
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 p-3 sm:p-4 lg:max-h-[340px] overflow-y-auto custom-scroll">
        {country.numbers.map((num) => {
          const isSelected = num.id === selectedNumberId;
          const isFav = favSet.has(num.id);
          const isCopied = copiedNumberId === num.id;
          const msgCount = messageCounts[num.id] ?? 0;

          return (
            <div
              key={num.id}
              className={`rounded-xl border p-3.5 transition-colors flex flex-col justify-between gap-3 ${
                isSelected
                  ? 'border-teal-600 bg-teal-50/50'
                  : 'border-slate-200 bg-white hover:border-slate-300'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <button
                  type="button"
                  onClick={() => onSelectNumber(num.id)}
                  className="text-right flex-1 min-w-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 rounded-md"
                >
                  <div className="flex items-center gap-1.5 text-slate-900">
                    <Phone
                      className={`w-3.5 h-3.5 shrink-0 ${
                        isSelected ? 'text-teal-700' : 'text-slate-400'
                      }`}
                      aria-hidden="true"
                    />
                    <span
                      dir="ltr"
                      className="font-mono tabular-nums text-sm sm:text-[15px] font-semibold truncate"
                    >
                      {num.displayNumber}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-500 tabular-nums truncate">
                    <span className="text-teal-700 font-medium">{num.addedLabel}</span>
                    <span aria-hidden="true"> · </span>
                    <span>{msgCount} رسائل</span>
                    <span aria-hidden="true"> · </span>
                    <span>مجاني</span>
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => onToggleFavorite(num.id)}
                  aria-label={
                    isFav
                      ? `إزالة الرقم ${num.displayNumber} من المفضلة`
                      : `إضافة الرقم ${num.displayNumber} إلى المفضلة`
                  }
                  aria-pressed={isFav}
                  className={`min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 ${
                    isFav
                      ? 'text-amber-500 bg-amber-50 hover:bg-amber-100'
                      : 'text-slate-400 hover:text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <Star className={`w-4 h-4 ${isFav ? 'fill-amber-500' : ''}`} />
                </button>
              </div>

              <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => onSelectNumber(num.id)}
                  className={`flex-1 min-h-[44px] px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 ${
                    isSelected
                      ? 'bg-teal-600 text-white hover:bg-teal-700'
                      : 'bg-slate-900 text-white hover:bg-slate-800'
                  }`}
                >
                  {isSelected ? 'صندوق الرسائل مفتوح' : 'عرض الرسائل'}
                </button>

                <button
                  type="button"
                  onClick={() => onCopyNumber(num)}
                  aria-label={`نسخ الرقم ${num.displayNumber}`}
                  className={`min-h-[44px] px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 ${
                    isCopied
                      ? 'bg-teal-50 border-teal-600 text-teal-800'
                      : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {isCopied ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-teal-700" aria-hidden="true" />
                      <span>تم النسخ</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>نسخ</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
