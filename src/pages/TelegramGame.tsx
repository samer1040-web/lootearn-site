import { useState, useEffect } from 'react';
import { useApp } from '@/context/AppContext';
import { supabase } from '../session'; // استخدام عميل الجلسة
import { Swords, Info, X, Crosshair, Play, Coins, LogIn, Users, User, Loader2, Trophy, ArrowRight } from 'lucide-react';
import AdsterraBanner from './AdsterraBanner'; // 👈 إرجاع بانر أدستراً
// @ts-ignore
import ChallengeBoard from '../pages/ChallengeBoard'; 

export default function TelegramGame() {
  const { user, loading } = useApp();
  const [showInfo, setShowInfo] = useState(false); 
  const [gameBalance, setGameBalance] = useState(0);
  const [error, setError] = useState('');
  const [gameMode, setGameMode] = useState(6); 
  const [showChallenges, setShowChallenges] = useState(false); 

  // 👇 تحميل إعلانات OnClicka (فيديو + بينية) + أدستراً (سوشيال بار) 👇
  useEffect(() => {
    const isTg = !!(window as any).Telegram?.WebApp?.initData;
    if (!isTg) return;

    // 1. تحميل محرك إعلانات الفيديو (TMA)
    const engineScript = document.createElement('script');
    engineScript.src = 'https://js.onclckvd.com/in-stream-ad-admanager/tma.js';
    engineScript.async = true;
    document.head.appendChild(engineScript);

    // 2. تحميل الإعلانات البينية (Interstitial)
    const interScript = document.createElement('script');
    interScript.src = 'https://js.onclckmn.com/static/onclicka.js';
    interScript.setAttribute('data-admpid', '472684');
    interScript.async = true;
    document.body.appendChild(interScript);

    // 3. تهيئة إعلان الفيديو (Spot ID: 472675)
    engineScript.onload = () => {
      if ((window as any).initCdTma) {
        (window as any).initCdTma({ id: '472675' })
          .then((show: any) => { (window as any).showOnclickaVideo = show; })
          .catch((e: any) => console.log('OnClicka Init Error:', e));
      }
    };

    // 4. تشغيل إعلان Adsterra Social Bar (تم إرجاعه)
    const scriptId = 'social-bar-script';
    if (!document.getElementById(scriptId)) {
      const script = document.createElement('script');
      script.id = scriptId;
      script.type = 'text/javascript';
      script.setAttribute('data-cfasync', 'false');
      script.src = 'https://bauval.org/14/e8ad20e34ee6c1d7e3b5d27174c8b1d9';
      script.async = true;
      document.body.appendChild(script);
    }
  }, []);

  useEffect(() => {
    const fetchBalance = async () => {
      if (!user?.email) return;
      const { data } = await supabase.from('app_users').select('game_balance').eq('email', user.email).single();
      if (data) setGameBalance(data.game_balance || 0);
    };
    fetchBalance();
  }, [user]);

  const handleWatchAd = async () => {
    if (!user?.email) return setError("يجب عليك تسجيل الدخول أولاً لتتمكن من جمع النقاط.");

    // 1. طلب تذكرة من قاعدة البيانات (بدون إيميل وباسورد)
    const { data: ticketData, error: ticketError } = await supabase.rpc('request_ad_ticket');

    if (ticketError) {
      console.error("Ticket Error:", ticketError);
      return alert('خطأ في الاتصال: ' + ticketError.message);
    }
    if (!ticketData?.success) {
      return alert('حدث خطأ أثناء التحقق من حسابك (رد غير ناجح).');
    }

    // 2. تشغيل إعلان الفيديو من OnClicka
    if ((window as any).showOnclickaVideo) {
      try {
        // انتظار حتى ينتهي اللاعب من مشاهدة الإعلان
        await (window as any).showOnclickaVideo(); 
        
        // 3. إضافة النقاط (بدون إيميل وباسورد)
        const { data: rewardData, error: rewardError } = await supabase.rpc('claim_ad_reward', {
          p_ticket: ticketData.ticket,
          p_amount: 5
        });

        if (rewardError || !rewardData?.success) {
          alert('حدث خطأ في إضافة النقاط.');
        } else {
          setGameBalance(prev => prev + 5);
          alert('شكراً لمشاهدة الإعلان! تمت إضافة 5 نقاط لرصيد الألعاب.');
        }
      } catch (e: any) {
        console.log("OnClicka Video Error:", e);
        alert('لم يتم إكمال الإعلان، يرجى المحاولة مرة أخرى.');
      }
    } else {
      alert('الإعلان قيد التحميل، يرجى المحاولة بعد قليل...');
    }
  };

  const playOnline = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!user?.email) return setError("يجب عليك تسجيل الدخول لضمان احتساب النقاط.");
    localStorage.setItem('wasPlayingGame', 'true');
    window.location.href = `https://game.lootearn.top/?autostart=quick&size=${gameMode}&email=${user.email}&platform=telegram&nocache=${Date.now()}`;
  };

  if (loading) return (
    <div className="min-h-screen bg-[#0a0a0a] flex flex-col items-center justify-center text-teal-400">
      <Loader2 className="h-10 w-10 animate-spin mb-4" />
      <p>جاري التحقق من الحساب...</p>
    </div>
  );

  if (showChallenges) {
    return (
      <div className="min-h-screen bg-[#0a0a0a] text-white p-4" dir="rtl">
        <div className="max-w-md mx-auto mb-4 flex items-center">
          <button 
            onClick={() => setShowChallenges(false)}
            className="flex items-center gap-2 text-gray-400 hover:text-white bg-[#161616] px-4 py-2 rounded-lg border border-gray-800"
          >
            <ArrowRight className="h-5 w-5" /> العودة للألعاب
          </button>
        </div>
        <ChallengeBoard userId={user?.id} />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white p-4 pb-24 flex flex-col items-center justify-center" dir="rtl">
      {showInfo && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4" onClick={() => setShowInfo(false)}>
          <div className="bg-[#161616] border border-teal-500/50 p-6 md:p-8 rounded-2xl max-w-sm w-full shadow-[0_0_50px_rgba(20,184,166,0.3)] relative" onClick={e => e.stopPropagation()}>
            <button onClick={() => setShowInfo(false)} className="absolute top-3 left-3 text-gray-400 hover:text-white"><X className="h-5 w-5"/></button>
            <div className="flex items-center gap-3 mb-4 border-b border-gray-700 pb-3"><Info className="h-6 w-6 text-teal-400" /><h3 className="text-xl font-bold text-white">كيف تلعب؟</h3></div>
            <p className="text-gray-300 leading-relaxed text-sm whitespace-pre-line">
              1. اختر وضع اللعب (6 ضد 6 أو 1 ضد 1).
              2. اضغط "العب واجمع النقاط" للبحث السريع.
              3. الفائز يحصل على النقاط في رصيد الألعاب.
              4. اجمع 100 نقطة لتحولها إلى رصيدك الأساسي.
              5. يمكنك دخول "بطولات واربح جوائز" للعب ضد لاعبين حقيقيين.
            </p>
            <button onClick={() => setShowInfo(false)} className="mt-6 w-full bg-teal-500 text-white py-2 rounded-lg font-bold hover:bg-teal-600 transition-colors">فهمت!</button>
          </div>
        </div>
      )}

      {!user && !loading && (
        <div className="w-full max-w-md bg-[#161616] border border-teal-500/50 p-6 rounded-xl mb-6 relative z-10 text-center">
          <p className="text-sm text-red-400 mb-4 font-bold">أنت غير مسجل. يرجى تسجيل الدخول أو إنشاء حساب جديد للبدء.</p>
          <button 
            onClick={() => {
              const tgUser = (window as any).Telegram?.WebApp?.initDataUnsafe?.user;
              const tgId = tgUser?.id || '';
              window.open(`https://lootearn.top/?page=signup&tg_id=${tgId}`, '_blank');
            }} 
            className="w-full bg-[#229ED9] text-white py-3 rounded-lg font-bold flex items-center justify-center gap-2 mt-2 hover:bg-[#1e8bc0] transition-colors"
          >
            <LogIn className="h-5 w-5" /> تسجيل الدخول / إنشاء حساب
          </button>
        </div>
      )}

      <div className="w-full max-w-md">
        <div className="bg-[#161616] p-6 rounded-2xl border border-teal-500/30 shadow-[0_0_60px_rgba(20,184,166,0.15)] relative">
          <div className="flex justify-center items-center gap-4 mb-4 relative z-10">
            <Swords className="h-20 w-20 text-teal-400 drop-shadow-[0_0_35px_rgba(20,184,166,1)]" />
            <button onClick={() => setShowInfo(true)} className="bg-teal-500/20 p-2 rounded-full border border-teal-500/50 hover:bg-teal-500/40 animate-pulse"><Info className="h-6 w-6 text-teal-300" /></button>
          </div>
          <h1 className="text-3xl font-bold text-center mb-1 text-transparent bg-clip-text bg-gradient-to-r from-teal-300 to-blue-400 relative z-10">صالة التحدي</h1>
          <p className="text-gray-400 text-center text-sm mb-6 relative z-10">اربح النقاط من خلال اللعب!</p>
          
          <div className="bg-gray-800/80 p-4 rounded-xl mb-6 text-center border border-gray-700 flex flex-col items-center relative z-10">
            <div className="flex justify-between items-center w-full mb-3">
              <span className="text-gray-400 text-sm font-medium">رصيد الألعاب:</span>
              <span className="text-teal-400 font-bold text-2xl">{gameBalance} نقطة</span>
            </div>
            <div className="w-full border-t border-gray-700 pt-3 mt-1">
              <p className="text-xs text-gray-400 mb-2">حد التحويل: 100 نقطة</p>
              <button 
                onClick={() => { 
                  if (!user) return alert("سجل الدخول أولاً"); 
                  if (gameBalance < 100) return alert("تحتاج 100 نقطة للتحويل!"); 
                  window.open('https://lootearn.top', '_blank'); 
                }} 
                className="w-full bg-teal-600 hover:bg-teal-500 text-white py-2 rounded-lg font-bold text-sm flex items-center justify-center gap-2"
              >
                <Coins className="h-4 w-4" /> تحويل 100 نقطة للرصيد الأساسي
              </button>
            </div>
          </div>

          <button 
            onClick={() => setShowChallenges(true)} 
            className="w-full bg-gradient-to-r from-yellow-500 to-amber-600 text-white py-4 rounded-xl font-bold text-lg mb-6 shadow-[0_0_30px_rgba(245,158,11,0.6)] flex items-center justify-center gap-3 relative z-10"
          >
            <Trophy className="h-6 w-6" /> بطولات واربح جوائز
          </button>

          {error && !user && <div className="bg-red-500/20 text-red-400 p-3 rounded-lg mb-4 text-sm text-center border border-red-500/50 relative z-10">{error}</div>}

          <div className="mb-6 relative z-30 flex flex-col items-center"><div className="relative w-32 h-32 rounded-2xl overflow-hidden border-2 border-orange-400 shadow-[0_0_25px_rgba(249,115,22,0.8)] scale-105 mb-4"><img src="/shooter.jpg" alt="3D Shooter" className="w-full h-full object-cover" /></div></div>

          <div className="mb-6 relative z-30">
            <label className="text-sm text-gray-400 mb-2 block font-medium text-center">اختر وضع اللعب</label>
            <div className="flex gap-4 justify-center">
              <button onClick={() => setGameMode(6)} className={`flex-1 py-3 rounded-xl font-bold border-2 transition-all flex items-center justify-center gap-2 ${gameMode === 6 ? 'bg-teal-500/20 border-teal-400 text-teal-400' : 'bg-[#0a0a0a] border-gray-700 text-gray-400'}`}><Users className="w-5 h-5" /> 6 ضد 6</button>
              <button onClick={() => setGameMode(1)} className={`flex-1 py-3 rounded-xl font-bold border-2 transition-all flex items-center justify-center gap-2 ${gameMode === 1 ? 'bg-orange-500/20 border-orange-400 text-orange-400' : 'bg-[#0a0a0a] border-gray-700 text-gray-400'}`}><User className="w-5 h-5" /> 1 ضد 1</button>
            </div>
          </div>

          {/* 👇 تم إرجاع بانر أدستراً هنا 👇 */}
          <AdsterraBanner />

          <button onClick={playOnline} className="w-full bg-gradient-to-r from-orange-500 to-red-500 text-white py-4 rounded-xl font-bold text-lg mb-4 shadow-[0_0_30px_rgba(249,115,22,0.8)] flex items-center justify-center gap-3 relative z-10"><Crosshair className="h-6 w-6" /> العب واجمع النقاط</button>

          <button onClick={handleWatchAd} className="w-full bg-[#22c55e] hover:bg-[#16a34a] text-white py-3 rounded-xl font-bold text-lg flex items-center justify-center gap-2 relative z-10"><Play className="w-6 h-6 fill-current" /> شاهد إعلان واربح</button>
        </div>
      </div>
    </div>
  );
}