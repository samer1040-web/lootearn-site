import { useApp } from '@/context/AppContext';

export default function Affiliates() {
  const { user } = useApp();
  
  const currentUrl = window.location.origin; 
  const refLink = `${currentUrl}/ref/${user?.username || 'user123'}`;

  const copyToClipboard = () => {
    navigator.clipboard.writeText(refLink);
    alert('Referral link copied!');
  };

  return (
    // أضفنا md:flex و md:items-center لتوسيط المحتوى في منتصف الشاشة على الكمبيوتر
    <div className="min-h-screen bg-[#0a0a0a] text-white p-6 pb-24 md:p-10 md:flex md:flex-col md:items-center md:justify-center">
      
      {/* حاوية جديدة لتحديد عرض مريح للمحتوى على الكمبيوتر */}
      <div className="w-full md:max-w-2xl">
        
        {/* تكبير الخط وتوسيطه على الكمبيوتر */}
        <h1 className="text-2xl font-bold mb-6 mt-2 md:text-4xl md:text-center md:mb-10">Refer & Earn</h1>
        
        {/* زيادة الحواشي الداخلية (Padding) على الكمبيوتر */}
        <div className="bg-[#161616] p-6 md:p-10 rounded-2xl border border-gray-800 text-center">
          <p className="text-gray-400 mb-4 md:text-lg md:mb-8">Invite friends and earn 10% of their earnings!</p>
          
          {/* تكبير صندوق الرابط على الكمبيوتر */}
          <div className="bg-black p-3 md:p-4 rounded-xl border border-gray-700 mb-4 md:mb-6 font-mono text-sm md:text-base overflow-hidden text-ellipsis text-gray-300">
            {refLink}
          </div>
          
          {/* جعل الزر بحجم طبيعي في المنتصف على الكمبيوتر بدلاً من عرض الشاشة بالكامل */}
          <button onClick={copyToClipboard} className="w-full md:w-auto md:mx-auto md:px-12 bg-orange-500 text-white font-bold py-3 md:py-4 md:text-lg rounded-xl hover:bg-orange-600 block transition-colors">
            Copy Link
          </button>
        </div>

      </div>
    </div>
  );
}