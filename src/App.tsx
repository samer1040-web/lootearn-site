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
import NotificationHandler from '@/components/NotificationHandler';
import { supabase } from '@/lib/supabase';

function Pages() {
  const { page, user } = useApp();

  switch (page) {
    case 'home': return <Home />;
    case 'signin': return <SignIn />;
    case 'signup': return <SignUp />;
    case 'earn': return user ? <Earn /> : <SignIn />;
    case 'cashout': return user ? <Cashout /> : <SignIn />;
    case 'games': return user ? <QuizGame /> : <SignIn />;
    case 'affiliates': return user ? <Affiliates /> : <SignIn />;
    case 'profile': return user ? <Profile /> : <SignIn />;
    case 'tasks': return user ? <TasksHistory /> : <SignIn />;
    case 'admin': 
      return (user && user.role === 'admin') ? <Admin /> : <Home />;
    default: return <Home />;
  }
}

function Shell() {
  // أضفنا navigate هنا لنستخدمه في زر الرجوع
  const { page, user, navigate } = useApp(); 
  const isAdminPage = page === 'admin';
  const showNav = !isAdminPage;

  // 1. أكواد الإعلانات (إعلان النقر محذوف، واللافتة موجودة)
  useEffect(() => {
    if (!document.querySelector('script[src*="bauval.org"]')) {
      const socialBar = document.createElement('script');
      socialBar.type = 'text/javascript';
      socialBar.async = true;
      socialBar.setAttribute('data-cfasync', 'false');
      socialBar.src = 'https://bauval.org/14/e8ad20e34ee6c1d7e3b5d27174c8b1d9';
      document.body.appendChild(socialBar);
    }
  }, []);

  // 👇 2. كود التحكم في زر الرجوع في الجوال 👇
  useEffect(() => {
    // إضافة حالة وهمية لسجل المتصفح لكي نستطيع اعتراض زر الرجوع
    window.history.pushState({ page: 'home' }, '', window.location.href);

    const handleBackButton = (event: PopStateEvent) => {
      // إذا ضغط المستخدم على زر الرجوع، توجهه للصفحة الرئيسية
      if (page !== 'home') {
        navigate('home');
        // إضافة حالة جديدة لمنع الخروج من الموقع إذا ضغط رجوع مرة أخرى
        window.history.pushState({ page: 'home' }, '', window.location.href);
      } else {
        // إذا كان في الصفحة الرئيسية، امنعه من الخروج
        window.history.pushState({ page: 'home' }, '', window.location.href);
      }
    };

    window.addEventListener('popstate', handleBackButton);
    return () => window.removeEventListener('popstate', handleBackButton);
  }, [page, navigate]);

  // 👇 3. كود الطرد التلقائي بعد ساعتين من الخمول 👇
  useEffect(() => {
    if (!user) return;

    let timeoutId: ReturnType<typeof setTimeout>;

    const handleLogout = async () => {
      await supabase.auth.signOut();
      localStorage.removeItem('loot_user');
      localStorage.removeItem('loot_page');
      window.location.reload(); 
    };

    const resetTimer = () => {
      clearTimeout(timeoutId);
      timeoutId = setTimeout(handleLogout, 2 * 60 * 60 * 1000); 
    };

    const events = ['mousemove', 'keydown', 'scroll', 'click', 'touchstart'];
    events.forEach(event => window.addEventListener(event, resetTimer));
    resetTimer();

    return () => {
      clearTimeout(timeoutId);
      events.forEach(event => window.removeEventListener(event, resetTimer));
    };
  }, [user]);

  return (
    <div className="min-h-screen bg-black text-white">
      {showNav && <TopBar />}
      <main className={showNav ? "pb-16 pt-16" : ""}>
        <Pages />
      </main>
      {showNav && <BottomNav />}
      {showNav && user && <ChatWidget />}
      {showNav && user && <NotificationHandler />}
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <Shell />
    </AppProvider>
  );
}