import React, { useEffect, useState } from 'react';
import { PublicGameState } from '@jawib/shared';
import { getNextPlayerIndex } from '@jawib/game-engine';
import { Clock, Flame, RotateCw, RotateCcw, Sparkles, ChevronLeft, Bot, User, Hourglass } from 'lucide-react';

interface TurnBannerProps {
  gameState: PublicGameState | null;
  myPlayerId: string;
  onCatchLastCard: (targetPlayerId: string) => void;
}

export const TurnBanner: React.FC<TurnBannerProps> = ({
  gameState,
  myPlayerId,
  onCatchLastCard,
}) => {
  const [secondsRemaining, setSecondsRemaining] = useState<number | null>(null);

  useEffect(() => {
    if (!gameState?.turnDeadline) {
      setSecondsRemaining(null);
      return;
    }

    const updateTimer = () => {
      const remaining = Math.max(0, Math.ceil((gameState.turnDeadline! - Date.now()) / 1000));
      setSecondsRemaining(remaining);
    };

    updateTimer();
    const interval = setInterval(updateTimer, 200);
    return () => clearInterval(interval);
  }, [gameState?.turnDeadline]);

  if (!gameState || gameState.phase === 'LOBBY') return null;

  const activePlayers = gameState.players.filter((p) => p.status === 'active');
  const currentIndex = activePlayers.findIndex((p) => p.id === gameState.currentTurnPlayerId);
  const currentTurnPlayer = currentIndex !== -1 ? activePlayers[currentIndex] : null;
  const isMyTurn = currentTurnPlayer?.id === myPlayerId;

  // Build a sequence showing [Current] -> [Next] -> [After Next]
  const turnSequence: Array<{ player: typeof activePlayers[0]; isCurrent: boolean; isNext: boolean }> = [];
  if (activePlayers.length > 0 && currentIndex !== -1) {
    const maxSteps = Math.min(activePlayers.length, 4);
    for (let step = 0; step < maxSteps; step++) {
      const idx = getNextPlayerIndex(currentIndex, activePlayers.length, gameState.playDirection, step);
      turnSequence.push({
        player: activePlayers[idx],
        isCurrent: step === 0,
        isNext: step === 1,
      });
    }
  }

  const isClockwise = gameState.playDirection === 1;
  const catchWindow = gameState.lastCardCatchWindow;

  // Description text based on turn phase
  let phaseDescription = gameState.statusMessageAr;
  if (gameState.turnPhase === 'QUESTION_ACTIVE') {
    phaseDescription = isMyTurn ? 'أجب عن السؤال الثقافي الآن!' : `يجيب عن السؤال الثقافي...`;
  } else if (gameState.turnPhase === 'CARD_ACTION') {
    phaseDescription = isMyTurn ? 'اختر بطاقة مطابقة أو اسحب من الرزمة' : `يختار بطاقة للعب أو يسحب...`;
  }

  return (
    <div className="w-full px-3 py-1.5 flex flex-col gap-1.5 z-20 pointer-events-none select-none">
      {/* Top Main Row: Active Turn Banner + Direction + Catch Button */}
      <div className="flex flex-wrap items-center justify-between gap-1.5 sm:gap-2 w-full max-w-5xl mx-auto pointer-events-auto">
        {/* 1. Main Active Player Card */}
        <div
          className={`flex items-center gap-2.5 sm:gap-3 px-3 py-1.5 sm:px-4 sm:py-2 rounded-xl sm:rounded-2xl shadow-lg border backdrop-blur-md transition-all duration-300 flex-1 min-w-[200px] sm:flex-initial ${
            isMyTurn
              ? 'bg-gradient-to-r from-emerald-950/90 via-teal-950/85 to-slate-950/90 border-emerald-400/50 ring-1 ring-emerald-400/30 shadow-[0_4px_20px_rgba(16,185,129,0.15)]'
              : 'bg-slate-950/85 border-indigo-900/50 shadow-indigo-950/20'
          }`}
        >
          {/* Avatar / Icon */}
          <div
            className={`relative flex items-center justify-center w-8 h-8 sm:w-10 sm:h-10 rounded-full border-2 font-black text-xs sm:text-sm shadow-md flex-shrink-0 ${
              isMyTurn
                ? 'bg-gradient-to-tr from-emerald-600 to-amber-500 border-amber-300 text-white animate-pulse'
                : currentTurnPlayer?.isBot
                ? 'bg-indigo-700 border-indigo-400 text-indigo-100'
                : 'bg-violet-700 border-violet-400 text-white'
            }`}
          >
            {isMyTurn ? (
              <Sparkles className="w-4 h-4 sm:w-5 sm:h-5 text-amber-300" />
            ) : currentTurnPlayer?.isBot ? (
              <Bot className="w-4 h-4 sm:w-5 sm:h-5 text-cyan-300" />
            ) : (
              currentTurnPlayer?.name.charAt(0) || <User className="w-4 h-4 sm:w-5 sm:h-5" />
            )}

            {/* Pulsing online status dot */}
            <span
              className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 sm:w-3.5 sm:h-3.5 rounded-full border-2 border-slate-950 ${
                isMyTurn ? 'bg-emerald-400 animate-ping' : 'bg-amber-400'
              }`}
            />
          </div>

          {/* Player Info & Phase Text */}
          <div className="flex flex-col min-w-0">
            <div className="flex items-center gap-1.5 sm:gap-2">
              <span className="text-[11px] sm:text-xs text-slate-400 font-semibold flex-shrink-0">الدور الحالي:</span>
              <span
                className={`text-xs sm:text-base font-black truncate ${
                  isMyTurn ? 'text-amber-300 tracking-wide' : 'text-slate-100'
                }`}
              >
                {isMyTurn ? '✨ دورك أنت الآن!' : currentTurnPlayer?.name}
              </span>
              {currentTurnPlayer?.isBot && !isMyTurn && (
                <span className="text-[9px] sm:text-[10px] px-1 py-0.5 rounded bg-indigo-900/80 text-cyan-300 font-bold border border-indigo-700/60 flex-shrink-0">
                  روبوت
                </span>
              )}
            </div>
            <span className="text-[11px] sm:text-xs text-slate-300 font-medium line-clamp-1">{phaseDescription}</span>
          </div>

          {/* Countdown Timer */}
          {secondsRemaining !== null && (
            <div
              className={`mr-auto px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-xl flex items-center gap-1 sm:gap-1.5 border font-mono font-bold text-[11px] sm:text-xs flex-shrink-0 ${
                secondsRemaining <= 3
                  ? 'bg-red-950/80 border-red-500 text-red-300 animate-bounce'
                  : secondsRemaining <= 5
                  ? 'bg-amber-950/80 border-amber-500 text-amber-300'
                  : 'bg-slate-900/80 border-indigo-700/60 text-slate-300'
              }`}
            >
              <Clock className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
              <span>{secondsRemaining} ث</span>
            </div>
          )}
        </div>

        {/* 2. Active Color Badge */}
        {gameState.activeColor && (
          <div
            className={`flex items-center gap-2 px-3 py-1.5 rounded-2xl bg-slate-950/85 border text-xs font-bold shadow-sm transition-all duration-300 ${
              gameState.activeColor === 'red'
                ? 'border-red-500/40 shadow-[0_2px_12px_rgba(239,68,68,0.15)]'
                : gameState.activeColor === 'blue'
                ? 'border-blue-500/40 shadow-[0_2px_12px_rgba(59,130,246,0.15)]'
                : gameState.activeColor === 'green'
                ? 'border-emerald-500/40 shadow-[0_2px_12px_rgba(16,185,129,0.15)]'
                : 'border-amber-400/40 shadow-[0_2px_12px_rgba(245,158,11,0.15)]'
            }`}
          >
            <span
              className={`w-3 h-3 rounded-full border-2 border-white shadow animate-pulse ${
                gameState.activeColor === 'red'
                  ? 'bg-red-500 shadow-red-500'
                  : gameState.activeColor === 'blue'
                  ? 'bg-blue-500 shadow-blue-500'
                  : gameState.activeColor === 'green'
                  ? 'bg-emerald-500 shadow-emerald-500'
                  : 'bg-amber-400 shadow-amber-400'
              }`}
            />
            <span className="text-[11px] text-slate-400">اللون الساري:</span>
            <span
              className={`font-black ${
                gameState.activeColor === 'red'
                  ? 'text-red-400'
                  : gameState.activeColor === 'blue'
                  ? 'text-blue-400'
                  : gameState.activeColor === 'green'
                  ? 'text-emerald-400'
                  : 'text-amber-400'
              }`}
            >
              {gameState.activeColor === 'red'
                ? 'أحمر'
                : gameState.activeColor === 'blue'
                ? 'أزرق'
                : gameState.activeColor === 'green'
                ? 'أخضر'
                : 'أصفر'}
            </span>
          </div>
        )}

        {/* 3. Play Direction Badge */}
        <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-2xl bg-slate-950/85 border border-indigo-950 text-xs font-bold text-slate-300 shadow-md">
          {isClockwise ? (
            <RotateCw className="w-4 h-4 text-emerald-400 animate-spin" style={{ animationDuration: '6s' }} />
          ) : (
            <RotateCcw className="w-4 h-4 text-amber-400 animate-spin" style={{ animationDuration: '6s' }} />
          )}
          <span className="text-[11px] text-slate-400">الاتجاه:</span>
          <span className={isClockwise ? 'text-emerald-400' : 'text-amber-400'}>
            {isClockwise ? 'مع عقارب الساعة ↻' : 'عكس عقارب الساعة ↺'}
          </span>
        </div>

        {/* 3. "مسكتك!" Catch Window Button */}
        {catchWindow && catchWindow.suspectPlayerId !== myPlayerId && (
          <button
            onClick={() => onCatchLastCard(catchWindow.suspectPlayerId)}
            className="pointer-events-auto px-3.5 py-1.5 sm:px-5 sm:py-2 rounded-xl sm:rounded-2xl bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 text-white font-black text-xs sm:text-sm shadow-xl shadow-red-600/40 animate-bounce flex items-center gap-1.5 sm:gap-2"
          >
            <Flame className="w-4 h-4 sm:w-5 sm:h-5 text-yellow-300" />
            <span>اضغط بسرعة: «مسكتك!»</span>
          </button>
        )}
      </div>

      {/* Bottom Track: Turn Progression Queue (قطار مسار الأدوار) */}
      {turnSequence.length > 1 && (
        <div className="w-full max-w-5xl mx-auto flex items-center justify-start sm:justify-center gap-1 sm:gap-1.5 overflow-x-auto px-2 py-1 pointer-events-auto scrollbar-thin scroll-smooth">
          <span className="text-[11px] font-bold text-slate-400 ml-1 flex-shrink-0 flex items-center gap-1">
            <Hourglass className="w-3 h-3 text-indigo-400" />
            مسار الدور:
          </span>

          {turnSequence.map((item, idx) => {
            const isMe = item.player.id === myPlayerId;
            return (
              <React.Fragment key={item.player.id}>
                <div
                  className={`flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-xs font-bold transition-all flex-shrink-0 ${
                    item.isCurrent
                      ? 'bg-amber-500/15 border border-amber-400/60 text-amber-200 ring-1 ring-amber-400/25 shadow-[0_2px_12px_rgba(245,158,11,0.15)] scale-[1.02]'
                      : item.isNext
                      ? 'bg-sky-950/50 border border-sky-400/35 text-sky-200'
                      : 'bg-slate-900/50 border border-slate-800/60 text-slate-400'
                  }`}
                >
                  <span className="text-[10px]">
                    {item.player.isBot ? '🤖' : isMe ? '⭐' : '👤'}
                  </span>
                  <span>{isMe ? 'أنت' : item.player.name}</span>

                  <span className="text-[9px] px-1 py-0.5 rounded bg-indigo-900/60 text-sky-200 font-bold border border-indigo-700/50">
                    {item.player.cardCount} 🎴
                  </span>

                  {item.player.cardCount === 1 && (
                    <span className="text-[9px] px-1 py-0.5 rounded bg-red-600 text-white font-black animate-bounce">
                      باقي وحدة!
                    </span>
                  )}

                  {item.isCurrent && (
                    <span className="text-[9px] px-1 py-0.5 rounded bg-amber-400 text-slate-950 font-black">
                      الآن
                    </span>
                  )}
                  {item.isNext && (
                    <span className="text-[9px] px-1 py-0.5 rounded bg-sky-500/30 text-sky-300 font-bold">
                      التالي
                    </span>
                  )}
                </div>

                {idx < turnSequence.length - 1 && (
                  <ChevronLeft className="w-3.5 h-3.5 text-slate-600 flex-shrink-0" />
                )}
              </React.Fragment>
            );
          })}
        </div>
      )}
    </div>
  );
};
