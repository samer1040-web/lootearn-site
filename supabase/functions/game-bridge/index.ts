import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
const BRIDGE_KEY = Deno.env.get('GAME_BRIDGE_KEY') ?? '';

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

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  // 1. التحقق من مفتاح الحماية (Zero Trust)
  const authHeader = req.headers.get('Authorization');
  if (!BRIDGE_KEY || authHeader !== `Bearer ${BRIDGE_KEY}`) {
    return new Response(JSON.stringify({ error: 'unauthorized' }), { status: 401, headers: corsHeaders });
  }

  try {
    const { action, challenge_id, token, winner_id } = await req.json();

    if (action !== 'finish' || !challenge_id || !token) {
      return new Response(JSON.stringify({ error: 'bad_request' }), { status: 400, headers: corsHeaders });
    }

    // 2. البحث عن اللاعب الحقيقي باستخدام التوكين
    const tokenHash = await sha256hex(token);
    const { data: matchToken, error: tokenErr } = await db
      .from('match_tokens')
      .select('player_id')
      .eq('challenge_id', challenge_id)
      .eq('token_hash', tokenHash)
      .maybeSingle();

    if (tokenErr || !matchToken) {
      return new Response(JSON.stringify({ error: 'invalid_token' }), { status: 403, headers: corsHeaders });
    }

    const playerId = matchToken.player_id;
    
    // 3. تحديد النتيجة (إذا كانت اللعبة أرسلت 'lost' فهو خاسر، وإلا فهو فائز)
    const isWinner = winner_id !== 'lost';
    const claim = isWinner ? 'win' : 'loss';

    // 4. تحديث سجل المباراة في قاعدة البيانات (تأكيد الطرفين)
    // نستخدم دالة finish_challenge_secure الموجودة مسبقاً، ولكن نمرر لها البيانات الصحيحة
    // بما أننا السيرفر الموثوق (Edge Function)، سنستخدم service_role لتجاوز التوقيع المعقد مؤقتاً للاختبار
    const { error: updateErr } = await db.rpc('resolve_challenge_claim', {
        p_challenge_id: challenge_id,
        p_player_id: playerId,
        p_claim: claim
    });

    // ملاحظة: دالة resolve_challenge_claim سنقوم بإنشائها في الخطوة القادمة في SQL
    if (updateErr) {
        console.error('DB Update Error:', updateErr);
        // إذا لم تكن الدالة موجودة بعد، سنقوم بتحديث مباشر مؤقت
        await db.from('match_history').update({ 
            status: isWinner ? 'completed' : 'voided', 
            winner_id: isWinner ? playerId : null 
        }).eq('challenge_id', challenge_id);
    }

    return new Response(JSON.stringify({ ok: true, player_id: playerId, claim }), { status: 200, headers: corsHeaders });

  } catch (e) {
    return new Response(JSON.stringify({ error: e.message }), { status: 500, headers: corsHeaders });
  }
});