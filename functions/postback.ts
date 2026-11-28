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

  // 3. التحقق الأمني (مفتاح سري لمنع التلاعب)
  const secret = url.searchParams.get('secret');
  const expectedSecret = context.env.POSTBACK_SECRET;
  if (expectedSecret && secret !== expectedSecret) {
    return new Response('Unauthorized: Invalid Secret Key', { status: 401 });
  }

  // 4. استخراج البيانات (دعم AdLoot, Timewall, Qufay, Wallunex)
  let userId = url.searchParams.get('user_id') || url.searchParams.get('subid');
  let rewardStr = url.searchParams.get('reward') || url.searchParams.get('points');
  const payoutStr = url.searchParams.get('payout'); // دعم Wallunex
  let transactionId = url.searchParams.get('transaction_id') || url.searchParams.get('click_id');
  const offerId = url.searchParams.get('offer_id') || 'generic_offer';
  const status = url.searchParams.get('status');
  
  // بيانات Timewall الإضافية
  const hash = url.searchParams.get('hash');
  const revenue = url.searchParams.get('revenue');

  if (!userId || (!rewardStr && !payoutStr) || !transactionId) {
    return new Response('Missing parameters', { status: 400 });
  }
  
  // دعم الحالة (approved, 1, completed)
  const statusStr = status ? status.toLowerCase() : '';
  if (statusStr !== '1' && statusStr !== 'approved' && statusStr !== 'completed') {
    return new Response('Offer not approved yet', { status: 200 });
  }

  // 👇 حساب النقاط الذكي (هنا التعديل لـ Wallunex) 👇
  let reward = 0;
  if (payoutStr) {
    // إذا أرسلت الشركة (payout) بالدولار، نضرب في 500 (أي 1000 نقطة للدولار ونصفها للزائر)
    const payout = parseFloat(payoutStr);
    if (!isNaN(payout) && payout > 0) {
      reward = payout * 500;
    }
  } else if (rewardStr) {
    // إذا أرسلت الشركة (reward) جاهزة (مثل Qufay)، نأخذها كما هي
    reward = parseFloat(rewardStr);
  }

  if (isNaN(reward) || reward <= 0) return new Response('Invalid reward calculation', { status: 400 });
  if (!supabaseUrl || !supabaseKey) return new Response('Server configuration error', { status: 500 });

  let provider = 'adloot';
  if (url.searchParams.has('subid') || url.searchParams.has('points')) provider = 'qufay';
  if (payoutStr) provider = 'wallunex';

  // 5. التحقق من طلبات Timewall (نظام الحماية Hash)
  if (hash && revenue) {
    provider = 'timewall';
    const secretKey = context.env.TIMEWALL_SECRET_KEY;
    if (!secretKey) return new Response('Timewall secret key missing', { status: 500 });

    const calcHash = async (str: string) => {
      const msgBuffer = new TextEncoder().encode(str);
      const hashBuffer = await crypto.subtle.digest('SHA-256', msgBuffer);
      const hashArray = Array.from(new Uint8Array(hashBuffer));
      return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
    };

    const expectedHash = await calcHash(userId + revenue + secretKey);
    if (expectedHash !== hash) return new Response('Invalid Timewall hash signature', { status: 403 });
  }

  const headers = {
    'apikey': supabaseKey,
    'Authorization': `Bearer ${supabaseKey}`,
    'Content-Type': 'application/json',
    'Prefer': 'return=representation'
  };

  try {
    // 6. تسجيل العملية في قاعدة البيانات
    const insertRes = await fetch(`${supabaseUrl}/rest/v1/offerwall_transactions`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        user_id: userId,
        provider: provider,
        transaction_id: transactionId,
        offer_id: offerId,
        reward: reward,
        status: status
      })
    });

    if (!insertRes.ok) {
      const errText = await insertRes.text();
      if (errText.includes('23505') || insertRes.status === 409) return new Response('Duplicate transaction', { status: 200 });
      return new Response(`DB error: ${errText}`, { status: 500 });
    }

    // 7. جلب الرصيد وتحديثه
    const userRes = await fetch(`${supabaseUrl}/rest/v1/app_users?or=(id.eq.${userId},email.eq.${userId})&select=id,balance,email`, { headers });
    const users = await userRes.json();

    if (users && users.length > 0) {
      const user = users[0];
      const currentBalance = user.balance || 0;
      const newBalance = currentBalance + reward;
      const actualUserId = user.id;

      await fetch(`${supabaseUrl}/rest/v1/app_users?id=eq.${actualUserId}`, {
        method: 'PATCH',
        headers,
        body: JSON.stringify({ balance: newBalance })
      });

      // 8. إرسال الإشعار لـ OneSignal
      const oneSignalAppId = (context.env.ONESIGNAL_APP_ID || '').trim();
      const oneSignalKey = (context.env.ONESIGNAL_REST_API_KEY || '').trim();

      if (oneSignalAppId && oneSignalKey) {
        await fetch('https://api.onesignal.com/notifications?c=push', { 
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Authorization': `Key ${oneSignalKey}` },
          body: JSON.stringify({
            app_id: oneSignalAppId,
            include_aliases: { external_id: [actualUserId] },
            target_channel: "push",
            headings: { en: "LootEarn 🎉" },
            contents: { en: `Success! You earned ${reward} IQD. Your balance is now ${newBalance} IQD.` }
          })
        });
      }

      return new Response('Success', { status: 200 });
    } else {
      return new Response('User not found', { status: 404 });
    }
  } catch (error: any) {
    return new Response(`Internal Server Error: ${error.message}`, { status: 500 });
  }
};