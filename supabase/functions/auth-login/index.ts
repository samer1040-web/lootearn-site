// =====================================================================
// auth-login v2 — Supabase Edge Function (Deno)
// =====================================================================
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import bcrypt from 'https://esm.sh/bcryptjs@2.4.3';

const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
  auth: { persistSession: false },
});
const PW_COL = Deno.env.get('PASSWORD_COLUMN') ?? 'password_hash';
const IP_SALT = Deno.env.get('IP_SALT') ?? '';
const IP_HEADERS = (Deno.env.get('IP_HEADER') ?? 'cf-connecting-ip,x-real-ip')
  .toLowerCase().split(',').map((s) => s.trim()).filter(Boolean);
const TICKET_HASHED = Deno.env.get('TICKET_HASHED') === '1';
const ORIGINS = (Deno.env.get('ALLOWED_ORIGINS') ?? '').split(',').map((s) => s.trim()).filter(Boolean);

const PLAYER_TTL_MS = 7 * 24 * 3600e3;
const ADMIN_TTL_MS = 8 * 3600e3;
const ELEVATE_MS = 5 * 60e3;
const DUMMY_HASH = bcrypt.hashSync('dummy-password-for-timing', 10);

const IP_TIERS: [number, number, number][] = [[5, 60, 30], [10, 900, 300], [20, 3600, 3600]];
const PAIR_LIMIT = 5; const PAIR_LIMIT_ADMIN = 10;
const EMAIL_GLOBAL_LIMIT = 30; const ELEVATE_LIMIT = 10;

const corsHeaders = (req: Request) => {
  const o = req.headers.get('origin') ?? '';
  return {
    'access-control-allow-origin': ORIGINS.includes(o) ? o : (ORIGINS[0] ?? ''),
    'access-control-allow-headers': 'content-type, apikey, x-session-token, x-debug-key',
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
function newToken() {
  const b = crypto.getRandomValues(new Uint8Array(32));
  return btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function clientIp(req: Request): string | null {
  for (const h of IP_HEADERS) {
    const v = req.headers.get(h);
    if (v) { const first = v.split(',')[0].trim(); if (first) return first; }
  }
  return null;
}

const minutesAgo = (m: number) => new Date(Date.now() - m * 60e3).toISOString();

async function ipBlockedFor(ipHash: string | null): Promise<number> {
  if (!ipHash) return 0;
  const { data } = await db.from('login_attempts').select('created_at')
    .eq('ip_hash', ipHash).eq('ok', false).gte('created_at', minutesAgo(60))
    .order('created_at', { ascending: false }).limit(60);
  const times = (data ?? []).map((r) => new Date(r.created_at).getTime());
  let wait = 0;
  for (const [n, winSec, blockSec] of IP_TIERS) {
    const inWin = times.filter((t) => t >= Date.now() - winSec * 1000);
    if (inWin.length >= n) wait = Math.max(wait, Math.ceil((inWin[0] + blockSec * 1000 - Date.now()) / 1000));
  }
  return Math.max(0, wait);
}

async function countFailures(email: string, ipHash: string | null, minutes: number) {
  let q = db.from('login_attempts').select('id', { count: 'exact', head: true })
    .eq('email', email).eq('ok', false).gte('created_at', minutesAgo(minutes));
  if (ipHash) q = q.eq('ip_hash', ipHash);
  const { count } = await q;
  return count ?? 0;
}

const logAttempt = (email: string, ipHash: string | null, ok: boolean) =>
  db.from('login_attempts').insert({ email, ip_hash: ipHash, ok });

async function issueSession(userId: string, isAdmin: boolean, ipHash: string | null, ua: string) {
  const token = newToken();
  const expires = new Date(Date.now() + (isAdmin ? ADMIN_TTL_MS : PLAYER_TTL_MS));
  const { error } = await db.from('app_sessions').insert({
    user_id: userId, token_hash: await sha256hex(token), expires_at: expires.toISOString(),
    ip_hash: ipHash, user_agent: ua.slice(0, 200), elevated_until: null,
  });
  if (error) throw error;
  return { token, expires_at: expires.toISOString(), user: { id: userId, is_admin: isAdmin } };
}

async function sessionFromHeader(req: Request) {
  const tok = req.headers.get('x-session-token') ?? '';
  if (tok.length < 20 || tok.length > 200) return null;
  const { data } = await db.from('app_sessions').select('id, user_id')
    .eq('token_hash', await sha256hex(tok)).is('revoked_at', null).gt('expires_at', new Date().toISOString()).maybeSingle();
  return data;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: corsHeaders(req) });
  if (req.method !== 'POST') return reply(req, { error: 'method_not_allowed' }, 405);

  let b: Record<string, unknown>;
  try { b = await req.json(); } catch { return reply(req, { error: 'bad_json' }, 400); }

  const ip = clientIp(req);
  const ipHash = ip ? await sha256hex(IP_SALT + ip) : null;
  if (!ip) console.error('auth-login: لا توجد ترويسة IP — أقفال الدخول معطّلة!');
  const ua = req.headers.get('user-agent') ?? '';

  try {
    if (b.action === 'ip_debug') {
      const dk = Deno.env.get('DEBUG_KEY') ?? '';
      if (!dk || req.headers.get('x-debug-key') !== dk) return reply(req, { error: 'unknown_action' }, 400);
      const seen: Record<string, string> = {};
      req.headers.forEach((v, k) => { if (/ip|forward|real|client|^cf-|ray|via/i.test(k)) seen[k] = v; });
      return reply(req, { chosen_ip: ip, ip_hash: ipHash, headers_used: IP_HEADERS, headers_seen: seen });
    }
    if (b.action === 'signup') {
      const email = String(b.email ?? '').trim().toLowerCase();
      const password = String(b.password ?? '');
      
      if (!email || !password || password.length < 6) {
        return reply(req, { error: 'invalid_signup_data' }, 400);
      }

      // التحقق من عدم وجود الإيميل مسبقاً
      const { data: existing } = await db.from('app_users').select('id').eq('email', email).maybeSingle();
      if (existing) {
        return reply(req, { error: 'email_exists' }, 400);
      }

      // تشفير كلمة المرور بأمان
      const hashedPassword = await bcrypt.hash(password, 10);

      // إنشاء الحساب من السيرفر (متخطياً RLS)
      const { data: newUser, error: insertError } = await db.from('app_users')
        .insert({ email, password: hashedPassword, balance: 0, game_balance: 0 })
        .select('id, is_admin')
        .single();

      if (insertError) {
        console.error('signup error', insertError);
        return reply(req, { error: 'server_error' }, 500);
      }

      // إصدار جلسة دخول تلقائية
      return reply(req, await issueSession(newUser.id, false, ipHash, ua));
    }
    if (b.action === 'login') {
      const email = String(b.email ?? '').trim().toLowerCase();
      const password = String(b.password ?? '');
      if (!email || !password || password.length > 200 || email.length > 200) {
        return reply(req, { error: 'invalid_credentials' }, 401);
      }
      const wait = await ipBlockedFor(ipHash);
      if (wait > 0) return reply(req, { error: 'too_many_attempts', retry_after: wait }, 429);

      const { data: u } = await db.from('app_users').select(`id, is_admin, ${PW_COL}`).eq('email', email).maybeSingle();

      if (ipHash) {
        const pairFails = await countFailures(email, ipHash, 15);
        if (pairFails >= (u?.is_admin ? PAIR_LIMIT_ADMIN : PAIR_LIMIT)) {
          return reply(req, { error: 'too_many_attempts', retry_after: 900 }, 429);
        }
      }
      if (ipHash && u && (await countFailures(email, null, 15)) >= EMAIL_GLOBAL_LIMIT) {
        let known = false;
        const { count } = await db.from('app_sessions').select('id', { count: 'exact', head: true })
          .eq('user_id', u.id).eq('ip_hash', ipHash);
        known = (count ?? 0) > 0;
        if (!known) return reply(req, { error: 'too_many_attempts', retry_after: 900 }, 429);
      }

      const hash = (u as Record<string, string> | null)?.[PW_COL] ?? DUMMY_HASH;
      const match = await bcrypt.compare(password, hash);
      const ok = !!u && match;
      await logAttempt(email, ipHash, ok);
      if (!ok) return reply(req, { error: 'invalid_credentials' }, 401);
      return reply(req, await issueSession(u!.id, !!u!.is_admin, ipHash, ua));
    }

    if (b.action === 'elevate') {
      const s = await sessionFromHeader(req);
      if (!s) return reply(req, { error: 'unauthorized' }, 401);
      const { data: u } = await db.from('app_users').select(`email, is_admin, ${PW_COL}`).eq('id', s.user_id).maybeSingle();
      if (!u || !(u as { is_admin: boolean }).is_admin) return reply(req, { error: 'not_admin' }, 403);

      const key = 'elevate:' + s.user_id;
      if ((await countFailures(key, null, 15)) >= ELEVATE_LIMIT) {
        return reply(req, { error: 'too_many_attempts', retry_after: 900 }, 429);
      }
      const match = await bcrypt.compare(String(b.password ?? '').slice(0, 200), (u as Record<string, string>)[PW_COL]);
      await logAttempt(key, ipHash, match);
      if (!match) return reply(req, { error: 'invalid_credentials' }, 401);

      const until = new Date(Date.now() + ELEVATE_MS).toISOString();
      await db.from('app_sessions').update({ elevated_until: until }).eq('id', s.id);
      return reply(req, { elevated_until: until });
    }

    if (b.action === 'logout') {
      const s = await sessionFromHeader(req);
      if (s) await db.from('app_sessions').update({ revoked_at: new Date().toISOString() }).eq('id', s.id);
      return reply(req, { ok: true });
    }

    if (b.action === 'ticket') {
      const ticket = String(b.ticket ?? '');
      if (ticket.length < 16 || ticket.length > 200) return reply(req, { error: 'invalid_ticket' }, 401);
      const wait = await ipBlockedFor(ipHash);
      if (wait > 0) return reply(req, { error: 'too_many_attempts', retry_after: wait }, 429);

      const key = TICKET_HASHED ? await sha256hex(ticket) : ticket;
      const nowIso = new Date().toISOString();
      const fail = async () => { await logAttempt('ticket', ipHash, false); return reply(req, { error: 'invalid_ticket' }, 401); };

      const { data: t } = await db.from('login_tokens').select('email').eq('token', key).gt('expires_at', nowIso).maybeSingle();
      if (!t) return await fail();
      const { data: u } = await db.from('app_users').select('id, is_admin').eq('email', String(t.email).toLowerCase()).maybeSingle();
      if (!u) return await fail();
      if (u.is_admin) return reply(req, { error: 'admin_requires_password' }, 403);
      
      const { data: del } = await db.from('login_tokens').delete().eq('token', key).gt('expires_at', nowIso).select('token');
      if (!del || del.length === 0) return await fail();
      return reply(req, await issueSession(u.id, false, ipHash, ua));
    }

    return reply(req, { error: 'unknown_action' }, 400);
  } catch (e) {
    console.error('auth-login error', e);
    return reply(req, { error: 'server_error' }, 500);
  }
});