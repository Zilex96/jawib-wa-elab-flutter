import 'package:flutter/material.dart';
import '../../../domain/models/cards.dart';
import '../../core/app_colors.dart';
import 'card_widget.dart';

class DiscardPileWidget extends StatelessWidget {
  final CardModel? topCard;
  final int count;
  final ChosenColor? activeColor;
  final double cardWidth;
  final double cardHeight;

  const DiscardPileWidget({
    super.key,
    required this.topCard,
    required this.count,
    this.activeColor,
    this.cardWidth = 84,
    this.cardHeight = 122,
  });

  @override
  Widget build(BuildContext context) {
    final auraColor = activeColor?.displayColor ?? AppColors.gold;

    return Column(
      mainAxisSize: MainAxisSize.min,
      children: [
        Stack(
          alignment: Alignment.center,
          children: [
            // Soft active color aura behind discard pile
            Container(
              width: cardWidth * 1.35,
              height: cardHeight * 1.35,
              decoration: BoxDecoration(
                shape: BoxShape.circle,
                boxShadow: [
                  BoxShadow(
                    color: auraColor.withAlpha(80),
                    blurRadius: 36,
                    spreadRadius: 8,
                  ),
                ],
              ),
            ),
            // Top Card
            CardWidget(
              card: topCard,
              width: cardWidth,
              height: cardHeight,
            ),
          ],
        ),
        const SizedBox(height: 8),
        Container(
          padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 2),
          decoration: BoxDecoration(
            color: Colors.black.withAlpha(160),
            borderRadius: BorderRadius.circular(12),
            border: Border.all(color: AppColors.surfaceBorder, width: 1),
          ),
          child: Text(
            '$count ورقة',
            style: const TextStyle(
              fontSize: 11,
              fontWeight: FontWeight.bold,
              color: AppColors.textSecondary,
              fontFamily: 'Cairo',
            ),
          ),
        ),
      ],
    );
  }
}
