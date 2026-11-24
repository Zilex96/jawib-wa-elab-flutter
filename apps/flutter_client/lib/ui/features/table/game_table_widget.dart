import 'dart:math' as math;
import 'package:flutter/material.dart';
import '../../../domain/models/game_state.dart';
import '../../core/app_colors.dart';
import 'card_fan_widget.dart';
import 'direction_indicator.dart';
import 'discard_pile_widget.dart';
import 'draw_deck_widget.dart';
import 'opponent_pod_widget.dart';
import 'table_painter.dart';

class GameTableWidget extends StatefulWidget {
  final PublicGameState? gameState;
  final String myPlayerId;
  final VoidCallback? onDrawRequested;
  final CardAnimationEvent? lastAnimation;
  final Map<String, String> playerReactions;

  const GameTableWidget({
    super.key,
    required this.gameState,
    required this.myPlayerId,
    this.onDrawRequested,
    this.lastAnimation,
    this.playerReactions = const {},
  });

  @override
  State<GameTableWidget> createState() => _GameTableWidgetState();
}

class _GameTableWidgetState extends State<GameTableWidget>
    with SingleTickerProviderStateMixin {
  late final AnimationController _pulseController;
  late final Animation<double> _pulseAnimation;

  @override
  void initState() {
    super.initState();
    _pulseController = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 2600),
    )..repeat(reverse: true);

    _pulseAnimation = Tween<double>(begin: 0.88, end: 1.08).animate(
      CurvedAnimation(parent: _pulseController, curve: Curves.easeInOutSine),
    );
  }

  @override
  void dispose() {
    _pulseController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final state = widget.gameState;
    final activeColor = state?.activeColor;
    final isMyTurn = state?.currentTurnPlayerId == widget.myPlayerId;
    final canDrawNow = isMyTurn && state?.turnPhase == TurnPhase.cardAction;

    final opponents = state?.players
            .where((p) => p.id != widget.myPlayerId && p.status != PlayerStatus.withdrawn)
            .toList() ??
        [];

    final me = state?.players.firstWhere(
      (p) => p.id == widget.myPlayerId,
      orElse: () => const PublicPlayer(
        id: '',
        name: 'أنت',
        avatar: '👤',
        cardCount: 0,
        isHost: false,
        isReady: true,
        isTurn: false,
        status: PlayerStatus.active,
        calledLastCard: false,
      ),
    );

    return LayoutBuilder(
      builder: (context, constraints) {
        final w = constraints.maxWidth;
        final h = constraints.maxHeight;
        final cx = w / 2;
        final cy = h / 2;

        final isNarrow = w < 600;
        final scaleFactor = (math.min(w / 880, h / 480)).clamp(0.65, 1.15);
        final ringRadius = (math.min(w * 0.22, 105.0 * scaleFactor)).clamp(55.0, 110.0);
        final cardW = 74.0 * scaleFactor;
        final cardH = 108.0 * scaleFactor;
        final gap = 20.0 * scaleFactor;
        final cardsCenterY = cy - 10;

        return Stack(
          children: [
            // 1. Table Canvas (Oval Felt, Leather Rim, Active Color Aura)
            Positioned.fill(
              child: AnimatedBuilder(
                animation: _pulseAnimation,
                builder: (context, child) {
                  return CustomPaint(
                    size: Size(w, h),
                    painter: TablePainter(
                      activeColor: activeColor,
                      pulseAlpha: _pulseAnimation.value,
                    ),
                  );
                },
              ),
            ),

            // 2. Central Direction Indicator Ring (Centered at cx, cardsCenterY)
            Positioned(
              left: cx - ringRadius,
              top: cardsCenterY - ringRadius,
              child: DirectionIndicator(
                playDirection: state?.playDirection ?? 1,
                radius: ringRadius,
                color: activeColor?.displayColor ?? AppColors.gold,
              ),
            ),

            // 3. Center Table Decks (Draw Deck on Left, Discard Pile on Right)
            // Draw Deck
            Positioned(
              left: cx - cardW - (gap / 2),
              top: cardsCenterY - (cardH / 2),
              child: DrawDeckWidget(
                count: state?.drawDeckCount ?? 108,
                canDrawNow: canDrawNow,
                onDrawRequested: widget.onDrawRequested,
                cardWidth: cardW,
                cardHeight: cardH,
              ),
            ),

            // Discard Pile (Top Card)
            Positioned(
              left: cx + (gap / 2),
              top: cardsCenterY - (cardH / 2),
              child: DiscardPileWidget(
                topCard: state?.topCard,
                count: state?.discardPileCount ?? 0,
                activeColor: activeColor,
                cardWidth: cardW,
                cardHeight: cardH,
              ),
            ),

            // 4. Direction Label Badge (Below cards & count labels)
            Positioned(
              left: 0,
              right: 0,
              top: cardsCenterY + (cardH / 2) + 36,
              child: Center(
                child: Container(
                  padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 3.5),
                  decoration: BoxDecoration(
                    color: const Color(0xDD0C071D),
                    borderRadius: BorderRadius.circular(12),
                    border: Border.all(
                      color: (state?.playDirection ?? 1) == 1
                          ? AppColors.accentEmerald.withAlpha(120)
                          : AppColors.accentAmber.withAlpha(120),
                      width: 1,
                    ),
                  ),
                  child: Text(
                    (state?.playDirection ?? 1) == 1
                        ? 'اتجاه اللعب: مع عقارب الساعة ↻'
                        : 'اتجاه اللعب: عكس عقارب الساعة ↺',
                    style: TextStyle(
                      fontSize: math.max(9, 11 * scaleFactor),
                      fontWeight: FontWeight.bold,
                      color: (state?.playDirection ?? 1) == 1
                          ? AppColors.accentEmerald
                          : AppColors.accentAmber,
                      fontFamily: 'Cairo',
                    ),
                  ),
                ),
              ),
            ),

            // 5. Opponents Arc Layout
            if (opponents.isNotEmpty) ..._buildOpponentPods(opponents, w, h, scaleFactor, state?.currentTurnPlayerId),

            // 6. Local Player Turn Bottom Banner (Above hand)
            if (isMyTurn)
              Positioned(
                left: 0,
                right: 0,
                bottom: 12,
                child: Center(
                  child: Container(
                    padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 4),
                    decoration: BoxDecoration(
                      color: const Color(0xFF064E3B).withAlpha(220),
                      borderRadius: BorderRadius.circular(16),
                      border: Border.all(color: AppColors.accentEmerald, width: 1.2),
                      boxShadow: [
                        BoxShadow(
                          color: AppColors.accentEmerald.withAlpha(100),
                          blurRadius: 12,
                        ),
                      ],
                    ),
                    child: const Text(
                      '🌟 دورك الآن — اختر ورقة أو اسحب',
                      style: TextStyle(
                        fontSize: 11,
                        fontWeight: FontWeight.bold,
                        color: Color(0xFFECFDF5),
                        fontFamily: 'Cairo',
                      ),
                    ),
                  ),
                ),
              ),

            // 7. Local Player Pod (Bottom Left)
            if (me != null)
              Positioned(
                left: isNarrow ? 12 : 24,
                bottom: 12,
                child: Stack(
                  clipBehavior: Clip.none,
                  children: [
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
                      decoration: BoxDecoration(
                        color: isMyTurn
                            ? const Color(0xFF063327).withAlpha(220)
                            : AppColors.surface.withAlpha(200),
                        borderRadius: BorderRadius.circular(16),
                        border: Border.all(
                          color: isMyTurn ? AppColors.accentEmerald : AppColors.surfaceBorder,
                          width: isMyTurn ? 2 : 1,
                        ),
                      ),
                      child: Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Container(
                            width: 28,
                            height: 28,
                            decoration: BoxDecoration(
                              shape: BoxShape.circle,
                              color: isMyTurn ? const Color(0xFF044A36) : AppColors.surfaceElevated,
                            ),
                            alignment: Alignment.center,
                            child: const Text('⭐', style: TextStyle(fontSize: 14)),
                          ),
                          const SizedBox(width: 6),
                          Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              Text(
                                '${me.name} (أنت)',
                                style: TextStyle(
                                  fontSize: 11,
                                  fontWeight: FontWeight.bold,
                                  color: isMyTurn ? AppColors.accentEmerald : Colors.white,
                                  fontFamily: 'Cairo',
                                ),
                              ),
                              Text(
                                isMyTurn ? '🌟 دورك' : '${me.cardCount} أوراق',
                                style: TextStyle(
                                  fontSize: 9,
                                  color: isMyTurn ? AppColors.accentEmerald : AppColors.accentSky,
                                  fontFamily: 'Cairo',
                                ),
                              ),
                            ],
                          ),
                        ],
                      ),
                    ),
                    if (widget.playerReactions[widget.myPlayerId] != null)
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
                                    ],
                                  ),
                                  child: Text(
                                    widget.playerReactions[widget.myPlayerId]!,
                                    style: const TextStyle(fontSize: 22),
                                  ),
                                ),
                              );
                            },
                          ),
                        ),
                      ),
                  ],
                ),
              ),
          ],
        );
      },
    );
  }

  List<Widget> _buildOpponentPods(
    List<PublicPlayer> opponents,
    double w,
    double h,
    double scaleFactor,
    String? currentTurnPlayerId,
  ) {
    final count = opponents.length;
    final rx = math.min(w * 0.38, (w / 2) - 65 * scaleFactor);
    final ry = math.min(h * 0.32, (h / 2) - 55 * scaleFactor);
    final cx = w / 2;
    final cy = h / 2;

    // Realistic table cards, slightly smaller than local player's 76x112 hand cards
    final oppCardW = (50.0 * scaleFactor).clamp(36.0, 54.0);
    final oppCardH = (74.0 * scaleFactor).clamp(52.0, 80.0);

    final widgets = <Widget>[];

    for (var i = 0; i < count; i++) {
      final p = opponents[i];
      final isTurn = p.id == currentTurnPlayerId;
      final isEliminated = p.status == PlayerStatus.eliminated;

      // Elliptical arc angle from left to right across top half
      final angle = math.pi * (1.0 - (i + 0.5) / count);
      final px = cx + rx * math.cos(angle);
      final py = cy - ry * math.sin(angle) - 12;

      widgets.add(
        Positioned(
          left: px,
          top: py - 20,
          child: FractionalTranslation(
            translation: const Offset(-0.5, 0.0),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.center,
              children: [
                // 1. Clean Player Name & Info Pod (At the table outer rim)
                OpponentPodWidget(
                  player: p,
                  isTurn: isTurn,
                  reactionEmoji: widget.playerReactions[p.id],
                ),

                // 2. Realistic Face-Down Playing Cards lying on the table felt
                if (!isEliminated && p.cardCount > 0) ...[
                  const SizedBox(height: 5),
                  CardFanWidget(
                    cardCount: p.cardCount,
                    cardWidth: oppCardW,
                    cardHeight: oppCardH,
                    showCountBadge: true,
                    isTurn: isTurn,
                    calledLastCard: p.calledLastCard,
                  ),
                ],
              ],
            ),
          ),
        ),
      );
    }

    return widgets;
  }
}
