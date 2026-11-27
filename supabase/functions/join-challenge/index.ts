// =====================================================================
// join-challenge — Supabase Edge Function (Deno)
// =====================================================================
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const URL_ = Deno.env.get('SUPABASE_URL')!;
const SERVICE = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const IP_SALT = Deno.env.get('IP_SALT') ?? '';
const IP_HEADERS = (Deno.env.get('IP_HEADER') ?? 'cf-connecting-ip,x-real-ip')
  .toLowerCase().split(',').map((s) => s.trim()).filter(Boolean);
const ORIGINS = (Deno.env.get('ALLOWED_ORIGINS') ?? '').split(',').map((s) => s.trim()).filter(Boolean);

const corsHeaders = (req: Request) => {
  const o = req.headers.get('origin') ?? '';
  return {
    'access-control-allow-origin': ORIGINS.includes(o) ? o : (ORIGINS[0] ?? ''),
    'access-control-allow-headers': 'content-type, apikey, x-session-token',
    'access-control-allow-methods': 'POST, OPTIONS',
    vary: 'origin',
  };
};
const reply = (req: Request, obj: unknown, status = 200) =>
  new Response(JSON.stringify(obj), { status, headers: { 'content-type': 'application/json', ...corsHeaders(req) } });

async function sha256hex(s: string) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');
}
const isUuid = (s: unknown) => typeof s === 'string' && /^[0-9a-f-]{36}$/i.test(s);

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: corsHeaders(req) });
  if (req.method !== 'POST') return reply(req, { error: 'method_not_allowed' }, 405);

  const token = req.headers.get('x-session-token') ?? '';
  if (token.length < 20 || token.length > 200) return reply(req, { ok: false, error: 'not_authenticated' }, 401);

  let b: Record<string, unknown>;
  try { b = await req.json(); } catch { return reply(req, { error: 'bad_json' }, 400); }
  if (!isUuid(b.challenge_id) || typeof b.device_hash !== 'string' || b.device_hash.length < 16 || b.device_hash.length > 128) {
    return reply(req, { ok: false, error: 'bad_args' }, 400);
  }

  let ip = '';
  for (const h of IP_HEADERS) {
    const v = req.headers.get(h);
    if (v && v.split(',')[0].trim()) { ip = v.split(',')[0].trim(); break; }
  }
  const ipHash = ip ? await sha256hex(IP_SALT + ip) : null;

  const db = createClient(URL_, SERVICE, {
    auth: { persistSession: false },
    global: { headers: { 'x-session-token': token } },
  });

  const { data, error } = await db.rpc('join_challenge', {
    p_challenge: b.challenge_id,
    p_ip_hash: ipHash,
    p_device_hash: b.device_hash,
  });

  if (error) {
    if (String(error.message).includes('not_authenticated')) return reply(req, { ok: false, error: 'not_authenticated' }, 401);
    console.error('join error', error);
    return reply(req, { ok: false, error: 'server_error' }, 500);
  }
  return reply(req, data);
});