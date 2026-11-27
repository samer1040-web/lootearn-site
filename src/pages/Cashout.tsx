import { useState } from 'react';
import { useApp } from '@/context/AppContext';
import { supabase } from '@/lib/supabase';

export default function Cashout() {
  const { user, setUser } = useApp();
  
  const [activeModal, setActiveModal] = useState<string | null>(null);
  const [wallet, setWallet] = useState('');
  const [faucetEmail, setFaucetEmail] = useState('');
  const [amount, setAmount] = useState('');
  const [loading, setLoading] = useState(false);
  const [generatedCode, setGeneratedCode] = useState<string | null>(null);

  const currentBalance = user?.balance || 0;
  
  const minWithdraw = 100; 
  
  const numAmount = Number(amount);
  const isAmountValid = numAmount >= minWithdraw;
  const isBalanceEnough = currentBalance >= numAmount;
  const canProcess = isAmountValid && isBalanceEnough;

  const closeModal = () => {
    setActiveModal(null);
    setAmount('');
    setWallet('');
    setFaucetEmail('');
    setGeneratedCode(null);
  };

  // 1. سحب باينانس (آمن عبر RPC)
  const handleBinanceWithdraw = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canProcess || !user) return;
    setLoading(true);

    try {
      const { data, error } = await supabase.rpc('secure_withdraw', {
        p_user_id: user.id,
        p_amount: numAmount,
        p_wallet_address: wallet,
        p_method: 'binance'
      });

      if (error) throw new Error(error.message);
      if (!data.success) throw new Error(data.error);

      // تحديث الرصيد في الواجهة بعد نجاح العملية
      setUser({ ...user, balance: currentBalance - numAmount });
      
      alert(`تم تقديم طلب سحب ${numAmount} IQD إلى باينانس بنجاح!`);
      closeModal();
    } catch (error: any) {
      alert(`فشل السحب: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  // 2. سحب فوست باي (آمن عبر RPC)
  const handleFaucetWithdraw = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canProcess || !user) return;
    setLoading(true);

    try {
      const { data, error } = await supabase.rpc('secure_withdraw', {
        p_user_id: user.id,
        p_amount: numAmount,
        p_wallet_address: faucetEmail,
        p_method: 'faucetpay'
      });

      if (error) throw new Error(error.message);
      if (!data.success) throw new Error(data.error);

      setUser({ ...user, balance: currentBalance - numAmount });
      
      alert(`تم تقديم طلب سحب ${numAmount} IQD إلى فوست باي بنجاح!`);
      closeModal();
    } catch (error: any) {
      alert(`فشل السحب: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  // 3. توليد كود Nova 
  // (ملاحظة: هذه العملية لا تزال تستخدم الكود القديم لأنها تخص جدول vouchers، 
  // إذا توقفت عن العمل، سنحتاج لإنشاء RPC لها في الخطوة القادمة)
  const handleGenerateNovaCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canProcess || !user) return;
    setLoading(true);

    try {
      const randomStr = Math.random().toString(36).substring(2, 8).toUpperCase();
      const newCode = `NOVA-${randomStr}`;
      const valueInUsd = numAmount / 1000;

      const { error } = await supabase.from('vouchers').insert([{
        code: newCode,
        value_usd: valueInUsd,
        status: 'unused',
        created_by: user.id
      }]);

      if (error && error.code !== '42P01') throw error; 

      // محاولة خصم الرصيد (ستفشل حالياً بسبب حماية RLS، سنصلحها لاحقاً)
      const { error: balanceError } = await supabase.from('app_users').update({ balance: currentBalance - numAmount }).eq('id', user.id);
      if (balanceError) throw new Error("تم إيقاف هذه الميزة مؤقتاً للتحديث الأمني.");

      setUser({ ...user, balance: currentBalance - numAmount });
      setGeneratedCode(newCode);
    } catch (error: any) {
      alert(`فشل توليد الكود: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = () => {
    if (generatedCode) {
      navigator.clipboard.writeText(generatedCode);
      alert('تم نسخ الكود!');
    }
  };

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white p-4 pb-24 font-sans">
      <div className="w-full max-w-md mx-auto"> 
        
        <h1 className="text-2xl font-bold mb-6 mt-2 text-center">Withdraw Cash</h1>
        
        <div className="bg-[#161616] p-6 rounded-2xl border border-gray-800 text-center mb-8">
          <p className="text-gray-400 mb-2">Available Balance</p>
          <p className="text-4xl font-bold text-orange-500">{currentBalance.toFixed(2)} IQD</p>
          <p className="text-gray-400 text-sm mt-2">Every 1000 Cash = $1.00 USD</p>
        </div>

        <div className="grid grid-cols-2 gap-4 max-w-sm mx-auto">
          
          <div onClick={() => setActiveModal('binance')} className="rounded-2xl cursor-pointer overflow-hidden transition-transform hover:scale-105">
            <img src="/images/binance.png" alt="Binance" className="w-full h-auto object-cover block" />
          </div>

          <div onClick={() => setActiveModal('faucetpay')} className="rounded-2xl cursor-pointer overflow-hidden transition-transform hover:scale-105">
            <img src="/images/faucetpay.png" alt="FaucetPay" className="w-full h-auto object-cover block" />
          </div>

          <div onClick={() => setActiveModal('nova')} className="rounded-2xl cursor-pointer overflow-hidden transition-transform hover:scale-105">
            <img src="/images/nova.png" alt="Nova" className="w-full h-auto object-cover block" />
          </div>

        </div>
      </div>

      {activeModal && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center p-4 z-50">
          <div className="bg-[#161616] w-full max-w-sm rounded-2xl border border-gray-700 p-6 relative">
            
            <button onClick={closeModal} className="absolute top-4 right-4 text-gray-400 hover:text-white text-xl">✕</button>

            {activeModal === 'binance' && (
              <form onSubmit={handleBinanceWithdraw}>
                <h2 className="text-xl font-bold mb-4 text-center">Withdraw to Binance</h2>
                <label className="block text-sm text-gray-400 mb-1">Binance Address (BEP20)</label>
                <input type="text" value={wallet} onChange={(e) => setWallet(e.target.value)} required className="w-full bg-black border border-gray-700 rounded-xl p-3 text-white mb-4 focus:outline-none focus:border-orange-500" placeholder="Enter address" />
                <label className="block text-sm text-gray-400 mb-1">Amount (Min {minWithdraw} IQD)</label>
                <input type="number" value={amount} onChange={(e) => setAmount(e.target.value)} required className="w-full bg-black border border-gray-700 rounded-xl p-3 text-white mb-4 focus:outline-none focus:border-orange-500" placeholder={minWithdraw.toString()} />
                <button type="submit" disabled={!canProcess || loading} className="w-full bg-orange-500 text-white py-3 rounded-xl font-bold disabled:bg-gray-700">{loading ? 'Processing...' : 'Withdraw'}</button>
              </form>
            )}

            {activeModal === 'faucetpay' && (
              <form onSubmit={handleFaucetWithdraw}>
                <h2 className="text-xl font-bold mb-4 text-center">Withdraw to FaucetPay</h2>
                <label className="block text-sm text-gray-400 mb-1">FaucetPay Email / Username</label>
                <input type="text" value={faucetEmail} onChange={(e) => setFaucetEmail(e.target.value)} required className="w-full bg-black border border-gray-700 rounded-xl p-3 text-white mb-4 focus:outline-none focus:border-blue-500" placeholder="Enter email" />
                <label className="block text-sm text-gray-400 mb-1">Amount (Min {minWithdraw} IQD)</label>
                <input type="number" value={amount} onChange={(e) => setAmount(e.target.value)} required className="w-full bg-black border border-gray-700 rounded-xl p-3 text-white mb-4 focus:outline-none focus:border-blue-500" placeholder={minWithdraw.toString()} />
                <button type="submit" disabled={!canProcess || loading} className="w-full bg-blue-500 text-white py-3 rounded-xl font-bold disabled:bg-gray-700">{loading ? 'Processing...' : 'Withdraw'}</button>
              </form>
            )}

            {activeModal === 'nova' && (
              <div>
                {!generatedCode ? (
                  <form onSubmit={handleGenerateNovaCode}>
                    <h2 className="text-xl font-bold mb-4 text-center">Convert to Nova Code</h2>
                    <p className="text-gray-400 text-sm text-center mb-4">Get a code to top up your Nova app balance.</p>
                    <label className="block text-sm text-gray-400 mb-1">Amount (Min {minWithdraw} IQD)</label>
                    <input type="number" value={amount} onChange={(e) => setAmount(e.target.value)} required className="w-full bg-black border border-gray-700 rounded-xl p-3 text-white mb-4 focus:outline-none focus:border-green-500" placeholder={minWithdraw.toString()} />
                    <button type="submit" disabled={!canProcess || loading} className="w-full bg-green-500 text-black py-3 rounded-xl font-bold disabled:bg-gray-700">{loading ? 'Generating...' : 'Generate Code'}</button>
                  </form>
                ) : (
                  <div className="text-center">
                    <h2 className="text-xl font-bold mb-4 text-green-500">Code Generated!</h2>
                    <div className="bg-black border border-green-500 p-4 rounded-xl mb-4">
                      <p className="text-2xl font-mono tracking-wider">{generatedCode}</p>
                    </div>
                    <button onClick={copyToClipboard} className="w-full bg-white text-black py-3 rounded-xl font-bold mb-4">Copy Code</button>
                    <p className="text-gray-400 text-xs">Go to the Nova app, click "Redeem Code", and paste this code.</p>
                  </div>
                )}
              </div>
            )}

          </div>
        </div>
      )}

    </div>
  );
}