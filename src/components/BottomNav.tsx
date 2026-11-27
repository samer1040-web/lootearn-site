import { useApp } from '@/context/AppContext';
import { Swords, Wallet, HandCoins, Users, User } from 'lucide-react';

export default function BottomNav() {
  const { page, navigate } = useApp();

  const allTabs = [
    { id: 'games', label: 'Games', icon: Swords },
    { id: 'cashout', label: 'Cashout', icon: Wallet },
    { id: 'earn', label: 'Earn', icon: HandCoins },
    { id: 'affiliates', label: 'Affiliates', icon: Users },
    { id: 'profile', label: 'Profile', icon: User },
  ];

  const isTelegram = typeof window !== 'undefined' && (
    !!(window as any).Telegram?.WebApp?.initData || 
    new URLSearchParams(window.location.search).get('app') === 'games' ||
    sessionStorage.getItem('isTelegramApp') === 'true'
  );
  
  // إخفاء الأزرار غير المرغوبة في تليجرام (يبقى Games و Cashout)
  const tabs = isTelegram ? allTabs.filter(t => t.id === 'games' || t.id === 'cashout') : allTabs;

  return (
    <nav className="fixed bottom-0 w-full bg-[#0a0a0a] border-t border-gray-800 flex justify-around items-center pb-safe pt-2 h-16 z-50 md:bottom-6 md:max-w-xl md:mx-auto md:rounded-2xl md:border md:h-20 md:shadow-[0_10px_40px_rgba(0,0,0,0.8)] md:px-6">
      {tabs.map((tab) => {
        const Icon = tab.icon;
        const isActive = page === tab.id;

        return (
          <button
            key={tab.id}
            onClick={() => navigate(tab.id)}
            className={`flex flex-col items-center justify-center w-full h-full space-y-1 md:space-y-2 transition-colors ${
              isActive ? 'text-orange-500' : 'text-gray-400 hover:text-white'
            }`}
          >
            <Icon className={`h-6 w-6 md:h-8 md:w-8 ${isActive ? 'fill-orange-500/20' : ''}`} />
            <span className="text-[10px] md:text-xs font-medium">{tab.label}</span>
          </button>
        );
      })}
    </nav>
  );
}