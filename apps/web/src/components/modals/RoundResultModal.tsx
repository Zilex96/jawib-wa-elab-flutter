import React from 'react';
import { RoundResultPayload } from '@jawib/shared';
import { Trophy, Skull, ArrowLeft, Award, LogOut, XCircle } from 'lucide-react';

interface RoundResultModalProps {
  roundResult: RoundResultPayload | null;
  isHost: boolean;
  onNextRound: () => void;
  myPlayerId?: string;
  isSinglePlayer?: boolean;
  onLeaveRoom?: () => void;
  onCancelMatch?: () => void;
}

export const RoundResultModal: React.FC<RoundResultModalProps> = ({
  roundResult,
  isHost,
  onNextRound,
  myPlayerId,
  isSinglePlayer,
  onLeaveRoom,
  onCancelMatch,
}) => {
  if (!roundResult) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-slate-900 border border-indigo-900/80 rounded-3xl max-w-lg w-full p-5 sm:p-6 shadow-2xl text-slate-100 flex flex-col space-y-3 sm:space-y-4 animate-in zoom-in-95 duration-200 max-h-[92vh] overflow-y-auto my-auto">
        {/* Header */}
        <div className="text-center pb-2 border-b border-indigo-950">
          <span className="text-xs font-bold text-amber-400 uppercase tracking-widest">
            نتيجة الجولة رقم {roundResult.roundNumber}
          </span>
          <h2 className="text-2xl font-black text-white mt-1 flex items-center justify-center gap-2">
            <Award className="w-6 h-6 text-amber-400" />
            <span>فاز بالجولة: {roundResult.winnerPlayerName}!</span>
          </h2>
        </div>

        {/* Scores Table */}
        <div className="space-y-2">
          <span className="text-xs text-slate-400">حساب نقاط البطاقات المتبقية لهذه الجولة:</span>
          <div className="rounded-2xl border border-slate-800 overflow-hidden bg-slate-950">
            {roundResult.scores.map((score) => (
              <div
                key={score.playerId}
                className={`flex items-center justify-between px-4 py-3 border-b border-slate-900 last:border-0 ${
                  score.isWinner
                    ? 'bg-emerald-950/30 text-emerald-300'
                    : score.isEliminated
                    ? 'bg-rose-950/40 text-rose-300'
                    : 'text-slate-200'
                }`}
              >
                <div className="flex items-center gap-2">
                  {score.isWinner && <Trophy className="w-4 h-4 text-emerald-400" />}
                  {score.isEliminated && <Skull className="w-4 h-4 text-rose-500" />}
                  <span className="font-bold text-sm">{score.playerName}</span>
                </div>

                <div className="flex items-center gap-3 text-xs">
                  <span className="text-slate-400">{score.remainingCards} أوراق</span>
                  <span
                    className={`font-mono font-bold px-2 py-0.5 rounded ${
                      score.isWinner
                        ? 'bg-emerald-500/20 text-emerald-400'
                        : score.isEliminated
                        ? 'bg-rose-500/20 text-rose-400'
                        : 'bg-slate-800 text-slate-300'
                    }`}
                  >
                    {score.points} نقطة
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Eliminated Player Banner */}
        <div className="p-3 bg-rose-950/40 border border-rose-800/40 rounded-2xl flex items-center gap-3 text-xs text-rose-200">
          <Skull className="w-5 h-5 text-rose-400 flex-shrink-0" />
          <div>
            تم إقصاء <strong>{roundResult.eliminatedPlayerName}</strong> لحصوله على أعلى مجموع نقاط!
            (ينتقل للمشاهدة).
          </div>
        </div>

        {/* Leave Match for Eliminated Player */}
        {myPlayerId && (roundResult.eliminatedPlayerId === myPlayerId || roundResult.scores.find(s => s.playerId === myPlayerId)?.isEliminated) && onLeaveRoom && (
          <div className="pt-2">
            <button
              onClick={onLeaveRoom}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-rose-600 to-red-600 hover:from-rose-500 hover:to-red-500 text-white font-black text-sm shadow-lg shadow-rose-950/50 transition flex items-center justify-center gap-2"
            >
              <LogOut className="w-4 h-4" />
              <span>مغادرة المباراة والعودة للردهة الرئيسية 🚪</span>
            </button>
          </div>
        )}

        {/* Next Round Button (Host only) */}
        {isHost && (
          <div className="pt-2">
            <button
              onClick={onNextRound}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-black text-sm shadow-lg shadow-amber-600/30 transition flex items-center justify-center gap-2"
            >
              <span>بدء الجولة التالية ({roundResult.remainingPlayerCount} لاعبين باقين)</span>
              <ArrowLeft className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Cancel Match against Computer */}
        {isSinglePlayer && onCancelMatch && (
          <div className="pt-1">
            <button
              onClick={onCancelMatch}
              className="w-full py-2.5 rounded-xl bg-slate-950 hover:bg-rose-950/50 text-slate-400 hover:text-rose-300 font-bold text-xs transition border border-slate-800 hover:border-rose-800/60 flex items-center justify-center gap-1.5"
            >
              <XCircle className="w-4 h-4 text-rose-400" />
              <span>إلغاء المباراة ضد الكمبيوتر والعودة للرئيسية ⏹️</span>
            </button>
          </div>
        )}

        {!isHost && !(myPlayerId && roundResult.eliminatedPlayerId === myPlayerId) && (
          <p className="text-center text-xs text-slate-500 pt-2">
            في انتظار قيام المضيف ببدء الجولة التالية...
          </p>
        )}
      </div>
    </div>
  );
};
