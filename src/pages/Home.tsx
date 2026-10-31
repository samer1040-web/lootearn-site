import { useApp } from '@/context/AppContext';

export default function Home() {
  const { navigate, user } = useApp();

  return (
    // أضفنا md:flex و md:items-center لتوسيط المحتوى في منتصف الشاشة على الكمبيوتر
    <div className="min-h-screen bg-black text-white p-6 pb-24 md:flex md:flex-col md:items-center md:justify-center">
      
      {/* أضفنا هذا الحاوية لتحديد عرض مريح للمحتوى على الكمبيوتر */}
      <div className="w-full md:max-w-xl">
        
        <div className="text-center mt-10 mb-8 md:mt-0 md:mb-12">
          {/* كبرنا الخط قليلاً على الكمبيوتر md:text-5xl */}
          <h1 className="text-3xl md:text-5xl font-bold mb-2">Earn Money While Having Fun</h1>
          <p className="text-gray-400 md:text-lg">Test Apps & Games Now!</p>
        </div>

        {/* جعلنا الزر لا يأخذ عرض الشاشة بالكامل على الكمبيوتر (md:w-auto md:px-12) */}
        <button
          onClick={() => navigate(user ? 'earn' : 'signin')}
          className="w-full md:w-auto md:mx-auto md:px-12 block bg-orange-500 text-white font-bold py-4 rounded-xl mb-6 shadow-lg shadow-orange-500/30 hover:bg-orange-600 transition md:text-lg"
        >
          {user ? 'Continue Earning' : 'Start Earning Now'}
        </button>

        {/* وسطن البطاقة على الكمبيوتر md:max-w-md md:mx-auto */}
        <div className="bg-gray-900 rounded-2xl p-5 border border-gray-800 flex items-center gap-4 md:max-w-md md:mx-auto">
          <div className="bg-gray-800 p-3 rounded-full text-2xl">⏱️</div>
          <div>
            <p className="text-xl font-bold">13m 4s</p>
            <p className="text-sm text-gray-400">Average time until first cashout</p>
          </div>
        </div>

      </div>
    </div>
  );
}