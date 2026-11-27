import { useEffect } from 'react';
import { useApp, AppProvider } from '@/context/AppContext';
import TopBar from '@/components/TopBar';
import BottomNav from '@/components/BottomNav';
import Home from '@/pages/Home';
import SignIn from '@/pages/SignIn';
import SignUp from '@/pages/SignUp';
import Earn from '@/pages/Earn';
import Cashout from '@/pages/Cashout';
import Affiliates from '@/pages/Affiliates';
import Profile from '@/pages/Profile';
import TasksHistory from '@/pages/TasksHistory';
import Admin from '@/pages/Admin';
import ChatWidget from '@/components/ChatWidget';
import QuizGame from '@/pages/QuizGame';
import TelegramGame from '@/pages/TelegramGame'; 
import NotificationHandler from '@/components/NotificationHandler';
import { Swords, Wallet, User } from 'lucide-react';

function Pages() {
  const { page, user } = useApp();
  const isTelegram = typeof window !== 'undefined' && (
    !!(window as any).Telegram?.WebApp?.initData || 
    new URLSearchParams(window.location.search).get('app') === 'games'
  );

  switch (page) {
    case 'home': return user ? <Home /> : <SignIn />;
    case 'signin': return <SignIn />;
    case 'signup': return <SignUp />;
    case 'earn': return user ? <Earn /> : <SignIn />;
    case 'cashout': return user ? <Cashout /> : <SignIn />;
    case 'games': return isTelegram ? <TelegramGame /> : (user ? <QuizGame /> : <SignIn />);
    case 'affiliates': return user ? <Affiliates /> : <SignIn />;
    case 'profile': return user ? <Profile /> : <SignIn />;
    case 'tasks': return user ? <TasksHistory /> : <SignIn />;
    // 👇 تم التعديل هنا فقط (تغيير role إلى is_admin)
    case 'admin': return (user && user.is_admin === true) ? <Admin /> : <Home />;
    default: return <Home />;
  }
}

function Shell() {
  const { page, navigate } = useApp(); 
  const isTelegram = typeof window !== 'undefined' && (
    !!(window as any).Telegram?.WebApp?.initData || 
    new URLSearchParams(window.location.search).get('app') === 'games'
  );
  
  const showTopBar = page !== 'admin' && !isTelegram; 
  const showSiteNav = page !== 'admin' && !isTelegram;

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const isTg = !!(window as any).Telegram?.WebApp?.initData || params.get('app') === 'games';
    
    if (isTg && page !== 'games' && page !== 'cashout' && page !== 'profile') {
      navigate('games');
    }
  }, [navigate, page]);

  return (
    <div className="min-h-screen bg-black text-white">
      {showTopBar && <TopBar />}
      
      <main className={isTelegram ? "pb-16" : (showSiteNav ? "pb-16 pt-16" : "")}>
        <Pages />
      </main>

      {showSiteNav && <BottomNav />}
      
      {isTelegram && (
        <div className="fixed bottom-0 left-0 right-0 bg-[#161616] border-t border-teal-500/30 flex justify-around items-center h-16 z-[100]" dir="rtl">
          <button onClick={() => navigate('games')} className={`flex flex-col items-center justify-center w-full h-full ${page === 'games' ? 'text-teal-400' : 'text-gray-400'}`}>
            <Swords className="w-5 h-5 mb-1" />
            <span className="text-[10px] font-bold">الألعاب</span>
          </button>
          <button onClick={() => navigate('cashout')} className={`flex flex-col items-center justify-center w-full h-full ${page === 'cashout' ? 'text-teal-400' : 'text-gray-400'}`}>
            <Wallet className="w-5 h-5 mb-1" />
            <span className="text-[10px] font-bold">السحب</span>
          </button>
          <button onClick={() => navigate('profile')} className={`flex flex-col items-center justify-center w-full h-full ${page === 'profile' ? 'text-teal-400' : 'text-gray-400'}`}>
            <User className="w-5 h-5 mb-1" />
            <span className="text-[10px] font-bold">الملف</span>
          </button>
        </div>
      )}
      
      <ChatWidget /> 
      {showTopBar && <NotificationHandler />}
    </div>
  );
}

export default function App() {
  return <AppProvider><Shell /></AppProvider>;
}