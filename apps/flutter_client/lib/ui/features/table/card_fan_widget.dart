import 'dart:math' as math;
import 'package:flutter/material.dart';
import '../../core/app_colors.dart';
import 'card_widget.dart';

/// Renders a realistic fan of face-down playing cards reflecting a player's hand size on the table felt.
class CardFanWidget extends StatelessWidget {
  final int cardCount;
  final double cardWidth;
  final double cardHeight;
  final bool showCountBadge;
  final bool isTurn;
  final bool calledLastCard;

  const CardFanWidget({
    super.key,
    required this.cardCount,
    this.cardWidth = 48.0,
    this.cardHeight = 72.0,
    this.showCountBadge = false,
    this.isTurn = false,
    this.calledLastCard = false,
  });

  String get _countLabelAr {
    if (cardCount == 1) return 'ورقة واحدة';
    if (cardCount == 2) return 'ورقتان';
    if (cardCount >= 3 && cardCount <= 10) return '$cardCount أوراق';
    return '$cardCount ورقة';
  }

  @override
  Widget build(BuildContext context) {
    if (cardCount <= 0) return const SizedBox.shrink();

    // Show up to 7 visible layered cards in the fan
    final visibleCount = math.min(cardCount, 7);
    final maxFanWidth = cardWidth * 1.75;
    final stepX = visibleCount > 1
        ? ((maxFanWidth - cardWidth) / (visibleCount - 1)).clamp(6.0, 16.0)
        : 0.0;
    final totalWidth = cardWidth + (visibleCount - 1) * stepX;

    final cardsStack = SizedBox(
      height: cardHeight + 6,
      width: totalWidth + 4,
      child: Stack(
        clipBehavior: Clip.none,
        alignment: Alignment.centerLeft,
        children: List.generate(visibleCount, (index) {
          // Arc angle from -12 to +12 degrees (-0.20 to +0.20 rad)
          final double angle = visibleCount > 1
              ? (-0.20 + (index / (visibleCount - 1)) * 0.40)
              : 0.0;
          final double offsetX = index * stepX;
          // Arch offset vertically
          final double offsetY = visibleCount > 2
              ? math.sin(index / (visibleCount - 1) * math.pi) * -3.0
              : 0.0;

          return Positioned(
            left: offsetX,
            top: 3 + offsetY,
            child: Transform.rotate(
              angle: angle,
              alignment: Alignment.bottomCenter,
              child: Container(
                decoration: BoxDecoration(
                  borderRadius: BorderRadius.circular(cardWidth * 0.12),
                  boxShadow: [
                    // Felt contact shadow
                    BoxShadow(
                      color: Colors.black.withAlpha(160),
                      blurRadius: 5,
                      offset: const Offset(1.5, 3),
                    ),
                    if (isTurn)
                      BoxShadow(
                        color: AppColors.accentEmerald.withAlpha(140),
                        blurRadius: 10,
                        spreadRadius: 1.5,
                      ),
                  ],
                ),
                child: CardWidget(
                  card: null, // Card back
                  width: cardWidth,
                  height: cardHeight,
                ),
              ),
            ),
          );
        }),
      ),
    );

    if (!showCountBadge) {
      return cardsStack;
    }

    return Column(
      mainAxisSize: MainAxisSize.min,
      crossAxisAlignment: CrossAxisAlignment.center,
      children: [
        cardsStack,
        const SizedBox(height: 3.5),
        _buildCountBadge(),
      ],
    );
  }

  Widget _buildCountBadge() {
    if (calledLastCard && cardCount == 1) {
      return Container(
        padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 2),
        decoration: BoxDecoration(
          color: const Color(0xFFDC2626),
          borderRadius: BorderRadius.circular(10),
          border: Border.all(color: Colors.white, width: 1.2),
          boxShadow: [
            BoxShadow(
              color: Colors.red.withAlpha(180),
              blurRadius: 8,
              spreadRadius: 1,
            ),
          ],
        ),
        child: const Text(
          '🚨 باقي وحدة!',
          style: TextStyle(
            fontSize: 9.5,
            fontWeight: FontWeight.w900,
            color: Colors.white,
            fontFamily: 'Cairo',
          ),
        ),
      );
    }

    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 1.5),
      decoration: BoxDecoration(
        color: isTurn
            ? const Color(0xFF064E3B).withAlpha(240)
            : const Color(0xFF0F172A).withAlpha(230),
        borderRadius: BorderRadius.circular(10),
        border: Border.all(
          color: isTurn
              ? AppColors.accentEmerald
              : AppColors.gold.withAlpha(160),
          width: 1,
        ),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withAlpha(140),
            blurRadius: 4,
            offset: const Offset(0, 2),
          ),
        ],
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(
            Icons.style,
            size: 9.5,
            color: isTurn ? AppColors.accentEmerald : AppColors.gold,
          ),
          const SizedBox(width: 3),
          Text(
            _countLabelAr,
            style: TextStyle(
              fontSize: 9,
              fontWeight: FontWeight.bold,
              color: isTurn ? AppColors.accentEmerald : Colors.white,
              fontFamily: 'Cairo',
            ),
          ),
        ],
      ),
    );
  }
}
