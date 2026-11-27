export async function onRequestPost(context: any) {
  const { request, env } = context;
  
  try {
    const body = await request.json();
    const email = body.email;
    const amount = Number(body.amount) || 5;

    if (!email) {
      return new Response(JSON.stringify({ error: "Email is required" }), { status: 400, headers: { "Content-Type": "application/json" } });
    }

    const supabaseUrl = "https://kirsjemjkstvnuqpwian.supabase.co";
    const supabaseKey = env.SUPABASE_SECRET_KEY; 

    if (!supabaseKey) {
       return new Response(JSON.stringify({ error: "Server configuration missing (SUPABASE_SECRET_KEY not set)" }), { status: 500, headers: { "Content-Type": "application/json" } });
    }

    const res = await fetch(`${supabaseUrl}/rest/v1/rpc/add_telegram_points`, {
      method: 'POST',
      headers: {
        'apikey': supabaseKey,
        'Authorization': `Bearer ${supabaseKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ p_email: email, p_amount: amount })
    });

    if (!res.ok) {
      const errorText = await res.text();
      throw new Error(errorText);
    }

    return new Response(JSON.stringify({ success: true, message: "Points added securely" }), { status: 200, headers: { "Content-Type": "application/json" } });
  } catch (err: any) {
    return new Response(JSON.stringify({ error: err.message }), { status: 500, headers: { "Content-Type": "application/json" } });
  }
}