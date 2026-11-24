import 'package:flutter/material.dart';
import '../../../domain/models/game_state.dart';
import '../../core/app_colors.dart';

class TurnBannerWidget extends StatelessWidget {
  final PublicGameState? gameState;
  final String myPlayerId;
  final void Function(String targetPlayerId)? onCatchLastCard;
  final bool isConnected;
  final bool isSinglePlayer;
  final VoidCallback? onShowRules;
  final VoidCallback? onLeaveGame;

  const TurnBannerWidget({
    super.key,
    required this.gameState,
    required this.myPlayerId,
    this.onCatchLastCard,
    this.isConnected = true,
    this.isSinglePlayer = false,
    this.onShowRules,
    this.onLeaveGame,
  });

  @override
  Widget build(BuildContext context) {
    if (gameState == null) return const SizedBox.shrink();

    final state = gameState!;
    final currentTurnPlayer = state.players.firstWhere(
      (p) => p.id == state.currentTurnPlayerId,
      orElse: () => const PublicPlayer(
        id: '',
        name: '—',
        avatar: '👤',
        cardCount: 0,
        isHost: false,
        isReady: true,
        isTurn: false,
        status: PlayerStatus.active,
        calledLastCard: false,
      ),
    );

    final isMyTurn = currentTurnPlayer.id == myPlayerId;
    final catchWindow = state.lastCardCatchWindow;
    final canCatch = catchWindow != null && catchWindow.suspectPlayerId != myPlayerId;

    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
      decoration: const BoxDecoration(
        color: Color(0xDD0C081E),
        border: Border(bottom: BorderSide(color: AppColors.surfaceBorder, width: 1)),
      ),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          // 1. Right Side (in RTL): Round & Turn Info
          Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                decoration: BoxDecoration(
                  color: AppColors.surfaceElevated,
                  borderRadius: BorderRadius.circular(8),
                  border: Border.all(color: AppColors.surfaceBorder, width: 1),
                ),
                child: Text(
                  'الجولة ${state.roundNumber}',
                  style: const TextStyle(
                    fontSize: 11,
                    fontWeight: FontWeight.bold,
                    color: AppColors.accentAmber,
                    fontFamily: 'Cairo',
                  ),
                ),
              ),
              const SizedBox(width: 8),
              Text(
                isMyTurn ? '🌟 دورك أنت الآن!' : 'دور: ${currentTurnPlayer.name}',
                style: TextStyle(
                  fontSize: 12,
                  fontWeight: FontWeight.w900,
                  color: isMyTurn ? AppColors.accentEmerald : Colors.white,
                  fontFamily: 'Cairo',
                ),
              ),
            ],
          ),

          // 2. Center: Turn Phase Pill & "مسكتك!" Button
          Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 3),
                decoration: BoxDecoration(
                  color: isMyTurn
                      ? AppColors.accentEmerald.withAlpha(40)
                      : AppColors.surfaceElevated,
                  borderRadius: BorderRadius.circular(12),
                  border: Border.all(
                    color: isMyTurn ? AppColors.accentEmerald : AppColors.surfaceBorder,
                    width: 1,
                  ),
                ),
                child: Text(
                  state.turnPhase.arabicLabel,
                  style: TextStyle(
                    fontSize: 11,
                    fontWeight: FontWeight.bold,
                    color: isMyTurn ? AppColors.accentEmerald : AppColors.textSecondary,
                    fontFamily: 'Cairo',
                  ),
                ),
              ),
              if (canCatch) ...[
                const SizedBox(width: 8),
                ElevatedButton(
                  onPressed: () => onCatchLastCard?.call(catchWindow.suspectPlayerId),
                  style: ElevatedButton.styleFrom(
                    backgroundColor: const Color(0xFFE11D48),
                    foregroundColor: Colors.white,
                    padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 4),
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                  ),
                  child: const Text(
                    '«مسكتك!» ⚡',
                    style: TextStyle(fontSize: 11, fontWeight: FontWeight.w900, fontFamily: 'Cairo'),
                  ),
                ),
              ],
            ],
          ),

          // 3. Left Side (in RTL): Connection, Game Mode, Rules, Exit
          Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              // Connection Dot
              Container(
                width: 7,
                height: 7,
                decoration: BoxDecoration(
                  shape: BoxShape.circle,
                  color: isConnected ? AppColors.accentEmerald : AppColors.red,
                ),
              ),
              const SizedBox(width: 5),
              Text(
                isConnected ? 'متصل' : 'غير متصل',
                style: TextStyle(
                  fontSize: 10,
                  color: isConnected ? AppColors.accentEmerald : AppColors.red,
                  fontFamily: 'Cairo',
                ),
              ),
              if (isSinglePlayer) ...[
                const SizedBox(width: 8),
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                  decoration: BoxDecoration(
                    color: const Color(0xFF7C3AED).withAlpha(40),
                    borderRadius: BorderRadius.circular(8),
                    border: Border.all(color: const Color(0xFF8B5CF6).withAlpha(100)),
                  ),
                  child: const Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Text('🤖', style: TextStyle(fontSize: 11)),
                      SizedBox(width: 3),
                      Text(
                        'ضد الكمبيوتر',
                        style: TextStyle(
                          fontSize: 9,
                          fontWeight: FontWeight.bold,
                          color: Color(0xFFDDD6FE),
                          fontFamily: 'Cairo',
                        ),
                      ),
                    ],
                  ),
                ),
              ],
              const SizedBox(width: 8),
              IconButton(
                onPressed: onShowRules,
                icon: const Icon(Icons.help_outline, size: 16, color: AppColors.textMuted),
                tooltip: 'دليل وقواعد اللعبة',
                padding: EdgeInsets.zero,
                constraints: const BoxConstraints(minWidth: 26, minHeight: 26),
              ),
              const SizedBox(width: 4),
              IconButton(
                onPressed: onLeaveGame,
                icon: const Icon(Icons.logout, size: 16, color: AppColors.accentRose),
                tooltip: 'مغادرة المباراة',
                padding: EdgeInsets.zero,
                constraints: const BoxConstraints(minWidth: 26, minHeight: 26),
              ),
            ],
          ),
        ],
      ),
    );
  }
}
