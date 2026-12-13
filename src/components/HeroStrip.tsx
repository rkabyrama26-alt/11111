import { Search, X } from 'lucide-react';
import { PWAInstallButton } from './PWAInstallButton';
import {
  SOCIAL_PLATFORMS,
  type RegionFilter,
  type SocialPlatformId,
} from '../utils/smsLogic';

interface HeroStripProps {
  search: string;
  onSearchChange: (value: string) => void;
  region: RegionFilter;
  onRegionChange: (region: RegionFilter) => void;
  selectedPlatform: SocialPlatformId;
  onSelectPlatform: (platform: SocialPlatformId) => void;
  counts: {
    all: number;
    arab: number;
    foreign: number;
    favorites: number;
    totalNumbers: number;
  };
}

export function HeroStrip({
  search,
  onSearchChange,
  region,
  onRegionChange,
  selectedPlatform,
  onSelectPlatform,
  counts,
}: HeroStripProps) {
  const regionTabs: Array<{ id: RegionFilter; label: string; count: number }> = [
    { id: 'all', label: 'كل الدول', count: counts.all },
    { id: 'arab', label: 'العربية', count: counts.arab },
    { id: 'foreign', label: 'الأجنبية', count: counts.foreign },
    { id: 'favorites', label: 'المفضلة', count: counts.favorites },
  ];

  return (
    <section id="top" className="bg-white border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3.5 sm:py-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3.5 sm:gap-5">
          <div className="max-w-2xl">
            <div className="flex items-center flex-wrap gap-2 mb-1">
              <p className="text-xs font-medium text-teal-700">
                مجاني بالكامل · بدون تسجيل · {counts.all} دولة و {counts.totalNumbers} رقم متصل الآن
              </p>
              <PWAInstallButton />
            </div>
            <h1 className="font-display text-xl sm:text-2xl lg:text-[1.75rem] font-bold text-slate-900 leading-snug text-balance">
              أرقام مجانية متصلة لاستقبال رسائل التفعيل فوراً
            </h1>
            <p className="hidden sm:block mt-1 text-sm text-slate-600">
              اختر الدولة، انسخ الرقم بضغطة واحدة، وتصلك رسائل التحقق داخل الموقع تلقائياً خلال ثوانٍ.
            </p>
          </div>

          {/* Search Input */}
          <div className="w-full lg:w-96 shrink-0">
            <label htmlFor="country-search" className="sr-only">
              ابحث باسم الدولة أو رمز الاتصال
            </label>
            <div className="relative flex items-center">
              <Search
                className="w-4 h-4 text-slate-400 absolute right-3.5 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="country-search"
                type="search"
                value={search}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="ابحث عن دولة أو رمز (+44، بريطانيا، أمريكا، ألمانيا)..."
                className="w-full min-h-[44px] pr-10 pl-10 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-teal-600 focus:ring-2 focus:ring-teal-600/15 transition-colors"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => onSearchChange('')}
                  aria-label="مسح البحث"
                  className="absolute left-2 w-8 h-8 flex items-center justify-center text-slate-400 hover:text-slate-700 rounded-lg"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Filter Controls Row: Region Tabs + Platform Filter */}
        <div className="mt-3.5 sm:mt-4 flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 sm:gap-3 pt-3 sm:pt-3.5 border-t border-slate-100">
          {/* Segmented Region Tabs */}
          <div
            role="tablist"
            aria-label="تصفية حسب المنطقة"
            className="grid grid-cols-4 sm:inline-flex items-center gap-1 p-1 bg-slate-100 rounded-xl"
          >
            {regionTabs.map((tab) => {
              const isActive = region === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => onRegionChange(tab.id)}
                  className={`min-h-[38px] px-2 sm:px-3 py-1.5 text-[11px] sm:text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 tabular-nums text-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 ${
                    isActive
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label} ({tab.count})
                </button>
              );
            })}
          </div>

          {/* Interactive Social Platform Filter */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 sm:pb-0">
            <span className="text-xs font-medium text-slate-500 whitespace-nowrap shrink-0 ml-1">
              التطبيق:
            </span>
            <button
              type="button"
              onClick={() => onSelectPlatform('all')}
              className={`min-h-[36px] px-2.5 sm:px-3 py-1 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 ${
                selectedPlatform === 'all'
                  ? 'bg-teal-600 text-white border-teal-600'
                  : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
              }`}
            >
              الكل
            </button>
            {SOCIAL_PLATFORMS.map((platform) => {
              const isActive = selectedPlatform === platform.id;
              return (
                <button
                  key={platform.id}
                  type="button"
                  onClick={() => onSelectPlatform(platform.id)}
                  className={`min-h-[36px] px-2.5 sm:px-3 py-1 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 ${
                    isActive
                      ? 'bg-teal-600 text-white border-teal-600'
                      : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
                  }`}
                >
                  {platform.nameAr}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
