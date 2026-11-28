import { useState } from 'react';
import { useApp } from '@/context/AppContext';
import { supabase } from '@/lib/supabase'; 
import { Star, Flame, PlayCircle, Video, Zap, Loader2, ArrowLeft, Gamepad2, ExternalLink } from 'lucide-react';

export default function Earn() {
  const { user } = useApp();
  const userId = user ? user.id : ''; 
  const [activeTab, setActiveTab] = useState<'offers' | 'videos'>('offers');
  const [loadingPartner, setLoadingPartner] = useState<string | null>(null);
  
  // حالة التحكم في فتح الشركة داخل الموقع
  const [iframeUrl, setIframeUrl] = useState<string | null>(null);

  const partners = [
    {
      name: 'Qufay',
      logo: 'Q',
      badge: 'TOP',
      badgeIcon: Flame,
      stars: 5,
      color: 'text-teal-400',
      url: `https://qufay.com/wall/pub_qEIcQ5lJS4a4fGfkwDkHURkY?subid=${userId}`,
      desc: 'Fast tasks & surveys',
      isDynamic: false
    },
    {
      name: 'Wallunex',
      logo: 'W',
      badge: 'NEW',
      badgeIcon: Flame,
      stars: 4,
      color: 'text-green-400',
      url: `https://wallunex.com/wall?apiKey=bjfJ1dcewxjxHjkaZFQdYud688PjyiON&userId=${userId}`,
      desc: 'More tasks & surveys',
      isDynamic: false
    },
    {
      name: 'MyLead',
      logo: 'M',
      badge: 'HOT',
      badgeIcon: Flame,
      stars: 5,
      color: 'text-blue-400',
      url: `https://reward-me.eu/79f91f34-cd91-11f1-9b11-129a1c289511?ml_sub1=${userId}`,
      desc: 'Complete offers & surveys',
      isDynamic: false
    },
    {
      name: 'AdLoot',
      logo: 'A',
      badge: 'NEW',
      badgeIcon: Flame,
      stars: 5,
      color: 'text-orange-400',
      url: `https://adloot.io/wall?placementID=ce5cbec7-176c-49f9-84d5-5cd914f7501e&sid=${userId}`,
      desc: 'Premium offers & rewards',
      isDynamic: false
    },
    {
      name: 'Timewall',
      logo: 'T',
      badge: 'NEW',
      badgeIcon: Flame,
      stars: 5,
      color: 'text-purple-400',
      url: `https://timewall.io/users/login?oid=fab666611b16f956&uid=${userId}`,
      desc: 'Complete tasks & earn',
      isDynamic: false
    },
    {
      name: 'ClickWall',
      logo: 'C',
      badge: 'HOT',
      badgeIcon: Flame,
      stars: 5,
      color: 'text-red-400',
      url: `https://clickwall.net/app/iframe/10824/${userId}`,
      desc: 'App installs & rewards',
      isDynamic: false
    },
    {
      name: 'Moonetix',
      logo: 'MNX',
      badge: 'NEW',
      badgeIcon: Flame,
      stars: 5,
      color: 'text-emerald-400',
      url: '#', 
      desc: 'Secure App Installs',
      isDynamic: true
    },
    {
      name: 'SpawnTap',
      logo: 'ST',
      badge: 'HOT',
      badgeIcon: Flame,
      stars: 5,
      color: 'text-yellow-400',
      url: `https://offerwall.spawntap.com/?user_id=${userId}&sdk_key=6aa8b393-01e1-4189-9762-c529f341d7dd`,
      desc: 'Earn coins & game rewards',
      isDynamic: false
    }
  ];

  const handleComingSoon = () => {
    alert("إعلانات الفيديو قادمة قريباً! جاري ربط مزود خدمة جديد لضمان أفضل أرباح. (ترقبوا التحديثات).");
  };

  const handleDynamicPartner = async (partnerName: string) => {
    if (!userId) return alert("يجب تسجيل الدخول أولاً");
    setLoadingPartner(partnerName);
    try {
      const { data, error } = await supabase.functions.invoke('get-moonetix-link', {
        body: { user_id: userId }
      });

      if (error || !data?.url) throw new Error("فشل في توليد الرابط الآمن");
      window.open(data.url, '_blank');
    } catch (err: any) {
      alert("حدث خطأ: " + err.message);
    } finally {
      setLoadingPartner(null);
    }
  };

  const handlePartnerClick = (partner: any) => {
    // تم إضافة Qufay هنا لكي تفتح داخل الموقع مثل SpawnTap
    if (partner.name === 'SpawnTap' || partner.name === 'Qufay') {
      setIframeUrl(partner.url);
    } else if (partner.isDynamic) {
      handleDynamicPartner(partner.name);
    } else {
      window.open(partner.url, '_blank');
    }
  };

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white p-4 pb-24 md:p-10">
      <div className="w-full md:max-w-5xl md:mx-auto">
        <div className="flex items-center gap-2 mb-6 mt-2 md:justify-center md:mb-10">
          <span className="text-2xl md:text-4xl">💰</span>
          <h1 className="text-xl md:text-3xl font-bold">Earn Money</h1>
        </div>

        <div className="flex p-1 bg-[#161616] rounded-2xl border border-gray-800 w-full max-w-md mx-auto mb-6 md:max-w-xl shadow-[inset_0_0_20px_rgba(0,0,0,0.5)] relative z-10">
          <button
            onClick={() => setActiveTab('offers')}
            className={`flex-1 py-3 rounded-xl font-bold text-sm md:text-base transition-all duration-300 flex items-center justify-center gap-2 ${
              activeTab === 'offers'
                ? 'bg-gradient-to-r from-teal-600 to-teal-500 text-white shadow-[0_0_20px_rgba(20,184,166,0.6)]'
                : 'text-gray-400 hover:text-white'
            }`}
          >
            <Zap className="h-4 w-4 md:h-5 md:w-5" />
            OFFERS
          </button>
          <button
            onClick={() => setActiveTab('videos')}
            className={`flex-1 py-3 rounded-xl font-bold text-sm md:text-base transition-all duration-300 flex items-center justify-center gap-2 ${
              activeTab === 'videos'
                ? 'bg-gradient-to-r from-purple-600 to-purple-500 text-white shadow-[0_0_20px_rgba(168,85,247,0.6)]'
                : 'text-gray-400 hover:text-white'
            }`}
          >
            <Video className="h-4 w-4 md:h-5 md:w-5" />
            WATCH & EARN
          </button>
        </div>

        {activeTab === 'offers' && (
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4 md:gap-6 animate-in fade-in zoom-in duration-300">
            {partners.map((partner, index) => (
              <div
                key={index}
                onClick={() => handlePartnerClick(partner)}
                className="relative bg-[#161616] border border-orange-500/40 rounded-2xl p-6 flex flex-col items-center justify-center h-48 md:h-64 hover:bg-[#1a1a1a] transition cursor-pointer"
                style={{ clipPath: 'polygon(0 0, 100% 0, 100% 85%, 85% 100%, 0 100%)' }}
              >
                <div className="absolute top-3 right-3 bg-orange-600 text-white text-[10px] md:text-xs font-bold px-2 py-0.5 rounded flex items-center gap-1">
                  {partner.badge}
                  <partner.badgeIcon className="h-3 w-3 md:h-4 md:w-4" />
                </div>

                <div className={`text-4xl md:text-6xl font-bold mb-2 ${partner.color}`}>
                  {loadingPartner === partner.name ? <Loader2 className="animate-spin h-10 w-10" /> : partner.logo}
                </div>

                <h3 className="text-sm md:text-lg font-bold mb-1">{partner.name}</h3>
                <p className="text-[10px] md:text-xs text-gray-500 text-center mb-2 md:mb-4">{partner.desc}</p>

                <div className="flex gap-1 md:gap-2">
                  {[...Array(5)].map((_, i) => (
                    <Star 
                      key={i} 
                      className={`h-3 w-3 md:h-5 md:w-5 ${i < partner.stars ? 'fill-yellow-500 text-yellow-500' : 'fill-gray-700 text-gray-700'}`} 
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {activeTab === 'videos' && (
          <div className="animate-in fade-in zoom-in duration-300 w-full max-w-md mx-auto md:max-w-2xl">
            <div className="relative bg-[#161616] border border-purple-500/50 shadow-[0_0_30px_rgba(168,85,247,0.2)] rounded-2xl p-8 md:p-16 flex flex-col items-center justify-center overflow-hidden">
              <div className="absolute top-0 left-1/2 -translate-x-1/2 w-3/4 h-32 bg-purple-500/20 blur-[60px] pointer-events-none"></div>

              <div className="text-6xl mb-4 text-purple-400 drop-shadow-[0_0_25px_rgba(168,85,247,0.8)]">
                <PlayCircle className="h-20 w-20 md:h-32 md:w-32 animate-pulse" />
              </div>
              
              <h2 className="text-xl md:text-4xl font-bold mb-2 text-transparent bg-clip-text bg-gradient-to-r from-purple-300 to-purple-500 drop-shadow-[0_0_10px_rgba(168,85,247,0.5)]">Watch & Earn</h2>
              <p className="text-gray-400 text-center text-sm md:text-lg mb-6 md:mb-10 md:max-w-lg">
                Watch short video ads and earn <strong>1 IQD</strong> instantly for each complete video.
              </p>

              <button 
                onClick={handleComingSoon}
                className="w-full md:w-auto md:px-16 bg-gradient-to-r from-purple-600 to-purple-500 hover:from-purple-500 hover:to-purple-400 text-white py-4 rounded-xl font-bold text-lg md:text-xl shadow-[0_0_20px_rgba(168,85,247,0.5)] transition-all flex items-center justify-center gap-2"
              >
                <PlayCircle className="h-6 w-6 md:h-8 md:w-8" /> Start Watching
              </button>

              <div className="mt-4 md:mt-8 flex items-center gap-2 text-xs md:text-sm text-purple-300 bg-purple-500/10 px-3 py-1 rounded-full border border-purple-500/20">
                <Zap className="h-3 w-3 md:h-4 md:w-4" /> Limit: 20 videos / 24 hours
              </div>
            </div>
          </div>
        )}
      </div>

      {/* 👇 تصميم الصفحة الكاملة للشركة 👇 */}
      {iframeUrl && (
        <div className="fixed inset-0 z-[100] bg-[#0f0f0f] flex flex-col">
          {/* الشريط العلوي العريض */}
          <div className="flex items-center justify-center py-4 md:py-5 px-4 bg-[#161616] border-b border-gray-800 shadow-sm relative">
            
            {/* زر الرجوع على اليسار */}
            <button 
              onClick={() => setIframeUrl(null)} 
              className="absolute left-4 md:left-6 p-2 text-teal-400 hover:text-teal-300 transition-colors bg-teal-500/10 rounded-full"
            >
              <ArrowLeft className="h-6 w-6 md:h-7 md:w-7" />
            </button>
            
            {/* الاسم والشعار في المنتصف */}
            <div className="flex items-center gap-3">
              <Gamepad2 className="h-7 w-7 md:h-8 md:w-8 text-teal-400" />
              <span className="text-2xl md:text-3xl font-black text-white tracking-wide">LootEarn</span>
            </div>

            {/* 👇 زر فتح في تبويب جديد على اليمين 👇 */}
            <button 
              onClick={() => window.open(iframeUrl, '_blank')} 
              className="absolute right-4 md:right-6 p-2 text-teal-400 hover:text-teal-300 transition-colors bg-teal-500/10 rounded-full"
              title="Open in New Tab"
            >
              <ExternalLink className="h-5 w-5 md:h-6 md:w-6" />
            </button>
            
          </div>
          
          {/* محتوى الشركة */}
          <div className="flex-1 w-full bg-white">
            <iframe
              src={iframeUrl}
              className="w-full h-full border-0"
              allow="camera; microphone; autoplay; encrypted-media;"
              title="Offerwall"
            />
          </div>
        </div>
      )}
    </div>
  );
}