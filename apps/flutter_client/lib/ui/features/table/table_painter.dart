import 'package:flutter/material.dart';
import '../../../domain/models/cards.dart';
import '../../core/app_colors.dart';

class TablePainter extends CustomPainter {
  final ChosenColor? activeColor;
  final double pulseAlpha;

  TablePainter({
    this.activeColor,
    this.pulseAlpha = 1.0,
  });

  @override
  void paint(Canvas canvas, Size size) {
    final w = size.width;
    final h = size.height;
    if (w <= 0 || h <= 0) return;

    final isPortrait = h > w;
    final ew = isPortrait ? w * 0.96 : w * 0.92;
    final eh = isPortrait ? h * 0.88 : h * 0.82;
    final center = Offset(w / 2, h / 2);

    // 1. Deep Room Drop Shadow
    final shadowPaint = Paint()
      ..color = Colors.black.withAlpha(220)
      ..maskFilter = const MaskFilter.blur(BlurStyle.normal, 18);
    canvas.drawOval(Rect.fromCenter(center: center + const Offset(0, 8), width: ew, height: eh), shadowPaint);

    // 2. Outer Padded Leather / Rosewood Rim
    final rimRect = Rect.fromCenter(center: center, width: ew * 0.97, height: eh * 0.96);
    final rimGradient = RadialGradient(
      center: Alignment.center,
      radius: 0.95,
      colors: const [
        Color(0xFF1E1728),
        Color(0xFF140F1D),
        Color(0xFF09060E),
      ],
    );
    final rimPaint = Paint()..shader = rimGradient.createShader(rimRect);
    canvas.drawOval(rimRect, rimPaint);

    // Outer golden bevel stitch
    final outerStitchPaint = Paint()
      ..color = AppColors.gold.withAlpha(80)
      ..style = PaintingStyle.stroke
      ..strokeWidth = 1.6;
    canvas.drawOval(rimRect, outerStitchPaint);

    // 3. Inner Deep Velvet Felt Surface with Radial Spotlight
    final feltRect = Rect.fromCenter(center: center, width: ew * 0.92, height: eh * 0.90);
    final feltGradient = RadialGradient(
      center: Alignment.center,
      radius: 0.75,
      colors: const [
        Color(0xFF0A4F38), // Glowing center velvet
        Color(0xFF063B2A), // Mid velvet
        Color(0xFF032419), // Deep shadow edge
      ],
      stops: const [0.0, 0.55, 1.0],
    );
    final feltPaint = Paint()..shader = feltGradient.createShader(feltRect);
    canvas.drawOval(feltRect, feltPaint);

    // Inner felt brass border
    final feltBorderPaint = Paint()
      ..color = const Color(0xFFD4AF37).withAlpha(120)
      ..style = PaintingStyle.stroke
      ..strokeWidth = 1.8;
    canvas.drawOval(feltRect, feltBorderPaint);

    // 4. Dynamic Active Color Illumination
    if (activeColor != null) {
      final color = activeColor!.displayColor;

      // Outer room ambient halo
      final haloPaint = Paint()
        ..color = color.withAlpha((24 * pulseAlpha).round())
        ..maskFilter = const MaskFilter.blur(BlurStyle.normal, 28);
      canvas.drawOval(Rect.fromCenter(center: center, width: ew * 1.02, height: eh * 1.02), haloPaint);

      // Velvet surface illumination
      final feltGlowPaint = Paint()
        ..color = color.withAlpha((32 * pulseAlpha).round())
        ..maskFilter = const MaskFilter.blur(BlurStyle.normal, 36);
      canvas.drawOval(Rect.fromCenter(center: center, width: ew * 0.88, height: eh * 0.86), feltGlowPaint);

      // Inner radiant core
      final corePaint = Paint()
        ..color = color.withAlpha((20 * pulseAlpha).round())
        ..maskFilter = const MaskFilter.blur(BlurStyle.normal, 44);
      canvas.drawOval(Rect.fromCenter(center: center, width: ew * 0.60, height: eh * 0.56), corePaint);

      // Multi-layer glowing rim
      final midRimLine = Paint()
        ..color = color.withAlpha((90 * pulseAlpha).round())
        ..style = PaintingStyle.stroke
        ..strokeWidth = 2.4;
      canvas.drawOval(feltRect, midRimLine);

      final innerHairline = Paint()
        ..color = color.withAlpha((180 * pulseAlpha).round())
        ..style = PaintingStyle.stroke
        ..strokeWidth = 1.2;
      canvas.drawOval(feltRect, innerHairline);
    }

    // 5. Watermark Logo: "جاوب والعب"
    final watermarkPainter = TextPainter(
      text: TextSpan(
        text: 'جاوب والعب',
        style: TextStyle(
          color: Colors.white.withAlpha(24),
          fontSize: (isPortrait ? w * 0.08 : h * 0.07).clamp(16.0, 36.0),
          fontWeight: FontWeight.w900,
          fontFamily: 'Cairo',
          letterSpacing: 2.2,
          shadows: [
            Shadow(
              color: Colors.black.withAlpha(120),
              blurRadius: 4,
              offset: const Offset(0, 2),
            ),
          ],
        ),
      ),
      textAlign: TextAlign.center,
      textDirection: TextDirection.rtl,
    )..layout();

    final watermarkOffset = Offset(
      center.dx - watermarkPainter.width / 2,
      center.dy - (isPortrait ? h * 0.18 : h * 0.22) - watermarkPainter.height / 2,
    );
    watermarkPainter.paint(canvas, watermarkOffset);
  }

  @override
  bool shouldRepaint(covariant TablePainter oldDelegate) {
    return oldDelegate.activeColor != activeColor ||
        oldDelegate.pulseAlpha != pulseAlpha;
  }
}
