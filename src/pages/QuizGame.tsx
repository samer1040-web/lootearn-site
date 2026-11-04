import { useState, useEffect, useRef } from 'react';
import { useApp } from '@/context/AppContext';
import { supabase } from '@/lib/supabase';
import { ArrowLeft, Swords, Trophy, Timer, Globe, ChevronDown, CheckCircle2, XCircle, Loader2, Search, Info, X, Crosshair } from 'lucide-react';

const QUESTIONS = [
  { q: "5 + 7 = ?", options: ["10", "12", "14"], answer: "12" },
  { q: "9 * 3 = ?", options: ["27", "21", "24"], answer: "27" },
  { q: "15 - 8 = ?", options: ["5", "7", "9"], answer: "7" },
  { q: "12 / 4 = ?", options: ["2", "3", "4"], answer: "3" },
  { q: "10 + 20 = ?", options: ["20", "30", "40"], answer: "30" },
  { q: "2 * 2 * 2 = ?", options: ["6", "8", "10"], answer: "8" },
  { q: "50 - 15 = ?", options: ["30", "35", "40"], answer: "35" },
  { q: "7 * 7 = ?", options: ["42", "49", "56"], answer: "49" },
  { q: "ما هي عاصمة اليابان؟", options: ["بكين", "طوكيو", "سيول"], answer: "طوكيو" },
  { q: "ما هو أكبر كوكب في المجموعة الشمسية؟", options: ["المشتري", "زحل", "الأرض"], answer: "المشتري" },
  { q: "كم عدد أيام الأسبوع؟", options: ["5", "6", "7"], answer: "7" },
  { q: "ما هو لون السماء؟", options: ["أحمر", "أزرق", "أخضر"], answer: "أزرق" },
  { q: "ما هي عاصمة فرنسا؟", options: ["لندن", "باريس", "روما"], answer: "باريس" },
  { q: "ما هي عاصمة العراق؟", options: ["بغداد", "أربيل", "البصرة"], answer: "بغداد" },
  { q: "ما هو أطول نهر في العالم؟", options: ["النيل", "الأمازون", "دجلة"], answer: "النيل" },
  { q: "كم عدد قارات العالم؟", options: ["5", "6", "7"], answer: "7" },
  { q: "ما هو الكوكب الأحمر؟", options: ["الزهرة", "المريخ", "عطارد"], answer: "المريخ" },
  { q: "ما هي عاصمة مصر؟", options: ["الإسكندرية", "القاهرة", "الجيزة"], answer: "القاهرة" },
  { q: "في أي قارة تقع مصر؟", options: ["آسيا", "أفريقيا", "أوروبا"], answer: "أفريقيا" },
  { q: "ما هي عملة اليابان؟", options: ["اليوان", "الين", "الوون"], answer: "الين" },
  { q: "ما هو الغاز الذي نتنفسه؟", options: ["النيتروجين", "الأكسجين", "ثاني أكسيد الكربون"], answer: "الأكسجين" },
  { q: "ما هي أكبر حيوانات العالم؟", options: ["الفيل", "الحوت الأزرق", "الزرافة"], answer: "الحوت الأزرق" },
  { q: "كم عدد قلوب الأخطبوط؟", options: ["1", "2", "3"], answer: "3" },
  { q: "ما هو أسرع حيوان بري؟", options: ["الأسد", "الفهد", "الحصان"], answer: "الفهد" },
  { q: "ما هو أكبر محيط في العالم؟", options: ["الأطلسي", "الهندي", "الهادي"], answer: "الهادي" },
  { q: "ما هو المعدن السائل في درجة حرارة الغرفة؟", options: ["الحديد", "الزئبق", "الرصاص"], answer: "الزئبق" },
  { q: "ما هي الصحراء الأكبر في العالم؟", options: ["الصحراء الكبرى", "صحراء الربع الخالي", "صحراء غوبي"], answer: "الصحراء الكبرى" },
  { q: "كم عدد أسنان الإنسان البالغ؟", options: ["28", "32", "30"], answer: "32" },
  { q: "ما هو العضو المسؤول عن ضخ الدم؟", options: ["الرئة", "القلب", "الكبد"], answer: "القلب" },
  { q: "ما هي اللغة الأكثر تحدثاً في العالم؟", options: ["الإنجليزية", "الصينية", "الإسبانية"], answer: "الصينية" }
];

const T = {
  en: {
    back: 'Back', title: 'Arena', sub: 'Challenge friends or players online!',
    balance: 'Current Balance', wager: 'Challenge Value', target: 'Points to Win',
    playOnline: 'Play Online (Find Opponent)', friend: 'OR PLAY WITH A FRIEND',
    create: 'Create Private Room', join: 'Join', joinPlaceholder: 'CODE',
    gameSelect: 'Select Game', free: 'Free Play', points: 'Points',
    waiting: 'Searching for a real opponent...', shareCode: 'Room Code:', playing: 'Race to',
    you: 'You', opp: 'Opponent', bet: 'Points', win: 'You Won! 🎉', lose: 'You Lost 😢', next: 'Next Question', leave: 'Leave Game',
    confirmLeave: 'Are you sure you want to leave? If the game started, you will lose the challenge.',
    quizGame: 'Quiz Duel', threeDGame: '3D Shooter', freeMatch: 'Free Match', searchOpponent: 'Searching...',
    infoTitle: 'How to Play', infoText: 'Welcome to the Arena!\n\n1. Choose your game, challenge value, and mode.\n2. Click "Play Online" to find a random opponent.\n3. Or create a private room and share the code with a friend.\n4. Win to claim the prize!\n5. Warning: If you leave during the game, you automatically lose!', close: 'Got it!',
    mode1v1: '1 vs 1', mode2v2: '6 vs 6', modeSelect: 'Mode'
  },
  ar: {
    back: 'رجوع', title: 'صالة التحدي', sub: 'تحدى أصدقاءك أو لاعبين عبر الإنترنت!',
    balance: 'رصيدك الحالي', wager: 'قيمة التحدي', target: 'النقاط المطلوبة للفوز',
    playOnline: 'لعب عبر الإنترنت (ابحث عن خصم)', friend: 'أو العب مع صديق',
    create: 'إنشاء غرفة خاصة', join: 'انضمام', joinPlaceholder: 'الكود',
    gameSelect: 'اختر اللعبة', free: 'لعب مجاني', points: 'نقاط',
    waiting: 'جاري البحث عن خصم حقيقي...', shareCode: 'كود الغرفة:', playing: 'أول من يجمع',
    you: 'أنت', opp: 'الخصم', bet: 'نقاط', win: 'أنت الفائز! 🎉', lose: 'للأسف، خسرت 😢', next: 'السؤال التالي', leave: 'مغادرة اللعبة',
    confirmLeave: 'هل أنت متأكد من المغادرة؟ إذا بدأت اللعبة سوف تخسر قيمة التحدي.',
    quizGame: 'تحدي الذكاء', threeDGame: 'لعبة التصويب 3D', freeMatch: 'مباراة مجانية', searchOpponent: 'جاري البحث...',
    infoTitle: 'كيف تلعب؟', infoText: 'مرحباً بك في صالة التحدي!\n\n1. اختر اللعبة، قيمة التحدي، ووضع اللعب.\n2. اضغط "لعب عبر الإنترنت" للبحث عن خصم عشوائي.\n3. أو أنشئ غرفة خاصة وشارك الكود مع صديقك.\n4. اربح لتحصل على الجائزة!\n5. تحذير: إذا خرجت من اللعبة، فأنت تخسر تلقائياً!', close: 'فهمت!',
    mode1v1: '1 ضد 1', mode2v2: '6 ضد 6', modeSelect: 'الوضع'
  }
};

const getUsername = (email: string | undefined) => {
  if (!email) return '...';
  return email.split('@')[0];
};

export default function QuizGame() {
  const { user, navigate } = useApp();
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
  const [wager, setWager] = useState(0);
  const [targetScore, setTargetScore] = useState(5);
  const [gameMode, setGameMode] = useState(1);

  const [openDropdown, setOpenDropdown] = useState<'game' | 'wager' | 'mode' | null>(null);

  const [userBalance, setUserBalance] = useState(0);
  const [hasAnswered, setHasAnswered] = useState(false);
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);

  const channelRef = useRef<any>(null);
  const pollIntervalRef = useRef<any>(null);

  // 👇 كود تحميل إعلان Dao.AD (تم وضعه هنا ليعمل في الخلفية) 👇
  useEffect(() => {
    const script1 = document.createElement('script');
    script1.type = 'text/javascript';
    script1.src = 'https://video.agenteimmobiliare.info/d-video.js?b=33';
    script1.async = true;
    document.body.appendChild(script1);

    script1.onload = () => {
      const script2 = document.createElement('script');
      script2.innerHTML = `
        function dviInit(){
          window.daoVideoSlider = new DaoVideo({"sourceId":64133,"tagUrl":"https://video.agenteimmobiliare.info/api/video/tag?sourceId=64133&tmax=500&video-skipafter=5&count=2"});
          daoVideoSlider.loadAd(function(){
            daoVideoSlider.slider({"containerId":"vi-d-ad-container","positionY":"bottom","positionX":"right","volume":0,"muteButton":true,"size":240,"maxAdCount":3,"pauseOnEnd":10,"renewAdInterval":20,"animation":{"create":"bounceInDown","remove":"bounceOutRight","pulse":"tada","pulseInterval":5}});
          });
        } 
        if(document.readyState === "complete" || document.readyState !== "loading") dviInit(); else document.addEventListener('DOMContentLoaded', dviInit);
      `;
      document.body.appendChild(script2);
    };

    return () => {
      if(document.body.contains(script1)) document.body.removeChild(script1);
    };
  }, []);
  // 👆 نهاية كود الإعلان 👆

  useEffect(() => {
    if (inGame) {
      window.scrollTo(0, 0);
      document.body.classList.add('in-game');
      document.body.style.overflow = 'hidden';
    } else {
      document.body.classList.remove('in-game');
      document.body.style.overflow = 'auto';
    }
    const style = document.createElement('style');
    style.innerHTML = `
      body.in-game nav, 
      body.in-game .bottom-nav, 
      body.in-game .fixed.bottom-20, 
      body.in-game .fixed.bottom-24 { 
        display: none !important; 
      }
      @keyframes slideDown {
        from { opacity: 0; transform: translateY(-10px); }
        to { opacity: 1; transform: translateY(0); }
      }
      .animate-dropdown {
        animation: slideDown 0.2s ease-out forwards;
      }
    `;
    document.head.appendChild(style);
    return () => { document.body.classList.remove('in-game'); document.body.style.overflow = 'auto'; document.head.removeChild(style); };
  }, [inGame]);

  useEffect(() => {
    const fetchBalance = async () => {
      if (!user?.email) return;
      const { data } = await supabase.from('app_users').select('balance').eq('email', user.email).single();
      if (data) setUserBalance(data.balance);
    };
    fetchBalance();
  }, [user]);

  useEffect(() => {
    const handleClickOutside = () => setOpenDropdown(null);
    if (openDropdown) {
      document.addEventListener('click', handleClickOutside);
    }
    return () => document.removeEventListener('click', handleClickOutside);
  }, [openDropdown]);

  const playOnline = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (selectedGame === '3d') {
      window.open(`https://samer1040-web.github.io/turfwar-game/?autostart=quick&size=${gameMode}&nocache=${Date.now()}`, '_blank');
      return;
    }

    if (!user?.email) return;
    if (userBalance < wager) return setError(lang === 'ar' ? 'رصيدك غير كافٍ!' : 'Insufficient balance!');
    
    setIsSearching(true);
    setError('');

    const { data, error } = await supabase.rpc('matchmake_secure', {
      p_player_email: user.email, p_wager: wager, p_target_score: targetScore, p_game_type: 'quiz'
    });

    if (error || data.error) {
      setIsSearching(false);
      return setError(error?.message || data.error);
    }

    setRoomCode(data.room_code);
    setMySymbol(data.role);
    
    const { data: roomData } = await supabase.from('game_rooms').select('*').eq('room_code', data.room_code).single();
    setGameRoom(roomData);
    setInGame(true);
    setIsSearching(false);
  };

  const createRoom = async (e: React.MouseEvent) => {
    e.stopPropagation();
    setJoinCode('');

        if (selectedGame === '3d') {
      if (!user?.email) return;
      
      if (gameMode === 1) {
        // وضع 1 ضد 1: نمر عبر Supabase كالمعتاد (مجاني أو مدفوع)
        if (userBalance < wager) return setError(lang === 'ar' ? 'رصيدك غير كافٍ!' : 'Insufficient balance!');

        const { data, error } = await supabase.rpc('create_3d_match', {
          p_email: user.email,
          p_wager: wager
        });

        if (error || data.error) {
          return setError(error?.message || data.error);
        }

        setUserBalance(Number(userBalance) - Number(wager));

        const gameUrl = `https://v8samerv8-a11y.github.io/turfwar-game/?autostart=create&size=${gameMode}&room=${data.room_code}&email=${user.email}&wager=${wager}&nocache=${Date.now()}`;
        window.open(gameUrl, '_blank');
      } else {
        // وضع 2 ضد 2: نتجاوز Supabase ونفتح اللعبة مباشرة
        const tempCode = Math.random().toString(36).substring(2, 6).toUpperCase();
        const gameUrl = `https://v8samerv8-a11y.github.io/turfwar-game/?autostart=create&size=${gameMode}&room=${tempCode}&email=${user.email}&wager=0&nocache=${Date.now()}`;
        window.open(gameUrl, '_blank');
      }
      return;
    }

    if (!user?.email) return;
    if (userBalance < wager) return setError(lang === 'ar' ? 'رصيدك غير كافٍ!' : 'Insufficient balance!');
    
    const code = Math.floor(100000 + Math.random() * 900000).toString(); 
    
    const { data, error } = await supabase.from('game_rooms').insert([{
      room_code: code, player1_email: user.email, wager, target_score: targetScore, status: 'waiting'
    }]).select().single();

    if (error) return setError(error.message);
    
    setGameRoom(data);
    setMySymbol('X');
    setRoomCode(code);
    setInGame(true);
  };

  const joinRoom = async () => {
          if (selectedGame === '3d') {
        if (!joinCode) return setError(lang === 'ar' ? 'أدخل كود الغرفة أولاً' : 'Enter room code first');
        if (!user?.email) return;

        const formattedCode = joinCode.toUpperCase();

        if (gameMode === 1) {
          // وضع 1 ضد 1
          if (userBalance < wager) return setError(lang === 'ar' ? 'رصيدك غير كافٍ!' : 'Insufficient balance!');
          const { data, error } = await supabase.rpc('join_3d_match', {
            p_room_code: formattedCode,
            p_email: user.email,
            p_wager: wager
          });
          if (error || data.error) return setError(error?.message || data.error);
          setUserBalance(Number(userBalance) - Number(wager));
          window.open(`https://v8samerv8-a11y.github.io/turfwar-game/?room=${formattedCode}&email=${user.email}&wager=${wager}&nocache=${Date.now()}`, '_blank');
        } else {
          // وضع 2 ضد 2 (مجاني)
          window.open(`https://v8samerv8-a11y.github.io/turfwar-game/?room=${formattedCode}&email=${user.email}&wager=0&size=${gameMode}&nocache=${Date.now()}`, '_blank');
        }
        return;
      }
    if (!user?.email || !joinCode) return;
    
    const { data, error } = await supabase.rpc('join_game_secure', {
      p_room_code: joinCode.toUpperCase(), p_player_email: user.email
    });

    if (error || data.error) return setError(error?.message || data.error);

    const { data: roomData } = await supabase.from('game_rooms').select('*').eq('room_code', joinCode.toUpperCase()).single();
    
    setGameRoom(roomData);
    setMySymbol('O');
    setRoomCode(roomData.room_code);
    setInGame(true);
  };

  useEffect(() => {
    if (selectedGame === '3d' || !inGame || !roomCode) return;

    const setupChannel = () => {
      if (channelRef.current) supabase.removeChannel(channelRef.current);
      channelRef.current = supabase.channel(`game_${roomCode}`)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'game_rooms', filter: `room_code=eq.${roomCode}` }, (payload) => {
          setGameRoom(payload.new);
        }).subscribe((status) => { if (status === 'CHANNEL_ERROR') setTimeout(setupChannel, 2000); });
    };
    setupChannel();

    pollIntervalRef.current = setInterval(async () => {
      const { data } = await supabase.from('game_rooms').select('*').eq('room_code', roomCode).single();
      if (data) setGameRoom((prev: any) => JSON.stringify(prev) !== JSON.stringify(data) ? data : prev);
    }, 1000);

    return () => {
      if (channelRef.current) supabase.removeChannel(channelRef.current);
      if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
    };
  }, [inGame, roomCode, selectedGame]);

  useEffect(() => { setHasAnswered(false); setSelectedAnswer(null); }, [gameRoom?.current_question_index]);

  const handleAnswer = async (answer: string) => {
    if (!gameRoom?.player2_email || hasAnswered || gameRoom.status !== 'playing' || gameRoom.winner) return;
    
    const currentQ = QUESTIONS[gameRoom.current_question_index % QUESTIONS.length];
    setHasAnswered(true); setSelectedAnswer(answer);

    const isCorrect = answer === currentQ.answer;
    
    await supabase.rpc('submit_answer_secure', {
      p_room_code: gameRoom.room_code,
      p_player_email: user.email,
      p_is_correct: isCorrect
    });
  };

  const nextQuestion = async () => {
    await supabase.from('game_rooms').update({ current_question_index: gameRoom.current_question_index + 1 }).eq('id', gameRoom.id);
  };

  const handleLeaveGame = async () => {
    if (window.confirm(t.confirmLeave)) {
      if (inGame && gameRoom && user?.email) {
        if (gameRoom.status === 'waiting') {
          await supabase.rpc('cancel_matchmaking_secure', { p_room_code: gameRoom.room_code, p_player_email: user.email });
        } else if (gameRoom.status === 'playing') {
          await supabase.rpc('forfeit_game_secure', { p_room_code: gameRoom.room_code, p_leaving_email: user.email });
        }
      }
      setInGame(false); setGameRoom(null); setError(''); setIsSearching(false);
      window.location.reload(); 
    }
  };

  if (inGame && selectedGame === 'quiz') {
    const currentQ = QUESTIONS[gameRoom?.current_question_index % QUESTIONS.length];
    const hasRealOpponent = !!gameRoom?.player2_email;
    
    const myName = getUsername(user?.email);
    const opponentEmail = gameRoom?.player1_email === user?.email ? gameRoom?.player2_email : gameRoom?.player1_email;
    const oppName = getUsername(opponentEmail);

    return (
      <div className={`fixed inset-0 z-[100] bg-[#0a0a0a] text-white flex flex-col overflow-hidden`} dir={lang === 'ar' ? 'rtl' : 'ltr'}>
        <div className="p-4 md:p-6 shrink-0 flex justify-between items-center bg-[#161616] border-b border-gray-800">
          <button onClick={handleLeaveGame} className="flex items-center gap-2 text-red-400 hover:text-red-300 font-bold bg-red-500/10 px-4 py-2 md:px-6 md:py-3 md:text-lg rounded-lg border border-red-500/20">
            <ArrowLeft className={`h-5 w-5 ${lang === 'ar' ? 'rotate-180' : ''}`} /> {t.leave}
          </button>
          <span className="text-teal-400 font-bold text-sm md:text-base tracking-widest bg-teal-500/10 px-3 py-1 md:px-4 md:py-2 rounded-full border border-teal-500/20">
            Code: {roomCode}
          </span>
        </div>

        <div className="flex-1 overflow-y-auto p-4 flex justify-center items-center">
          <div className="w-full max-w-sm md:max-w-2xl">
            <div className="bg-[#161616] p-6 md:p-10 rounded-2xl border border-teal-500/30 shadow-[0_0_50px_rgba(20,184,166,0.2)]">
              
              <div className="flex justify-between items-center mb-6 md:mb-10 bg-[#0a0a0a] p-3 md:p-6 rounded-xl border border-gray-800 shadow-[inset_0_0_20px_rgba(0,0,0,0.8)]">
                <div className="text-center w-1/3">
                  <div className="text-[11px] md:text-base text-teal-300 font-bold mb-1 truncate px-1">{myName} ({mySymbol})</div>
                  <div className="text-4xl md:text-6xl font-bold text-teal-400 drop-shadow-[0_0_25px_rgba(20,184,166,1)]">{mySymbol === 'X' ? gameRoom?.p1_score : gameRoom?.p2_score}</div>
                </div>
                <div className="text-xs text-gray-500 text-center w-1/3">
                  <div className="bg-gray-800 px-2 py-1 md:px-4 md:py-2 rounded-full mb-1 md:mb-2 border border-gray-700 text-teal-300 shadow-[0_0_15px_rgba(20,184,166,0.3)] whitespace-nowrap text-xs md:text-sm">
                    {gameRoom?.wager === 0 ? t.freeMatch : `${t.bet}: ${gameRoom?.wager}`}
                  </div>
                  <div className="text-[10px] md:text-xs">{t.playing} {gameRoom?.target_score}</div>
                </div>
                <div className="text-center w-1/3">
                  <div className="text-[11px] md:text-base text-orange-300 font-bold mb-1 truncate px-1">{oppName} ({mySymbol === 'X' ? 'O' : 'X'})</div>
                  <div className="text-4xl md:text-6xl font-bold text-orange-400 drop-shadow-[0_0_25px_rgba(251,146,60,1)]">{mySymbol === 'X' ? gameRoom?.p2_score : gameRoom?.p1_score}</div>
                </div>
              </div>

              {!hasRealOpponent && gameRoom?.status !== 'finished' && (
                <div className="text-center py-10 md:py-16">
                  <Search className="h-12 w-12 md:h-20 md:w-20 text-teal-400 animate-pulse mx-auto mb-4 md:mb-6" />
                  <div className="text-teal-400 text-xl md:text-3xl font-bold mb-4 md:mb-6 drop-shadow-[0_0_20px_rgba(20,184,166,1)]">{t.waiting}</div>
                  <p className="text-sm md:text-lg text-gray-400">{t.shareCode} <strong className="text-white text-3xl md:text-5xl tracking-widest bg-gray-800 px-5 py-2 md:px-8 md:py-4 rounded-xl border border-teal-500/50 mt-4 md:mt-6 inline-block shadow-[0_0_20px_rgba(20,184,166,0.5)]">{roomCode}</strong></p>
                </div>
              )}

              {hasRealOpponent && gameRoom?.status === 'playing' && currentQ && (
                <div>
                  <h2 className="text-center text-2xl md:text-4xl font-bold mb-6 md:mb-10 bg-gray-800 py-5 md:py-8 rounded-xl border border-teal-500/30 shadow-[0_0_30px_rgba(20,184,166,0.2)] text-white">{currentQ.q}</h2>
                  <div className="flex flex-col gap-3 md:gap-4 mb-6 md:mb-10">
                    {currentQ.options.map((opt, i) => {
                      let btnClass = "bg-[#0a0a0a] border-gray-700 hover:border-teal-400 hover:shadow-[0_0_25px_rgba(20,184,166,0.6)]";
                      let icon = null;
                      if (hasAnswered) {
                        if (opt === currentQ.answer) {
                          btnClass = "bg-green-600/20 border-green-400 text-green-300 shadow-[0_0_30px_rgba(34,197,94,0.8)]";
                          icon = <CheckCircle2 className="h-6 w-6 md:h-8 md:w-8 text-green-400" />;
                        } else if (opt === selectedAnswer) {
                          btnClass = "bg-red-600/20 border-red-400 text-red-300 shadow-[0_0_30px_rgba(239,68,68,0.8)]";
                          icon = <XCircle className="h-6 w-6 md:h-8 md:w-8 text-red-400" />;
                        } else {
                          btnClass = "bg-[#0a0a0a] border-gray-800 opacity-50";
                        }
                      }
                      return (
                        <button key={i} onClick={() => handleAnswer(opt)} disabled={hasAnswered} className={`w-full py-4 px-6 md:py-6 md:px-8 rounded-xl border text-xl md:text-2xl font-bold transition-all duration-300 flex justify-between items-center ${btnClass}`}>
                          <span>{opt}</span> {icon}
                        </button>
                      );
                    })}
                  </div>
                  {hasAnswered && (
                    <button onClick={nextQuestion} className="w-full bg-teal-500 hover:bg-teal-400 text-white py-4 md:py-6 rounded-xl font-bold text-lg md:text-xl shadow-[0_0_30px_rgba(20,184,166,0.8)] flex justify-center items-center gap-2">
                      {t.next} <Timer className="h-5 w-5 md:h-6 md:w-6" />
                    </button>
                  )}
                </div>
              )}

              {gameRoom?.status === 'finished' && (
                <div className="text-center py-8 md:py-12">
                  {gameRoom.winner === user?.email ? (
                    <>
                      <Trophy className="h-24 w-24 md:h-36 md:w-36 text-yellow-400 mx-auto mb-6 md:mb-8 drop-shadow-[0_0_40px_rgba(250,204,21,1)] animate-bounce" />
                      <h3 className="font-bold text-4xl md:text-6xl mb-2 md:mb-4 text-yellow-400 drop-shadow-[0_0_15px_rgba(250,204,21,0.8)]">{t.win}</h3>
                      {gameRoom.wager === 0 ? (
                         <p className="text-teal-400 font-bold text-xl md:text-3xl mb-8 drop-shadow-[0_0_10px_rgba(20,184,166,0.5)]">({t.freeMatch})</p>
                      ) : (
                         <p className="text-green-400 font-bold text-2xl md:text-4xl mb-8 drop-shadow-[0_0_15px_rgba(34,197,94,0.8)]">+ {gameRoom.wager} IQD</p>
                      )}
                    </>
                  ) : (
                    <>
                      <XCircle className="h-24 w-24 md:h-36 md:w-36 text-red-500 mx-auto mb-6 md:mb-8 drop-shadow-[0_0_40px_rgba(239,68,68,1)]" />
                      <h3 className="font-bold text-4xl md:text-6xl mb-2 md:mb-4 text-red-400 drop-shadow-[0_0_15px_rgba(239,68,68,0.8)]">{t.lose}</h3>
                      {gameRoom.wager === 0 ? (
                         <p className="text-gray-500 font-bold text-xl md:text-3xl mb-8">({t.freeMatch})</p>
                      ) : (
                         <p className="text-red-500 font-bold text-2xl md:text-4xl mb-8 drop-shadow-[0_0_15px_rgba(239,68,68,0.8)]">- {gameRoom.wager} IQD</p>
                      )}
                    </>
                  )}
                  <button onClick={handleLeaveGame} className="bg-teal-500 px-8 py-3 md:py-5 rounded-xl font-bold text-lg md:text-xl shadow-[0_0_25px_rgba(20,184,166,0.8)] w-full md:max-w-xs md:mx-auto block">{t.back}</button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white p-4 pb-24 flex flex-col items-center md:p-10 md:justify-center" dir={lang === 'ar' ? 'rtl' : 'ltr'}>
      
      {showInfo && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4" onClick={() => setShowInfo(false)}>
          <div className="bg-[#161616] border border-teal-500/50 p-6 md:p-8 rounded-2xl max-w-sm md:max-w-lg w-full shadow-[0_0_50px_rgba(20,184,166,0.3)] relative" onClick={e => e.stopPropagation()}>
            <button onClick={() => setShowInfo(false)} className="absolute top-3 right-3 md:top-4 md:right-4 text-gray-400 hover:text-white"><X className="h-5 w-5 md:h-6 md:w-6"/></button>
            <div className="flex items-center gap-3 mb-4 md:mb-6 border-b border-gray-700 pb-3 md:pb-4">
              <Info className="h-6 w-6 md:h-8 md:w-8 text-teal-400" />
              <h3 className="text-xl md:text-2xl font-bold text-white">{t.infoTitle}</h3>
            </div>
            <p className="text-gray-300 leading-relaxed text-sm md:text-base whitespace-pre-line">{t.infoText}</p>
            <button onClick={() => setShowInfo(false)} className="mt-6 md:mt-8 w-full bg-teal-500 text-white py-2 md:py-3 md:text-lg rounded-lg font-bold hover:bg-teal-600 transition-colors">{t.close}</button>
          </div>
        </div>
      )}

      <div className="w-full max-w-md md:max-w-2xl">
        <div className="flex justify-between items-center mb-6 mt-2 md:mb-8">
          <button onClick={() => navigate('home')} className="flex items-center gap-2 text-gray-400 hover:text-white bg-[#161616] px-3 py-2 md:px-5 md:py-3 md:text-lg rounded-lg border border-gray-800">
            <ArrowLeft className={`h-5 w-5 ${lang === 'ar' ? 'rotate-180' : ''}`} /> {t.back}
          </button>
          <button onClick={() => setLang(lang === 'en' ? 'ar' : 'en')} className="flex items-center gap-2 bg-[#161616] text-teal-400 px-4 py-2 md:px-5 md:py-3 md:text-lg rounded-lg border border-gray-800 font-bold hover:bg-gray-800">
            <Globe className="h-4 w-4 md:h-5 md:w-5" /> {lang === 'en' ? 'AR' : 'EN'}
          </button>
        </div>

        <div className="bg-[#161616] p-6 md:p-10 rounded-2xl border border-teal-500/30 shadow-[0_0_60px_rgba(20,184,166,0.15)] relative">
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-3/4 h-32 bg-teal-500/20 blur-[80px] pointer-events-none"></div>
          
          <div className="flex justify-center items-center gap-4 mb-4 md:mb-6 relative z-10">
            <Swords className="h-20 w-20 md:h-28 md:w-28 text-teal-400 drop-shadow-[0_0_35px_rgba(20,184,166,1)]" />
            <button onClick={() => setShowInfo(true)} className="bg-teal-500/20 p-2 md:p-3 rounded-full border border-teal-500/50 hover:bg-teal-500/40 transition-all shadow-[0_0_15px_rgba(20,184,166,0.5)] animate-pulse">
              <Info className="h-6 w-6 md:h-8 md:w-8 text-teal-300 drop-shadow-[0_0_10px_rgba(20,184,166,1)]" />
            </button>
          </div>

          <h1 className="text-3xl md:text-5xl font-bold text-center mb-1 md:mb-3 text-transparent bg-clip-text bg-gradient-to-r from-teal-300 to-blue-400 drop-shadow-[0_0_10px_rgba(20,184,166,0.5)] relative z-10">{t.title}</h1>
          <p className="text-gray-400 text-center text-sm md:text-lg mb-6 md:mb-8 relative z-10">{t.sub}</p>
          
          <div className="bg-gray-800/80 p-4 md:p-6 rounded-xl mb-6 md:mb-8 text-center border border-gray-700 flex justify-between items-center shadow-[inset_0_0_20px_rgba(0,0,0,0.5)] relative z-10">
            <span className="text-gray-400 text-sm md:text-lg font-medium">{t.balance}:</span>
            <span className="text-teal-400 font-bold text-2xl md:text-4xl drop-shadow-[0_0_15px_rgba(20,184,166,0.8)]">{userBalance} IQD</span>
          </div>

          {error && <div className="bg-red-500/20 text-red-400 p-3 md:p-4 rounded-lg mb-4 md:mb-6 text-sm md:text-base text-center border border-red-500/50 relative z-10">{error}</div>}

          <div className="mb-6 relative z-30">
            <label className="text-sm md:text-base text-gray-400 mb-2 block font-medium">{t.gameSelect}</label>
            <div className="relative">
              <button 
                onClick={(e) => { e.stopPropagation(); setOpenDropdown(openDropdown === 'game' ? null : 'game'); }}
                className="w-full bg-[#0a0a0a] border border-gray-700 rounded-xl p-3 md:p-4 md:text-lg text-white font-bold flex justify-between items-center transition-colors hover:border-gray-500"
              >
                <span>{selectedGame === 'quiz' ? t.quizGame : t.threeDGame}</span>
                <ChevronDown className={`h-5 w-5 md:h-6 md:w-6 text-gray-400 transition-transform duration-200 ${openDropdown === 'game' ? 'rotate-180' : ''}`} />
              </button>
              
              {openDropdown === 'game' && (
                <div className="absolute top-full left-0 right-0 mt-2 bg-[#161616] border border-gray-700 rounded-xl shadow-2xl overflow-hidden animate-dropdown z-50">
                  <button onClick={(e) => { e.stopPropagation(); setSelectedGame('quiz'); setOpenDropdown(null); }} className={`w-full text-right px-4 py-3 md:px-6 md:py-4 md:text-lg font-bold hover:bg-gray-800 transition-colors ${selectedGame === 'quiz' ? 'text-teal-400 bg-gray-800/50' : 'text-white'}`}>
                    {t.quizGame}
                  </button>
                  <button onClick={(e) => { e.stopPropagation(); setSelectedGame('3d'); setOpenDropdown(null); }} className={`w-full text-right px-4 py-3 md:px-6 md:py-4 md:text-lg font-bold hover:bg-gray-800 transition-colors ${selectedGame === '3d' ? 'text-teal-400 bg-gray-800/50' : 'text-white'}`}>
                    {t.threeDGame}
                  </button>
                </div>
              )}
            </div>
          </div>

          <div className={`grid ${(selectedGame === '3d' && gameMode === 6) ? 'grid-cols-1' : 'grid-cols-2'} gap-4 md:gap-6 mb-6 relative z-20`}>
            <div className={(selectedGame === '3d' && gameMode === 6) ? 'hidden' : 'relative'}>
              <label className="text-sm md:text-base text-gray-400 mb-2 block font-medium">{t.wager}</label>
              <button 
                onClick={(e) => { e.stopPropagation(); setOpenDropdown(openDropdown === 'wager' ? null : 'wager'); }}
                className="w-full bg-[#0a0a0a] border border-gray-700 rounded-xl p-3 md:p-4 md:text-lg text-white font-bold flex justify-between items-center transition-colors hover:border-gray-500"
              >
                <span>{wager === 0 ? t.free : `${wager} ${t.points}`}</span>
                <ChevronDown className={`h-5 w-5 md:h-6 md:w-6 text-gray-400 transition-transform duration-200 ${openDropdown === 'wager' ? 'rotate-180' : ''}`} />
              </button>
              
              {openDropdown === 'wager' && (
                <div className="absolute top-full left-0 right-0 mt-2 bg-[#161616] border border-gray-700 rounded-xl shadow-2xl overflow-hidden animate-dropdown z-50 max-h-60 overflow-y-auto">
                  {[0, 5, 10, 50, 100].map(val => (
                    <button key={val} onClick={(e) => { e.stopPropagation(); setWager(val); setOpenDropdown(null); }} className={`w-full text-right px-4 py-3 md:px-6 md:py-4 md:text-lg font-bold hover:bg-gray-800 transition-colors ${wager === val ? 'text-teal-400 bg-gray-800/50' : 'text-white'}`}>
                      {val === 0 ? t.free : `${val} ${t.points}`}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="relative">
              <label className="text-sm md:text-base text-gray-400 mb-2 block font-medium">{selectedGame === 'quiz' ? t.target : t.modeSelect}</label>
              <button 
                onClick={(e) => { e.stopPropagation(); setOpenDropdown(openDropdown === 'mode' ? null : 'mode'); }}
                className={`w-full bg-[#0a0a0a] border rounded-xl p-3 md:p-4 md:text-lg text-white font-bold flex justify-between items-center transition-colors ${selectedGame === '3d' ? 'border-orange-500/50 hover:border-orange-400' : 'border-gray-700 hover:border-gray-500'}`}
              >
                <span>
                  {selectedGame === 'quiz' 
                    ? `${targetScore} ${t.points}` 
                    : (gameMode === 1 ? t.mode1v1 : t.mode2v2)}
                </span>
                <ChevronDown className={`h-5 w-5 md:h-6 md:w-6 text-gray-400 transition-transform duration-200 ${openDropdown === 'mode' ? 'rotate-180' : ''}`} />
              </button>
              
              {openDropdown === 'mode' && (
                <div className="absolute top-full left-0 right-0 mt-2 bg-[#161616] border border-gray-700 rounded-xl shadow-2xl overflow-hidden animate-dropdown z-50">
                  {selectedGame === 'quiz' ? (
                    [3, 5, 10].map(val => (
                      <button key={val} onClick={(e) => { e.stopPropagation(); setTargetScore(val); setOpenDropdown(null); }} className={`w-full text-right px-4 py-3 md:px-6 md:py-4 md:text-lg font-bold hover:bg-gray-800 transition-colors ${targetScore === val ? 'text-teal-400 bg-gray-800/50' : 'text-white'}`}>
                        {val} {t.points}
                      </button>
                    ))
                  ) : (
                    [1, 6].map(val => (
                      <button key={val} onClick={(e) => { e.stopPropagation(); setGameMode(val); setOpenDropdown(null); if (val === 6) setWager(0); }} className={`w-full text-right px-4 py-3 md:px-6 md:py-4 md:text-lg font-bold hover:bg-gray-800 transition-colors ${gameMode === val ? 'text-orange-400 bg-gray-800/50' : 'text-white'}`}>
                        {val === 1 ? t.mode1v1 : t.mode2v2}
                      </button>
                    ))
                  )}
                </div>
              )}
            </div>
          </div>

          <button onClick={playOnline} disabled={isSearching} className={`w-full ${selectedGame === '3d' ? 'bg-gradient-to-r from-orange-500 to-red-500 hover:from-orange-400 hover:to-red-400' : 'bg-gradient-to-r from-teal-500 to-blue-500 hover:from-teal-400 hover:to-blue-400'} text-white py-4 md:py-5 rounded-xl font-bold text-lg md:text-xl mb-8 shadow-[0_0_30px_rgba(20,184,166,0.8)] flex items-center justify-center gap-3 relative z-10 transition-all`}>
            {isSearching ? <span className="animate-pulse flex items-center gap-2"><Loader2 className="h-5 w-5 md:h-6 md:w-6 animate-spin"/> {t.searchOpponent}</span> : <>{selectedGame === '3d' ? <Crosshair className="h-6 w-6 md:h-8 md:w-8"/> : <Globe className="h-6 w-6 md:h-8 md:w-8" />} {t.playOnline}</>}
          </button>

          {/* تم مسح النص الفاصل بناء على طلبك */}

          <button onClick={createRoom} className={`w-full bg-[#0a0a0a] border ${selectedGame === '3d' ? 'border-orange-500/50 text-orange-400 hover:bg-orange-500/10' : 'border-teal-500/50 text-teal-400 hover:bg-teal-500/10'} py-3 md:py-4 md:text-lg rounded-xl font-bold mb-4 relative z-10 transition-all`}>
            {t.create}
          </button>

          <div className="grid grid-cols-3 gap-2 md:gap-4 relative z-10">
            <input 
              type="text" 
              placeholder={t.joinPlaceholder} 
              value={joinCode} 
              onChange={e => setJoinCode(e.target.value.toUpperCase())}
              className={`col-span-2 bg-[#0a0a0a] border border-gray-700 rounded-xl px-4 py-3 md:py-4 md:text-lg text-center tracking-widest font-bold focus:outline-none ${selectedGame === '3d' ? 'focus:border-orange-500' : 'focus:border-teal-500'}`} 
            />
            <button onClick={joinRoom} className="col-span-1 bg-white text-black rounded-xl font-bold hover:bg-gray-200 shadow-[0_0_20px_rgba(255,255,255,0.4)] transition-all text-sm md:text-base">
              {t.join}
            </button>
          </div>

        </div>
      </div>
            {/* صندوق الإعلان */}
      <div id="vi-d-ad-container"></div>
    </div>
  );
}