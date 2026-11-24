import 'package:flutter/material.dart';
import '../../../domain/models/game_state.dart';
import '../../core/app_colors.dart';

class RoundResultsDialog extends StatelessWidget {
  final RoundResultPayload roundResult;
  final bool isHost;
  final VoidCallback onNextRound;

  const RoundResultsDialog({
    super.key,
    required this.roundResult,
    required this.isHost,
    required this.onNextRound,
  });

  @override
  Widget build(BuildContext context) {
    return Dialog(
      backgroundColor: AppColors.surface,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(24),
        side: const BorderSide(color: AppColors.gold, width: 1.5),
      ),
      child: Padding(
        padding: const EdgeInsets.all(24),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Text(
              '🏆 نهاية الجولة ${roundResult.roundNumber}',
              style: const TextStyle(
                fontSize: 18,
                fontWeight: FontWeight.bold,
                color: AppColors.gold,
                fontFamily: 'Cairo',
              ),
              textAlign: TextAlign.center,
            ),
            const SizedBox(height: 12),

            // Winner & Eliminated badges
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
              decoration: BoxDecoration(
                color: const Color(0xFF063327),
                borderRadius: BorderRadius.circular(12),
                border: Border.all(color: AppColors.accentEmerald, width: 1),
              ),
              child: Text(
                '🌟 فائز الجولة: ${roundResult.winnerPlayerName}',
                style: const TextStyle(
                  fontSize: 13,
                  fontWeight: FontWeight.bold,
                  color: AppColors.accentEmerald,
                  fontFamily: 'Cairo',
                ),
                textAlign: TextAlign.center,
              ),
            ),
            const SizedBox(height: 6),
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
              decoration: BoxDecoration(
                color: const Color(0xFF33060E),
                borderRadius: BorderRadius.circular(12),
                border: Border.all(color: AppColors.red, width: 1),
              ),
              child: Text(
                '❌ اللاعب المُقصى: ${roundResult.eliminatedPlayerName}',
                style: const TextStyle(
                  fontSize: 13,
                  fontWeight: FontWeight.bold,
                  color: AppColors.red,
                  fontFamily: 'Cairo',
                ),
                textAlign: TextAlign.center,
              ),
            ),

            const SizedBox(height: 16),

            // Scores Table
            const Text(
              'نقاط الجولة:',
              style: TextStyle(
                fontSize: 12,
                fontWeight: FontWeight.bold,
                color: AppColors.textSecondary,
                fontFamily: 'Cairo',
              ),
            ),
            const SizedBox(height: 6),
            Flexible(
              child: ListView.builder(
                shrinkWrap: true,
                itemCount: roundResult.scores.length,
                itemBuilder: (context, index) {
                  final s = roundResult.scores[index];
                  return Padding(
                    padding: const EdgeInsets.symmetric(vertical: 4),
                    child: Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Text(
                          s.playerName,
                          style: TextStyle(
                            fontSize: 12,
                            fontWeight: s.isWinner ? FontWeight.bold : FontWeight.normal,
                            color: s.isWinner
                                ? AppColors.accentEmerald
                                : (s.isEliminated ? AppColors.red : Colors.white),
                            fontFamily: 'Cairo',
                          ),
                        ),
                        Text(
                          '${s.points} نقطة (${s.remainingCards} أوراق)',
                          style: const TextStyle(
                            fontSize: 11,
                            color: AppColors.textMuted,
                            fontFamily: 'Cairo',
                          ),
                        ),
                      ],
                    ),
                  );
                },
              ),
            ),

            const SizedBox(height: 20),

            if (isHost)
              ElevatedButton(
                onPressed: onNextRound,
                style: ElevatedButton.styleFrom(
                  backgroundColor: AppColors.accentEmerald,
                  foregroundColor: Colors.black,
                  padding: const EdgeInsets.symmetric(vertical: 12),
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                ),
                child: const Text(
                  'بدء الجولة التالية ⏭️',
                  style: TextStyle(fontSize: 13, fontWeight: FontWeight.bold, fontFamily: 'Cairo'),
                ),
              )
            else
              const Text(
                'في انتظار المضيف لبدء الجولة التالية...',
                style: TextStyle(fontSize: 11, color: AppColors.textMuted, fontFamily: 'Cairo'),
                textAlign: TextAlign.center,
              ),
          ],
        ),
      ),
    );
  }
}
