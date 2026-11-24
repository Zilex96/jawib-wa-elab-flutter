import React, { useEffect } from 'react';
import confetti from 'canvas-confetti';
import { Trophy, Crown, RotateCcw, Medal, LogOut } from 'lucide-react';
import { TournamentResultPayload } from '@jawib/shared';

interface TournamentVictoryModalProps {
  result: TournamentResultPayload | null;
  isHost: boolean;
  onRestartTournament: () => void;
  onLeaveRoom?: () => void;
}

export const TournamentVictoryModal: React.FC<TournamentVictoryModalProps> = ({
  result,
  isHost,
  onRestartTournament,
  onLeaveRoom,
}) => {
  useEffect(() => {
    if (result) {
      confetti({
        particleCount: 120,
        spread: 80,
        origin: { y: 0.6 },
      });
    }
  }, [result]);

  if (!result) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-slate-900 border-2 border-amber-500 rounded-3xl max-w-md w-full p-5 sm:p-6 text-center shadow-2xl space-y-3 sm:space-y-4 animate-in zoom-in-95 duration-300 max-h-[92vh] overflow-y-auto my-auto">
        {/* Crown Icon */}
        <div className="relative inline-block">
          <Crown className="w-16 h-16 text-amber-400 mx-auto animate-bounce" />
          <div className="absolute -top-1 -right-1 text-2xl">✨</div>
        </div>

        <div>
          <span className="text-xs font-bold text-amber-400 tracking-widest uppercase">
            بطل بطولة «جاوب والعب»
          </span>
          <h2 className="text-3xl font-black text-white mt-1">
            {result.championName}
          </h2>
          <p className="text-slate-400 text-xs mt-1">
            أنهى جميع أوراقه وتغلب على كافة منافسيه بجدارة!
          </p>
        </div>

        {/* Final Standings */}
        <div className="bg-slate-950 rounded-2xl p-3 border border-slate-800 text-right space-y-2 max-h-48 overflow-y-auto">
          <span className="text-[11px] font-bold text-slate-400 block mb-1">الترتيب النهائي للبطولة:</span>
          {result.standings.map((st) => (
            <div
              key={st.playerId}
              className={`flex items-center justify-between p-2 rounded-xl text-xs ${
                st.rank === 1
                  ? 'bg-amber-500/10 text-amber-300 border border-amber-500/30'
                  : 'bg-slate-900/60 text-slate-300'
              }`}
            >
              <div className="flex items-center gap-2">
                <Medal
                  className={`w-4 h-4 ${
                    st.rank === 1
                      ? 'text-amber-400'
                      : st.rank === 2
                      ? 'text-slate-300'
                      : 'text-amber-700'
                  }`}
                />
                <span className="font-bold">{st.playerName}</span>
              </div>
              <span className="text-slate-400">
                {st.rank === 1 ? 'البطل 🏆' : `المركز ${st.rank}`}
              </span>
            </div>
          ))}
        </div>

        {/* Actions */}
        <div className="pt-2 space-y-2">
          {isHost && (
            <button
              onClick={onRestartTournament}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-slate-950 font-black text-sm shadow-lg shadow-emerald-600/30 transition flex items-center justify-center gap-2"
            >
              <RotateCcw className="w-4 h-4" />
              <span>بدء بطولة جديدة (إعادة جميع اللاعبين)</span>
            </button>
          )}

          {onLeaveRoom && (
            <button
              onClick={onLeaveRoom}
              className="w-full py-2.5 rounded-xl bg-slate-950 hover:bg-slate-800 text-slate-300 hover:text-white font-bold text-xs transition border border-slate-800 flex items-center justify-center gap-2"
            >
              <LogOut className="w-4 h-4" />
              <span>العودة للردهة الرئيسية 🚪</span>
            </button>
          )}

          {!isHost && !onLeaveRoom && (
            <p className="text-xs text-slate-500">في انتظار قيام المضيف ببدء بطولة جديدة...</p>
          )}
        </div>
      </div>
    </div>
  );
};
