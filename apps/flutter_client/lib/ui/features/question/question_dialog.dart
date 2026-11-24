import 'package:flutter/material.dart';
import '../../../domain/models/question.dart';
import '../../core/app_colors.dart';

class QuestionDialog extends StatefulWidget {
  final ActiveQuestionPayload question;
  final void Function(String optionId) onAnswerSelected;
  final Map<String, dynamic>? answerResult;

  const QuestionDialog({
    super.key,
    required this.question,
    required this.onAnswerSelected,
    this.answerResult,
  });

  @override
  State<QuestionDialog> createState() => _QuestionDialogState();
}

class _QuestionDialogState extends State<QuestionDialog>
    with SingleTickerProviderStateMixin {
  late AnimationController _timerController;
  String? _selectedOptionId;

  @override
  void initState() {
    super.initState();
    _setupTimer();
  }

  void _setupTimer() {
    final deadline = widget.question.turnDeadline;
    final nowMs = DateTime.now().millisecondsSinceEpoch;
    int remainingSeconds = widget.question.timeLimitSeconds;

    if (deadline != null && deadline > nowMs) {
      final diff = ((deadline - nowMs) / 1000).ceil();
      remainingSeconds = diff.clamp(1, widget.question.timeLimitSeconds > 0 ? widget.question.timeLimitSeconds : 20);
    }

    _timerController = AnimationController(
      vsync: this,
      duration: Duration(seconds: remainingSeconds),
    )..forward();
  }

  @override
  void didUpdateWidget(covariant QuestionDialog oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.question.questionId != widget.question.questionId) {
      _selectedOptionId = null;
      _timerController.dispose();
      _setupTimer();
    }
  }

  @override
  void dispose() {
    _timerController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final hasResult = widget.answerResult != null;
    final isCorrect = widget.answerResult?['correct'] as bool? ?? false;
    final explanation = widget.answerResult?['explanation'] as String?;

    return Dialog(
      backgroundColor: AppColors.surface,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(24),
        side: BorderSide(
          color: hasResult
              ? (isCorrect ? AppColors.accentEmerald : AppColors.red)
              : AppColors.surfaceBorder,
          width: 2,
        ),
      ),
      child: Container(
        padding: const EdgeInsets.all(20),
        constraints: const BoxConstraints(maxWidth: 480),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            // Top: Category Badge & Timer Countdown
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 3),
                  decoration: BoxDecoration(
                    color: AppColors.accentAmber.withAlpha(40),
                    borderRadius: BorderRadius.circular(10),
                    border: Border.all(color: AppColors.accentAmber, width: 1),
                  ),
                  child: Text(
                    widget.question.categoryNameAr,
                    style: const TextStyle(
                      fontSize: 11,
                      fontWeight: FontWeight.bold,
                      color: AppColors.accentAmber,
                      fontFamily: 'Cairo',
                    ),
                  ),
                ),
                AnimatedBuilder(
                  animation: _timerController,
                  builder: (context, child) {
                    final remaining = ((1.0 - _timerController.value) * _timerController.duration!.inSeconds).ceil();
                    return Container(
                      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 3),
                      decoration: BoxDecoration(
                        color: remaining <= 3
                            ? AppColors.red.withAlpha(50)
                            : AppColors.surfaceElevated,
                        borderRadius: BorderRadius.circular(10),
                        border: Border.all(
                          color: remaining <= 3 ? AppColors.red : AppColors.surfaceBorder,
                          width: 1,
                        ),
                      ),
                      child: Text(
                        '⏱️ $remaining ثوانٍ',
                        style: TextStyle(
                          fontSize: 11,
                          fontWeight: FontWeight.bold,
                          color: remaining <= 3 ? AppColors.red : Colors.white,
                          fontFamily: 'Cairo',
                        ),
                      ),
                    );
                  },
                ),
              ],
            ),

            const SizedBox(height: 12),

            // Animated Timer Linear Progress Bar
            AnimatedBuilder(
              animation: _timerController,
              builder: (context, child) {
                final progress = 1.0 - _timerController.value;
                return ClipRRect(
                  borderRadius: BorderRadius.circular(6),
                  child: LinearProgressIndicator(
                    value: progress,
                    minHeight: 6,
                    backgroundColor: AppColors.surfaceElevated,
                    valueColor: AlwaysStoppedAnimation<Color>(
                      progress > 0.4
                          ? AppColors.accentEmerald
                          : (progress > 0.2 ? AppColors.accentAmber : AppColors.red),
                    ),
                  ),
                );
              },
            ),

            const SizedBox(height: 18),

            // Optional Media Preview (Image / Video fallback)
            if (widget.question.mediaType == 'image' && widget.question.mediaUrl != null && widget.question.mediaUrl!.isNotEmpty) ...[
              ClipRRect(
                borderRadius: BorderRadius.circular(14),
                child: Container(
                  height: 160,
                  color: AppColors.surfaceElevated,
                  child: Image.network(
                    widget.question.mediaUrl!,
                    fit: BoxFit.cover,
                    errorBuilder: (context, error, stackTrace) {
                      return const Center(
                        child: Text('🖼️ تعذر تحميل الصورة', style: TextStyle(color: AppColors.textMuted, fontSize: 11, fontFamily: 'Cairo')),
                      );
                    },
                  ),
                ),
              ),
              const SizedBox(height: 12),
            ] else if (widget.question.mediaType == 'video' || widget.question.mediaType == 'youtube') ...[
              Container(
                padding: const EdgeInsets.all(12),
                decoration: BoxDecoration(
                  color: AppColors.surfaceElevated,
                  borderRadius: BorderRadius.circular(12),
                  border: Border.all(color: AppColors.surfaceBorder),
                ),
                child: const Row(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    Icon(Icons.play_circle_fill, color: AppColors.accentAmber, size: 24),
                    SizedBox(width: 8),
                    Text('سؤال يعتمد على مقطع مرئي 🎬', style: TextStyle(fontSize: 12, fontWeight: FontWeight.bold, fontFamily: 'Cairo')),
                  ],
                ),
              ),
              const SizedBox(height: 12),
            ],

            // Question Text
            Text(
              widget.question.textAr,
              style: const TextStyle(
                fontSize: 15,
                fontWeight: FontWeight.w900,
                color: Colors.white,
                fontFamily: 'Cairo',
                height: 1.4,
              ),
              textAlign: TextAlign.center,
            ),

            const SizedBox(height: 16),

            // Options List (4 Options)
            ...widget.question.options.map((option) {
              final isSelected = _selectedOptionId == option.id;
              final isThisCorrect = hasResult && isCorrect && isSelected;
              final isThisWrong = hasResult && !isCorrect && isSelected;

              Color borderColor = AppColors.surfaceBorder;
              Color bgColor = AppColors.surfaceElevated;

              if (isThisCorrect) {
                borderColor = AppColors.accentEmerald;
                bgColor = AppColors.accentEmerald.withAlpha(40);
              } else if (isThisWrong) {
                borderColor = AppColors.red;
                bgColor = AppColors.red.withAlpha(40);
              } else if (isSelected) {
                borderColor = AppColors.gold;
                bgColor = AppColors.gold.withAlpha(30);
              }

              return Padding(
                padding: const EdgeInsets.only(bottom: 10),
                child: InkWell(
                  onTap: hasResult
                      ? null
                      : () {
                          setState(() => _selectedOptionId = option.id);
                          widget.onAnswerSelected(option.id);
                        },
                  borderRadius: BorderRadius.circular(14),
                  child: Container(
                    padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
                    decoration: BoxDecoration(
                      color: bgColor,
                      borderRadius: BorderRadius.circular(14),
                      border: Border.all(color: borderColor, width: 1.5),
                    ),
                    child: Row(
                      children: [
                        Container(
                          width: 28,
                          height: 28,
                          decoration: BoxDecoration(
                            color: isSelected ? AppColors.gold : AppColors.surface,
                            shape: BoxShape.circle,
                            border: Border.all(
                              color: isSelected ? AppColors.gold : AppColors.surfaceBorder,
                            ),
                          ),
                          alignment: Alignment.center,
                          child: Text(
                            option.id.replaceAll('opt_', ''),
                            style: TextStyle(
                              fontSize: 11,
                              fontWeight: FontWeight.bold,
                              color: isSelected ? Colors.black : AppColors.textSecondary,
                            ),
                          ),
                        ),
                        const SizedBox(width: 12),
                        Expanded(
                          child: Text(
                            option.textAr,
                            style: TextStyle(
                              fontSize: 13,
                              fontWeight: FontWeight.bold,
                              color: isSelected ? Colors.white : AppColors.textSecondary,
                              fontFamily: 'Cairo',
                            ),
                          ),
                        ),
                        if (isThisCorrect)
                          const Icon(Icons.check_circle, color: AppColors.accentEmerald, size: 20)
                        else if (isThisWrong)
                          const Icon(Icons.cancel, color: AppColors.red, size: 20),
                      ],
                    ),
                  ),
                ),
              );
            }),

            // Explanation Display after answer result
            if (hasResult && explanation != null && explanation.isNotEmpty) ...[
              const SizedBox(height: 10),
              Container(
                padding: const EdgeInsets.all(12),
                decoration: BoxDecoration(
                  color: isCorrect
                      ? AppColors.accentEmerald.withAlpha(30)
                      : AppColors.red.withAlpha(30),
                  borderRadius: BorderRadius.circular(12),
                  border: Border.all(
                    color: isCorrect ? AppColors.accentEmerald : AppColors.red,
                    width: 1,
                  ),
                ),
                child: Text(
                  '💡 $explanation',
                  style: const TextStyle(
                    fontSize: 11,
                    color: Colors.white,
                    fontFamily: 'Cairo',
                    height: 1.3,
                  ),
                  textAlign: TextAlign.center,
                ),
              ),
            ],
          ],
        ),
      ),
    );
  }
}
