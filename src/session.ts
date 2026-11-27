// =====================================================================
// session.ts — عميل الجلسات المخصصة (يدعم الكوكيز لحل مشاكل الهواتف)
// =====================================================================
import { createClient } from '@supabase/supabase-js';

const SB_URL = import.meta.env.VITE_SUPABASE_URL as string;
const SB_ANON = import.meta.env.VITE_SUPABASE_ANON_KEY as string;
const KEY = 'sc_session';
const listeners = new Set<(s: any) => void>();

let memorySession: any = null;

// دوال مساعدة للكوكيز
function setCookie(name: string, value: string, days = 7) {
  const expires = new Date(Date.now() + days * 864e5).toUTCString();
  document.cookie = name + '=' + encodeURIComponent(value) + '; expires=' + expires + '; path=/; SameSite=Lax';
}

function getCookie(name: string) {
  return document.cookie.split('; ').reduce((r, v) => {
    const parts = v.split('=');
    return parts[0] === name ? decodeURIComponent(parts[1]) : r;
  }, '');
}

function deleteCookie(name: string) {
  setCookie(name, '', -1);
}

export function getSession() {
  if (memorySession) return memorySession;
  
  // 1. التخزين المحلي
  try {
    const s = localStorage.getItem(KEY);
    if (s) { memorySession = JSON.parse(s); return memorySession; }
  } catch { /* محظور */ }

  // 2. تخزين الجلسة
  try {
    const s = sessionStorage.getItem(KEY);
    if (s) { memorySession = JSON.parse(s); return memorySession; }
  } catch { /* محظور */ }

  // 3. الكوكيز (الحل للهواتف)
  try {
    const c = getCookie(KEY);
    if (c) { memorySession = JSON.parse(c); return memorySession; }
  } catch { /* محظور */ }

  return null;
}

export function setSession(s: any) {
  memorySession = s;
  const str = s ? JSON.stringify(s) : null;

  // الحفظ في المتصفح
  try { str ? localStorage.setItem(KEY, str) : localStorage.removeItem(KEY); } catch {}
  try { str ? sessionStorage.setItem(KEY, str) : sessionStorage.removeItem(KEY); } catch {}
  
  // الحفظ في الكوكيز
  try {
    if (str) setCookie(KEY, str);
    else deleteCookie(KEY);
  } catch {}

  listeners.forEach((fn) => fn(s));
}

export function onSessionChange(fn: (s: any) => void) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export const supabase = createClient(SB_URL, SB_ANON, {
  auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  global: {
    fetch: (input: any, init: any = {}) => {
      const headers = new Headers(init.headers);
      const s = getSession();
      if (s?.token) headers.set('x-session-token', s.token);
      return fetch(input, { ...init, headers });
    },
  },
});

async function authCall(action: string, body: any = {}, withSession = false) {
  const headers: Record<string, string> = { 'content-type': 'application/json', apikey: SB_ANON };
  const s = getSession();
  if (withSession && s) headers['x-session-token'] = s.token;
  
  const res = await fetch(`${SB_URL}/functions/v1/auth-login`, {
    method: 'POST', headers, body: JSON.stringify({ action, ...body }),
  });
  const data: any = await res.json().catch(() => ({}));
  return { status: res.status, data };
}

export async function login(email: string, password: string) {
  const { status, data } = await authCall('login', { email, password });
  if (status === 200 && data.token) { 
    // 👇 التعديل الجوهري: حقن الإيميل داخل التوكين لمنع تسجيل الخروج الوهمي
    if (data.user) data.user.email = email; 
    setSession(data); 
    return { ok: true, session: data }; 
  }
  return { ok: false, error: data.error || 'login_failed', retryAfter: data.retry_after };
}

export async function loginWithTicket(ticket: string) {
  const { status, data } = await authCall('ticket', { ticket });
  if (status === 200 && data.token) { setSession(data); return { ok: true, session: data }; }
  return { ok: false, error: data.error || 'ticket_failed' };
}

export async function logout() {
  await authCall('logout', {}, true).catch(() => {});
  setSession(null);
}

export async function elevate(password: string) {
  const { status, data } = await authCall('elevate', { password }, true);
  if (status === 200) return { ok: true, until: data.elevated_until };
  return { ok: false, error: data.error || 'elevate_failed', retryAfter: data.retry_after };
}

export async function joinChallenge(challengeId: string, deviceHash: string) {
  const s = getSession();
  
  if (!s || !s.token) {
    return { ok: false, error: 'not_authenticated' };
  }
  
  try {
    const res = await fetch(`${SB_URL}/rest/v1/rpc/join_challenge`, {
      method: 'POST',
      headers: {
        'apikey': SB_ANON,
        'Authorization': `Bearer ${SB_ANON}`,
        'Content-Type': 'application/json',
        'x-session-token': s.token 
      },
      body: JSON.stringify({
        p_challenge: challengeId,
        p_device_hash: deviceHash
      })
    });
    
    const data = await res.json();
    if (!res.ok) {
      return { ok: false, error: data.message || data.error || 'join_failed' };
    }
    return data;
  } catch (err) {
    return { ok: false, error: 'network_error' };
  }
}

export async function validateSession() {
  if (!getSession()) return false;
  const { data, error } = await supabase.rpc('whoami');
  if (error) return true; 
  if (!data?.user_id) { setSession(null); return false; }
  return true;
}