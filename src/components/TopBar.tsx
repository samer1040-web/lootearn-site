import { useApp } from '@/context/AppContext';

export default function TopBar() {
  const { user } = useApp();
  
  // هذي هي الأرقام اللي طلبتها (مرتبة)
  const withdrawals = [
    { name: 'usdt', amount: 'IQD 100.00', icon: 'B' },
    { name: 'usdt', amount: 'IQD 300.00', icon: 'B' },
    { name: 'usdt', amount: 'IQD 500.00', icon: 'B' },
    { name: 'usdt', amount: 'IQD 1000.00', icon: 'B' },
    { name: 'usdt', amount: 'IQD 2000.00', icon: 'B' },
    { name: 'usdt', amount: 'IQD 300.00', icon: 'B' },
    { name: 'usdt', amount: 'IQD 800.00', icon: 'B' },
    { name: 'usdt', amount: 'IQD 400.00', icon: 'B' },
  ];

  // نكرر المصفوفة عشان الحركة تكون مستمرة
  const tickerItems = [...withdrawals, ...withdrawals];

  return (
    <div className="bg-[#0a0a0a] text-white pb-3 border-b border-gray-800">
      
      {/* حاوية جديدة لتوسيط محتوى الشريط على الكمبيوتر (max-w-7xl mx-auto) */}
      <div className="max-w-7xl mx-auto">
        <div className="flex justify-between items-center p-4 md:px-8 md:py-5">
          <div className="flex items-center gap-1">
            {/* تكبير الشعار على الكمبيوتر md:text-3xl */}
            <span className="text-xl md:text-3xl font-black text-orange-500 tracking-tighter">
              LOOT<span className="text-white">EARN</span>
            </span>
          </div>

          <div className="flex items-center gap-2 md:gap-4">
            {/* تكبير مربع الرصيد والمستوى على الكمبيوتر */}
            <div className="flex items-center gap-1 md:gap-2 bg-[#1a1a1a] px-3 py-1.5 md:px-4 md:py-2 rounded-lg border border-gray-800">
              <span className="text-yellow-500 text-xs md:text-sm">●</span>
              <span className="font-bold text-sm md:text-base">{Number(user?.balance || 0).toFixed(2)} IQD</span>
            </div>
            
            <div className="flex items-center gap-1 md:gap-2 bg-[#1a1a1a] px-3 py-1.5 md:px-4 md:py-2 rounded-lg border border-gray-800">
              <span className="text-gray-400 text-xs md:text-sm">☆</span>
              <span className="font-bold text-sm md:text-base">Lv.0</span>
            </div>

            {/* تكبير الصورة الشخصية على الكمبيوتر md:w-10 */}
            <div className="w-8 h-8 md:w-10 md:h-10 rounded-full bg-red-900/50 border border-red-500 flex items-center justify-center text-red-200 text-xs md:text-sm">
              U
            </div>
          </div>
        </div>

        {/* الشريط المتحرك */}
        <div className="overflow-hidden w-full bg-[#0a0a0a] md:px-8 md:pb-2">
          <div className="flex gap-2 md:gap-3 w-max animate-marquee">
            {tickerItems.map((item, index) => (
              // تكبير بطاقات السحب داخل الشريط المتحرك على الكمبيوتر
              <div key={index} className="flex items-center gap-3 bg-[#1a1a1a] p-2 md:p-3 rounded-xl border border-gray-800 min-w-[140px] md:min-w-[180px]">
                <div className="bg-yellow-500 w-8 h-8 md:w-10 md:h-10 rounded-lg flex items-center justify-center font-bold text-lg md:text-xl text-black">
                  {item.icon}
                </div>
                <div>
                  <p className="text-[10px] md:text-xs text-gray-400 leading-tight">Binance</p>
                  <p className="text-xs md:text-sm font-bold text-white">{item.name} <span className="text-red-500 ml-1">{item.amount}</span></p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}