import 'package:flutter/material.dart';
import '../../core/app_colors.dart';

class HowToPlayDialog extends StatelessWidget {
  const HowToPlayDialog({super.key});

  static void show(BuildContext context) {
    showDialog(
      context: context,
      builder: (context) => const HowToPlayDialog(),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Dialog(
      backgroundColor: AppColors.surface,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(24),
        side: const BorderSide(color: AppColors.surfaceBorder, width: 1.5),
      ),
      child: Container(
        padding: const EdgeInsets.all(24),
        constraints: const BoxConstraints(maxWidth: 520, maxHeight: 600),
        child: Column(
          children: [
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                const Text(
                  '📖 دليل وقواعد اللعبة',
                  style: TextStyle(
                    fontSize: 18,
                    fontWeight: FontWeight.bold,
                    color: AppColors.gold,
                    fontFamily: 'Cairo',
                  ),
                ),
                IconButton(
                  onPressed: () => Navigator.of(context).pop(),
                  icon: const Icon(Icons.close, color: AppColors.textMuted),
                ),
              ],
            ),
            const Divider(color: AppColors.surfaceBorder),
            Expanded(
              child: ListView(
                children: [
                  _ruleSection(
                    '1. شرط الإجابة (قاعدة الـ 10 ثوانٍ)',
                    'يبدأ كل لاعب بـ 7 بطاقات. لا يمكن للاعب لعب ورقة أو السحب إلا بعد الإجابة الصحيحة عن سؤاله خلال 10 ثوانٍ. الخطأ أو انتهاء الوقت يفقدك الدور دون سحب عقابي وينتقل نفس السؤال للاعب التالي!',
                  ),
                  _ruleSection(
                    '2. حزمة البطاقات (UNO)',
                    '• 4 ألوان: أحمر، أزرق، أخضر، أصفر.\n• الأرقام 0-9، وبطاقات التأثير: التخطي (Skip)، وعكس الاتجاه (Reverse)، واسحب اثنان (+2).\n• البطاقات البرية: Wild و Wild Draw 4 (+4).',
                  ),
                  _ruleSection(
                    '3. قانون اسحب 4 (+4) والاعتراض السري',
                    'الاستخدام القانوني لـ (+4) يتطلب عدم امتلاكك لورقة من اللون الساري قبل اللعب. يملك الخصم نافذة 5 ثوانٍ لقبول العقوبة أو الاعتراض. إذا كان اعتراضه صحيحاً تسحب أنت 4 أوراق، وإذا كان خاطئاً يسحب هو 6 أوراق!',
                  ),
                  _ruleSection(
                    '4. «باقي وحدة!» و «مسكتك!»',
                    'عند بقاء ورقة واحدة في يدك، يجب الضغط فوراً على «باقي وحدة!». إذا نسيت، يملك المنافسون ثانيتين للضغط على «مسكتك!» لمعاقبتك بسحب ورقتين!',
                  ),
                  _ruleSection(
                    '5. النقاط والإقصاء وتتويج البطل',
                    'الأرقام بقيمتها، وبطاقات التأثير 20 نقطة، والبرية 50 نقطة. في نهاية كل جولة يُحمى الفائز من الإقصاء، ويُقصى صاحب أعلى مجموع نقاط حتى يتبقى بطل البطولة!',
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _ruleSection(String title, String content) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 8),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            title,
            style: const TextStyle(
              fontSize: 13,
              fontWeight: FontWeight.bold,
              color: AppColors.accentEmerald,
              fontFamily: 'Cairo',
            ),
          ),
          const SizedBox(height: 4),
          Text(
            content,
            style: const TextStyle(
              fontSize: 11,
              height: 1.6,
              color: AppColors.textSecondary,
              fontFamily: 'Cairo',
            ),
          ),
        ],
      ),
    );
  }
}
