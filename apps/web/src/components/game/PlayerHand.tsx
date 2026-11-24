import React, { useState } from 'react';
import { Card, ChosenColor, PublicGameState, PlayerPrivateState } from '@jawib/shared';
import { canPlayCard } from '@jawib/game-engine';
import { Sparkles, ArrowDownCircle, AlertCircle, LogOut } from 'lucide-react';

interface PlayerHandProps {
  gameState: PublicGameState | null;
  privateState: PlayerPrivateState | null;
  isMyTurn: boolean;
  onPlayCard: (cardId: string, chosenColor?: ChosenColor, declareLastCard?: boolean) => void;
  onDrawCard: () => void;
  onPassTurn: () => void;
  onCallLastCard: () => void;
  onLeaveRoom?: () => void;
}

export const PlayerHand: React.FC<PlayerHandProps> = ({
  gameState,
  privateState,
  isMyTurn,
  onPlayCard,
  onDrawCard,
  onPassTurn,
  onCallLastCard,
  onLeaveRoom,
}) => {
  const [selectedWildCard, setSelectedWildCard] = useState<Card | null>(null);

  const hand = privateState?.hand || [];
  const topCard = gameState?.topCard;
  const activeColor = gameState?.activeColor;
  const isCardPhase = isMyTurn && gameState?.turnPhase === 'CARD_ACTION';
  const currentTurnPlayer = gameState?.players.find((p) => p.id === gameState.currentTurnPlayerId);
  const myPlayer = gameState?.players.find((p) => p.id === privateState?.playerId);
  const isEliminated = myPlayer?.status === 'eliminated';

  const hasAnyPlayable = hand.some((card) =>
    topCard && activeColor ? canPlayCard(card, topCard, activeColor) : false
  );

  const handleCardClick = (card: Card) => {
    if (!isCardPhase || !topCard || !activeColor) return;

    const playable = canPlayCard(card, topCard, activeColor);
    if (!playable) return;

    if (card.color === 'wild' || card.type === 'wild' || card.type === 'wild4') {
      setSelectedWildCard(card);
    } else {
      const willHaveOneLeft = hand.length === 2;
      onPlayCard(card.id, undefined, willHaveOneLeft);
    }
  };

  const handleColorSelect = (color: ChosenColor) => {
    if (!selectedWildCard) return;
    const willHaveOneLeft = hand.length === 2;
    onPlayCard(selectedWildCard.id, color, willHaveOneLeft);
    setSelectedWildCard(null);
  };

  return (
    <div className={`w-full backdrop-blur-xl border-t px-3 py-2 flex flex-col items-center justify-center z-20 select-none shadow-2xl transition-colors duration-300 ${
      isMyTurn
        ? 'bg-slate-950/90 border-emerald-500/40'
        : 'bg-slate-950/85 border-indigo-900/40'
    }`}>
      {/* Hand Action Bar */}
      <div className="flex flex-wrap items-center justify-between w-full max-w-4xl px-2 mb-1.5 gap-2">
        {/* Left: Card count and Last card call */}
        <div className="flex items-center gap-3">
          <span className="text-xs font-bold text-slate-300">
            أوراقك: <strong className="text-amber-400 text-sm font-extrabold">{hand.length}</strong>
          </span>

          {hand.length === 1 && (
            <button
              onClick={onCallLastCard}
              className="px-3 py-1 rounded-xl bg-gradient-to-r from-red-600 to-amber-600 text-white font-black text-xs animate-bounce shadow-lg shadow-red-600/30"
            >
              «باقي وحدة!»
            </button>
          )}

          {!isMyTurn && currentTurnPlayer && (
            <span className="text-[11px] text-slate-400 hidden sm:inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-slate-600" />
              <span>انتظر دورك (يلعب الآن: <strong className="text-slate-200">{currentTurnPlayer.name}</strong>)</span>
            </span>
          )}
        </div>

        {/* Center: Smart Guidance when player turn */}
        {isCardPhase && (
          <div className="flex items-center gap-2 animate-in fade-in duration-150">
            {!privateState?.hasDrawnThisTurn ? (
              !hasAnyPlayable ? (
                <div className="flex items-center gap-1.5 px-3 py-1 rounded-xl bg-amber-500/20 border border-amber-400/60 text-amber-300 text-xs font-bold animate-pulse">
                  <AlertCircle className="w-4 h-4 text-amber-400 flex-shrink-0" />
                  <span>لا تملك ورقة مطابقة! اضغط على «اسحب ورقة»</span>
                </div>
              ) : (
                <span className="text-xs text-emerald-400 font-bold hidden md:inline-flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5" />
                  اختر بطاقة مطابقة أو اسحب ورقة إضافية
                </span>
              )
            ) : (
              <span className="text-xs text-sky-300 font-medium hidden sm:inline-block">
                تم السحب! يمكنك لعب الورقة إن طابقت أو تمرير الدور:
              </span>
            )}

            {/* Draw / Pass Button */}
            {!privateState?.hasDrawnThisTurn ? (
              <button
                onClick={onDrawCard}
                className={`px-4 py-1.5 rounded-xl font-black text-xs transition shadow-lg flex items-center gap-1.5 ${
                  !hasAnyPlayable
                    ? 'bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 animate-bounce ring-2 ring-amber-300 shadow-amber-500/40'
                    : 'bg-sky-600 hover:bg-sky-500 text-white shadow-sky-600/30'
                }`}
              >
                <ArrowDownCircle className="w-4 h-4" />
                <span>اسحب ورقة</span>
              </button>
            ) : (
              <button
                onClick={onPassTurn}
                className="px-4 py-1.5 rounded-xl bg-gradient-to-r from-slate-800 to-slate-700 hover:from-slate-700 hover:to-slate-600 text-amber-300 font-bold text-xs transition border border-amber-400/40 shadow-md"
              >
                تمرير الدور ⏭️
              </button>
            )}
          </div>
        )}
      </div>

      {/* Cards Scrollable Row or Empty State */}
      {hand.length === 0 ? (
        <div className="py-3 text-xs font-medium text-slate-400 flex items-center justify-center gap-2 min-h-[90px] w-full">
          {isEliminated ? (
            <div className="flex flex-col sm:flex-row items-center justify-between w-full max-w-xl px-4 py-3 bg-rose-950/50 border border-rose-800/70 rounded-2xl gap-3 text-center sm:text-right animate-in fade-in shadow-xl">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-rose-900/50 border border-rose-600/70 flex items-center justify-center text-xl flex-shrink-0">
                  💀
                </div>
                <div>
                  <div className="font-black text-sm text-rose-200">تم إقصاؤك من الجولات المتبقية (وضع المشاهدة)</div>
                  <div className="text-[11px] text-slate-400">يمكنك البقاء لمشاهدة مجريات اللعب، أو المغادرة لبدء جولة جديدة.</div>
                </div>
              </div>
              {onLeaveRoom && (
                <button
                  onClick={onLeaveRoom}
                  className="px-4 py-2 rounded-xl bg-gradient-to-r from-rose-600 to-red-600 hover:from-rose-500 hover:to-red-500 text-white font-black text-xs shadow-lg shadow-rose-950/60 flex items-center gap-1.5 transition flex-shrink-0"
                >
                  <LogOut className="w-4 h-4" />
                  <span>مغادرة المباراة 🚪</span>
                </button>
              )}
            </div>
          ) : gameState?.phase === 'DEALING' ? (
            <span className="animate-pulse text-amber-400 font-bold flex items-center gap-2">
              <Sparkles className="w-4 h-4 animate-spin text-amber-400" />
              جاري توزيع البطاقات...
            </span>
          ) : (
            <span className="text-slate-400">لا توجد بطاقات في يدك حالياً</span>
          )}
        </div>
      ) : (
        <div className="flex items-center justify-start sm:justify-center gap-1.5 sm:gap-2 overflow-x-auto max-w-full px-2 py-1.5 scrollbar-thin scroll-smooth">
          {hand.map((card) => {
            const playable = isCardPhase && topCard && activeColor ? canPlayCard(card, topCard, activeColor) : false;

            return (
              <div
                key={card.id}
                onClick={() => handleCardClick(card)}
                className={`w-[66px] h-[98px] sm:w-[82px] sm:h-[120px] relative cursor-pointer transition-all duration-200 transform rounded-xl select-none flex-shrink-0 ${
                  playable
                    ? '-translate-y-2 hover:-translate-y-3 ring-2 ring-amber-400/85 shadow-[0_6px_20px_rgba(245,158,11,0.28)] scale-[1.03]'
                    : 'hover:-translate-y-1 opacity-75 hover:opacity-100'
                }`}
              >
                <CardSvg card={card} />
              </div>
            );
          })}
        </div>
      )}

      {/* Wild Color Picker Modal */}
      {selectedWildCard && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200 overflow-y-auto">
          <div className="bg-slate-900 border border-amber-500/50 rounded-3xl p-5 sm:p-6 max-w-sm w-full text-center shadow-2xl my-auto">
            <h3 className="text-base sm:text-lg font-bold text-white mb-1.5 sm:mb-2">اختر اللون التالي:</h3>
            <p className="text-xs text-slate-400 mb-3 sm:mb-4">حدد اللون الذي يجب على اللاعبين مطابقته</p>

            <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
              <button
                onClick={() => handleColorSelect('red')}
                className="py-3 sm:py-4 rounded-xl sm:rounded-2xl bg-red-600 hover:bg-red-500 text-white font-black text-sm sm:text-base shadow-lg shadow-red-600/30 transition hover:scale-105 active:scale-95"
              >
                أحمر
              </button>
              <button
                onClick={() => handleColorSelect('blue')}
                className="py-3 sm:py-4 rounded-xl sm:rounded-2xl bg-blue-600 hover:bg-blue-500 text-white font-black text-sm sm:text-base shadow-lg shadow-blue-600/30 transition hover:scale-105 active:scale-95"
              >
                أزرق
              </button>
              <button
                onClick={() => handleColorSelect('green')}
                className="py-3 sm:py-4 rounded-xl sm:rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-sm sm:text-base shadow-lg shadow-emerald-600/30 transition hover:scale-105 active:scale-95"
              >
                أخضر
              </button>
              <button
                onClick={() => handleColorSelect('yellow')}
                className="py-3 sm:py-4 rounded-xl sm:rounded-2xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-sm sm:text-base shadow-lg shadow-amber-500/30 transition hover:scale-105 active:scale-95"
              >
                أصفر
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// SVG Card component for crisp web rendering in player hand
const CardSvg: React.FC<{ card: Card }> = ({ card }) => {
  const colorMap: Record<string, { bg: string; border: string }> = {
    red: { bg: '#dc2626', border: 'rgba(254, 202, 202, 0.4)' },
    blue: { bg: '#2563eb', border: 'rgba(191, 219, 254, 0.4)' },
    green: { bg: '#16a34a', border: 'rgba(187, 247, 208, 0.4)' },
    yellow: { bg: '#d97706', border: 'rgba(254, 240, 138, 0.45)' },
    wild: { bg: '#18181b', border: 'rgba(212, 212, 216, 0.3)' },
  };

  const isWild = card.color === 'wild' || card.type === 'wild' || card.type === 'wild4';
  const c = colorMap[card.color] || colorMap.wild;

  let symbol = String(card.value ?? '');
  if (card.type === 'skip') symbol = '⊘';
  if (card.type === 'reverse') symbol = '⇄';
  if (card.type === 'draw2') symbol = '+2';
  if (card.type === 'wild') symbol = '★';
  if (card.type === 'wild4') symbol = '+4';

  return (
    <svg viewBox="0 0 100 145" className="w-full h-full rounded-xl shadow-md drop-shadow-sm">
      {/* Background card frame */}
      <rect width="100" height="145" rx="10" fill={isWild ? '#18181b' : c.bg} stroke={c.border} strokeWidth="1.5" />

      {/* Center Ellipse / Oval */}
      {isWild ? (
        <g transform="rotate(-20 50 72.5)">
          <clipPath id={`clip-${card.id}`}>
            <ellipse cx="50" cy="72.5" rx="34" ry="50" />
          </clipPath>
          <g clipPath={`url(#clip-${card.id})`}>
            <rect x="16" y="22" width="34" height="50" fill="#dc2626" />
            <rect x="50" y="22" width="34" height="50" fill="#2563eb" />
            <rect x="16" y="72" width="34" height="50" fill="#16a34a" />
            <rect x="50" y="72" width="34" height="50" fill="#f59e0b" />
            <circle cx="50" cy="72.5" r="22" fill="#090d16" stroke="#ffffff" strokeWidth="1.5" />
          </g>
          <ellipse cx="50" cy="72.5" rx="34" ry="50" fill="none" stroke="#ffffff" strokeWidth="1.5" />
        </g>
      ) : (
        <ellipse cx="50" cy="72.5" rx="34" ry="50" fill="#ffffff" transform="rotate(-20 50 72.5)" />
      )}

      {/* Main Center Symbol */}
      <text
        x="50"
        y="78"
        fill={isWild ? '#ffffff' : c.bg}
        fontSize={card.type === 'draw2' || card.type === 'wild4' ? '30' : '36'}
        fontWeight="900"
        textAnchor="middle"
        dominantBaseline="middle"
        fontFamily="system-ui, -apple-system, sans-serif"
      >
        {symbol}
      </text>

      {/* Top Left Corner Symbol */}
      <text
        x="8"
        y="18"
        fill="#ffffff"
        fontSize="14"
        fontWeight="800"
        textAnchor="start"
        dominantBaseline="middle"
        fontFamily="system-ui, -apple-system, sans-serif"
      >
        {symbol}
      </text>

      {/* Bottom Right Corner Symbol */}
      <text
        x="92"
        y="130"
        fill="#ffffff"
        fontSize="14"
        fontWeight="800"
        textAnchor="end"
        dominantBaseline="middle"
        fontFamily="system-ui, -apple-system, sans-serif"
      >
        {symbol}
      </text>
    </svg>
  );
};
