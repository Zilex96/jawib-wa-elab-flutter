import React, { useState, useEffect, useRef } from 'react';
import { Clock, HelpCircle, Film, Image as ImageIcon, Youtube, AlertCircle } from 'lucide-react';
import { ActiveQuestionPayload } from '@jawib/shared';
import { sounds } from '../../audio/SoundEffects.js';

interface QuestionModalProps {
  question: ActiveQuestionPayload | null;
  turnPhase: string;
  turnDeadline: number | null;
  onSubmitAnswer: (questionId: string, optionId: string) => void;
}

export const QuestionModal: React.FC<QuestionModalProps> = ({
  question,
  turnPhase,
  turnDeadline,
  onSubmitAnswer,
}) => {
  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null);
  const [secondsRemaining, setSecondsRemaining] = useState(10);
  const [progressPercent, setProgressPercent] = useState(100);
  const lastTickedSecondRef = useRef<number>(-1);

  // Active countdown timer with server sync + robust fallback
  useEffect(() => {
    if (!question) return;

    setSelectedOptionId(null);
    lastTickedSecondRef.current = -1;

    const totalSeconds = question.timeLimitSeconds || 20;
    const totalMs = totalSeconds * 1000;

    // Use question's server deadline, or public state turnDeadline, or fallback to local offset
    const targetDeadline = question.deadline || turnDeadline || (Date.now() + totalMs);

    const updateTimer = () => {
      const now = Date.now();
      const remainingMs = Math.max(0, targetDeadline - now);
      const secs = Math.ceil(remainingMs / 1000);
      setSecondsRemaining(secs);

      const pct = Math.min(100, Math.max(0, (remainingMs / totalMs) * 100));
      setProgressPercent(pct);

      // Play audio tick warning on last 3 seconds
      if (secs <= 3 && secs > 0 && secs !== lastTickedSecondRef.current && turnPhase === 'QUESTION_ACTIVE') {
        lastTickedSecondRef.current = secs;
        sounds.playTimerTick();
      }
    };

    updateTimer();
    const interval = setInterval(updateTimer, 50);

    return () => clearInterval(interval);
  }, [question?.questionId, question?.deadline, turnDeadline, turnPhase]);

  if (!question) return null;

  const handleSelect = (optId: string) => {
    if (selectedOptionId || secondsRemaining === 0) return; // single choice only, non-expired
    setSelectedOptionId(optId);
    onSubmitAnswer(question.questionId, optId);
  };

  const isMediaPhase = turnPhase === 'MEDIA_PLAYING';

  return (
    <div className="fixed inset-0 z-40 bg-black/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <div className="bg-slate-900 border-2 border-amber-500/80 rounded-2xl sm:rounded-3xl max-w-xl w-full p-4 sm:p-6 shadow-2xl text-slate-100 flex flex-col space-y-3 sm:space-y-4 animate-in fade-in zoom-in-95 duration-200 max-h-[92vh] overflow-y-auto my-auto">
        {/* Top Header: Category & Timer */}
        <div className="flex items-center justify-between pb-2.5 sm:pb-3 border-b border-indigo-950">
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 sm:px-3 sm:py-1 rounded-full text-[11px] sm:text-xs font-bold bg-purple-950 text-purple-300 border border-purple-800/50">
              {question.categoryNameAr}
            </span>
            <span className="text-[10px] sm:text-[11px] text-slate-400">
              {question.difficulty === 'hard' ? 'صعب' : 'متوسط'}
            </span>
          </div>

          {/* 10-Second Countdown Badge */}
          {!isMediaPhase && (
            <div
              className={`flex items-center gap-1.5 px-3 py-1 sm:px-3.5 sm:py-1.5 rounded-xl border transition-all duration-200 ${
                secondsRemaining <= 3
                  ? 'bg-rose-950/90 border-rose-500 text-rose-300 shadow-lg shadow-rose-950/60 animate-pulse'
                  : secondsRemaining <= 5
                  ? 'bg-amber-950/80 border-amber-500 text-amber-300 shadow-md shadow-amber-950/40'
                  : 'bg-slate-950/90 border-emerald-500/50 text-emerald-300'
              }`}
            >
              <Clock
                className={`w-3.5 h-3.5 sm:w-4 sm:h-4 ${
                  secondsRemaining <= 3
                    ? 'text-rose-400 animate-spin'
                    : secondsRemaining <= 5
                    ? 'text-amber-400 animate-bounce'
                    : 'text-emerald-400'
                }`}
              />
              <span className="font-mono text-sm sm:text-base font-black tracking-tight">
                {secondsRemaining} ث
              </span>
            </div>
          )}
        </div>

        {/* Visual Animated Time Bar */}
        {!isMediaPhase && (
          <div className="w-full bg-slate-950/90 rounded-full h-2 sm:h-2.5 overflow-hidden p-0.5 border border-slate-800 shadow-inner">
            <div
              className={`h-full rounded-full transition-all duration-75 ${
                secondsRemaining <= 3
                  ? 'bg-gradient-to-r from-rose-600 via-rose-500 to-red-400 shadow-[0_0_12px_rgba(239,68,68,0.8)]'
                  : secondsRemaining <= 5
                  ? 'bg-gradient-to-r from-amber-500 via-amber-400 to-yellow-300 shadow-[0_0_10px_rgba(245,158,11,0.6)]'
                  : 'bg-gradient-to-r from-emerald-500 via-teal-400 to-cyan-400 shadow-[0_0_8px_rgba(16,185,129,0.5)]'
              }`}
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        )}

        {/* Media Block (if any) */}
        {question.mediaType !== 'text' && (
          <div className="rounded-xl sm:rounded-2xl overflow-hidden bg-slate-950 border border-slate-800 max-h-40 sm:max-h-56 flex items-center justify-center">
            {question.mediaType === 'image' && question.mediaUrl && (
              <img src={question.mediaUrl} alt="وسائط السؤال" className="max-h-40 sm:max-h-56 w-auto object-contain" />
            )}

            {question.mediaType === 'video' && question.mediaUrl && (
              <video
                src={question.mediaUrl}
                autoPlay
                playsInline
                className="max-h-40 sm:max-h-56 w-full object-contain"
              />
            )}

            {question.mediaType === 'youtube' && question.youtubeVideoId && (
              <iframe
                src={`https://www.youtube-nocookie.com/embed/${question.youtubeVideoId}?start=${
                  question.clipStartSeconds || 0
                }&end=${question.clipEndSeconds || 6}&autoplay=1&controls=0`}
                className="w-full h-36 sm:h-48 border-0"
                allow="autoplay"
              />
            )}
          </div>
        )}

        {/* Prompt Header */}
        {isMediaPhase ? (
          <div className="text-center py-4 sm:py-6">
            <Film className="w-8 h-8 sm:w-10 sm:h-10 text-amber-400 mx-auto animate-bounce mb-2" />
            <h3 className="text-lg sm:text-xl font-bold text-white">شاهد المقطع بعناية...</h3>
            <p className="text-slate-400 text-xs sm:text-sm mt-1">سيبدأ مؤقت الـ 10 ثواني للإجابة فور انتهاء العرض!</p>
          </div>
        ) : (
          <>
            <div className="py-1 sm:py-2">
              <h3 className="text-base sm:text-xl md:text-2xl font-black text-white leading-snug text-center">
                {question.prompt}
              </h3>
            </div>

            {/* Timeout Banner if seconds reached 0 */}
            {secondsRemaining === 0 && !selectedOptionId && (
              <div className="flex items-center justify-center gap-2 p-2 rounded-xl bg-rose-950/80 border border-rose-600 text-rose-300 text-xs font-bold animate-pulse">
                <AlertCircle className="w-4 h-4" />
                <span>انتهى الوقت المحدد للإجابة! جاري تحويل السؤال...</span>
              </div>
            )}

            {/* 4 Options Buttons */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 sm:gap-3 pt-1 sm:pt-2">
              {question.options.map((opt, idx) => {
                const isSelected = selectedOptionId === opt.id;
                const letter = ['أ', 'ب', 'ج', 'د'][idx] || String(idx + 1);
                const isExpired = secondsRemaining === 0 && !selectedOptionId;

                return (
                  <button
                    key={opt.id}
                    onClick={() => handleSelect(opt.id)}
                    disabled={selectedOptionId !== null || isExpired}
                    className={`p-2.5 sm:p-3.5 rounded-xl sm:rounded-2xl border text-right font-bold text-xs sm:text-sm transition-all flex items-center gap-2.5 sm:gap-3 ${
                      isSelected
                        ? 'bg-amber-500 text-slate-950 border-amber-400 scale-[1.02] shadow-lg shadow-amber-500/20'
                        : isExpired
                        ? 'bg-slate-950/50 border-slate-900 text-slate-500 cursor-not-allowed opacity-60'
                        : 'bg-slate-950 hover:bg-slate-800/80 border-slate-800 text-slate-100 hover:border-slate-600'
                    } ${selectedOptionId !== null || isExpired ? 'cursor-not-allowed' : 'hover:scale-[1.01]'}`}
                  >
                    <span
                      className={`w-6 h-6 sm:w-7 sm:h-7 rounded-lg sm:rounded-xl flex items-center justify-center font-bold text-xs flex-shrink-0 ${
                        isSelected ? 'bg-slate-950 text-amber-400' : 'bg-slate-800 text-slate-300'
                      }`}
                    >
                      {letter}
                    </span>
                    <span className="flex-1">{opt.text}</span>
                  </button>
                );
              })}
            </div>
          </>
        )}
      </div>
    </div>
  );
};
