import { useState, useEffect, useRef } from 'react';
import { useApp } from '@/context/AppContext';
import { supabase } from '@/lib/supabase';
import { supabase as sessionSupabase, login, getSession, logout } from '../session';
import { ArrowLeft, Swords, Trophy, Timer, Globe, ChevronDown, CheckCircle2, XCircle, Loader2, Search, Info, X, Crosshair, Brain, Play, Coins, LogOut, Mail, Lock, LogIn } from 'lucide-react';
import AdGateModal, { hasPendingAdGate } from './AdGateModal';
import ChallengeBoard from './ChallengeBoard';

const QUESTIONS = [
  { q: "5 + 7 = ?", options: ["10", "12", "14"], answer: "12" }, { q: "9 * 3 = ?", options: ["27", "21", "24"], answer: "27" }, { q: "15 - 8 = ?", options: ["5", "7", "9"], answer: "7" }, { q: "12 / 4 = ?", options: ["2", "3", "4"], answer: "3" }, { q: "10 + 20 = ?", options: ["20", "30", "40"], answer: "30" }, { q: "2 * 2 * 2 = ?", options: ["6", "8", "10"], answer: "8" }, { q: "50 - 15 = ?", options: ["30", "35", "40"], answer: "35" }, { q: "7 * 7 = ?", options: ["42", "49", "56"], answer: "49" }, { q: "ما هي عاصمة اليابان؟", options: ["بكين", "طوكيو", "سيول"], answer: "طوكيو" }, { q: "ما هو أكبر كوكب في المجموعة الشمسية؟", options: ["المشتري", "زحل", "الأرض"], answer: "المشتري" }, { q: "كم عدد أيام الأسبوع؟", options: ["5", "6", "7"], answer: "7" }, { q: "ما هو لون السماء؟", options: ["أحمر", "أزرق", "أخضر"], answer: "أزرق" }, { q: "ما هي عاصمة فرنسا؟", options: ["لندن", "باريس", "روما"], answer: "باريس" }, { q: "ما هي عاصمة العراق؟", options: ["بغداد", "أربيل", "البصرة"], answer: "بغداد" }, { q: "ما هو أطول نهر في العالم؟", options: ["النيل", "الأمازون", "دجلة"], answer: "النيل" }, { q: "كم عدد قارات العالم؟", options: ["5", "6", "7"], answer: "7" }, { q: "ما هو الكوكب الأحمر؟", options: ["الزهرة", "المريخ", "عطارد"], answer: "المريخ" }, { q: "ما هي عاصمة مصر؟", options: ["الإسكندرية", "القاهرة", "الجيزة"], answer: "القاهرة" }, { q: "في أي قارة تقع مصر؟", options: ["آسيا", "أفريقيا", "أوروبا"], answer: "أفريقيا" }, { q: "ما هي عملة اليابان؟", options: ["اليوان", "الين", "الوون"], answer: "الين" }, { q: "ما هو الغاز الذي نتنفسه؟", options: ["النيتروجين", "الأكسجين", "ثاني أكسيد الكربون"], answer: "الأكسجين" }, { q: "ما هي أكبر حيوانات العالم؟", options: ["الفيل", "الحوت الأزرق", "الزرافة"], answer: "الحوت الأزرق" }, { q: "كم عدد قلوب الأخطبوط؟", options: ["1", "2", "3"], answer: "3" }, { q: "ما هو أسرع حيوان بري؟", options: ["الأسد", "الفهد", "الحصان"], answer: "الفهد" }, { q: "ما هو أكبر محيط في العالم؟", options: ["الأطلسي", "الهندي", "الهادي"], answer: "الهادي" }, { q: "ما هو المعدن السائل في درجة حرارة الغرفة؟", options: ["الحديد", "الزئبق", "الرصاص"], answer: "الزئبق" }, { q: "ما هي الصحراء الأكبر في العالم؟", options: ["الصحراء الكبرى", "صحراء الربع الخالي", "صحراء غوبي"], answer: "الصحراء الكبرى" }, { q: "كم عدد أسنان الإنسان البالغ؟", options: ["28", "32", "30"], answer: "32" }, { q: "ما هو العضو المسؤول عن ضخ الدم؟", options: ["الرئة", "القلب", "الكبد"], answer: "القلب" }, { q: "ما هي اللغة الأكثر تحدثاً في العالم؟", options: ["الإنجليزية", "الصينية", "الإسبانية"], answer: "الصينية" }
];

const T = {
  en: { back: 'Back', title: 'Arena', sub: 'Challenge friends or players online!', balance: 'Game Balance', target: 'Points to Win', playOnline: 'Play Online (Find Opponent)', create: 'Create Private Room', join: 'Join', joinPlaceholder: 'CODE', gameSelect: 'Select Game', points: 'Points', waiting: 'Searching for a real opponent...', shareCode: 'Room Code:', playing: 'Race to', win: 'You Won! 🎉', lose: 'You Lost 😢', next: 'Next Question', leave: 'Leave Game', confirmLeave: 'Are you sure you want to leave?', freeMatch: 'Free Match', searchOpponent: 'Searching...', infoTitle: 'How to Play', infoText: 'Welcome to the Arena!', close: 'Got it!', mode1v1: '1 vs 1', mode2v2: '2 vs 2', mode6v6: '6 vs 6', modeSelect: 'Mode', watchAd: 'Watch Ad & Earn' },
  ar: { back: 'رجوع', title: 'صالة التحدي', sub: 'تحدى أصدقاءك أو لاعبين عبر الإنترنت!', balance: 'رصيد الألعاب', target: 'النقاط المطلوبة للفوز', playOnline: 'لعب عبر الإنترنت (ابحث عن خصم)', create: 'إنشاء غرفة خاصة', join: 'انضمام', joinPlaceholder: 'الكود', gameSelect: 'اختر اللعبة', points: 'نقاط', waiting: 'جاري البحث عن خصم حقيقي...', shareCode: 'كود الغرفة:', playing: 'أول من يجمع', win: 'أنت الفائز! 🎉', lose: 'للأسف، خسرت 😢', next: 'السؤال التالي', leave: 'مغادرة اللعبة', confirmLeave: 'هل أنت متأكد من المغادرة؟', freeMatch: 'مباراة مجانية', searchOpponent: 'جاري البحث...', infoTitle: 'كيف تلعب؟', infoText: 'مرحباً بك في صالة التحدي!', close: 'فهمت!', mode1v1: '1 ضد 1', mode2v2: '2 ضد 2', mode6v6: '6 ضد 6', modeSelect: 'الوضع', watchAd: 'Watch Ad & Earn' }
};

const getUsername = (email: string | undefined) => { if (!email) return '...'; return email.split('@')[0]; };

const getAvatarUrl = (tag: string | undefined) => {
  if (!tag) return '/avatars/images.jfif';
  let hash = 0;
  for (let i = 0; i < tag.length; i++) hash = tag.charCodeAt(i) + ((hash << 5) - hash);
  const index = Math.abs(hash) % 14;
  if (index === 0) return '/avatars/images.jfif';
  return `/avatars/images%20(${index}).jfif`;
};

export default function QuizGame() {
  const { user, navigate, setUser } = useApp();
  
  const matchError = (rpcErr: any, data: any): string | null => {
    if (rpcErr) return rpcErr.message;
    if (!data) return 'حدث خطأ غير متوقع';
    if (data.error === 'unauthorized') return 'تعذّر التحقق من حسابك. سجّل الدخول من جديد.';
    return data.error ?? null;
  };

  
  const [lang, setLang] = useState<'en' | 'ar'>('ar');
  const t = T[lang];
  const [inGame, setInGame] = useState(false);
  const [roomCode, setRoomCode] = useState('');
  const [joinCode, setJoinCode] = useState('');
  const [gameRoom, setGameRoom] = useState<any>(null);
  const [mySymbol, setMySymbol] = useState<'X' | 'O' | null>(null);
  const [error, setError] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [showInfo, setShowInfo] = useState(false); 
  const [selectedGame, setSelectedGame] = useState<'quiz' | '3d'>('quiz'); 
  const [targetScore, setTargetScore] = useState(5);
  const [gameMode, setGameMode] = useState(1);
  const [wager, setWager] = useState(0);
  const [openDropdown, setOpenDropdown] = useState<'game' | 'mode' | 'wager' | null>(null);
  const [gameBalance, setGameBalance] = useState(0);
  const [transferMessage, setTransferMessage] = useState<{text: string, type: 'success' | 'error'} | null>(null);
  const [hasAnswered, setHasAnswered] = useState(false);
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const channelRef = useRef<any>(null);
  const pollIntervalRef = useRef<any>(null);
  const [isTelegram, setIsTelegram] = useState(false);
  const [isAuthLoading, setIsAuthLoading] = useState(false);

  const [showChallenges, setShowChallenges] = useState(false);

  const [showAdGate, setShowAdGate] = useState(() => hasPendingAdGate());

  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authConfirmPassword, setAuthConfirmPassword] = useState('');
  const [isRegistering, setIsRegistering] = useState(false);
  const [authError, setAuthError] = useState('');

  const [activity, setActivity] = useState<any[]>([]);
  
  const [activeChallenge, setActiveChallenge] = useState<any>(null);

  useEffect(() => {
    const isTg = !!(window as any).Telegram?.WebApp?.initData || new URLSearchParams(window.location.search).get('app') === 'games' || sessionStorage.getItem('isTelegramApp') === 'true';
    if (isTg) {
      setIsTelegram(true);
      sessionStorage.setItem('isTelegramApp', 'true');
      const url = new URL(window.location.href);
      if (url.searchParams.get('app') !== 'games') { url.searchParams.set('app', 'games'); window.history.replaceState({}, '', url.toString()); }
    }

    if (!isTg) {
      const fetchActivity = async () => {
        const { data } = await supabase.rpc('get_recent_activity');
        if (data) setActivity(data);
      };
      fetchActivity();
      const interval = setInterval(fetchActivity, 20000);
      return () => clearInterval(interval);
    }
  }, []);

  useEffect(() => {
    const fetchActiveChallenge = async () => {
      const { data, error } = await sessionSupabase
        .from('challenge_board')
        .select('*')
        .order('start_time', { ascending: false })
        .limit(1);

      if (!error && data && data.length > 0) {
        setActiveChallenge(data[0]);
      }
    };

    fetchActiveChallenge();
    const interval = setInterval(fetchActiveChallenge, 3000);
    return () => clearInterval(interval);
  }, []);

  const handleLogout = async () => { 
    if (window.confirm(lang === 'ar' ? 'هل أنت متأكد من تسجيل الخروج؟' : 'Are you sure you want to logout?')) { 
      await logout();
      setUser(null); 
      localStorage.removeItem('loot_user');
      navigate('games'); 
    } 
  };

  useEffect(() => {
    if (inGame) { window.scrollTo(0, 0); document.body.classList.add('in-game'); document.body.style.overflow = 'hidden'; } 
    else { document.body.classList.remove('in-game'); document.body.style.overflow = 'auto'; }
    const style = document.createElement('style');
    style.innerHTML = `body.in-game nav, body.in-game .bottom-nav, body.in-game .fixed.bottom-20, body.in-game .fixed.bottom-24 { display: none !important; } @keyframes slideDown { from { opacity: 0; transform: translateY(-10px); } to { opacity: 1; transform: translateY(0); } } .animate-dropdown { animation: slideDown 0.2s ease-out forwards; } @keyframes shakeWin { 0%, 100% { transform: translateX(0); } 25% { transform: translateX(-5px) rotate(-5deg); } 75% { transform: translateX(5px) rotate(5deg); } } .animate-shake-win { animation: shakeWin 0.5s infinite; box-shadow: 0 0 40px rgba(250, 204, 21, 0.9); border-color: #facc15; }`;
    document.head.appendChild(style);
    return () => { document.body.classList.remove('in-game'); document.body.style.overflow = 'auto'; document.head.removeChild(style); };
  }, [inGame]);

  useEffect(() => {
    const session = getSession();
    
    if (user && (!session || !session.user || session.user.email !== user.email)) {
      setUser(null);
      localStorage.removeItem('loot_user');
      logout();
      setAuthError("حدث تعارض في بيانات الجلسة. يرجى تسجيل الدخول مجدداً.");
      return;
    }

    if (user && !session) {
      setUser(null);
      localStorage.removeItem('loot_user');
      setAuthError("انتهت جلستك. يرجى تسجيل الدخول مجدداً.");
      return;
    }

        const fetchBalance = async () => {
      if (!user?.email) return;
      // استخدام الدالة الآمنة لجلب الرصيد
      const { data, error } = await supabase.rpc('get_my_balance', { p_email: user.email });
      if (!error && data) {
        setGameBalance(data.game_balance || 0);
      }
    };
    fetchBalance();
  }, [user, setUser]);

  useEffect(() => { const handleClickOutside = () => setOpenDropdown(null); if (openDropdown) document.addEventListener('click', handleClickOutside); return () => document.removeEventListener('click', handleClickOutside); }, [openDropdown]);

  const handleAuth = async () => {
    if (!authEmail || !authPassword) return setAuthError("يرجى إدخال الإيميل وكلمة المرور");
    setIsAuthLoading(true); setAuthError('');
    
    if (isRegistering) {
      if (authPassword !== authConfirmPassword) { setAuthError("كلمتا المرور غير متطابقتين"); setIsAuthLoading(false); return; }
      
      const { data: existing } = await supabase.from('app_users').select('email').eq('email', authEmail).single();
      if (existing) { setAuthError("هذا الإيميل مسجل بالفعل."); setIsAuthLoading(false); return; }
      
      const { data, error } = await supabase.from('app_users').insert([{ email: authEmail, password: authPassword, game_balance: 0, balance: 0 }]).select().single();
      
      if (error) {
        setAuthError("حدث خطأ أثناء إنشاء الحساب."); 
      } else {
        await new Promise(resolve => setTimeout(resolve, 1000));
        
        const res = await login(authEmail, authPassword);
        if (res.ok) {
          const loggedUser = { ...res.session.user, email: authEmail };
          setUser(loggedUser);
          localStorage.setItem('loot_user', JSON.stringify(loggedUser));
        } else {
          setAuthError("تم إنشاء الحساب، يرجى تسجيل الدخول الآن.");
          setIsRegistering(false);
        }
      }
    } else {
      const res = await login(authEmail, authPassword);
      if (!res.ok) {
        setAuthError("الإيميل أو كلمة المرور غير صحيحة.");
      } else {
        const loggedUser = { ...res.session.user, email: authEmail };
        setUser(loggedUser);
        localStorage.setItem('loot_user', JSON.stringify(loggedUser));
      }
    }
    setIsAuthLoading(false);
  };

  const handleWatchAd = async () => {
    if (!user?.email) return alert('يرجى تسجيل الدخول أولاً');
    try {
      const adController = (window as any).Adsgram.init({ blockId: "58198" });
      const result = await adController.show();
      if (result.done) { const newBalance = Number(gameBalance) + 1; setGameBalance(newBalance); await supabase.from('app_users').update({ game_balance: newBalance }).eq('email', user.email); }
    } catch (err: any) { alert('لا يوجد إعلان متاح حالياً.'); }
  };

    const handleTransfer = async () => {
    if (!user?.email || !user?.id) return;
    if (gameBalance < 100) { setTransferMessage({ text: 'تحتاج 100 نقطة للتحويل!', type: 'error' }); setTimeout(() => setTransferMessage(null), 3000); return; }
    
    try {
      const { data, error } = await supabase.rpc('transfer_game_balance', {
        p_user_id: user.id,
        p_amount: 100
      });

      if (error) throw new Error(error.message);
      if (!data.success) throw new Error(data.error);

      const newGameBalance = gameBalance - 100;
      setGameBalance(newGameBalance); 
      setUser({ ...user, balance: (user.balance || 0) + 100 });

      setTransferMessage({ text: 'تم تحويل 100 نقطة بنجاح!', type: 'success' }); 
      setTimeout(() => setTransferMessage(null), 3000);
    } catch (err: any) { 
      setTransferMessage({ text: err.message || 'حدث خطأ', type: 'error' }); 
      setTimeout(() => setTransferMessage(null), 3000); 
    }
  };

  const playOnline = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!user?.email) return setError("يجب عليك تسجيل الدخول أولاً");
    
    if (selectedGame === '3d') { 
      if (wager > 0) return setError(lang === 'ar' ? 'اللعب عبر الإنترنت مجاني فقط. يرجى اختيار "لعب مجاني".' : 'Play Online is free only. Please choose "Free Play".');
      window.open(`https://game.lootearn.top/?autostart=quick&size=${gameMode}&wager=0&nocache=${Date.now()}`, '_blank'); 
      return; 
    }
    
    setIsSearching(true); setError('');
    const { data, error } = await supabase.rpc('matchmake_secure', { p_player_email: user.email, p_wager: wager, p_target_score: targetScore, p_game_type: 'quiz' });
    if (error || data.error) { setIsSearching(false); return setError(error?.message || data.error); }
    setRoomCode(data.room_code); setMySymbol(data.role);
    const { data: roomData } = await supabase.from('game_rooms').select('*').eq('room_code', data.room_code).single();
    setGameRoom(roomData); setInGame(true); setIsSearching(false);
  };

  const createRoom = async (e: React.MouseEvent) => {
    e.stopPropagation(); setJoinCode('');
    if (!user?.email) return setError("يجب عليك تسجيل الدخول أولاً");
    
    if (selectedGame === '3d') {
      if (gameBalance < wager) return setError(lang === 'ar' ? 'رصيد الألعاب غير كافٍ!' : 'Insufficient game balance!');
      
      let rpcName = 'create_3d_match';
      let args = { p_wager: wager };
      let engineSize = gameMode;

      if (gameMode !== 1) {
        rpcName = 'create_3d_multi_match';
        args = {} as any;
        engineSize = 6;
      }

      const { data, error } = await supabase.rpc(rpcName, args);
      const createErr = matchError(error, data);
      if (createErr) return setError(createErr);
      if (!data.match_id) return setError(lang === 'ar' ? 'تعذّر تجهيز المباراة.' : 'Could not prepare the match.');

      const modeParam = gameMode === 2 ? '2v2' : gameMode === 6 ? '6v6' : '1v1';
      const gameUrl = `https://game.lootearn.top/?autostart=create&size=${engineSize}&mode=${modeParam}&room=${encodeURIComponent(data.room_code)}&email=${encodeURIComponent(user.email.toLowerCase())}&wager=${wager}&match_id=${encodeURIComponent(data.match_id)}&nocache=${Date.now()}#s=${encodeURIComponent(data.secret || '')}`;
      
      const newWin = window.open(gameUrl, '_blank');
      
      if (!newWin || newWin.closed || typeof newWin.closed == 'undefined') {
          await supabase.rpc('refund_3d_match', { p_room_code: data.room_code, p_email: user.email });
          setError('المتصفح منع فتح اللعبة. يرجى السماح بالنوافذ المنبثقة.');
      }
      return;
    }
    
    if (gameBalance < wager) return setError(lang === 'ar' ? 'رصيد الألعاب غير كافٍ!' : 'Insufficient game balance!');
    const code = Math.floor(100000 + Math.random() * 900000).toString(); 
    const { data, error } = await supabase.from('game_rooms').insert([{ room_code: code, player1_email: user.email, wager: wager, target_score: targetScore, status: 'waiting' }]).select().single();
    if (error) return setError(error.message);
    setGameRoom(data); setMySymbol('X'); setRoomCode(code); setInGame(true);
  };

  const joinRoom = async () => {
    if (!user?.email) return setError("يجب عليك تسجيل الدخول أولاً");
    
    if (selectedGame === '3d') {
      if (!joinCode) return setError('أدخل كود الغرفة أولاً');
      if (gameBalance < wager) return setError(lang === 'ar' ? 'رصيد الألعاب غير كافٍ!' : 'Insufficient game balance!');
      
      const formattedCode = joinCode.toUpperCase();
      let rpcName = 'join_3d_match';
      let args = { p_room_code: formattedCode, p_wager: wager };
      let engineSize = gameMode;

      if (gameMode !== 1) {
        rpcName = 'join_3d_multi_match';
        args = { p_room_code: formattedCode } as any;
        engineSize = 6;
      }

      const { data, error } = await supabase.rpc(rpcName, args);
      const joinErr = matchError(error, data);
      if (joinErr) return setError(joinErr);
      if (!data.match_id) return setError(lang === 'ar' ? 'تعذّر تجهيز المباراة.' : 'Could not prepare the match.');

      const modeParam = gameMode === 2 ? '2v2' : gameMode === 6 ? '6v6' : '1v1';
      const gameUrl = `https://game.lootearn.top/?room=${encodeURIComponent(formattedCode)}&size=${engineSize}&mode=${modeParam}&email=${encodeURIComponent(user.email.toLowerCase())}&wager=${wager}&match_id=${encodeURIComponent(data.match_id)}&nocache=${Date.now()}#s=${encodeURIComponent(data.secret || '')}`;
      
      const newWin = window.open(gameUrl, '_blank');
      
      if (!newWin || newWin.closed || typeof newWin.closed == 'undefined') {
          await supabase.rpc('refund_3d_match', { p_room_code: formattedCode, p_email: user.email });
          setError('المتصفح منع فتح اللعبة. يرجى السماح بالنوافذ المنبثقة.');
      }
      return;
    }
    
    if (!joinCode) return;
    const { data, error } = await supabase.rpc('join_game_secure', { p_room_code: joinCode.toUpperCase(), p_player_email: user.email, p_wager: wager });
    if (error || data.error) return setError(error?.message || data.error);
    const { data: roomData } = await supabase.from('game_rooms').select('*').eq('room_code', joinCode.toUpperCase()).single();
    setGameRoom(roomData); setMySymbol('O'); setRoomCode(roomData.room_code); setInGame(true);
  };

  useEffect(() => {
    if (selectedGame === '3d' || !inGame || !roomCode) return;
    const setupChannel = () => { if (channelRef.current) supabase.removeChannel(channelRef.current); channelRef.current = supabase.channel(`game_${roomCode}`).on('postgres_changes', { event: '*', schema: 'public', table: 'game_rooms', filter: `room_code=eq.${roomCode}` }, (payload) => setGameRoom(payload.new)).subscribe((status) => { if (status === 'CHANNEL_ERROR') setTimeout(setupChannel, 2000); }); };
    setupChannel();
    pollIntervalRef.current = setInterval(async () => { const { data } = await supabase.from('game_rooms').select('*').eq('room_code', roomCode).single(); if (data) setGameRoom((prev: any) => JSON.stringify(prev) !== JSON.stringify(data) ? data : prev); }, 1000);
    return () => { if (channelRef.current) supabase.removeChannel(channelRef.current); if (pollIntervalRef.current) clearInterval(pollIntervalRef.current); };
  }, [inGame, roomCode, selectedGame]);

  useEffect(() => { setHasAnswered(false); setSelectedAnswer(null); }, [gameRoom?.current_question_index]);

  const handleAnswer = async (answer: string) => { if (!gameRoom?.player2_email || hasAnswered || gameRoom.status !== 'playing' || gameRoom.winner) return; const currentQ = QUESTIONS[gameRoom.current_question_index % QUESTIONS.length]; setHasAnswered(true); setSelectedAnswer(answer); await supabase.rpc('submit_answer_secure', { p_room_code: gameRoom.room_code, p_player_email: user.email, p_is_correct: answer === currentQ.answer }); };
  const nextQuestion = async () => { await supabase.rpc('advance_quiz_question', { p_room_code: gameRoom.room_code, p_email: user.email }); };
  const handleLeaveGame = async () => { if (window.confirm(t.confirmLeave)) { if (inGame && gameRoom && user?.email) { if (gameRoom.status === 'waiting') await supabase.rpc('cancel_matchmaking_secure', { p_room_code: gameRoom.room_code, p_player_email: user.email }); else if (gameRoom.status === 'playing') await supabase.rpc('forfeit_game_secure', { p_room_code: gameRoom.room_code, p_leaving_email: user.email }); } setInGame(false); setGameRoom(null); setError(''); setIsSearching(false); window.location.reload(); } };

  if (inGame && selectedGame === 'quiz') {
    const currentQ = QUESTIONS[gameRoom?.current_question_index % QUESTIONS.length]; const hasRealOpponent = !!gameRoom?.player2_email; const myName = getUsername(user?.email); const opponentEmail = gameRoom?.player1_email === user?.email ? gameRoom?.player2_email : gameRoom?.player1_email; const oppName = getUsername(opponentEmail);
    return (
      <div className="fixed inset-0 z-[100] bg-[#0a0a0a] text-white flex flex-col overflow-hidden" dir={lang === 'ar' ? 'rtl' : 'ltr'}>
        <div className="p-4 md:p-6 shrink-0 flex justify-between items-center bg-[#161616] border-b border-gray-800"><button onClick={handleLeaveGame} className="flex items-center gap-2 text-red-400 font-bold bg-red-500/10 px-4 py-2 rounded-lg border border-red-500/20"><ArrowLeft className={`h-5 w-5 ${lang === 'ar' ? 'rotate-180' : ''}`} /> {t.leave}</button><span className="text-teal-400 font-bold tracking-widest bg-teal-500/10 px-3 py-1 rounded-full border border-teal-500/20">Code: {roomCode}</span></div>
        <div className="flex-1 overflow-y-auto p-4 flex justify-center items-center"><div className="w-full max-w-sm md:max-w-2xl"><div className="bg-[#161616] p-6 md:p-10 rounded-2xl border border-teal-500/30">
          <div className="flex justify-between items-center mb-6 bg-[#0a0a0a] p-3 rounded-xl border border-gray-800"><div className="text-center w-1/3"><div className="text-sm text-teal-300 font-bold mb-1">{myName} ({mySymbol})</div><div className="text-4xl font-bold text-teal-400">{mySymbol === 'X' ? gameRoom?.p1_score : gameRoom?.p2_score}</div></div><div className="text-xs text-gray-500 text-center w-1/3"><div className="bg-gray-800 px-2 py-1 rounded-full text-teal-300 text-xs">{gameRoom?.wager > 0 ? `${gameRoom.wager} ${t.points}` : t.freeMatch}</div></div><div className="text-center w-1/3"><div className="text-sm text-orange-300 font-bold mb-1">{oppName} ({mySymbol === 'X' ? 'O' : 'X'})</div><div className="text-4xl font-bold text-orange-400">{mySymbol === 'X' ? gameRoom?.p2_score : gameRoom?.p1_score}</div></div></div>
          {!hasRealOpponent && gameRoom?.status !== 'finished' && (<div className="text-center py-10"><Search className="h-12 w-12 text-teal-400 animate-pulse mx-auto mb-4" /><div className="text-teal-400 text-xl font-bold mb-4">{t.waiting}</div><p className="text-sm text-gray-400">{t.shareCode} <strong className="text-white text-3xl bg-gray-800 px-5 py-2 rounded-xl border border-teal-500/50 mt-4 inline-block">{roomCode}</strong></p></div>)}
          {hasRealOpponent && gameRoom?.status === 'playing' && currentQ && (<div><h2 className="text-center text-2xl font-bold mb-6 bg-gray-800 py-5 rounded-xl border border-teal-500/30 text-white">{currentQ.q}</h2><div className="flex flex-col gap-3 mb-6">{currentQ.options.map((opt, i) => { let btnClass = "bg-[#0a0a0a] border-gray-700 hover:border-teal-400"; let icon = null; if (hasAnswered) { if (opt === currentQ.answer) { btnClass = "bg-green-600/20 border-green-400 text-green-300"; icon = <CheckCircle2 className="h-6 w-6 text-green-400" />; } else if (opt === selectedAnswer) { btnClass = "bg-red-600/20 border-red-400 text-red-300"; icon = <XCircle className="h-6 w-6 text-red-400" />; } else { btnClass = "bg-[#0a0a0a] border-gray-800 opacity-50"; } } return (<button key={i} onClick={() => handleAnswer(opt)} disabled={hasAnswered} className={`w-full py-4 px-6 rounded-xl border text-xl font-bold flex justify-between items-center ${btnClass}`}><span>{opt}</span> {icon}</button>); })}</div>{hasAnswered && (<button onClick={nextQuestion} className="w-full bg-teal-500 text-white py-4 rounded-xl font-bold text-lg flex justify-center items-center gap-2">{t.next} <Timer className="h-5 w-5" /></button>)}</div>)}
          {gameRoom?.status === 'finished' && (<div className="text-center py-8">{gameRoom.winner === user?.email ? (<><Trophy className="h-24 w-24 text-yellow-400 mx-auto mb-6 animate-bounce" /><h3 className="font-bold text-4xl mb-4 text-yellow-400">{t.win}</h3></>) : (<><XCircle className="h-24 w-24 text-red-500 mx-auto mb-6" /><h3 className="font-bold text-4xl mb-4 text-red-400">{t.lose}</h3></>)}<button onClick={handleLeaveGame} className="bg-teal-500 px-8 py-3 rounded-xl font-bold text-lg w-full">{t.back}</button></div>)}
        </div></div></div>
      </div>
    );
  }

  if (showChallenges) {
    return (
      <div className="min-h-screen bg-[#0a0a0a] text-white p-4 pb-24" dir="rtl">
        <div className="max-w-md mx-auto md:max-w-4xl mb-4 flex items-center">
          <button 
            onClick={() => setShowChallenges(false)}
            className="flex items-center gap-2 text-gray-400 hover:text-white bg-[#161616] px-4 py-2 rounded-lg border border-gray-800"
          >
            <ArrowLeft className="h-5 w-5" /> العودة للألعاب
          </button>
        </div>
        <div className="max-w-md mx-auto md:max-w-4xl">
          <ChallengeBoard userId={user?.id} />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white p-4 pb-24 flex flex-col items-center md:p-10 md:justify-center" dir={lang === 'ar' ? 'rtl' : 'ltr'}>
      {showInfo && (<div className="fixed inset-0 z-[110] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4" onClick={() => setShowInfo(false)}><div className="bg-[#161616] border border-teal-500/50 p-6 rounded-2xl max-w-sm w-full relative" onClick={e => e.stopPropagation()}><button onClick={() => setShowInfo(false)} className="absolute top-3 right-3 text-gray-400 hover:text-white"><X className="h-5 w-5"/></button><div className="flex items-center gap-3 mb-4 border-b border-gray-700 pb-3"><Info className="h-6 w-6 text-teal-400" /><h3 className="text-xl font-bold text-white">{t.infoTitle}</h3></div><p className="text-gray-300 text-sm whitespace-pre-line">{t.infoText}</p><button onClick={() => setShowInfo(false)} className="mt-6 w-full bg-teal-500 text-white py-2 rounded-lg font-bold">{t.close}</button></div></div>)}

      {!user && (
        <div className="w-full max-w-md bg-[#161616] border border-teal-500/50 p-6 rounded-2xl mb-6 shadow-[0_0_30px_rgba(20,184,166,0.2)]">
          <h2 className="text-xl font-bold text-center mb-4 text-white">{isRegistering ? 'إنشاء حساب جديد للعب' : 'تسجيل الدخول للعب'}</h2>
          {authError && <div className="bg-red-500/20 text-red-400 p-2 rounded-lg mb-4 text-sm text-center border border-red-500/50">{authError}</div>}
          <div className="flex flex-col gap-3">
            <div className="relative"><Mail className="absolute right-3 top-3 h-5 w-5 text-gray-500" /><input type="email" placeholder="الإيميل" value={authEmail} onChange={e => setAuthEmail(e.target.value)} className="w-full bg-[#0a0a0a] border border-gray-700 rounded-lg pr-10 pl-4 py-3 text-white focus:outline-none focus:border-teal-500" /></div>
            <div className="relative"><Lock className="absolute right-3 top-3 h-5 w-5 text-gray-500" /><input type="password" placeholder="كلمة المرور" value={authPassword} onChange={e => setAuthPassword(e.target.value)} className="w-full bg-[#0a0a0a] border border-gray-700 rounded-lg pr-10 pl-4 py-3 text-white focus:outline-none focus:border-teal-500" /></div>
            {isRegistering && (<div className="relative"><Lock className="absolute right-3 top-3 h-5 w-5 text-gray-500" /><input type="password" placeholder="تأكيد كلمة المرور" value={authConfirmPassword} onChange={e => setAuthConfirmPassword(e.target.value)} className="w-full bg-[#0a0a0a] border border-gray-700 rounded-lg pr-10 pl-4 py-3 text-white focus:outline-none focus:border-teal-500" /></div>)}
            <button onClick={handleAuth} disabled={isAuthLoading} className="w-full bg-[#229ED9] text-white py-3 rounded-lg font-bold flex items-center justify-center gap-2 mt-2 hover:bg-[#1E8AC0] transition-colors"><LogIn className="h-5 w-5" /> {isAuthLoading ? 'جاري المعالجة...' : (isRegistering ? 'إنشاء الحساب' : 'دخول')}</button>
            <button onClick={() => { setIsRegistering(!isRegistering); setAuthError(''); }} className="text-sm text-teal-400 hover:text-teal-300 mt-1 text-center font-bold">{isRegistering ? "لديك حساب بالفعل؟ سجل دخول" : "ليس لديك حساب؟ أنشئ حساباً جديداً"}</button>
          </div>
        </div>
      )}

      <div className="w-full max-w-md md:max-w-2xl">
        <div className="flex justify-between items-center mb-6 mt-2 md:mb-8">
          <button onClick={() => navigate('home')} className="flex items-center gap-2 text-gray-400 hover:text-white bg-[#161616] px-3 py-2 rounded-lg border border-gray-800"><ArrowLeft className={`h-5 w-5 ${lang === 'ar' ? 'rotate-180' : ''}`} /> {t.back}</button>
          <div className="flex gap-2">
            {isTelegram && user && (<button onClick={handleLogout} className="flex items-center gap-2 bg-red-500/10 text-red-400 px-3 py-2 rounded-lg border border-red-500/20 font-bold"><LogOut className="h-4 w-4" /> خروج</button>)}
            <button onClick={() => setLang(lang === 'en' ? 'ar' : 'en')} className="flex items-center gap-2 bg-[#161616] text-teal-400 px-4 py-2 rounded-lg border border-gray-800 font-bold"><Globe className="h-4 w-4" /> {lang === 'en' ? 'AR' : 'EN'}</button>
          </div>
        </div>

        {!isTelegram && activity.length > 0 && (
          <div className="w-full overflow-hidden bg-yellow-500/10 border border-yellow-500/50 rounded-lg mb-6 py-2 relative">
            <div className="flex whitespace-nowrap animate-marquee gap-8 w-max">
              {[...activity, ...activity, ...activity, ...activity, ...activity, ...activity].map((act, idx) => (
                <span key={idx} className="text-sm text-yellow-400">
                  {act.event_type === 'finish' ? '🎉 فاز اللاعب ' : '🔥 انضم اللاعب '}
                  <b>{act.player_name}</b>
                  {act.event_type === 'finish' ? ` بـ ${act.amount} نقطة!` : ' لتحدٍ جديد!'}
                </span>
              ))}
            </div>
          </div>
        )}

        <div className="bg-[#161616] p-6 rounded-2xl border border-teal-500/30 relative">
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-3/4 h-32 bg-teal-500/20 blur-[80px] pointer-events-none"></div>
          
          <div className="flex flex-col justify-center items-center mb-4 relative z-10 min-h-[120px]">
            {activeChallenge ? (
              <div className="w-full max-w-sm flex justify-between items-center relative bg-[#0a0a0a]/80 p-4 rounded-xl border border-teal-500/50 shadow-[0_0_20px_rgba(20,184,166,0.3)]">
                {activeChallenge.status === 'finished' ? (
                  <div className="flex flex-col items-center justify-center w-full py-2">
                    <span className="text-yellow-400 font-bold text-lg mb-2 flex items-center gap-2"><Trophy className="h-6 w-6"/> الفائز</span>
                    <div className="relative">
                      <img 
                        src={getAvatarUrl(activeChallenge.players?.find((p:any) => p.is_winner || p.tag === activeChallenge.winner_tag)?.tag || activeChallenge.players?.[0]?.tag)} 
                        alt="Winner" 
                        className="w-24 h-24 rounded-full border-4 object-cover animate-shake-win" 
                      />
                    </div>
                    <span className="text-white font-bold text-xl mt-3">
                      {activeChallenge.players?.find((p:any) => p.is_winner || p.tag === activeChallenge.winner_tag)?.tag || activeChallenge.players?.[0]?.tag || 'الفائز'}
                    </span>
                    <span className="text-green-400 font-bold text-lg mt-1">+{activeChallenge.reward_points} نقطة</span>
                  </div>
                ) : (
                  <>
                    <div className="flex flex-col items-center w-1/3">
                      <span className="text-teal-400 font-bold mb-2 text-sm truncate w-full text-center">
                        {activeChallenge.players?.[0]?.tag || 'لاعب 1'}
                      </span>
                      <img 
                        src={getAvatarUrl(activeChallenge.players?.[0]?.tag)} 
                        alt="Player 1" 
                        className="w-16 h-16 rounded-full border-2 border-teal-400 object-cover shadow-[0_0_15px_rgba(20,184,166,0.8)]" 
                      />
                    </div>
                    
                    <div className="flex flex-col items-center w-1/3">
                      <div className="text-3xl font-black text-transparent bg-clip-text bg-gradient-to-r from-teal-400 to-orange-500 italic animate-pulse">
                        VS
                      </div>
                      <span className="text-xs text-yellow-400 mt-1">{activeChallenge.reward_points} نقطة</span>
                    </div>

                    <div className="flex flex-col items-center w-1/3">
                      <span className="text-orange-400 font-bold mb-2 text-sm truncate w-full text-center">
                        {activeChallenge.players?.[1]?.tag || 'بانتظار خصم'}
                      </span>
                      <img 
                        src={getAvatarUrl(activeChallenge.players?.[1]?.tag)} 
                        alt="Player 2" 
                        className="w-16 h-16 rounded-full border-2 border-orange-400 object-cover shadow-[0_0_15px_rgba(249,115,22,0.8)]" 
                      />
                    </div>
                  </>
                )}
              </div>
            ) : (
              <div className="flex justify-center items-center gap-4">
                <Swords className="h-20 w-20 text-teal-400 drop-shadow-[0_0_35px_rgba(20,184,166,1)]" />
                <button onClick={() => setShowInfo(true)} className="bg-teal-500/20 p-2 rounded-full border border-teal-500/50 hover:bg-teal-500/40 animate-pulse">
                  <Info className="h-6 w-6 text-teal-300" />
                </button>
              </div>
            )}
          </div>

          <h1 className="text-3xl font-bold text-center mb-1 text-transparent bg-clip-text bg-gradient-to-r from-teal-300 to-blue-400 relative z-10">{t.title}</h1>
          <p className="text-gray-400 text-center text-sm mb-6 relative z-10">{t.sub}</p>
          <div className="bg-gray-800/80 p-4 rounded-xl mb-6 border border-gray-700 flex flex-col items-center relative z-10">
            <div className="flex justify-between items-center w-full mb-3"><span className="text-gray-400 text-sm font-medium">{t.balance}:</span><span className="text-teal-400 font-bold text-2xl">{gameBalance} IQD</span></div>
            <div className="w-full border-t border-gray-700 pt-3 mt-1"><p className="text-xs text-gray-400 mb-2">حد التحويل: 100 نقطة</p><button onClick={handleTransfer} className="w-full bg-teal-600 hover:bg-teal-500 text-white py-2 rounded-lg font-bold text-sm flex items-center justify-center gap-2"><Coins className="h-4 w-4" /> تحويل 100 نقطة للرصيد الأساسي</button>{transferMessage && (<div className={`mt-2 text-xs font-bold ${transferMessage.type === 'error' ? 'text-red-400' : 'text-green-400'}`}>{transferMessage.text}</div>)}</div>
          </div>
          {error && <div className="bg-red-500/20 text-red-400 p-3 rounded-lg mb-4 text-sm text-center border border-red-500/50 relative z-10">{error}</div>}
          
          <div className="mb-6 relative z-30">
            <label className="text-sm text-gray-400 mb-3 block font-medium text-center">{t.gameSelect}</label>
            <div className="flex justify-center gap-6">
              <button onClick={(e) => { e.stopPropagation(); setSelectedGame('quiz'); }} className={`relative w-24 h-24 rounded-2xl flex items-center justify-center transition-all duration-300 border-2 ${selectedGame === 'quiz' ? 'border-teal-400 bg-teal-500/20 shadow-[0_0_25px_rgba(20,184,166,0.8)] scale-105' : 'border-gray-700 bg-[#0a0a0a] opacity-60'}`}><Brain className={`w-12 h-12 ${selectedGame === 'quiz' ? 'text-teal-400' : 'text-gray-400'}`} /></button>
              <button onClick={(e) => { e.stopPropagation(); setSelectedGame('3d'); }} className={`relative w-24 h-24 rounded-2xl overflow-hidden transition-all duration-300 border-2 ${selectedGame === '3d' ? 'border-orange-400 shadow-[0_0_25px_rgba(249,115,22,0.8)] scale-105' : 'border-gray-700 opacity-60'}`}><img src="/shooter.jpg" alt="3D Shooter" className="w-full h-full object-cover" /></button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 mb-6 relative z-20">
            <div className="relative">
              <label className="text-sm text-gray-400 mb-2 block font-medium">{selectedGame === 'quiz' ? t.target : t.modeSelect}</label>
              <button onClick={(e) => { e.stopPropagation(); setOpenDropdown(openDropdown === 'mode' ? null : 'mode'); }} className="w-full bg-[#0a0a0a] border rounded-xl p-3 text-white font-bold flex justify-between items-center border-gray-700"><span>{selectedGame === 'quiz' ? `${targetScore} ${t.points}` : (gameMode === 1 ? t.mode1v1 : gameMode === 2 ? t.mode2v2 : t.mode6v6)}</span><ChevronDown className={`h-5 w-5 text-gray-400 ${openDropdown === 'mode' ? 'rotate-180' : ''}`} /></button>
              {openDropdown === 'mode' && (<div className="absolute top-full left-0 right-0 mt-2 bg-[#161616] border border-gray-700 rounded-xl shadow-2xl overflow-hidden animate-dropdown z-50">{selectedGame === 'quiz' ? ([3, 5, 10].map(val => (<button key={val} onClick={(e) => { e.stopPropagation(); setTargetScore(val); setOpenDropdown(null); }} className={`w-full text-right px-4 py-3 font-bold ${targetScore === val ? 'text-teal-400 bg-gray-800/50' : 'text-white'}`}>{val} {t.points}</button>))) : ([1, 2, 6].map(val => (<button key={val} onClick={(e) => { e.stopPropagation(); setGameMode(val); setOpenDropdown(null); if (val !== 1) setWager(0); }} className={`w-full text-right px-4 py-3 font-bold ${gameMode === val ? 'text-orange-400 bg-gray-800/50' : 'text-white'}`}>{val === 1 ? t.mode1v1 : val === 2 ? t.mode2v2 : t.mode6v6}</button>)))}</div>)}
            </div>
            
            <div className="relative">
              <label className="text-sm text-gray-400 mb-2 block font-medium">{lang === 'ar' ? 'قيمة التحدي' : 'Wager'}</label>
              <button onClick={(e) => { e.stopPropagation(); setOpenDropdown(openDropdown === 'wager' ? null : 'wager'); }} disabled={gameMode !== 1} className={`w-full bg-[#0a0a0a] border rounded-xl p-3 text-white font-bold flex justify-between items-center ${gameMode !== 1 ? 'opacity-50 cursor-not-allowed border-gray-800' : 'border-gray-700'}`}>
                <span>{gameMode !== 1 ? (lang === 'ar' ? 'لعب مجاني' : 'Free') : wager === 0 ? (lang === 'ar' ? 'لعب مجاني' : 'Free') : `${wager} ${t.points}`}</span>
                <ChevronDown className={`h-5 w-5 text-gray-400 ${openDropdown === 'wager' ? 'rotate-180' : ''}`} />
              </button>
              {openDropdown === 'wager' && gameMode === 1 && (
                <div className="absolute top-full left-0 right-0 mt-2 bg-[#161616] border border-gray-700 rounded-xl shadow-2xl overflow-hidden animate-dropdown z-50">
                  {[0, 5, 10, 50, 100].map(val => (
                    <button key={val} onClick={(e) => { e.stopPropagation(); setWager(val); setOpenDropdown(null); }} className={`w-full text-right px-4 py-3 font-bold ${wager === val ? 'text-teal-400 bg-gray-800/50' : 'text-white'}`}>
                      {val === 0 ? (lang === 'ar' ? 'لعب مجاني' : 'Free') : `${val} ${t.points}`}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          <button onClick={playOnline} disabled={isSearching} className={`w-full ${selectedGame === '3d' ? 'bg-gradient-to-r from-orange-500 to-red-500' : 'bg-gradient-to-r from-teal-500 to-blue-500'} text-white py-4 rounded-xl font-bold text-lg mb-4 shadow-[0_0_30px_rgba(20,184,166,0.8)] flex items-center justify-center gap-3 relative z-10`}>{isSearching ? <span className="animate-pulse flex items-center gap-2"><Loader2 className="h-5 w-5 animate-spin"/> {t.searchOpponent}</span> : <>{selectedGame === '3d' ? <Crosshair className="h-6 w-6"/> : <Globe className="h-6 w-6" />} {t.playOnline}</>}</button>

          {!isTelegram && (
            <button onClick={() => setShowChallenges(true)} className="w-full bg-gradient-to-r from-yellow-500 to-amber-600 text-white py-4 rounded-xl font-bold text-lg mb-4 shadow-[0_0_30px_rgba(245,158,11,0.6)] flex items-center justify-center gap-3 relative z-10">
              <Trophy className="h-6 w-6" /> بطولات واربح جوائز
            </button>
          )}

          <button onClick={createRoom} className={`w-full bg-[#0a0a0a] border ${selectedGame === '3d' ? 'border-orange-500/50 text-orange-400' : 'border-teal-500/50 text-teal-400'} py-3 rounded-xl font-bold mb-4 relative z-10`}>{t.create}</button>

          <div className="grid grid-cols-3 gap-2 relative z-10">
            <input type="text" placeholder={t.joinPlaceholder} value={joinCode} onChange={e => setJoinCode(e.target.value.toUpperCase())} className="col-span-2 bg-[#0a0a0a] border border-gray-700 rounded-xl px-4 py-3 text-center tracking-widest font-bold focus:outline-none focus:border-teal-500" />
            <button onClick={joinRoom} className="col-span-1 bg-white text-black rounded-xl font-bold hover:bg-gray-200 text-sm">{t.join}</button>
          </div>
        </div>
      </div>
      <div id="vi-d-ad-container"></div>

      <AdGateModal 
        open={showAdGate} 
        onClose={() => setShowAdGate(false)} 
        getTelegramUrl={async () => {
          if (!user?.email) throw new Error('يجب تسجيل الدخول أولاً');
          const token = crypto.randomUUID();
          const expiresAt = new Date(Date.now() + 5 * 60 * 1000).toISOString();
          const { error } = await supabase.from('login_tokens').insert([{ token: token, email: user.email, expires_at: expiresAt }]);
          if (error) throw new Error('حدث خطأ أثناء الاتصال بتليجرام.');
          return `https://t.me/LootEarnGames_bot/games?startapp=${token}`;
        }} 
      />
    </div>
  );
}