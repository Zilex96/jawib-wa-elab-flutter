import 'package:flutter/material.dart';
import '../../core/app_colors.dart';
import 'card_widget.dart';

class DrawDeckWidget extends StatefulWidget {
  final int count;
  final bool canDrawNow;
  final VoidCallback? onDrawRequested;
  final double cardWidth;
  final double cardHeight;

  const DrawDeckWidget({
    super.key,
    required this.count,
    required this.canDrawNow,
    this.onDrawRequested,
    this.cardWidth = 84,
    this.cardHeight = 122,
  });

  @override
  State<DrawDeckWidget> createState() => _DrawDeckWidgetState();
}

class _DrawDeckWidgetState extends State<DrawDeckWidget>
    with SingleTickerProviderStateMixin {
  late final AnimationController _bobController;
  late final Animation<double> _bobAnimation;
  bool _isHovered = false;

  @override
  void initState() {
    super.initState();
    _bobController = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 700),
    )..repeat(reverse: true);

    _bobAnimation = Tween<double>(begin: 0.0, end: -8.0).animate(
      CurvedAnimation(parent: _bobController, curve: Curves.easeInOutSine),
    );
  }

  @override
  void dispose() {
    _bobController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Column(
      mainAxisSize: MainAxisSize.min,
      children: [
        Stack(
          clipBehavior: Clip.none,
          alignment: Alignment.center,
          children: [
            // Floating prompt positioned above the card
            if (widget.canDrawNow)
              Positioned(
                top: -38,
                child: AnimatedBuilder(
                  animation: _bobAnimation,
                  builder: (context, child) {
                    return Transform.translate(
                      offset: Offset(0, _bobAnimation.value),
                      child: child,
                    );
                  },
                  child: GestureDetector(
                    onTap: widget.onDrawRequested,
                    child: Container(
                      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 4),
                      decoration: BoxDecoration(
                        gradient: const LinearGradient(
                          colors: [Color(0xFF0284C7), Color(0xFF0369A1)],
                        ),
                        borderRadius: BorderRadius.circular(16),
                        border: Border.all(color: const Color(0xFF7DD3FC), width: 1.2),
                        boxShadow: [
                          BoxShadow(
                            color: const Color(0xFF0284C7).withAlpha(120),
                            blurRadius: 10,
                            offset: const Offset(0, 2),
                          ),
                        ],
                      ),
                      child: const Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Text(
                            '🎴 اضغط للسحب',
                            style: TextStyle(
                              fontSize: 11,
                              fontWeight: FontWeight.bold,
                              color: Colors.white,
                              fontFamily: 'Cairo',
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                ),
              ),

            // Deck Stack
            MouseRegion(
              cursor: widget.canDrawNow ? SystemMouseCursors.click : SystemMouseCursors.basic,
              onEnter: (_) => setState(() => _isHovered = true),
              onExit: (_) => setState(() => _isHovered = false),
              child: GestureDetector(
                onTap: widget.canDrawNow ? widget.onDrawRequested : null,
                child: Stack(
                  alignment: Alignment.center,
                  children: [
                    // Turn glow aura
                    if (widget.canDrawNow)
                      Container(
                        width: widget.cardWidth * 1.3,
                        height: widget.cardHeight * 1.3,
                        decoration: BoxDecoration(
                          shape: BoxShape.circle,
                          boxShadow: [
                            BoxShadow(
                              color: const Color(0xFF38BDF8).withAlpha(120),
                              blurRadius: 28,
                              spreadRadius: 4,
                            ),
                          ],
                        ),
                      ),

                    // 3D Deck thickness layers
                    Transform.translate(
                      offset: const Offset(-3, 3),
                      child: CardWidget(
                        card: null,
                        width: widget.cardWidth,
                        height: widget.cardHeight,
                      ),
                    ),
                    Transform.translate(
                      offset: const Offset(-1.5, 1.5),
                      child: CardWidget(
                        card: null,
                        width: widget.cardWidth,
                        height: widget.cardHeight,
                      ),
                    ),

                    // Top deck card
                    AnimatedScale(
                      scale: _isHovered && widget.canDrawNow ? 1.05 : 1.0,
                      duration: const Duration(milliseconds: 150),
                      child: CardWidget(
                        card: null,
                        width: widget.cardWidth,
                        height: widget.cardHeight,
                      ),
                    ),
                  ],
                ),
              ),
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
            '${widget.count} ورقة',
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
