import React, { useEffect, useState } from 'react';
import { ShieldAlert, AlertTriangle, CheckCircle } from 'lucide-react';
import { ChallengeState } from '@jawib/shared';

interface ChallengeModalProps {
  challengeState: ChallengeState | null;
  myPlayerId: string;
  onRespond: (challenge: boolean) => void;
}

export const ChallengeModal: React.FC<ChallengeModalProps> = ({
  challengeState,
  myPlayerId,
  onRespond,
}) => {
  if (!challengeState || challengeState.targetPlayerId !== myPlayerId) {
    return null;
  }

  const [secondsLeft, setSecondsLeft] = useState(5);

  useEffect(() => {
    const interval = setInterval(() => {
      const remainingMs = Math.max(0, challengeState.expiresAt - Date.now());
      setSecondsLeft(Math.ceil(remainingMs / 1000));
    }, 100);

    return () => clearInterval(interval);
  }, [challengeState.expiresAt]);

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-slate-900 border-2 border-rose-500 rounded-3xl max-w-md w-full p-5 sm:p-6 text-center shadow-2xl space-y-3 sm:space-y-4 animate-in zoom-in-95 duration-200 max-h-[92vh] overflow-y-auto my-auto">
        <ShieldAlert className="w-14 h-14 text-rose-500 mx-auto animate-bounce" />

        <h3 className="text-xl font-black text-white">تحدي بطاقة اسحب 4 (+4)!</h3>

        <p className="text-xs text-slate-300 leading-relaxed bg-slate-950/80 p-3 rounded-xl border border-slate-800">
          القانون: لا يحق للخصم لعب (+4) إذا كان يمتلك بطاقة من نفس اللون السابق في يده!
          <br />
          • <strong className="text-emerald-400">إذا اعترضت وكان خصمك مخادعاً:</strong> يسحب هو 4 بطاقات عقوبة!
          <br />
          • <strong className="text-rose-400">إذا اعترضت وكان استخدامه قانونياً:</strong> تسحب أنت 6 بطاقات!
        </p>

        <div className="font-mono text-sm font-bold text-amber-400">
          الوقت المتبقي للقرار: {secondsLeft} ثوانٍ
        </div>

        <div className="grid grid-cols-2 gap-3 pt-2">
          <button
            onClick={() => onRespond(true)}
            className="py-3 px-4 rounded-xl bg-gradient-to-r from-rose-600 to-red-600 hover:from-rose-500 hover:to-red-500 text-white font-bold text-sm shadow-lg shadow-rose-600/30 transition hover:scale-105"
          >
            اعتراض (تحدي الخصم)!
          </button>

          <button
            onClick={() => onRespond(false)}
            className="py-3 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-sm transition border border-slate-700"
          >
            قبول سحب 4 بطاقات
          </button>
        </div>
      </div>
    </div>
  );
};
