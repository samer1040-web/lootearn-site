import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import MD5 from 'https://esm.sh/crypto-js@4.1.1/md5.js';

const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
const S2S_KEY = Deno.env.get('SPAWNTAP_S2S_KEY')!;

Deno.serve(async (req) => {
  try {
    const url = new URL(req.url);
    
    const txn_id = url.searchParams.get('txn_id')?.trim();
    const user_id = url.searchParams.get('user_id')?.trim();
    const payoutStr = url.searchParams.get('payout')?.trim();
    const signature = url.searchParams.get('signature')?.trim();

    if (!txn_id || !user_id || !payoutStr || !signature) {
      return new Response('Missing parameters', { status: 400 });
    }

    const payoutInt = parseInt(payoutStr, 10);
    const payoutFloat = parseFloat(payoutStr); 

    if (isNaN(payoutInt) || isNaN(payoutFloat)) {
       return new Response('Invalid payout', { status: 400 });
    }

    // 1. التحقق من التوقيع
    const stringToHash = `${S2S_KEY}.${user_id}.${payoutInt}.${txn_id}`;
    const expectedSig = MD5(stringToHash).toString();

    if (expectedSig !== signature) {
      console.error('Invalid signature details:', { expected: expectedSig, received: signature });
      return new Response('Invalid signature', { status: 403 });
    }

    // 2. التحقق من عدم تكرار المعاملة
    const sourceIdentifier = `spawntap_offer_${txn_id}`;
    const { data: existingTx } = await db
      .from('transactions')
      .select('id')
      .eq('source', sourceIdentifier)
      .maybeSingle();

    if (existingTx) {
      return new Response('OK', { status: 200 });
    }

    // 3. جلب بيانات المستخدم أو إنشاؤه إذا كان زائراً
    let userEmail = null;
    let currentBalance = 0;
    
    const { data: appUser } = await db.from('app_users').select('email, balance').eq('id', user_id).maybeSingle();

    if (appUser) {
      userEmail = appUser.email;
      currentBalance = appUser.balance || 0;
    } else {
      // إذا لم يوجد، فهو زائر.. نبحث عن إيميله في auth.users
      const { data: authData, error: authError } = await db.auth.admin.getUserById(user_id);
      
      if (authData && authData.user && authData.user.email) {
        userEmail = authData.user.email;
      } else {
        // إذا لم يملك إيميل، ننشئ إيميل وهمي للزائر
        userEmail = `guest_${user_id.substring(0, 8)}@lootearn.top`; 
      }

      // إنشاء سطر جديد للزائر في app_users (مع كلمة مرور عشوائية)
      const { error: insertError } = await db.from('app_users').insert({
        id: user_id,
        email: userEmail,
        password: crypto.randomUUID(),
        balance: 0,
        game_balance: 0
      });
      
      if (insertError) {
         console.error('Failed to create guest user:', insertError);
         return new Response('Failed to create user', { status: 500 });
      }
    }

    // 4. إضافة النقاط (تحديث عمود balance)
    const newBalance = currentBalance + payoutFloat;
    const { error: updateError } = await db
      .from('app_users')
      .update({ balance: newBalance })
      .eq('id', user_id);

    if (updateError) {
      console.error('Failed to update app_users balance:', updateError);
      return new Response('DB Update Error', { status: 500 });
    }

    // 5. تسجيل المعاملة في جدول transactions
    const { error: txError } = await db
      .from('transactions')
      .insert({
        user_email: userEmail,
        amount: payoutFloat,
        source: sourceIdentifier
      });

    if (txError) {
      console.error('Failed to insert transaction:', txError);
    }

    return new Response('OK', { status: 200 });

  } catch (error) {
    console.error('General Error:', error);
    return new Response('Internal Server Error', { status: 500 });
  }
});