import React, { useState } from 'react';
import { Volume2, VolumeX, HelpCircle, Shield, Wifi, WifiOff, LogOut, XCircle } from 'lucide-react';
import { sounds } from '../../audio/SoundEffects.js';

interface HeaderProps {
  connected: boolean;
  onOpenRules: () => void;
  onOpenAdmin: () => void;
  isInGame?: boolean;
  isSinglePlayer?: boolean;
  isEliminated?: boolean;
  onLeaveRoom?: () => void;
  onCancelMatch?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  connected,
  onOpenRules,
  onOpenAdmin,
  isInGame = false,
  isSinglePlayer = false,
  isEliminated = false,
  onLeaveRoom,
  onCancelMatch,
}) => {
  const [muted, setMuted] = useState(() => sounds.muted);
  const [showConfirmModal, setShowConfirmModal] = useState<'leave' | 'cancel' | null>(null);

  const toggleAudio = () => {
    const isMuted = sounds.toggleMute();
    setMuted(isMuted);
  };

  return (
    <header className="w-full bg-slate-950/80 backdrop-blur-md border-b border-indigo-950/60 px-4 py-2.5 flex items-center justify-between z-30 select-none">
      {/* Brand & Slogan */}
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-amber-500 to-red-500 flex items-center justify-center font-bold text-xl shadow-md text-white">
          ؟
        </div>
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-lg font-black tracking-tight text-white flex items-center gap-1.5">
              <span>جاوب والعب</span>
            </h1>
            <span className="text-[11px] font-medium text-amber-400/90 bg-amber-950/40 border border-amber-800/40 px-2 py-0.5 rounded-full hidden sm:inline-block">
              «جاوب صح… العبها صح!»
            </span>
          </div>
          <p className="text-[10px] text-slate-400 tracking-wide hidden md:block">
            من تطوير <span className="text-slate-200 font-medium">محمد المغلق - MJA</span> • Published by <span className="text-indigo-300 font-medium">Grim Games</span>
          </p>
        </div>
      </div>

      {/* Actions */}
      <div className="flex items-center gap-2">
        {/* In-Game Leave / Cancel Button */}
        {isInGame && (
          <>
            {isSinglePlayer ? (
              <button
                onClick={() => setShowConfirmModal('cancel')}
                className="px-2.5 py-1.5 rounded-xl bg-rose-950/70 hover:bg-rose-900/90 border border-rose-700/60 text-rose-300 hover:text-white transition flex items-center gap-1.5 text-xs font-bold shadow-md shadow-rose-950/40"
                title="إلغاء المباراة الحالية ضد الكمبيوتر"
              >
                <XCircle className="w-4 h-4 text-rose-400" />
                <span className="hidden sm:inline">إلغاء المباراة</span>
              </button>
            ) : isEliminated ? (
              <button
                onClick={() => setShowConfirmModal('leave')}
                className="px-2.5 py-1.5 rounded-xl bg-rose-950/80 hover:bg-rose-900 border border-rose-600 text-rose-200 hover:text-white transition flex items-center gap-1.5 text-xs font-bold shadow-lg shadow-rose-950/50 animate-pulse"
                title="مغادرة المباراة بعد الإقصاء والعودة للرئيسية"
              >
                <LogOut className="w-4 h-4 text-rose-300" />
                <span>مغادرة المباراة 🚪</span>
              </button>
            ) : (
              <button
                onClick={() => setShowConfirmModal('leave')}
                className="p-2 rounded-xl bg-slate-900/90 hover:bg-rose-950/60 border border-slate-800 hover:border-rose-700/60 text-slate-400 hover:text-rose-300 transition flex items-center gap-1 text-xs"
                title="مغادرة المباراة"
              >
                <LogOut className="w-4 h-4" />
                <span className="hidden lg:inline text-[11px]">مغادرة</span>
              </button>
            )}
          </>
        )}

        {/* Connection status */}
        <div className="flex items-center gap-1 text-[11px] px-2 py-1 rounded-lg bg-slate-900 border border-slate-800">
          {connected ? (
            <>
              <Wifi className="w-3.5 h-3.5 text-emerald-400 animate-pulse" />
              <span className="text-emerald-400 font-medium hidden sm:inline">متصل</span>
            </>
          ) : (
            <>
              <WifiOff className="w-3.5 h-3.5 text-rose-500" />
              <span className="text-rose-400 font-medium hidden sm:inline">غير متصل</span>
            </>
          )}
        </div>

        {/* Audio Toggle */}
        <button
          onClick={toggleAudio}
          className="p-2 rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-slate-800 text-slate-300 hover:text-white transition"
          title={muted ? 'تشغيل الصوت' : 'كتم الصوت'}
        >
          {muted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4 text-amber-400" />}
        </button>

        {/* Rules button */}
        <button
          onClick={onOpenRules}
          className="p-2 rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-slate-800 text-slate-300 hover:text-white transition flex items-center gap-1 text-xs"
          title="طريقة اللعب"
        >
          <HelpCircle className="w-4 h-4 text-sky-400" />
          <span className="hidden md:inline">طريقة اللعب</span>
        </button>

        {/* Admin button */}
        <button
          onClick={onOpenAdmin}
          className="p-2 rounded-xl bg-indigo-950/60 hover:bg-indigo-900/80 border border-indigo-800/60 text-indigo-300 hover:text-white transition flex items-center gap-1 text-xs"
          title="لوحة إدارة المحتوى"
        >
          <Shield className="w-4 h-4 text-indigo-400" />
          <span className="hidden md:inline">لوحة الإدارة</span>
        </button>
      </div>

      {/* Confirmation Modal */}
      {showConfirmModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-rose-900/80 rounded-3xl max-w-sm w-full p-6 text-center shadow-2xl space-y-4 animate-in fade-in zoom-in-95 duration-200">
            <div className="w-12 h-12 rounded-2xl bg-rose-950/80 border border-rose-700/60 text-rose-400 flex items-center justify-center mx-auto text-2xl">
              {showConfirmModal === 'cancel' ? '⏹️' : '🚪'}
            </div>
            <div>
              <h3 className="text-lg font-black text-white">
                {showConfirmModal === 'cancel' ? 'إلغاء المباراة الحالية؟' : 'مغادرة المباراة؟'}
              </h3>
              <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
                {showConfirmModal === 'cancel'
                  ? 'سيتم إنهاء الجولة ضد الكمبيوتر فوراً والعودة إلى الشاشة الرئيسية.'
                  : isEliminated
                  ? 'لقد تم إقصاؤك من الجولات، يمكنك المغادرة والعودة للردهة لبدء مباراة جديدة.'
                  : 'هل أنت متأكد من رغبتك في الانسحاب والعودة للردهة الرئيسية؟'}
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2 pt-2">
              <button
                onClick={() => setShowConfirmModal(null)}
                className="py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs transition"
              >
                البقاء في اللعبة
              </button>
              <button
                onClick={() => {
                  if (showConfirmModal === 'cancel') {
                    onCancelMatch?.();
                  } else {
                    onLeaveRoom?.();
                  }
                  setShowConfirmModal(null);
                }}
                className="py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-black text-xs transition shadow-lg shadow-rose-900/40"
              >
                {showConfirmModal === 'cancel' ? 'نعم، إلغاء المباراة' : 'نعم، مغادرة'}
              </button>
            </div>
          </div>
        </div>
      )}
    </header>
  );
};
