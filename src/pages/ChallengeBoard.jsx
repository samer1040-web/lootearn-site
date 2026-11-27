import { useCallback, useEffect, useRef, useState } from 'react';
import { supabase, joinChallenge, elevate, getSession } from '../session'; 
import { useApp } from '@/context/AppContext'; 
import './challenge-board.css';

const GAME_URL = 'https://game.lootearn.top/';
const ADSTERRA = { key: 'PUT_YOUR_BANNER_KEY', width: 300, height: 250 };
const ADSTERRA_SRC = (key) => `//www.highperformanceformat.com/${key}/invoke.js`;

const ERRORS = {
  not_eligible: 'تحتاج أولاً لإكمال المباريات التدريبية (3 خصوم مختلفين) وحساب عمره يوم على الأقل.',
  daily_attempts_limit: 'استنفدت محاولاتك اليوم. عد غداً.',
  daily_win_cap: 'وصلت لسقف الأرباح اليومي.',
  penalized: 'أنت محظور مؤقتاً من التحديات الممولة بسبب الغياب المتكرر.',
  already_in_challenge: 'أنت موجود في تحدٍ آخر بالفعل.',
  full: 'اكتمل هذا التحدي.',
  not_joinable: 'هذا التحدي لم يعد متاحاً.',
  same_device: 'لا يمكن اللعب ضد نفس الجهاز.',
  pair_cooldown: 'لعبت ضد هذا الخصم اليوم. جرّب تحدياً آخر.',
  rate_limited: 'محاولات كثيرة. انتظر دقيقة.',
  cannot_leave_now: 'لا يمكن الانسحاب بعد بدء المباراة.',
  not_playing: 'المباراة لم تعد جارية.',
  match_expired: 'انتهى وقت هذه المباراة.',
  not_admin: 'هذا الحساب لا يملك صلاحيات المدير.',
  insufficient_balance: 'رصيدك لا يكفي لإنشاء التحدي.',
};
const errText = (code) => ERRORS[code] || 'حدث خطأ غير متوقع (' + code + ')';

const getAvatarUrl = (tag) => {
  if (!tag) return '/avatars/images.jfif';
  let hash = 0;
  for (let i = 0; i < tag.length; i++) hash = tag.charCodeAt(i) + ((hash << 5) - hash);
  const index = Math.abs(hash) % 14; // 14 لأن لديك 14 صورة
  if (index === 0) return '/avatars/images.jfif';
  return `/avatars/images%20(${index}).jfif`;
};

function useServerOffset() {
  const [offset, setOffset] = useState(0);
  useEffect(() => {
    let alive = true;
    const sync = async () => {
      const t0 = Date.now();
      const { data } = await supabase.rpc('get_server_time');
      if (!alive || !data) return;
      const rtt = Date.now() - t0;
      setOffset(new Date(data).getTime() - (t0 + rtt / 2));
    };
    sync();
    const t = setInterval(sync, 5 * 60 * 1000);
    return () => { alive = false; clearInterval(t); };
  }, []);
  return offset;
}

function useServerNow(offset) {
  const [now, setNow] = useState(() => Date.now() + offset);
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now() + offset), 250);
    return () => clearInterval(t);
  }, [offset]);
  return now;
}

function useBoard() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  
  const load = useCallback(async () => {
    const { data, error } = await supabase
      .from('challenge_board')
      .select('*')
      .order('reward_points', { ascending: false });

    if (error) {
      console.error('Error fetching board:', error);
      setLoadError((error.code ? error.code + ': ' : '') + error.message);
    } else {
      setLoadError(null);
      setRows(data ?? []);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
    const poll = setInterval(() => { if (!document.hidden) load(); }, 3000); 
    return () => clearInterval(poll);
  }, [load]);
  
  return { rows, loading, loadError, reload: load };
}

async function getDeviceHash() {
  let id = '';
  try {
    id = localStorage.getItem('dvid') || '';
    if (!id) { id = crypto.randomUUID(); localStorage.setItem('dvid', id); }
  } catch { /* وضع خاص */ }
  const raw = [id, navigator.userAgent, screen.width + 'x' + screen.height, Intl.DateTimeFormat().resolvedOptions().timeZone].join('|');
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(raw));
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');
}

function AdsterraBanner({ adKey = ADSTERRA.key, width = ADSTERRA.width, height = ADSTERRA.height }) {
  const srcDoc = `<!doctype html><html><body style="margin:0;display:flex;justify-content:center;background:transparent">
<script>atOptions={'key':'${adKey}','format':'iframe','height':${height},'width':${width},'params':{}};</script>
<script src="${ADSTERRA_SRC(adKey)}"></script></body></html>`;
  return (
    <div className="ad-wrap">
      <span className="ad-label">إعلان</span>
      <iframe
        title="ad"
        srcDoc={srcDoc}
        width={width}
        height={height}
        loading="lazy"
        scrolling="no"
        sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox"
      />
    </div>
  );
}

function Slot({ player, isMe, label }) {
  const avatarUrl = player ? getAvatarUrl(player.tag) : null;
  
  return (
    <div className={'slot' + (player ? ' filled' : '') + (isMe ? ' me' : '')} style={{ position: 'relative' }}>
      <div className="avatar" style={{ overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#1a1a24' }}>
        {avatarUrl ? (
          <img 
            src={avatarUrl} 
            alt="avatar" 
            onError={(e) => { 
              e.currentTarget.onerror = null; // حماية من الوميض
              e.currentTarget.src = '/avatars/images.jfif'; 
            }} 
            style={{ width: '100%', height: '100%', objectFit: 'contain', transform: 'scale(1.2)' }} 
          />
        ) : (
          <span>{player ? '🎮' : '?'}</span>
        )}
      </div>
      <div className="slot-name">
        {player ? (isMe ? 'أنت' : 'لاعب ' + (player.tag || 'منافس')) : label}
      </div>
      {player?.entered && <div className="slot-tag">داخل الساحة</div>}
    </div>
  );
}

function fmt(ms) {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
}

function ChallengeCard({ c, me, now, busy, onJoin, onLeave, onEnter, isTg }) {
  const players = c.players || [];
  const p1 = players[0], p2 = players[1];
  const iAmIn = players.some((p) => p.is_me);
  const startMs = c.start_time ? new Date(c.start_time).getTime() : null;
  const remaining = startMs ? Math.ceil((startMs - now) / 1000) : null;
  const waitLeft = c.waiting_expires_at ? new Date(c.waiting_expires_at).getTime() - now : 0;

  return (
    <article className={'card st-' + c.status}>
      <header className="card-head">
        <h3>تحدي 1v1</h3>
        <span className="reward">🏆 {c.reward_points} نقطة</span>
      </header>

      <div className="arena" style={{ position: 'relative' }}>
        <Slot player={p1} isMe={!!p1?.is_me} label="بانتظار لاعب" />
        
        <div className="center" style={{ position: 'relative', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
          {c.status === 'starting' && (
            <div style={{ position: 'absolute', width: '100%', height: '100%', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 0 }}>
              <div style={{ width: '80px', height: '3px', background: 'linear-gradient(90deg, transparent, #facc15, transparent)', filter: 'blur(2px)', animation: 'pulse 0.5s infinite' }}></div>
              <div style={{ position: 'absolute', width: '40px', height: '40px', background: 'rgba(250, 204, 21, 0.2)', borderRadius: '50%', filter: 'blur(10px)', animation: 'ping 1s infinite' }}></div>
            </div>
          )}

          <div style={{ zIndex: 1, position: 'relative' }}>
            {c.status === 'starting' && remaining > 0 && (
              <div className="count" key={remaining} style={{ fontSize: '2.5rem', fontWeight: 'bold', color: '#facc15', textShadow: '0 0 15px rgba(250,204,21,0.8)' }}>{remaining}</div>
            )}
            {c.status === 'starting' && remaining <= 0 && <div className="vs small" style={{ color: '#facc15' }}>جاري التحضير…</div>}
            {c.status === 'playing' && <div className="vs small" style={{ color: '#ef4444', animation: 'pulse 1s infinite' }}>جارية</div>}
            {c.status === 'waiting' && <div className="vs" style={{ fontSize: '1.5rem', color: '#6b7280', fontWeight: 'bold' }}>VS</div>}
          </div>
        </div>

        <Slot player={p2} isMe={!!p2?.is_me} label="بانتظار خصم" />
      </div>

      {c.status === 'waiting' && (
        <p className="hint">
          {p1 ? 'بانتظار خصم…' : 'التحدي فارغ'} · ينتهي خلال {fmt(waitLeft)}
        </p>
      )}
      {c.status === 'starting' && <p className="hint">اكتمل اللاعبون! ستبدأ المباراة بعد العداد.</p>}
      {c.status === 'playing' && !iAmIn && <p className="hint">المباراة جارية الآن.</p>}

      <footer className="card-actions">
        {!iAmIn && c.status === 'waiting' && (
          <button className="btn primary" disabled={busy} onClick={() => onJoin(c.id)}>انضم مجاناً</button>
        )}
        {iAmIn && (c.status === 'waiting' || (c.status === 'starting' && remaining > 0)) && (
          <button className="btn ghost" disabled={busy} onClick={() => onLeave(c.id)}>انسحاب</button>
        )}
        
        {iAmIn && c.status === 'playing' && (
          <button className="btn go" disabled={busy} onClick={() => onEnter(c.id)}>
            الدخول إلى الساحة
          </button>
        )}
      </footer>

      {!isTg && c.reward_points >= 100 && (
        <div style={{ marginTop: '10px' }}>
          <AdsterraBanner />
        </div>
      )}

      {iAmIn && c.status === 'waiting' && (
         <div style={{ marginTop: '10px' }}>
            <AdsterraBanner />
         </div>
      )}
    </article>
  );
}

export default function ChallengeBoard() {
  const { user } = useApp(); 
  const me = user?.id;
  const offset = useServerOffset();
  const now = useServerNow(offset);
  const { rows, loading, loadError, reload } = useBoard();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);
  const msgTimer = useRef(null);
  
  const [isTg, setIsTg] = useState(false);

  const [adminReward, setAdminReward] = useState(10);
  const [autoEnabled, setAutoEnabled] = useState(false);
  const [autoReward, setAutoReward] = useState(10);

  const activeGameRef = useRef(null);

  useEffect(() => {
    const tg = !!window.Telegram?.WebApp?.initData;
    setIsTg(tg);
  }, []);

  useEffect(() => {
    const myActiveGame = rows.find(c => c.status === 'playing' && c.players?.some(p => p.is_me));
    activeGameRef.current = myActiveGame?.id || null;
  }, [rows]);

  useEffect(() => {
    return () => {
      if (activeGameRef.current) {
        supabase.rpc('leave_challenge', { p_challenge: activeGameRef.current });
      }
    };
  }, []);

  useEffect(() => {
    if (!!window.Telegram?.WebApp?.initData) return;

    let s1, s2;

    const timer = setTimeout(() => {
      s1 = document.createElement('script');
      s1.async = true;
      s1.src = 'https://js.onclckmn.com/static/onclicka.js';
      s1.setAttribute('data-admpid', '472834');
      document.body.appendChild(s1);

      s2 = document.createElement('script');
      s2.async = true;
      s2.src = 'https://js.onclckmn.com/static/onclicka.js';
      s2.setAttribute('data-admpid', '472833');
      document.body.appendChild(s2);
    }, 60000);

    return () => {
      clearTimeout(timer);
      if (s1 && s1.parentNode) s1.parentNode.removeChild(s1);
      if (s2 && s2.parentNode) s2.parentNode.removeChild(s2);
      document.querySelectorAll('[id^="onclcka"], [class^="onclcka"], iframe[src*="onclcka"], div[data-admpid]').forEach(el => el.remove());
    };
  }, []);

  const toast = (text) => {
    setMsg(text);
    clearTimeout(msgTimer.current);
    msgTimer.current = setTimeout(() => setMsg(null), 5000);
  };

  useEffect(() => {
    if (!user?.is_admin) return;
    supabase.rpc('get_sponsored_config').then(({ data }) => {
      if (data && data.ok) {
        setAutoEnabled(data.auto_challenge_enabled);
        setAutoReward(data.auto_challenge_reward);
      }
    });
  }, [user]);

  const call = async (fn) => {
    setBusy(true);
    try { return await fn(); }
    catch (e) { toast('تعذر الاتصال بالخادم، حاول مجدداً.'); return null; }
    finally { setBusy(false); reload(); }
  };

  const handleCreateChallenge = () => call(async () => {
    const sess = getSession();
    if (!sess) return toast('❌ الجلسة غير موجودة في المتصفح. أعد فتح التطبيق.');

    const { data, error } = await supabase.rpc('admin_create_challenge', { p_reward: adminReward });
    
    if (error) return toast('تعذر إنشاء التحدي: ' + error.message);
    
    if (data?.error === 'elevation_required') {
      const pw = window.prompt('العمليات المالية تتطلب تأكيد كلمة المرور. أدخل كلمة مرور المدير:');
      if (!pw) return;
      
      const r = await elevate(pw);
      if (!r.ok) return toast('كلمة المرور غير صحيحة.');
      
      const { data: d2, error: e2 } = await supabase.rpc('admin_create_challenge', { p_reward: adminReward });
      if (e2) return toast('تعذر إنشاء التحدي: ' + e2.message);
      if (!d2?.ok) return toast(errText(d2?.error));
      toast('تم إنشاء التحدي بنجاح!');
    } else if (!data?.ok) {
      toast(errText(data?.error));
    } else {
      toast('تم إنشاء التحدي بنجاح!');
    }
  });

  const handleToggleAuto = async () => {
    const newState = !autoEnabled;
    setAutoEnabled(newState); 
    
    const { data, error } = await supabase.rpc('admin_toggle_auto_challenge', { p_enabled: newState });
    
    if (error || !data?.ok) {
       setAutoEnabled(!newState);
       toast('فشل التحديث. تأكد من صلاحياتك.');
    } else {
       toast(newState ? 'تم تفعيل البطولة التلقائية' : 'تم إيقاف البطولة التلقائية');
    }
  };

  const handleUpdateAutoReward = async () => {
    const { data, error } = await supabase.rpc('admin_toggle_auto_challenge', { p_enabled: autoEnabled, p_reward: autoReward });
    if (error || !data?.ok) toast('فشل الحفظ.');
    else toast('تم تحديث قيمة البطولة التلقائية');
  };

  const onJoin = (id) => call(async () => {
    const device = await getDeviceHash();
    const data = await joinChallenge(id, device);
    if (!data?.ok) toast(errText(data?.error));
  });

  const onLeave = (id) => call(async () => {
    const { data, error } = await supabase.rpc('leave_challenge', { p_challenge: id });
    if (error) return toast('تعذر الانسحاب.');
    if (!data?.ok) toast(errText(data?.error));
  });

  const onEnter = async (id) => {
    const { data, error } = await supabase.rpc('enter_arena', { p_challenge: id });
    if (error) return toast('تعذر دخول الساحة.');
    if (!data?.ok) return toast(errText(data?.error));
    
    const pName = encodeURIComponent(user?.email?.split('@')[0] || 'Player');
    
    if (data.role === 'host') {
       window.location.assign(`${GAME_URL}?name=${pName}#match=${encodeURIComponent(id)}&token=${encodeURIComponent(data.token)}`);
    } else {
       toast('جاري تجهيز الساحة... يرجى الانتظار');
       const checkRoom = setInterval(async () => {
           const { data: cData } = await supabase.from('challenge_board').select('room_code').eq('id', id).single();
           if (cData?.room_code) {
               clearInterval(checkRoom);
               window.location.assign(`${GAME_URL}?name=${pName}&room=${cData.room_code}#match=${encodeURIComponent(id)}&token=${encodeURIComponent(data.token)}`);
           }
       }, 2000);
    }
  };

  if (!me) {
    return <p className="board-empty">يجب تسجيل الدخول لعرض التحديات.</p>;
  }

  return (
    <section className="board" dir="rtl">
      <h2>بطولات واربح جوائز</h2>
      <p className="sub">الانضمام مجاني، والفائز يربح الجائزة.</p>

      {user?.is_admin && (
        <div style={{ background: '#161616', padding: '15px', borderRadius: '12px', marginBottom: '20px', border: '1px solid #334155' }}>
          <h3 style={{ color: '#eab308', marginBottom: '10px' }}>لوحة تحكم المدير</h3>
          
          <div style={{ display: 'flex', gap: '10px', marginBottom: '15px' }}>
            <input 
              type="number" 
              value={adminReward} 
              onChange={(e) => setAdminReward(Number(e.target.value))}
              style={{ flex: 1, padding: '8px', borderRadius: '6px', background: '#0a0a0a', color: '#fff', border: '1px solid #444' }}
              placeholder="قيمة الجائزة (مثلاً 100)"
            />
            <button 
              onClick={handleCreateChallenge} 
              disabled={busy}
              style={{ padding: '8px 20px', background: '#eab308', color: '#000', borderRadius: '6px', fontWeight: 'bold', border: 'none', cursor: 'pointer' }}
            >
              ➕ إنشاء تحدٍ بهذه القيمة
            </button>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '15px', borderTop: '1px solid #333', paddingTop: '15px' }}>
            <div style={{ flex: 1 }}>
              <label style={{ display: 'block', marginBottom: '5px', fontSize: '14px' }}>البطولة التلقائية (10 نقاط):</label>
              <button 
                onClick={handleToggleAuto}
                style={{ padding: '6px 15px', background: autoEnabled ? '#22c55e' : '#ef4444', color: '#fff', borderRadius: '6px', border: 'none', cursor: 'pointer' }}
              >
                {autoEnabled ? 'مُفعّلة (إيقاف)' : 'مُعطلة (تشغيل)'}
              </button>
            </div>
            
            <div>
              <label style={{ display: 'block', marginBottom: '5px', fontSize: '14px' }}>قيمة الجائزة التلقائية:</label>
              <div style={{ display: 'flex', gap: '5px' }}>
                <input 
                  type="number" 
                  value={autoReward} 
                  onChange={(e) => setAutoReward(Number(e.target.value))}
                  style={{ width: '70px', padding: '6px', borderRadius: '6px', background: '#0a0a0a', color: '#fff', border: '1px solid #444' }}
                />
                <button onClick={handleUpdateAutoReward} style={{ padding: '6px 10px', background: '#3b82f6', color: '#fff', borderRadius: '6px', border: 'none', cursor: 'pointer' }}>حفظ</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {msg && <div className="toast" role="alert">{msg}</div>}
      {loading && <p className="board-empty">جاري التحميل…</p>}
      {loadError && <div className="toast" role="alert">تعذر تحميل التحديات ({loadError})</div>}
      {!loading && !loadError && rows.length === 0 && <p className="board-empty">لا توجد تحديات الآن. اضغط الزر أعلاه لإنشاء واحد.</p>}

      <div className="grid">
        {rows.map((c) => (
          <ChallengeCard key={c.id} c={c} me={me} now={now} busy={busy} isTg={isTg}
            onJoin={onJoin} onLeave={onLeave} onEnter={onEnter} />
        ))}
      </div>
    </section>
  );
}