import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Content-Type': 'application/json',
};

async function sha256hex(s: string) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');
}

function newToken() {
  const b = crypto.getRandomValues(new Uint8Array(32));
  return btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const { initData, startParam } = await req.json();
    
    if (!initData) {
      return new Response(JSON.stringify({ loggedIn: false, error: 'no_initData' }), { status: 200, headers: corsHeaders });
    }

    const urlParams = new URLSearchParams(initData);
    const tgUser = JSON.parse(urlParams.get('user') || '{}');
    const tgId = String(tgUser.id);
    
    if (!tgId) return new Response(JSON.stringify({ loggedIn: false, error: 'no_tg_id' }), { status: 200, headers: corsHeaders });

    let user = null;

    // 1. الدخول من الموقع (عبر التذكرة)
    if (startParam) {
       const { data: tokenData } = await db.from('login_tokens').select('email').eq('token', startParam).maybeSingle();
       
       if (tokenData) {
           const { data: userData } = await db.from('app_users').select('*').eq('email', tokenData.email).maybeSingle();
           user = userData;
           
           if (user) {
               // 🌟 فك ارتباط التليجرام من أي حساب قديم (لدعم تعدد الحسابات) 🌟
               await db.from('app_users').update({ telegram_id: null }).eq('telegram_id', tgId);
               // ربطه بالحساب الجديد
               await db.from('app_users').update({ telegram_id: tgId }).eq('id', user.id);
               // حذف التذكرة
               await db.from('login_tokens').delete().eq('token', startParam);
           }
       }
    }
    
    // 2. الدخول من داخل التليجرام مباشرة
    if (!user) {
       const { data: userData } = await db.from('app_users').select('*').eq('telegram_id', tgId).maybeSingle();
       user = userData;
    }

    if (!user) {
       return new Response(JSON.stringify({ loggedIn: false, error: 'user_not_found' }), { status: 200, headers: corsHeaders });
    }

    // --- إنشاء توكين الجلسة ---
    const rawToken = newToken();
    const expires = new Date(Date.now() + 7 * 24 * 3600e3);
    
    const { error: insertError } = await db.from('app_sessions').insert({
      user_id: user.id,
      token_hash: await sha256hex(rawToken),
      expires_at: expires.toISOString(),
      user_agent: 'Telegram Mini App'
    });

    // 👇 إضافة تسجيل خطأ إذا فشل حفظ الجلسة في قاعدة البيانات
    if (insertError) {
      console.error('Insert session error:', insertError);
      return new Response(JSON.stringify({ loggedIn: false, error: 'session_insert_failed', details: insertError }), { status: 200, headers: corsHeaders });
    }

    return new Response(JSON.stringify({ 
      loggedIn: true, 
      user: user,
      token: rawToken,
      expires_at: expires.toISOString()
    }), { status: 200, headers: corsHeaders });

  } catch (error) {
    console.error("TG Session Error:", error);
    return new Response(JSON.stringify({ loggedIn: false, error: error.message }), { status: 200, headers: corsHeaders });
  }
});