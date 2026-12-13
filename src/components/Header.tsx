import type { RegionFilter } from '../utils/smsLogic';

interface HeaderProps {
  activeRegion: RegionFilter;
  onSelectRegion: (region: RegionFilter) => void;
  onPickRandomNumber: () => void;
}

const NAV_ITEMS: Array<{ id: RegionFilter; label: string }> = [
  { id: 'all', label: 'جميع الدول' },
  { id: 'arab', label: 'الدول العربية' },
  { id: 'foreign', label: 'الدول الأجنبية' },
  { id: 'favorites', label: 'المفضلة' },
];

export function Header({ activeRegion, onSelectRegion, onPickRandomNumber }: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 h-[52px] lg:h-16 bg-white/95 backdrop-blur-md border-b border-slate-200">
      <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <a
          href="#top"
          className="flex items-center gap-2.5 text-slate-900 font-display text-lg lg:text-xl font-bold tracking-tight whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 rounded-md"
        >
          <svg
            width="26"
            height="26"
            viewBox="0 0 28 28"
            fill="none"
            aria-hidden="true"
            className="shrink-0"
          >
            <rect width="28" height="28" rx="8" fill="#0D9488" />
            <path
              d="M8.5 9.5C8.5 8.67157 9.17157 8 10 8H18C18.8284 8 19.5 8.67157 19.5 9.5V16.5C19.5 17.3284 18.8284 18 18 18H13L9.5 21V18H10C9.17157 18 8.5 17.3284 8.5 16.5V9.5Z"
              stroke="white"
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
            <path
              d="M11.5 12.2H16.5M11.5 14.8H14.5"
              stroke="white"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
          </svg>
          <span>أرقامي</span>
        </a>

        {/* Zone 2: Concise single-line navigation links */}
        <nav aria-label="تصفية المناطق" className="hidden md:flex items-center gap-6">
          {NAV_ITEMS.map((item) => {
            const isActive = activeRegion === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectRegion(item.id)}
                className={`py-1.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 border-b-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 rounded-t ${
                  isActive
                    ? 'text-teal-700 border-teal-600'
                    : 'text-slate-600 border-transparent hover:text-slate-900'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single Primary Action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onPickRandomNumber}
            className="min-h-[38px] lg:min-h-[40px] px-3.5 lg:px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 active:scale-[0.98] rounded-lg transition-all whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-2"
          >
            رقم عشوائي مجاني
          </button>
        </div>
      </div>
    </header>
  );
}
