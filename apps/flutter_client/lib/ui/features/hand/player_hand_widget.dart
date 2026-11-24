import 'package:flutter/material.dart';
import '../../../domain/engine/game_rules.dart';
import '../../../domain/models/cards.dart';
import '../../../domain/models/game_state.dart';
import '../../core/app_colors.dart';
import '../table/card_widget.dart';
import 'color_picker_dialog.dart';

class PlayerHandWidget extends StatelessWidget {
  final PublicGameState? gameState;
  final PlayerPrivateState? privateState;
  final bool isMyTurn;
  final void Function(String cardId, ChosenColor? chosenColor, bool declareLastCard) onPlayCard;
  final VoidCallback onDrawCard;
  final VoidCallback onPassTurn;
  final VoidCallback onCallLastCard;

  const PlayerHandWidget({
    super.key,
    required this.gameState,
    required this.privateState,
    required this.isMyTurn,
    required this.onPlayCard,
    required this.onDrawCard,
    required this.onPassTurn,
    required this.onCallLastCard,
  });

  @override
  Widget build(BuildContext context) {
    final rawHand = privateState?.hand ?? [];
    final hand = List<CardModel>.from(rawHand)..sort((a, b) {
      const colorOrder = {
        CardColor.red: 0,
        CardColor.blue: 1,
        CardColor.green: 2,
        CardColor.yellow: 3,
        CardColor.wild: 4,
      };
      final cA = colorOrder[a.color] ?? 5;
      final cB = colorOrder[b.color] ?? 5;
      if (cA != cB) return cA.compareTo(cB);

      const typeOrder = {
        CardType.number: 0,
        CardType.skip: 1,
        CardType.reverse: 2,
        CardType.draw2: 3,
        CardType.wild: 4,
        CardType.wild4: 5,
      };
      final tA = typeOrder[a.type] ?? 6;
      final tB = typeOrder[b.type] ?? 6;
      if (tA != tB) return tA.compareTo(tB);

      return (a.value ?? 0).compareTo(b.value ?? 0);
    });

    final topCard = gameState?.topCard;
    final activeColor = gameState?.activeColor;
    final isCardPhase = isMyTurn && gameState?.turnPhase == TurnPhase.cardAction;
    final hasDrawn = privateState?.hasDrawnThisTurn ?? false;

    final hasAnyPlayable = hand.any(
      (c) => topCard != null && activeColor != null
          ? GameRules.canPlayCard(c, topCard, activeColor)
          : false,
    );

    return Container(
      decoration: BoxDecoration(
        color: isMyTurn
            ? const Color(0xEE061C14)
            : const Color(0xEE09071A),
        border: Border(
          top: BorderSide(
            color: isMyTurn ? AppColors.accentEmerald.withAlpha(120) : AppColors.surfaceBorder,
            width: 1.5,
          ),
        ),
        boxShadow: const [
          BoxShadow(
            color: Colors.black,
            blurRadius: 16,
            offset: Offset(0, -4),
          ),
        ],
      ),
      padding: const EdgeInsets.only(top: 8, bottom: 12),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          // Hand Action Bar
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 16),
            child: Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                // Left: Card count and Last card call
                Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Text(
                      'أوراقك: ${hand.length}',
                      style: const TextStyle(
                        fontSize: 12,
                        fontWeight: FontWeight.bold,
                        color: AppColors.textSecondary,
                        fontFamily: 'Cairo',
                      ),
                    ),
                    if (hand.length == 1) ...[
                      const SizedBox(width: 10),
                      ElevatedButton(
                        onPressed: onCallLastCard,
                        style: ElevatedButton.styleFrom(
                          backgroundColor: AppColors.red,
                          foregroundColor: Colors.white,
                          padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 4),
                          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                        ),
                        child: const Text(
                          '«باقي وحدة!» 🔥',
                          style: TextStyle(fontSize: 11, fontWeight: FontWeight.w900, fontFamily: 'Cairo'),
                        ),
                      ),
                    ],
                  ],
                ),

                // Center: Guidance
                if (isCardPhase)
                  if (!hasDrawn && !hasAnyPlayable)
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 3),
                      decoration: BoxDecoration(
                        color: AppColors.accentAmber.withAlpha(40),
                        borderRadius: BorderRadius.circular(12),
                        border: Border.all(color: AppColors.accentAmber, width: 1),
                      ),
                      child: const Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Icon(Icons.info_outline, size: 14, color: AppColors.accentAmber),
                          SizedBox(width: 4),
                          Text(
                            'لا تملك ورقة مطابقة! اضغط على «اسحب ورقة»',
                            style: TextStyle(
                              fontSize: 10,
                              fontWeight: FontWeight.bold,
                              color: AppColors.accentAmber,
                              fontFamily: 'Cairo',
                            ),
                          ),
                        ],
                      ),
                    ),

                // Right: Action Buttons (Draw / Pass)
                Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    if (isCardPhase && !hasDrawn)
                      ElevatedButton.icon(
                        onPressed: onDrawCard,
                        icon: const Icon(Icons.add_circle_outline, size: 14),
                        label: const Text('اسحب ورقة'),
                        style: ElevatedButton.styleFrom(
                          backgroundColor: const Color(0xFF0284C7),
                          foregroundColor: Colors.white,
                          padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
                          textStyle: const TextStyle(fontSize: 11, fontWeight: FontWeight.bold, fontFamily: 'Cairo'),
                          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                        ),
                      ),
                    if (isCardPhase && hasDrawn) ...[
                      ElevatedButton.icon(
                        onPressed: onPassTurn,
                        icon: const Icon(Icons.skip_next, size: 14),
                        label: const Text('تمرير الدور'),
                        style: ElevatedButton.styleFrom(
                          backgroundColor: const Color(0xFF475569),
                          foregroundColor: Colors.white,
                          padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
                          textStyle: const TextStyle(fontSize: 11, fontWeight: FontWeight.bold, fontFamily: 'Cairo'),
                          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                        ),
                      ),
                    ],
                  ],
                ),
              ],
            ),
          ),

          const SizedBox(height: 6),

          // Symmetrically Centered, Scrollable List of Hand Cards
          SizedBox(
            height: 120,
            child: hand.isEmpty
                ? const Center(
                    child: Text(
                      'لا توجد أوراق في يدك',
                      style: TextStyle(color: AppColors.textMuted, fontSize: 12, fontFamily: 'Cairo'),
                    ),
                  )
                : Center(
                    child: SingleChildScrollView(
                      scrollDirection: Axis.horizontal,
                      padding: const EdgeInsets.symmetric(horizontal: 16),
                      child: Row(
                        mainAxisSize: MainAxisSize.min,
                        mainAxisAlignment: MainAxisAlignment.center,
                        children: hand.map((card) {
                          final isPlayable = isCardPhase &&
                              topCard != null &&
                              activeColor != null &&
                              GameRules.canPlayCard(card, topCard, activeColor);

                          final isDimmed = isCardPhase && !isPlayable;

                          return Padding(
                            padding: const EdgeInsets.symmetric(horizontal: 4),
                            child: CardWidget(
                              card: card,
                              width: 76,
                              height: 112,
                              isPlayable: isPlayable,
                              isDimmed: isDimmed,
                              onTap: () async {
                                final willHaveOneLeft = hand.length == 2;
                                if (card.color == CardColor.wild ||
                                    card.type == CardType.wild ||
                                    card.type == CardType.wild4) {
                                  final chosen = await ColorPickerDialog.show(context);
                                  if (chosen != null) {
                                    onPlayCard(card.id, chosen, willHaveOneLeft);
                                  }
                                } else {
                                  onPlayCard(card.id, null, willHaveOneLeft);
                                }
                              },
                            ),
                          );
                        }).toList(),
                      ),
                    ),
                  ),
          ),
        ],
      ),
    );
  }
}
