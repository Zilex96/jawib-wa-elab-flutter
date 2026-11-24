import React from 'react';
import { X, CheckCircle2, AlertTriangle, Trophy, Clock, ShieldCheck } from 'lucide-react';

interface HowToPlayModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const HowToPlayModal: React.FC<HowToPlayModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-indigo-900/80 rounded-2xl max-w-2xl w-full max-h-[85vh] flex flex-col shadow-2xl text-slate-100 overflow-hidden">
        {/* Header */}
        <div className="p-4 bg-slate-950 border-b border-indigo-950 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Trophy className="w-5 h-5 text-amber-400" />
            <h2 className="text-lg font-bold text-white">طريقة لعب «جاوب والعب»</h2>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-5 overflow-y-auto space-y-4 text-sm leading-relaxed text-slate-300">
          {/* Section 1 */}
          <div className="bg-slate-800/40 p-3.5 rounded-xl border border-indigo-950">
            <h3 className="font-bold text-amber-300 flex items-center gap-1.5 mb-1.5">
              <Clock className="w-4 h-4" /> 1. قاعدة الـ 10 ثوانٍ وسؤال الدور
            </h3>
            <p>
              يبدأ كل لاعب بـ <strong>7 بطاقات</strong>. في كل دور، يظهر لك سؤال خاص بك وحدك بمؤقت خادمي صارم مدته <strong>10 ثوانٍ</strong>.
              <br />
              <span className="text-emerald-400 font-medium">✓ إذا أجبت صح:</span> تستهلك السؤال وتنتقل لمرحلة لعب بطاقة واحدة أو السحب.
              <br />
              <span className="text-rose-400 font-medium">✗ إذا أخطأت أو انتهى الوقت:</span> تفقد دورك دون سحب بطاقات، وينتقل <strong>نفس السؤال</strong> للاعب التالي ليحاول حله!
            </p>
          </div>

          {/* Section 2 */}
          <div className="bg-slate-800/40 p-3.5 rounded-xl border border-indigo-950">
            <h3 className="font-bold text-sky-300 flex items-center gap-1.5 mb-1.5">
              <ShieldCheck className="w-4 h-4" /> 2. حزمة البطاقات وقواعد اللعب
            </h3>
            <p>
              نظام اللعب يعتمد على حزمة أونو الأصلية ذات الـ 108 بطاقة (أحمر، أزرق، أخضر، أصفر). تطابق البطاقة بناءً على <strong>اللون</strong> أو <strong>الرقم</strong> أو <strong>الرمز</strong>، أو تلعب بطاقة برية.
              يمكنك أيضاً اختيار سحب بطاقة واحدة بدلاً من اللعب، وإذا كانت صالحة يحق لك لعبها فوراً.
            </p>
          </div>

          {/* Section 3 */}
          <div className="bg-slate-800/40 p-3.5 rounded-xl border border-indigo-950">
            <h3 className="font-bold text-rose-300 flex items-center gap-1.5 mb-1.5">
              <AlertTriangle className="w-4 h-4" /> 3. بطاقة اسحب 4 (+4) وقانون الاعتراض
            </h3>
            <p>
              الاستخدام القانوني لبطاقة (+4) يتطلب ألا تمتلك في يدك أي ورقة من اللون الساري قبل لعبها.
              عند لعبها، يُمنح اللاعب التالي <strong>نافذة اعتراض لمدة 5 ثوانٍ</strong>:
              <br />
              • إذا اعترض وكان صاحب (+4) يمتلك اللون (استخدام غير قانوني): يسحب صاحب (+4) أربع بطاقات كعقوبة!
              <br />
              • إذا اعترض وكان الاستخدام قانونياً: يسحب المعترض 6 بطاقات جزاءً لاعتراضه الخاطئ!
            </p>
          </div>

          {/* Section 4 */}
          <div className="bg-slate-800/40 p-3.5 rounded-xl border border-indigo-950">
            <h3 className="font-bold text-amber-400 flex items-center gap-1.5 mb-1.5">
              <CheckCircle2 className="w-4 h-4" /> 4. زر «باقي وحدة!» وزر «مسكتك!»
            </h3>
            <p>
              عندما يتبقى في يدك بطاقة واحدة فقط، يجب عليك الضغط على زر <strong>«باقي وحدة!»</strong>.
              إذا نسيت، يملك المنافسون نافذة خاطفة مدتها <strong>ثانيتان</strong> للضغط على <strong>«مسكتك!»</strong> لتسحب بطاقتين عقوبة.
            </p>
          </div>

          {/* Section 5 */}
          <div className="bg-slate-800/40 p-3.5 rounded-xl border border-indigo-950">
            <h3 className="font-bold text-purple-300 flex items-center gap-1.5 mb-1.5">
              <Trophy className="w-4 h-4" /> 5. حساب النقاط والإقصاء وتتويج البطل
            </h3>
            <p>
              أول من ينهي بطاقاته يفوز بالجولة ومحمي من الإقصاء.
              تُحسب نقاط البطاقات المتبقية في أيدي المنافسين: الأرقام بقيمتها (0-9)، والتخطي والعكس و(+2) بـ <strong>20 نقطة</strong>، والأوراق البرية بـ <strong>50 نقطة</strong>.
              <br />
              <strong className="text-rose-400">يُقصى صاحب أعلى مجموع نقاط في الجولة</strong>، وتبدأ جولة جديدة للباقين حتى نصل للنهائي ويبقى بطل واحد!
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 bg-slate-950 border-t border-indigo-950 flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold transition shadow-md"
          >
            فهمت، لنبدأ اللعب!
          </button>
        </div>
      </div>
    </div>
  );
};
