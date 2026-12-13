import { Globe2, Inbox, Phone, Star } from 'lucide-react';

export type MobileTab = 'countries' | 'numbers' | 'inbox' | 'favorites';

interface MobileBottomNavProps {
  activeTab: MobileTab;
  onSelectTab: (tab: MobileTab) => void;
  inboxCount: number;
  favoritesCount: number;
}

export function MobileBottomNav({
  activeTab,
  onSelectTab,
  inboxCount,
  favoritesCount,
}: MobileBottomNavProps) {
  const tabs: Array<{
    id: MobileTab;
    label: string;
    icon: typeof Globe2;
    badge?: number;
  }> = [
    { id: 'countries', label: 'الدول', icon: Globe2 },
    { id: 'numbers', label: 'الأرقام', icon: Phone },
    { id: 'inbox', label: 'الرسائل', icon: Inbox, badge: inboxCount },
    { id: 'favorites', label: 'المفضلة', icon: Star, badge: favoritesCount },
  ];

  return (
    <nav
      aria-label="التنقل السريع للهاتف"
      className="fixed bottom-0 left-0 right-0 z-40 h-[60px] lg:hidden bg-white/95 backdrop-blur-md border-t border-slate-200"
    >
      <div className="grid grid-cols-4 h-full max-w-lg mx-auto">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onSelectTab(tab.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors relative focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-teal-600 ${
                isActive ? 'text-teal-700 font-semibold' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <div className="relative">
                <Icon className="w-5 h-5" aria-hidden="true" />
                {typeof tab.badge === 'number' && tab.badge > 0 && (
                  <span className="absolute -top-1.5 -left-2.5 min-w-[16px] h-4 px-1 rounded-full bg-teal-600 text-white text-[10px] font-mono tabular-nums flex items-center justify-center leading-none">
                    {tab.badge > 99 ? '99+' : tab.badge}
                  </span>
                )}
              </div>
              <span className="whitespace-nowrap">{tab.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
