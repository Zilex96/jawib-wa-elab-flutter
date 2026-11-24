import 'package:flutter/material.dart';
import '../../../domain/models/game_state.dart';
import '../../core/app_colors.dart';

class TournamentVictoryDialog extends StatelessWidget {
  final TournamentResultPayload victoryResult;
  final String myPlayerId;
  final bool isHost;
  final bool isSinglePlayer;
  final VoidCallback onPlayAgain;
  final VoidCallback onReturnToMainMenu;

  const TournamentVictoryDialog({
    super.key,
    required this.victoryResult,
    required this.myPlayerId,
    required this.isHost,
    this.isSinglePlayer = false,
    required this.onPlayAgain,
    required this.onReturnToMainMenu,
  });

  @override
  Widget build(BuildContext context) {
    final isWinner = myPlayerId.isNotEmpty && myPlayerId == victoryResult.championId;

    return Dialog(
      backgroundColor: AppColors.surface,
      insetPadding: const EdgeInsets.symmetric(horizontal: 20, vertical: 24),
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(28),
        side: BorderSide(
          color: isWinner ? AppColors.gold : const Color(0xFF818CF8),
          width: 2.2,
        ),
      ),
      child: Container(
        constraints: const BoxConstraints(maxWidth: 460),
        padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 24),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            // Header: Celebratory Title
            Text(
              isWinner ? '🎉 ألف مبروك! أنت الفائز! 🎉' : '🏆 نهاية اللعبة — إعلان الفائز 🏆',
              style: TextStyle(
                fontSize: 20,
                fontWeight: FontWeight.w900,
                color: isWinner ? AppColors.gold : const Color(0xFFC7D2FE),
                fontFamily: 'Cairo',
              ),
              textAlign: TextAlign.center,
            ),
            const SizedBox(height: 4),
            Text(
              isWinner
                  ? 'أداء رائع وتتويج مستحق بلقب بطولة «جاوب والعب»!'
                  : 'انتهت منافسات اللعبة وتوج البطل رسمياً!',
              style: const TextStyle(
                fontSize: 12,
                color: AppColors.textSecondary,
                fontFamily: 'Cairo',
              ),
              textAlign: TextAlign.center,
            ),
            const SizedBox(height: 18),

            // Champion Showcase Card
            Container(
              padding: const EdgeInsets.symmetric(vertical: 16, horizontal: 16),
              decoration: BoxDecoration(
                gradient: LinearGradient(
                  colors: isWinner
                      ? [const Color(0xFF2E1065), const Color(0xFF1E1B4B)]
                      : [const Color(0xFF1E1B4B), const Color(0xFF0F172A)],
                  begin: Alignment.topCenter,
                  end: Alignment.bottomCenter,
                ),
                borderRadius: BorderRadius.circular(20),
                border: Border.all(
                  color: isWinner ? AppColors.gold.withAlpha(160) : AppColors.surfaceBorder,
                  width: 1.5,
                ),
                boxShadow: [
                  BoxShadow(
                    color: (isWinner ? AppColors.gold : const Color(0xFF6366F1)).withAlpha(70),
                    blurRadius: 20,
                    spreadRadius: 2,
                  ),
                ],
              ),
              child: Column(
                children: [
                  // Crown + Avatar Stack
                  Stack(
                    alignment: Alignment.topCenter,
                    clipBehavior: Clip.none,
                    children: [
                      Container(
                        width: 76,
                        height: 76,
                        decoration: BoxDecoration(
                          shape: BoxShape.circle,
                          color: const Color(0xFF130D2A),
                          border: Border.all(
                            color: isWinner ? AppColors.gold : const Color(0xFF818CF8),
                            width: 2.5,
                          ),
                          boxShadow: [
                            BoxShadow(
                              color: AppColors.gold.withAlpha(140),
                              blurRadius: 18,
                              spreadRadius: 3,
                            ),
                          ],
                        ),
                        alignment: Alignment.center,
                        child: Text(
                          victoryResult.displayAvatar,
                          style: const TextStyle(fontSize: 38),
                        ),
                      ),
                      const Positioned(
                        top: -14,
                        child: Text('👑', style: TextStyle(fontSize: 24)),
                      ),
                    ],
                  ),
                  const SizedBox(height: 10),
                  Text(
                    victoryResult.championName,
                    style: const TextStyle(
                      fontSize: 18,
                      fontWeight: FontWeight.w900,
                      color: Colors.white,
                      fontFamily: 'Cairo',
                    ),
                  ),
                  const SizedBox(height: 4),
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 2),
                    decoration: BoxDecoration(
                      color: isWinner
                          ? AppColors.gold.withAlpha(50)
                          : const Color(0xFF6366F1).withAlpha(50),
                      borderRadius: BorderRadius.circular(10),
                      border: Border.all(
                        color: isWinner ? AppColors.gold : const Color(0xFF818CF8),
                        width: 1,
                      ),
                    ),
                    child: Text(
                      isWinner ? '🥇 أنت بطل اللعبة!' : '🥇 بطل بطولة اللعبة',
                      style: TextStyle(
                        fontSize: 11,
                        fontWeight: FontWeight.bold,
                        color: isWinner ? AppColors.gold : const Color(0xFFA5B4FC),
                        fontFamily: 'Cairo',
                      ),
                    ),
                  ),
                ],
              ),
            ),

            const SizedBox(height: 16),

            // Final Standings Table
            const Text(
              'الترتيب النهائي للمنافسين:',
              style: TextStyle(
                fontSize: 12,
                fontWeight: FontWeight.bold,
                color: AppColors.textSecondary,
                fontFamily: 'Cairo',
              ),
            ),
            const SizedBox(height: 6),
            ConstrainedBox(
              constraints: const BoxConstraints(maxHeight: 120),
              child: ListView.builder(
                shrinkWrap: true,
                itemCount: victoryResult.standings.length,
                itemBuilder: (context, index) {
                  final s = victoryResult.standings[index];
                  final rank = s['rank'] ?? (index + 1);
                  final name = s['playerName'] ?? 'لاعب';
                  final playerId = s['playerId'] as String? ?? '';
                  final isMe = myPlayerId.isNotEmpty && playerId == myPlayerId;

                  String medal = '#$rank';
                  if (rank == 1) medal = '🥇 المركز 1';
                  if (rank == 2) medal = '🥈 المركز 2';
                  if (rank == 3) medal = '🥉 المركز 3';

                  return Container(
                    margin: const EdgeInsets.only(bottom: 5),
                    padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
                    decoration: BoxDecoration(
                      color: isMe
                          ? const Color(0xFF312E81).withAlpha(120)
                          : AppColors.surfaceElevated,
                      borderRadius: BorderRadius.circular(10),
                      border: Border.all(
                        color: isMe ? AppColors.accentSky : AppColors.surfaceBorder,
                        width: isMe ? 1.2 : 0.8,
                      ),
                    ),
                    child: Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Row(
                          children: [
                            Text(
                              name,
                              style: TextStyle(
                                fontSize: 12,
                                fontWeight: (rank == 1 || isMe) ? FontWeight.bold : FontWeight.normal,
                                color: rank == 1 ? AppColors.gold : (isMe ? AppColors.accentSky : Colors.white),
                                fontFamily: 'Cairo',
                              ),
                            ),
                            if (isMe) ...[
                              const SizedBox(width: 6),
                              Container(
                                padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 1),
                                decoration: BoxDecoration(
                                  color: AppColors.accentSky.withAlpha(50),
                                  borderRadius: BorderRadius.circular(6),
                                ),
                                child: const Text(
                                  'أنت',
                                  style: TextStyle(
                                    fontSize: 9,
                                    fontWeight: FontWeight.bold,
                                    color: AppColors.accentSky,
                                    fontFamily: 'Cairo',
                                  ),
                                ),
                              ),
                            ],
                          ],
                        ),
                        Text(
                          medal,
                          style: TextStyle(
                            fontSize: 11,
                            fontWeight: FontWeight.bold,
                            color: rank == 1 ? AppColors.gold : AppColors.textMuted,
                            fontFamily: 'Cairo',
                          ),
                        ),
                      ],
                    ),
                  );
                },
              ),
            ),

            const SizedBox(height: 22),

            // Choice Action Buttons: Play Again or Main Menu
            Row(
              children: [
                // Button 1: Return to Main Menu
                Expanded(
                  child: OutlinedButton.icon(
                    onPressed: onReturnToMainMenu,
                    icon: const Icon(Icons.home_outlined, size: 16),
                    label: const Text('القائمة الرئيسية'),
                    style: OutlinedButton.styleFrom(
                      foregroundColor: Colors.white,
                      side: const BorderSide(color: AppColors.surfaceBorder, width: 1.2),
                      backgroundColor: AppColors.surfaceElevated,
                      padding: const EdgeInsets.symmetric(vertical: 12),
                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                      textStyle: const TextStyle(
                        fontSize: 12,
                        fontWeight: FontWeight.bold,
                        fontFamily: 'Cairo',
                      ),
                    ),
                  ),
                ),
                const SizedBox(width: 12),

                // Button 2: Play Again
                Builder(
                  builder: (context) {
                    final canRestart = isHost || isSinglePlayer;
                    return Expanded(
                      child: ElevatedButton.icon(
                        onPressed: canRestart ? onPlayAgain : null,
                        icon: Icon(canRestart ? Icons.replay : Icons.hourglass_top, size: 16),
                        label: Text(canRestart ? 'اللعب مرة أخرى' : 'بانتظار المضيف'),
                        style: ElevatedButton.styleFrom(
                          backgroundColor: canRestart ? AppColors.accentEmerald : AppColors.surfaceBorder,
                          foregroundColor: canRestart ? Colors.black : AppColors.textMuted,
                          disabledBackgroundColor: AppColors.surfaceBorder.withAlpha(120),
                          disabledForegroundColor: AppColors.textMuted,
                          padding: const EdgeInsets.symmetric(vertical: 12),
                          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                          elevation: canRestart ? 4 : 0,
                          textStyle: const TextStyle(
                            fontSize: 12,
                            fontWeight: FontWeight.w900,
                            fontFamily: 'Cairo',
                          ),
                        ),
                      ),
                    );
                  },
                ),
              ],
            ),
            if (!isHost && !isSinglePlayer) ...[
              const SizedBox(height: 8),
              const Text(
                'فقط مضيف الغرفة يمكنه إعادة بدء اللعبة لجميع اللاعبين',
                style: TextStyle(
                  fontSize: 10,
                  color: AppColors.textMuted,
                  fontFamily: 'Cairo',
                ),
                textAlign: TextAlign.center,
              ),
            ],
          ],
        ),
      ),
    );
  }
}
