import { useEffect, useState } from 'react';
import { CheckCircle, X } from 'lucide-react';

export default function NotificationHandler() {
  const [showToast, setShowToast] = useState(false);
  const [toastData, setToastData] = useState({ reward: 0 });

  // 1. طلب إذن إشعارات المتصفح
  useEffect(() => {
    if ("Notification" in window) {
      if (Notification.permission !== "granted" && Notification.permission !== "denied") {
        Notification.requestPermission();
      }
    }
  }, []);

  // 2. الاستماع للحدث المخصص (بدلاً من WebSocket)
  useEffect(() => {
    const handlePointsEarned = (event: any) => {
      const { amount } = event.detail;

      // إظهار الإشعار المرئي (Toast)
      setToastData({ reward: amount });
      setShowToast(true);

      // إظهار إشعار المتصفح (إذا كان مفعلاً)
      if (Notification.permission === "granted") {
        new Notification("LootEarn 🎉", {
          body: `Success! You earned ${amount} IQD. Your balance has been updated.`,
          icon: "/favicon.ico",
        });
      }

      // إخفاء الإشعار المرئي بعد 5 ثوانٍ
      setTimeout(() => {
        setShowToast(false);
      }, 5000);
    };

    window.addEventListener('pointsEarned', handlePointsEarned);

    return () => {
      window.removeEventListener('pointsEarned', handlePointsEarned);
    };
  }, []);

  if (!showToast) return null;

  return (
    <div className="fixed top-20 left-1/2 -translate-x-1/2 z-[9999] animate-in slide-in-from-top-5 fade-in duration-300">
      <div className="bg-[#161616] border border-green-500/50 shadow-[0_0_20px_rgba(34,197,94,0.3)] rounded-2xl p-4 flex items-center gap-4 min-w-[300px]">
        <div className="bg-green-500/20 p-2 rounded-full">
          <CheckCircle className="h-6 w-6 text-green-400" />
        </div>
        <div>
          <h4 className="text-white font-bold text-sm">Reward Received! 🎉</h4>
          <p className="text-gray-400 text-xs mt-1">
            You earned <span className="text-green-400 font-bold">{toastData.reward} IQD</span>.
          </p>
        </div>
        <button onClick={() => setShowToast(false)} className="ml-auto text-gray-500 hover:text-white">
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}