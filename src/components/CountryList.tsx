import { ChevronLeft, Globe2 } from 'lucide-react';
import type { Country, RegionFilter } from '../utils/smsLogic';

interface CountryListProps {
  countries: Country[];
  selectedCountryId: string;
  region: RegionFilter;
  isLoading?: boolean;
  onSelectCountry: (countryId: string) => void;
  onResetFilters: () => void;
}

export function CountryList({
  countries,
  selectedCountryId,
  region,
  isLoading = false,
  onSelectCountry,
  onResetFilters,
}: CountryListProps) {
  return (
    <section
      aria-label="قائمة الدول المتاحة"
      className="bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col lg:max-h-[680px]"
    >
      <div className="px-4 py-3.5 border-b border-slate-100 flex items-center justify-between gap-2 bg-slate-50/70">
        <div className="flex items-center gap-2">
          <Globe2 className="w-4 h-4 text-teal-700 shrink-0" aria-hidden="true" />
          <h2 className="font-display text-sm sm:text-base font-bold text-slate-900">
            الدول المتاحة
          </h2>
        </div>
        <span className="text-xs text-slate-500 tabular-nums">
          {countries.length} دولة
        </span>
      </div>

      {isLoading ? (
        <div className="p-4 space-y-3" aria-busy="true" aria-label="جاري تحميل الدول والأرقام المتصلة">
          {[1, 2, 3, 4, 5].map((row) => (
            <div
              key={row}
              className="h-14 rounded-xl bg-slate-100 animate-pulse"
            />
          ))}
        </div>
      ) : countries.length === 0 ? (
        <div className="p-8 text-center flex flex-col items-center justify-center gap-3">
          {region === 'arab' ? (
            <>
              <p className="text-sm font-medium text-slate-800">
                لا تتوفر أرقام عربية مجانية متصلة حالياً
              </p>
              <p className="text-xs text-slate-500 max-w-xs leading-relaxed">
                الأرقام المجانية النشطة الآن تغطي عشرات الدول الأوروبية والأمريكية والآسيوية وتستقبل رسائل التفعيل مباشرة خلال ثوانٍ.
              </p>
              <button
                type="button"
                onClick={onResetFilters}
                className="min-h-[44px] px-4 py-2 text-xs font-semibold text-white bg-teal-600 hover:bg-teal-700 rounded-xl transition-colors"
              >
                عرض الأرقام المجانية المتصلة الآن
              </button>
            </>
          ) : (
            <>
              <p className="text-sm font-medium text-slate-700">
                لا توجد دول مطابقة لبحثك الحالي
              </p>
              <p className="text-xs text-slate-500">
                جرّب البحث باسم دولة آخر أو إعادة ضبط التصفية.
              </p>
              <button
                type="button"
                onClick={onResetFilters}
                className="min-h-[44px] px-4 py-2 text-xs font-semibold text-white bg-teal-600 hover:bg-teal-700 rounded-xl transition-colors"
              >
                عرض جميع الدول
              </button>
            </>
          )}
        </div>
      ) : (
        <div className="divide-y divide-slate-100 overflow-y-auto custom-scroll">
          {countries.map((country) => {
            const isSelected = country.id === selectedCountryId;
            return (
              <button
                key={country.id}
                type="button"
                onClick={() => onSelectCountry(country.id)}
                aria-current={isSelected ? 'true' : undefined}
                className={`w-full min-h-[60px] px-4 py-3 flex items-center justify-between gap-3 text-right transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-teal-600 ${
                  isSelected
                    ? 'bg-teal-50/80 text-slate-900'
                    : 'bg-white hover:bg-slate-50 text-slate-800'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className="w-9 h-9 rounded-xl bg-slate-100 border border-slate-200/80 flex items-center justify-center text-xl shrink-0"
                    aria-hidden="true"
                  >
                    {country.flag}
                  </span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span
                        className={`text-sm font-semibold truncate ${
                          isSelected ? 'text-teal-900' : 'text-slate-900'
                        }`}
                      >
                        {country.nameAr}
                      </span>
                      <span
                        dir="ltr"
                        className="text-xs font-mono tabular-nums text-slate-500 shrink-0"
                      >
                        {country.dialCode}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5 tabular-nums truncate">
                      {country.region === 'arab' ? 'دولة عربية' : 'متصل الآن'}
                      <span aria-hidden="true"> · </span>
                      {country.numbers.length} أرقام مجانية
                    </p>
                  </div>
                </div>

                <ChevronLeft
                  className={`w-4 h-4 shrink-0 transition-transform ${
                    isSelected ? 'text-teal-700 -translate-x-0.5' : 'text-slate-400'
                  }`}
                  aria-hidden="true"
                />
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}
