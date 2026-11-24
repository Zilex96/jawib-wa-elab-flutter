import React, { useState, useEffect } from 'react';
import {
  Users,
  Copy,
  Check,
  Play,
  CheckCircle,
  Clock,
  Sparkles,
  ArrowRight,
  Shield,
  Layers,
  Bot,
  Plus,
  Minus,
  X,
  LogOut,
} from 'lucide-react';
import { PublicGameState, INITIAL_CATEGORIES } from '@jawib/shared';

const AVATARS = [
  { id: 'avatar_1', emoji: '👑', label: 'الملك' },
  { id: 'avatar_2', emoji: '🦊', label: 'الثعلب' },
  { id: 'avatar_3', emoji: '🦁', label: 'الأسد' },
  { id: 'avatar_4', emoji: '🦉', label: 'البومة الحكيمة' },
  { id: 'avatar_5', emoji: '⚡', label: 'الصاعقة' },
  { id: 'avatar_6', emoji: '🔥', label: 'اللهب' },
];

interface LobbyViewProps {
  gameState: PublicGameState | null;
  myPlayerId: string;
  isHost: boolean;
  onJoinRoom: (roomCode: string, playerName: string, avatar: string) => void;
  onSetReady: (isReady: boolean) => void;
  onUpdateCategories: (categoryIds: string[]) => void;
  onStartGame: () => void;
  onOpenRules: () => void;
  onAddBot?: (difficulty?: 'easy' | 'medium' | 'hard') => void;
  onRemoveBot?: () => void;
  onLeaveRoom?: () => void;
}

export const LobbyView: React.FC<LobbyViewProps> = ({
  gameState,
  myPlayerId,
  isHost,
  onJoinRoom,
  onSetReady,
  onUpdateCategories,
  onStartGame,
  onOpenRules,
  onAddBot,
  onRemoveBot,
  onLeaveRoom,
}) => {
  const [playerName, setPlayerName] = useState(() => localStorage.getItem('jawib_player_name') || '');
  const [selectedAvatar, setSelectedAvatar] = useState(() => localStorage.getItem('jawib_avatar') || 'avatar_1');
  const [roomCodeInput, setRoomCodeInput] = useState('');
  const [copiedLink, setCopiedLink] = useState(false);

  // Single-Player State
  const [showSinglePlayerModal, setShowSinglePlayerModal] = useState(false);
  const [botCount, setBotCount] = useState<number>(3);
  const [botDifficulty, setBotDifficulty] = useState<'easy' | 'medium' | 'hard'>('medium');
  const [isStartingSinglePlayer, setIsStartingSinglePlayer] = useState(false);

  // Auto-detect ?room=XXXXXX from URL
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const codeParam = params.get('room');
    if (codeParam) {
      setRoomCodeInput(codeParam.toUpperCase());
    }
  }, []);

  const handleCreateRoom = () => {
    const finalName = playerName.trim() || 'لاعب 1';
    localStorage.setItem('jawib_player_name', finalName);
    localStorage.setItem('jawib_avatar', selectedAvatar);

    // Call server to create room
    fetch('http://localhost:4000/api/rooms/create', { method: 'POST' })
      .then((res) => res.json())
      .then((data) => {
        if (data.success) {
          onJoinRoom(data.roomCode, finalName, selectedAvatar);
        }
      })
      .catch((err) => console.error(err));
  };

  const handleJoinRoom = () => {
    if (!roomCodeInput.trim()) return;
    const finalName = playerName.trim() || 'لاعب';
    localStorage.setItem('jawib_player_name', finalName);
    localStorage.setItem('jawib_avatar', selectedAvatar);
    onJoinRoom(roomCodeInput.trim().toUpperCase(), finalName, selectedAvatar);
  };

  const handleStartSinglePlayer = async () => {
    const finalName = playerName.trim() || 'لاعب';
    localStorage.setItem('jawib_player_name', finalName);
    localStorage.setItem('jawib_avatar', selectedAvatar);
    setIsStartingSinglePlayer(true);

    try {
      const res = await fetch('http://localhost:4000/api/rooms/singleplayer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ botCount, botDifficulty }),
      });
      const data = await res.json();
      if (data.success && data.roomCode) {
        setShowSinglePlayerModal(false);
        onJoinRoom(data.roomCode, finalName, selectedAvatar);
      } else {
        alert(data.error || 'تعذر بدء طور اللعب الفردي.');
      }
    } catch (err: any) {
      console.error('Single player error:', err);
      alert('تعذر الاتصال بخادم اللعبة.');
    } finally {
      setIsStartingSinglePlayer(false);
    }
  };

  const handleCopyInviteLink = () => {
    if (!gameState) return;
    const link = `${window.location.origin}?room=${gameState.roomCode}`;
    navigator.clipboard.writeText(link);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2500);
  };

  // If not in a room yet: show Entry / Join Screen
  if (!gameState) {
    return (
      <div className="flex-1 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-slate-900/90 border border-indigo-900/70 rounded-3xl p-6 shadow-2xl backdrop-blur-md relative">
          {/* Logo & Slogan */}
          <div className="text-center mb-6">
            <div className="inline-flex w-16 h-16 rounded-2xl bg-gradient-to-tr from-amber-500 via-rose-500 to-indigo-600 items-center justify-center font-black text-3xl shadow-lg shadow-indigo-950/50 mb-3 text-white">
              ؟
            </div>
            <h1 className="text-3xl font-black text-white tracking-tight">جاوب والعب</h1>
            <p className="text-amber-400 font-semibold text-sm mt-1">«جاوب صح… العبها صح!»</p>
            <p className="text-slate-400 text-xs mt-2">
              من تطوير <span className="text-slate-200 font-bold">محمد المغلق - MJA</span> • Published by{' '}
              <span className="text-indigo-300 font-bold">Grim Games</span>
            </p>
          </div>

          {/* Name Input */}
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1.5">اسمك في اللعبة (2 - 20 حرفاً):</label>
              <input
                type="text"
                value={playerName}
                onChange={(e) => setPlayerName(e.target.value.slice(0, 20))}
                placeholder="اكتب اسمك هنا (مثال: بطل التحدي)..."
                className="w-full bg-slate-950 border border-slate-700 focus:border-amber-400 focus:ring-1 focus:ring-amber-400 rounded-xl px-4 py-2.5 text-white placeholder-slate-500 text-sm outline-none transition"
              />
            </div>

            {/* Avatar Selector */}
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1.5">اختر صورتك الرمزية:</label>
              <div className="grid grid-cols-6 gap-2">
                {AVATARS.map((av) => (
                  <button
                    key={av.id}
                    onClick={() => setSelectedAvatar(av.id)}
                    className={`h-11 rounded-xl flex items-center justify-center text-xl transition border ${
                      selectedAvatar === av.id
                        ? 'bg-amber-500/20 border-amber-400 scale-105 shadow-md shadow-amber-500/20'
                        : 'bg-slate-950/60 border-slate-800 hover:border-slate-600'
                    }`}
                    title={av.label}
                  >
                    {av.emoji}
                  </button>
                ))}
              </div>
            </div>

            {/* Action Buttons */}
            <div className="pt-2 space-y-3">
              {/* Prominent Single Player Button */}
              <button
                onClick={() => setShowSinglePlayerModal(true)}
                className="w-full py-3.5 rounded-xl bg-gradient-to-r from-violet-600 via-indigo-600 to-purple-600 hover:from-violet-500 hover:to-purple-500 text-white font-black text-base transition shadow-xl shadow-indigo-950/60 flex items-center justify-center gap-2 border border-violet-400/40 hover:scale-[1.01]"
              >
                <Bot className="w-5 h-5 text-amber-300 animate-pulse" />
                <span>🎮 لعب فردي (ضد الكمبيوتر)</span>
              </button>

              <div className="relative flex py-1 items-center">
                <div className="flex-grow border-t border-slate-800"></div>
                <span className="flex-shrink mx-3 text-[11px] text-slate-400 font-medium">أو اللعب الجماعي مع الأصدقاء:</span>
                <div className="flex-grow border-t border-slate-800"></div>
              </div>

              <button
                onClick={handleCreateRoom}
                className="w-full py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-bold transition shadow-lg shadow-amber-600/25 flex items-center justify-center gap-2 text-sm"
              >
                <Sparkles className="w-4 h-4" />
                <span>إنشاء غرفة جماعية</span>
              </button>

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="text"
                  value={roomCodeInput}
                  onChange={(e) => setRoomCodeInput(e.target.value.toUpperCase().slice(0, 6))}
                  placeholder="رمز الغرفة"
                  className="w-1/2 bg-slate-950 border border-slate-700 focus:border-sky-400 rounded-xl px-3 py-2 text-center tracking-widest text-sky-300 font-mono font-bold uppercase placeholder-slate-500 text-sm outline-none"
                />
                <button
                  onClick={handleJoinRoom}
                  disabled={roomCodeInput.length < 6}
                  className="flex-1 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-bold transition shadow-md flex items-center justify-center gap-1.5 disabled:opacity-40 disabled:cursor-not-allowed text-sm"
                >
                  <span>دخول الغرفة</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Single Player Modal */}
          {showSinglePlayerModal && (
            <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
              <div className="bg-slate-900 border border-indigo-700/70 rounded-3xl p-5 sm:p-6 max-w-md w-full shadow-2xl space-y-4 sm:space-y-5 animate-in fade-in zoom-in-95 duration-200 max-h-[92vh] overflow-y-auto">
                <div className="flex items-center justify-between border-b border-indigo-950 pb-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-10 h-10 rounded-xl bg-violet-600/30 border border-violet-500/50 flex items-center justify-center text-xl">
                      🤖
                    </div>
                    <div>
                      <h3 className="font-black text-lg text-white">طور اللعب الفردي</h3>
                      <p className="text-xs text-indigo-300">العب ضد روبوتات الذكاء الاصطناعي</p>
                    </div>
                  </div>
                  <button
                    onClick={() => setShowSinglePlayerModal(false)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {/* Opponents Count */}
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-2">
                    عدد الخصوم الآليين (الروبوتات):
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { count: 1, label: 'روبوت واحد', sub: 'مبارزة 1 ضد 1' },
                      { count: 2, label: 'روبوتان', sub: 'مباراة 3 لاعبين' },
                      { count: 3, label: '3 روبوتات', sub: 'طاولة كلاسيكية (4)' },
                    ].map((item) => (
                      <button
                        key={item.count}
                        onClick={() => setBotCount(item.count)}
                        className={`p-3 rounded-2xl border text-center transition flex flex-col items-center justify-center gap-1 ${
                          botCount === item.count
                            ? 'bg-violet-600/30 border-violet-400 text-white shadow-md shadow-violet-950'
                            : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:border-slate-700'
                        }`}
                      >
                        <span className="font-bold text-sm">{item.label}</span>
                        <span className="text-[10px] text-violet-300">{item.sub}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Difficulty Selector */}
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-2">
                    مستوى ذكاء وصعوبة الروبوتات:
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { id: 'easy', label: 'سهل 🌱', desc: 'دقة 55% وتفكير هادئ' },
                      { id: 'medium', label: 'متوسط ⚖️', desc: 'دقة 78% وتوازن ذكي' },
                      { id: 'hard', label: 'خبير 🔥', desc: 'دقة 92% وسرعة تكتيكية' },
                    ].map((diff) => (
                      <button
                        key={diff.id}
                        onClick={() => setBotDifficulty(diff.id as any)}
                        className={`p-2.5 rounded-xl border text-center transition flex flex-col items-center justify-center gap-1 ${
                          botDifficulty === diff.id
                            ? 'bg-amber-500/25 border-amber-400 text-amber-200 shadow-md shadow-amber-950'
                            : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:border-slate-700'
                        }`}
                      >
                        <span className="font-bold text-xs">{diff.label}</span>
                        <span className="text-[9px] text-slate-400 leading-tight">{diff.desc}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Launch Button */}
                <button
                  onClick={handleStartSinglePlayer}
                  disabled={isStartingSinglePlayer}
                  className="w-full py-3.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-slate-950 font-black text-base shadow-xl shadow-emerald-950/50 transition flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {isStartingSinglePlayer ? (
                    <span className="animate-pulse">جاري إعداد الطاولة...</span>
                  ) : (
                    <>
                      <Play className="w-5 h-5 fill-slate-950" />
                      <span>ابدأ اللعب الفردي الآن 🚀</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  // If in Room Lobby
  const myPlayer = gameState.players.find((p) => p.id === myPlayerId);
  const activePlayers = gameState.players.filter((p) => p.status === 'active');
  const botPlayers = activePlayers.filter((p) => p.isBot);
  const allReady = activePlayers.length >= 2 && activePlayers.every((p) => p.isReady);

  const toggleCategory = (catId: string) => {
    if (!isHost) return;
    const current = [...gameState.selectedCategoryIds];
    const idx = current.indexOf(catId);
    if (idx !== -1) {
      if (current.length > 1) {
        current.splice(idx, 1);
        onUpdateCategories(current);
      }
    } else {
      current.push(catId);
      onUpdateCategories(current);
    }
  };

  return (
    <div className="flex-1 flex flex-col max-w-4xl w-full mx-auto p-4 justify-center overflow-y-auto">
      <div className="bg-slate-900/90 border border-indigo-900/70 rounded-3xl p-5 sm:p-6 shadow-2xl backdrop-blur-md space-y-5 sm:space-y-6 my-auto">
        {/* Top Room Banner */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pb-4 border-b border-indigo-950">
          <div>
            <span className="text-xs font-semibold text-slate-400">رمز الغرفة للمشاركة:</span>
            <div className="flex items-center gap-2 mt-0.5">
              <span className="text-3xl font-black font-mono tracking-widest text-amber-400 bg-slate-950 px-4 py-1 rounded-xl border border-amber-500/30">
                {gameState.roomCode}
              </span>
              <button
                onClick={handleCopyInviteLink}
                className="p-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 transition border border-slate-700 flex items-center gap-1.5 text-xs font-medium"
                title="نسخ رابط الدعوة"
              >
                {copiedLink ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                <span>{copiedLink ? 'تم النسخ!' : 'نسخ الرابط'}</span>
              </button>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5 bg-slate-950 px-3 py-1.5 rounded-xl border border-slate-800 text-slate-300 text-xs">
              <Users className="w-4 h-4 text-indigo-400" />
              <span>
                اللاعبون: <strong>{activePlayers.length}</strong> / 8
              </span>
              {botPlayers.length > 0 && (
                <span className="text-violet-300 mr-1 font-bold">({botPlayers.length} 🤖)</span>
              )}
            </div>

            {myPlayer && (
              <button
                onClick={() => onSetReady(!myPlayer.isReady)}
                className={`px-4 py-2 rounded-xl text-sm font-bold transition flex items-center gap-1.5 ${
                  myPlayer.isReady
                    ? 'bg-emerald-600/20 text-emerald-400 border border-emerald-500/40 hover:bg-emerald-600/30'
                    : 'bg-amber-500 text-slate-950 hover:bg-amber-400 shadow-md'
                }`}
              >
                <CheckCircle className="w-4 h-4" />
                <span>{myPlayer.isReady ? 'مستعد ✓' : 'اضغط للاستعداد'}</span>
              </button>
            )}

            {onLeaveRoom && (
              <button
                onClick={onLeaveRoom}
                className="p-2.5 rounded-xl bg-slate-950 hover:bg-rose-950/60 border border-slate-800 hover:border-rose-700/60 text-slate-400 hover:text-rose-300 transition shadow-sm"
                title="مغادرة الغرفة والعودة للرئيسية"
              >
                <LogOut className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Players List Grid & Bot Management */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-bold text-slate-300 flex items-center gap-1.5">
              <Users className="w-4 h-4 text-sky-400" />
              <span>قائمة اللاعبين المنضمين:</span>
            </h2>

            {/* Host Bot Controls */}
            {isHost && (
              <div className="flex items-center gap-2">
                {botPlayers.length > 0 && onRemoveBot && (
                  <button
                    onClick={onRemoveBot}
                    className="px-2.5 py-1 rounded-lg bg-rose-950/50 border border-rose-800/60 hover:bg-rose-900/60 text-rose-300 text-xs font-semibold flex items-center gap-1 transition"
                    title="إزالة روبوت"
                  >
                    <Minus className="w-3.5 h-3.5" />
                    <span>إزالة بوت</span>
                  </button>
                )}

                {activePlayers.length < 8 && onAddBot && (
                  <button
                    onClick={() => onAddBot('medium')}
                    className="px-2.5 py-1 rounded-lg bg-violet-950/60 border border-violet-700/60 hover:bg-violet-900/60 text-violet-200 text-xs font-semibold flex items-center gap-1 transition shadow-sm"
                    title="إضافة روبوت للعب معه"
                  >
                    <Plus className="w-3.5 h-3.5 text-violet-300" />
                    <span>+ إضافة روبوت 🤖</span>
                  </button>
                )}
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {gameState.players.map((p) => {
              const avObj = AVATARS.find((a) => a.id === p.avatar) || AVATARS[0];
              const isMe = p.id === myPlayerId;
              const isBot = p.isBot;

              return (
                <div
                  key={p.id}
                  className={`p-3 rounded-2xl border flex items-center gap-3 transition ${
                    isMe
                      ? 'bg-indigo-950/40 border-indigo-500/60 shadow-md shadow-indigo-950/50'
                      : isBot
                      ? 'bg-violet-950/30 border-violet-800/50'
                      : 'bg-slate-950/60 border-slate-800'
                  }`}
                >
                  <div
                    className={`text-2xl w-10 h-10 rounded-xl border flex items-center justify-center ${
                      isBot ? 'bg-violet-900/40 border-violet-600/50' : 'bg-slate-900 border-slate-700'
                    }`}
                  >
                    {isBot ? '🤖' : avObj.emoji}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1">
                      <span className="font-bold text-sm text-white truncate">{p.name}</span>
                      {p.isHost && (
                        <span className="text-[10px] bg-amber-500/20 text-amber-300 border border-amber-500/40 px-1 rounded">
                          المضيف
                        </span>
                      )}
                      {isBot && (
                        <span className="text-[10px] bg-violet-500/20 text-violet-300 border border-violet-500/40 px-1 rounded font-bold">
                          آلي
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] mt-0.5">
                      {isBot ? (
                        <span className="text-violet-400 font-medium">جاهز دائماً ✓</span>
                      ) : p.isReady ? (
                        <span className="text-emerald-400 font-medium">مستعد ✓</span>
                      ) : (
                        <span className="text-slate-500">ينتظر...</span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Categories Selection */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <h2 className="text-sm font-bold text-slate-300 flex items-center gap-1.5">
              <Layers className="w-4 h-4 text-purple-400" />
              <span>فئات الأسئلة المختارة للبطولة:</span>
            </h2>
            <span className="text-[11px] text-slate-400">
              {isHost ? '(يمكنك كمضيف تحديد فئات البطولة)' : '(يحددها المضيف)'}
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {INITIAL_CATEGORIES.map((cat) => {
              const isSelected = gameState.selectedCategoryIds.includes(cat.id);
              return (
                <button
                  key={cat.id}
                  onClick={() => toggleCategory(cat.id)}
                  disabled={!isHost}
                  className={`p-2.5 rounded-xl border text-right transition flex items-center justify-between ${
                    isSelected
                      ? 'bg-purple-950/40 border-purple-500/50 text-purple-200'
                      : 'bg-slate-950/40 border-slate-850 text-slate-500 opacity-60'
                  } ${isHost ? 'hover:scale-[1.02] cursor-pointer' : 'cursor-default'}`}
                >
                  <span className="font-bold text-xs">{cat.nameAr}</span>
                  <span
                    className={`w-4 h-4 rounded-full flex items-center justify-center text-[10px] ${
                      isSelected ? 'bg-purple-500 text-white font-bold' : 'bg-slate-800 text-slate-400'
                    }`}
                  >
                    {isSelected ? '✓' : ''}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Host Start Button */}
        {isHost && (
          <div className="pt-2 border-t border-indigo-950 flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="text-xs text-slate-400">
              {!allReady && (
                <span className="text-amber-400">
                  * يلزم وجود لاعبين اثنين على الأقل وأن يكون الجميع في وضع "مستعد".
                </span>
              )}
            </div>

            <button
              onClick={onStartGame}
              disabled={!allReady}
              className="w-full sm:w-auto px-8 py-3 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-slate-950 font-black text-base shadow-lg shadow-emerald-600/30 transition flex items-center justify-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <Play className="w-5 h-5 fill-slate-950" />
              <span>بدء البطولة الرسمية!</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
