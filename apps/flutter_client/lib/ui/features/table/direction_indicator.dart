import 'dart:math' as math;
import 'package:flutter/material.dart';
import '../../core/app_colors.dart';

class DirectionIndicator extends StatefulWidget {
  final int playDirection; // 1 = clockwise, -1 = counter-clockwise
  final Color color;
  final double radius;

  const DirectionIndicator({
    super.key,
    required this.playDirection,
    this.color = AppColors.gold,
    this.radius = 80,
  });

  @override
  State<DirectionIndicator> createState() => _DirectionIndicatorState();
}

class _DirectionIndicatorState extends State<DirectionIndicator>
    with SingleTickerProviderStateMixin {
  late final AnimationController _controller;

  @override
  void initState() {
    super.initState();
    _controller = AnimationController(
      vsync: this,
      duration: const Duration(seconds: 12),
    )..repeat();
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return AnimatedBuilder(
      animation: _controller,
      builder: (context, child) {
        final angle = widget.playDirection * _controller.value * 2 * math.pi;
        return Transform.rotate(
          angle: angle,
          child: CustomPaint(
            size: Size(widget.radius * 2, widget.radius * 2),
            painter: _DirectionArrowsPainter(
              color: widget.color,
              radius: widget.radius,
            ),
          ),
        );
      },
    );
  }
}

class _DirectionArrowsPainter extends CustomPainter {
  final Color color;
  final double radius;

  _DirectionArrowsPainter({
    required this.color,
    required this.radius,
  });

  @override
  void paint(Canvas canvas, Size size) {
    final center = Offset(size.width / 2, size.height / 2);

    // Delicate ring
    final ringPaint = Paint()
      ..color = color.withAlpha(70)
      ..style = PaintingStyle.stroke
      ..strokeWidth = 1.5;
    canvas.drawCircle(center, radius, ringPaint);

    // 4 Directional Arrows
    final arrowPaint = Paint()
      ..color = color.withAlpha(160)
      ..style = PaintingStyle.fill;

    for (var i = 0; i < 4; i++) {
      final angle = i * math.pi / 2;
      canvas.save();
      canvas.translate(
        center.dx + radius * math.cos(angle),
        center.dy + radius * math.sin(angle),
      );
      canvas.rotate(angle + math.pi / 2);

      final path = Path()
        ..moveTo(-5, -5)
        ..lineTo(7, 0)
        ..lineTo(-5, 5)
        ..close();
      canvas.drawPath(path, arrowPaint);
      canvas.restore();
    }
  }

  @override
  bool shouldRepaint(covariant _DirectionArrowsPainter oldDelegate) {
    return oldDelegate.color != color || oldDelegate.radius != radius;
  }
}
