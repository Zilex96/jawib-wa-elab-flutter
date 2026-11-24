import 'package:flutter/material.dart';
import '../../../domain/models/game_state.dart';
import '../../core/app_colors.dart';

class OpponentPodWidget extends StatelessWidget {
  final PublicPlayer player;
  final bool isTurn;
  final bool isNext;
  final String? reactionEmoji;

  const OpponentPodWidget({
    super.key,
    required this.player,
    required this.isTurn,
    this.isNext = false,
    this.reactionEmoji,
  });

  @override
  Widget build(BuildContext context) {
    final isEliminated = player.status == PlayerStatus.eliminated;

    return Stack(
      clipBehavior: Clip.none,
      children: [
        // Pod Container
        Container(
          padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
          decoration: BoxDecoration(
            color: isTurn
                ? const Color(0xFF063327).withAlpha(235)
                : const Color(0xFF0F172A).withAlpha(220),
            borderRadius: BorderRadius.circular(18),
            border: Border.all(
              color: isTurn
                  ? AppColors.accentEmerald
                  : (isNext ? AppColors.accentAmber.withAlpha(160) : AppColors.surfaceBorder),
              width: isTurn ? 2.2 : 1.2,
            ),
            boxShadow: [
              if (isTurn)
                BoxShadow(
                  color: AppColors.accentEmerald.withAlpha(140),
                  blurRadius: 16,
                  spreadRadius: 2,
                )
              else
                BoxShadow(
                  color: Colors.black.withAlpha(120),
                  blurRadius: 8,
                  offset: const Offset(0, 3),
                ),
            ],
          ),
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              // Avatar
              Container(
                width: 34,
                height: 34,
                decoration: BoxDecoration(
                  shape: BoxShape.circle,
                  color: isTurn ? const Color(0xFF044A36) : AppColors.surfaceElevated,
                  border: Border.all(
                    color: isTurn ? AppColors.accentEmerald : AppColors.surfaceBorder,
                    width: 1.5,
                  ),
                ),
                alignment: Alignment.center,
                child: Text(
                  player.displayAvatar,
                  style: const TextStyle(fontSize: 17),
                ),
              ),
              const SizedBox(width: 8),

              // Player Info
              Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      ConstrainedBox(
                        constraints: const BoxConstraints(maxWidth: 85),
                        child: Text(
                          player.name,
                          style: TextStyle(
                            fontSize: 12,
                            fontWeight: FontWeight.bold,
                            color: isTurn ? AppColors.accentEmerald : Colors.white,
                            fontFamily: 'Cairo',
                            overflow: TextOverflow.ellipsis,
                          ),
                        ),
                      ),
                      if (player.isBot) ...[
                        const SizedBox(width: 4),
                        Container(
                          padding: const EdgeInsets.symmetric(horizontal: 4, vertical: 1),
                          decoration: BoxDecoration(
                            color: Colors.purple.withAlpha(90),
                            borderRadius: BorderRadius.circular(6),
                            border: Border.all(color: Colors.purpleAccent.withAlpha(120), width: 0.8),
                          ),
                          child: const Text(
                            'بوت',
                            style: TextStyle(fontSize: 8, color: Colors.purpleAccent, fontFamily: 'Cairo', fontWeight: FontWeight.bold),
                          ),
                        ),
                      ],
                    ],
                  ),
                  const SizedBox(height: 2),

                  // Status badge
                  if (isEliminated)
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 1),
                      decoration: BoxDecoration(
                        color: AppColors.red.withAlpha(70),
                        borderRadius: BorderRadius.circular(8),
                      ),
                      child: const Text(
                        'مُقصى',
                        style: TextStyle(
                          fontSize: 9,
                          fontWeight: FontWeight.bold,
                          color: AppColors.red,
                          fontFamily: 'Cairo',
                        ),
                      ),
                    )
                  else if (isTurn)
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 1),
                      decoration: BoxDecoration(
                        color: AppColors.accentEmerald.withAlpha(70),
                        borderRadius: BorderRadius.circular(8),
                      ),
                      child: const Text(
                        '🌟 دوره',
                        style: TextStyle(
                          fontSize: 9.5,
                          fontWeight: FontWeight.bold,
                          color: AppColors.accentEmerald,
                          fontFamily: 'Cairo',
                        ),
                      ),
                    )
                  else if (isNext)
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 1),
                      decoration: BoxDecoration(
                        color: AppColors.accentAmber.withAlpha(50),
                        borderRadius: BorderRadius.circular(8),
                      ),
                      child: const Text(
                        'التالي',
                        style: TextStyle(
                          fontSize: 9,
                          fontWeight: FontWeight.bold,
                          color: AppColors.accentAmber,
                          fontFamily: 'Cairo',
                        ),
                      ),
                    )
                  else
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 1),
                      decoration: BoxDecoration(
                        color: Colors.white.withAlpha(15),
                        borderRadius: BorderRadius.circular(8),
                      ),
                      child: const Text(
                        'في الانتظار',
                        style: TextStyle(
                          fontSize: 9,
                          color: Colors.white70,
                          fontFamily: 'Cairo',
                        ),
                      ),
                    ),
                ],
              ),
            ],
          ),
        ),

        // Floating Emoji Reaction (lasts 2 seconds)
        if (reactionEmoji != null && reactionEmoji!.isNotEmpty)
          Positioned(
            top: -34,
            left: 0,
            right: 0,
            child: Center(
              child: TweenAnimationBuilder<double>(
                tween: Tween<double>(begin: 0.2, end: 1.0),
                duration: const Duration(milliseconds: 300),
                curve: Curves.elasticOut,
                builder: (context, scale, child) {
                  return Transform.scale(
                    scale: scale,
                    child: Container(
                      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                      decoration: BoxDecoration(
                        color: const Color(0xFF1E1B4B),
                        borderRadius: BorderRadius.circular(16),
                        border: Border.all(color: AppColors.gold, width: 1.6),
                        boxShadow: [
                          BoxShadow(
                            color: Colors.black.withAlpha(180),
                            blurRadius: 10,
                            offset: const Offset(0, 4),
                          ),
                          BoxShadow(
                            color: AppColors.gold.withAlpha(80),
                            blurRadius: 8,
                          ),
                        ],
                      ),
                      child: Text(
                        reactionEmoji!,
                        style: const TextStyle(fontSize: 22),
                      ),
                    ),
                  );
                },
              ),
            ),
          ),
      ],
    );
  }
}
