import React, { createContext, useContext, useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';

const AppContext = createContext<any>(null);

export const AppProvider = ({ children }: { children: React.ReactNode }) => {
  const [user, setUserState] = useState<any>(null);
  const [page, setPage] = useState('home');
  const [loading, setLoading] = useState(true);

  const setUser = (newUser: any) => {
    setUserState(newUser);
    if (newUser) localStorage.setItem('lootearn_user', JSON.stringify(newUser));
    else localStorage.removeItem('lootearn_user');
  };

  const navigate = (path: string) => { setPage(path); };

  useEffect(() => {
    const initAuth = async () => {
      try {
        const tg = (window as any).Telegram?.WebApp;

        // داخل تليجرام: الهوية من initData الموقّع فقط
        if (tg?.initData) {
          tg.ready();
          tg.expand();

          const { data, error } = await supabase.functions.invoke('tg-session', {
            body: {
              initData: tg.initData,
              startParam: tg.initDataUnsafe?.start_param,
            },
          });

          alert(JSON.stringify({
            sp: tg.initDataUnsafe?.start_param,
            data,
            error: error?.message,
          }));

          if (!error && data?.loggedIn) setUser(data.user);
          else setUserState(null);
          return;
        }

        // خارج تليجرام (الموقع العادي)
        const savedUser = localStorage.getItem('lootearn_user');
        if (savedUser) setUserState(JSON.parse(savedUser));
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    initAuth();
  }, []);

  return (
    <AppContext.Provider value={{ user, setUser, page, navigate, loading }}>
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => useContext(AppContext);