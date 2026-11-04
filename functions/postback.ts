export const onRequestGet = async (context: any) => {
  const url = new URL(context.request.url);
  
  // 1. جلب بيانات الاتصال بـ Supabase
  const supabaseUrl = (context.env.SUPABASE_URL || '').trim().replace(/\/$/, '');
  const supabaseKey = (context.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();

  // 2. تسجيل الطلب في جدول التشخيص
  if (supabaseUrl && supabaseKey) {
    try {
      await fetch(`${supabaseUrl}/rest/v1/debug_postbacks`, {
        method: 'POST',
        headers: { 'apikey': supabaseKey, 'Authorization': `Bearer ${supabaseKey}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ raw_url: url.toString() })
      });
    } catch (e) {}
  }

  // 3. استخراج البيانات
  const userId = url.searchParams.get('user_id'); 
  const rewardStr = url.searchParams.get('reward');
  const transactionId = url.searchParams.get('transaction_id');
  const offerId = url.searchParams.get('offer_id');
  const status = url.searchParams.get('status');
  
  // بيانات Timewall الإضافية
  const hash = url.searchParams.get('hash');
  const revenue = url.searchParams.get('revenue');

  if (!userId || !rewardStr || !transactionId) return new Response('Missing parameters', { status: 400 });
  if (status !== '1' && status !== 'approved' && status !== 'completed') return new Response('Offer not approved yet', { status: 200 });

  const reward = parseFloat(rewardStr);
  if (isNaN(reward) || reward <= 0) return new Response('Invalid reward', { status: 400 });
  if (!supabaseUrl || !supabaseKey) return new Response('Server configuration error', { status: 500 });

  let provider = 'adloot';

  // 4. التحقق من طلبات Timewall (نظام الحماية Hash)
  if (hash && revenue) {
    provider = 'timewall';
    const secretKey = context.env.TIMEWALL_SECRET_KEY;
    
    if (!secretKey) return new Response('Timewall secret key missing', { status: 500 });

    // دالة حساب SHA256
    const calcHash = async (str: string) => {
      const msgBuffer = new TextEncoder().encode(str);
      const hashBuffer = await crypto.subtle.digest('SHA-256', msgBuffer);
      const hashArray = Array.from(new Uint8Array(hashBuffer));
      return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
    };

    const expectedHash = await calcHash(userId + revenue + secretKey);
    
    if (expectedHash !== hash) {
      return new Response('Invalid Timewall hash signature', { status: 403 });
    }
  }

  const headers = {
    'apikey': supabaseKey,
    'Authorization': `Bearer ${supabaseKey}`,
    'Content-Type': 'application/json',
    'Prefer': 'return=representation'
  };

  try {
    // 5. تسجيل العملية في قاعدة البيانات
    const insertRes = await fetch(`${supabaseUrl}/rest/v1/offerwall_transactions`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        user_id: userId,
        provider: provider,
        transaction_id: transactionId,
        offer_id: offerId || 'timewall_offer',
        reward: reward,
        status: status
      })
    });

    if (!insertRes.ok) {
      const errText = await insertRes.text();
      if (errText.includes('23505') || insertRes.status === 409) return new Response('Duplicate transaction', { status: 200 });
      return new Response(`DB error: ${errText}`, { status: 500 });
    }

    // 6. جلب الرصيد وتحديثه
    const userRes = await fetch(`${supabaseUrl}/rest/v1/app_users?email=eq.${userId}&select=balance`, { headers });
    const users = await userRes.json();

    if (users && users.length > 0) {
      const currentBalance = users[0].balance || 0;
      const newBalance = currentBalance + reward;

      await fetch(`${supabaseUrl}/rest/v1/app_users?email=eq.${userId}`, {
        method: 'PATCH',
        headers,
        body: JSON.stringify({ balance: newBalance })
      });

      // 7. إرسال الإشعار لـ OneSignal
      const oneSignalAppId = (context.env.ONESIGNAL_APP_ID || '').trim();
      const oneSignalKey = (context.env.ONESIGNAL_REST_API_KEY || '').trim();

      if (oneSignalAppId && oneSignalKey) {
        const osRes = await fetch('https://api.onesignal.com/notifications?c=push', { 
          method: 'POST',
          headers: { 
            'Content-Type': 'application/json', 
            'Authorization': `Key ${oneSignalKey}` 
          },
          body: JSON.stringify({
            app_id: oneSignalAppId,
            include_aliases: { external_id: [userId] },
            target_channel: "push",
            headings: { en: "LootEarn 🎉" },
            contents: { en: `Success! You earned ${reward} IQD. Your balance is now ${newBalance} IQD.` }
          })
        });
        
        const osData = await osRes.json();
        
        return new Response(`Success. OneSignal Response: ${JSON.stringify(osData)}`, { status: 200 });
      }

      return new Response('Success (No OneSignal keys)', { status: 200 });
    } else {
      return new Response('User not found', { status: 404 });
    }
  } catch (error: any) {
    return new Response(`Internal Server Error: ${error.message}`, { status: 500 });
  }
};