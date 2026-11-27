import React, { createContext, useContext, useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { setSession } from '../../session'; // 👈 المسار الصحيح

const AppContext = createContext<any>(null);

export const AppProvider = ({ children }: { children: React.ReactNode }) => {
  const [user, setUser] = useState<any>(() => {
    const saved = localStorage.getItem('loot_user');
    return saved ? JSON.parse(saved) : null;
  });

  const [page, setPage] = useState(() => {
    const isTg = typeof window !== 'undefined' && (
      !!(window as any).Telegram?.WebApp?.initData || 
      new URLSearchParams(window.location.search).get('app') === 'games'
    );
    if (isTg) return 'games'; 
    
    const savedPage = localStorage.getItem('loot_page');
    return savedPage ? savedPage : 'home';
  });

  const [postbacks, setPostbacks] = useState([]);

  const [loading, setLoading] = useState(
    () => !!(window as any).Telegram?.WebApp?.initData
  );

  useEffect(() => {
    const tg = (window as any).Telegram?.WebApp;
    if (!tg?.initData) return;
    tg.ready();
    tg.expand();

    (async () => {
      try {
        const { data, error } = await supabase.functions.invoke('tg-session', {
          body: {
            initData: tg.initData,
            startParam: tg.initDataUnsafe?.start_param,
          },
        });

        if (!error && data?.loggedIn) {
          setUser(data.user);
          
          if (data.token) {
            setSession({
              token: data.token,
              expires_at: data.expires_at,
              user: data.user
            });
          }
        } else {
          setUser(null);
          setSession(null);
        }
      } catch (e) {
        console.error(e);
        setSession(null);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  useEffect(() => {
    if (!user?.email) return;

    const fetchLatestBalance = async () => {
      // 👇 الكود الجديد والآمن
      const { data, error } = await supabase.rpc('get_my_balance', { p_email: user.email });

      if (!error && data && data.balance !== user.balance) {
        const difference = data.balance - (user.balance || 0);
        setUser((prev: any) => ({ ...prev, balance: data.balance }));

        if (difference > 0) {
          window.dispatchEvent(new CustomEvent('pointsEarned', {
            detail: { amount: difference, newBalance: data.balance }
          }));
        }
      }
    };

    const interval = setInterval(fetchLatestBalance, 5000);
    return () => clearInterval(interval);
  }, [user?.email, user?.balance]);

  useEffect(() => {
    if (user) {
      localStorage.setItem('loot_user', JSON.stringify(user));
      (window as any).OneSignalDeferred = (window as any).OneSignalDeferred || [];
      (window as any).OneSignalDeferred.push(async function(OneSignal: any) {
        await OneSignal.login(user.email);
      });
    } else {
      localStorage.removeItem('loot_user');
    }
  }, [user]);

  useEffect(() => {
    const isTg = typeof window !== 'undefined' && (
      !!(window as any).Telegram?.WebApp?.initData || 
      new URLSearchParams(window.location.search).get('app') === 'games'
    );
    if (!isTg) {
      localStorage.setItem('loot_page', page);
    }
  }, [page]);

  const navigate = (path: string) => {
    setPage(path);
  };

  const login = async (email: string, password: string) => {
    const { data } = await supabase.from('app_users').select('*').eq('email', email).single();
    if (data) {
      setUser(data);
      navigate('earn');
      return true;
    }
    return false;
  };

  const signup = async (username: string, email: string, password: string) => {
    const { data } = await supabase.from('app_users').insert([{ username, email, password, balance: 0 }]).select().single();
    if (data) {
      setUser(data);
      navigate('earn');
      return true;
    }
    return false;
  };

  return (
    <AppContext.Provider value={{ user, setUser, page, setPage, navigate, postbacks, setPostbacks, login, signup, loading }}>
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) throw new Error('useApp must be used within AppProvider');
  return context;
};