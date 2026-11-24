import 'dart:math' as math;
import 'package:flutter/material.dart';
import '../../../domain/models/cards.dart';
import '../../core/app_colors.dart';

class CardWidget extends StatelessWidget {
  final CardModel? card; // null represents Card Back
  final double width;
  final double height;
  final bool isPlayable;
  final bool isDimmed;
  final bool isSelected;
  final VoidCallback? onTap;

  const CardWidget({
    super.key,
    this.card,
    this.width = 86,
    this.height = 126,
    this.isPlayable = false,
    this.isDimmed = false,
    this.isSelected = false,
    this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      onTap: isPlayable ? onTap : null,
      child: AnimatedContainer(
        duration: const Duration(milliseconds: 200),
        curve: Curves.easeOutCubic,
        width: width,
        height: height,
        transform: Matrix4.translationValues(
          0.0,
          isSelected ? -14.0 : (isPlayable ? -4.0 : 0.0),
          0.0,
        ),
        decoration: BoxDecoration(
          borderRadius: BorderRadius.circular(width * 0.1),
          boxShadow: [
            BoxShadow(
              color: isPlayable
                  ? (card?.color.displayColor ?? AppColors.accentEmerald).withAlpha(140)
                  : Colors.black.withAlpha(120),
              blurRadius: isPlayable ? 14 : 6,
              spreadRadius: isPlayable ? 2 : 0,
              offset: const Offset(0, 4),
            ),
          ],
        ),
        child: ClipRRect(
          borderRadius: BorderRadius.circular(width * 0.1),
          child: CustomPaint(
            size: Size(width, height),
            painter: _CardPainter(
              card: card,
              isPlayable: isPlayable,
              isDimmed: isDimmed,
            ),
          ),
        ),
      ),
    );
  }
}

class _CardPainter extends CustomPainter {
  final CardModel? card;
  final bool isPlayable;
  final bool isDimmed;

  _CardPainter({
    required this.card,
    required this.isPlayable,
    required this.isDimmed,
  });

  @override
  void paint(Canvas canvas, Size size) {
    final w = size.width;
    final h = size.height;
    final r = w * 0.1;

    // 1. Draw Card Back
    if (card == null) {
      _paintCardBack(canvas, w, h, r);
      return;
    }

    // 2. Draw Card Face
    _paintCardFace(canvas, w, h, r);

    // 3. Dimming overlay if needed
    if (isDimmed) {
      final dimPaint = Paint()..color = Colors.black.withAlpha(150);
      canvas.drawRRect(RRect.fromRectAndRadius(Rect.fromLTWH(0, 0, w, h), Radius.circular(r)), dimPaint);
    }
  }

  void _paintCardBack(Canvas canvas, double w, double h, double r) {
    // Outer border & fill
    final bgPaint = Paint()..color = const Color(0xFF0F172A);
    final borderPaint = Paint()
      ..color = AppColors.gold
      ..style = PaintingStyle.stroke
      ..strokeWidth = w * 0.035;

    final rect = Rect.fromLTWH(0, 0, w, h);
    final rrect = RRect.fromRectAndRadius(rect, Radius.circular(r));
    canvas.drawRRect(rrect, bgPaint);
    canvas.drawRRect(rrect, borderPaint);

    // Inner patterned oval
    canvas.save();
    canvas.translate(w / 2, h / 2);
    canvas.rotate(-math.pi / 6);

    final ovalRect = Rect.fromCenter(center: Offset.zero, width: w * 0.65, height: h * 0.72);
    final ovalPaint = Paint()..color = const Color(0xFF1E1B4B);
    final ovalStroke = Paint()
      ..color = AppColors.gold
      ..style = PaintingStyle.stroke
      ..strokeWidth = w * 0.025;

    canvas.drawOval(ovalRect, ovalPaint);
    canvas.drawOval(ovalRect, ovalStroke);
    canvas.restore();

    // Arabic brand text
    final textPainter = TextPainter(
      text: TextSpan(
        text: 'جاوب\nوالعب',
        style: TextStyle(
          color: AppColors.gold,
          fontSize: w * 0.16,
          fontWeight: FontWeight.w900,
          height: 1.1,
          fontFamily: 'Cairo',
        ),
      ),
      textAlign: TextAlign.center,
      textDirection: TextDirection.rtl,
    )..layout(maxWidth: w * 0.8);

    textPainter.paint(
      canvas,
      Offset((w - textPainter.width) / 2, (h - textPainter.height) / 2),
    );
  }

  void _paintCardFace(Canvas canvas, double w, double h, double r) {
    final c = card!;
    final baseColor = c.color.displayColor;

    // Card background
    final bgPaint = Paint()..color = baseColor;
    final rrect = RRect.fromRectAndRadius(Rect.fromLTWH(0, 0, w, h), Radius.circular(r));
    canvas.drawRRect(rrect, bgPaint);

    // Inner white border hairline
    final innerBorder = Paint()
      ..color = Colors.white.withAlpha(200)
      ..style = PaintingStyle.stroke
      ..strokeWidth = w * 0.025;
    canvas.drawRRect(
      RRect.fromRectAndRadius(Rect.fromLTWH(2, 2, w - 4, h - 4), Radius.circular(r * 0.9)),
      innerBorder,
    );

    // Center tilted oval
    canvas.save();
    canvas.translate(w / 2, h / 2);
    canvas.rotate(-math.pi / 7);

    final centerOval = Rect.fromCenter(center: Offset.zero, width: w * 0.72, height: h * 0.72);
    final centerOvalPaint = Paint()
      ..color = c.color == CardColor.wild
          ? const Color(0xFF0F172A)
          : Colors.white.withAlpha(240);
    canvas.drawOval(centerOval, centerOvalPaint);
    canvas.restore();

    // Center symbol & Corner symbols
    if (c.color == CardColor.wild || c.type == CardType.wild || c.type == CardType.wild4) {
      _paintWildContent(canvas, w, h, c);
    } else {
      _paintStandardContent(canvas, w, h, c, baseColor);
    }
  }

  void _paintStandardContent(Canvas canvas, double w, double h, CardModel c, Color baseColor) {
    if (c.type == CardType.skip) {
      // 1. Center Skip prohibition symbol
      _paintSkipSymbol(canvas, Offset(w / 2, h / 2), w * 0.22, baseColor, w * 0.055);

      // Top-left mini symbol
      _paintSkipSymbol(canvas, Offset(w * 0.14, h * 0.11), w * 0.07, Colors.white, w * 0.022);

      // Bottom-right mini symbol
      _paintSkipSymbol(canvas, Offset(w - w * 0.14, h - h * 0.11), w * 0.07, Colors.white, w * 0.022);
      return;
    }

    if (c.type == CardType.reverse) {
      // 2. Center Reverse arrows symbol
      _paintReverseSymbol(canvas, Offset(w / 2, h / 2), w * 0.38, baseColor, w * 0.045);

      // Top-left mini symbol
      _paintReverseSymbol(canvas, Offset(w * 0.14, h * 0.11), w * 0.13, Colors.white, w * 0.02);

      // Bottom-right mini symbol
      _paintReverseSymbol(canvas, Offset(w - w * 0.14, h - h * 0.11), w * 0.13, Colors.white, w * 0.02);
      return;
    }

    final label = c.type == CardType.number ? '${c.value ?? 0}' : '+2';
    final isDraw2 = c.type == CardType.draw2;

    // Center symbol with slight drop shadow
    final centerSpan = TextSpan(
      text: label,
      style: TextStyle(
        color: baseColor,
        fontSize: isDraw2 ? w * 0.44 : w * 0.52,
        fontWeight: FontWeight.w900,
        fontFamily: 'Cairo',
        shadows: [
          Shadow(
            color: Colors.black.withAlpha(40),
            blurRadius: 4,
            offset: const Offset(1, 2),
          ),
        ],
      ),
    );

    final centerPainter = TextPainter(
      text: centerSpan,
      textAlign: TextAlign.center,
      textDirection: TextDirection.ltr,
    )..layout();

    final centerOffset = Offset((w - centerPainter.width) / 2, (h - centerPainter.height) / 2);
    centerPainter.paint(canvas, centerOffset);

    // If digit 6 or 9, paint clear underline so it's unambiguous
    if (c.type == CardType.number && (c.value == 6 || c.value == 9)) {
      final lineY = centerOffset.dy + centerPainter.height - 2;
      canvas.drawLine(
        Offset(centerOffset.dx + 4, lineY),
        Offset(centerOffset.dx + centerPainter.width - 4, lineY),
        Paint()
          ..color = baseColor
          ..strokeWidth = w * 0.035
          ..strokeCap = StrokeCap.round,
      );
    }

    // Corner mini-symbols (top-left & bottom-right)
    final cornerSpan = TextSpan(
      text: label,
      style: TextStyle(
        color: Colors.white,
        fontSize: isDraw2 ? w * 0.17 : w * 0.19,
        fontWeight: FontWeight.w900,
        fontFamily: 'Cairo',
      ),
    );

    final cornerPainter = TextPainter(
      text: cornerSpan,
      textAlign: TextAlign.center,
      textDirection: TextDirection.ltr,
    )..layout();

    cornerPainter.paint(canvas, Offset(w * 0.08, h * 0.06));

    // Bottom-right rotated 180° around its center
    final cornerCenter = Offset(w - w * 0.08 - cornerPainter.width / 2, h - h * 0.06 - cornerPainter.height / 2);
    canvas.save();
    canvas.translate(cornerCenter.dx, cornerCenter.dy);
    canvas.rotate(math.pi);
    cornerPainter.paint(canvas, Offset(-cornerPainter.width / 2, -cornerPainter.height / 2));
    canvas.restore();
  }

  void _paintSkipSymbol(Canvas canvas, Offset center, double radius, Color color, double strokeWidth) {
    final strokePaint = Paint()
      ..color = color
      ..style = PaintingStyle.stroke
      ..strokeWidth = strokeWidth;

    canvas.drawCircle(center, radius, strokePaint);

    // Diagonal slash (from top-left to bottom-right at 45 degrees)
    final d = radius * 0.7071;
    canvas.drawLine(
      Offset(center.dx - d, center.dy + d),
      Offset(center.dx + d, center.dy - d),
      strokePaint,
    );
  }

  void _paintReverseSymbol(Canvas canvas, Offset center, double size, Color color, double strokeWidth) {
    final strokePaint = Paint()
      ..color = color
      ..style = PaintingStyle.stroke
      ..strokeWidth = strokeWidth
      ..strokeCap = StrokeCap.round;
    final fillPaint = Paint()
      ..color = color
      ..style = PaintingStyle.fill;

    final half = size / 2;
    final gap = size * 0.26;
    final arrowHeadSize = size * 0.28;

    // Top arrow pointing Right
    final yTop = center.dy - gap;
    canvas.drawLine(
      Offset(center.dx - half, yTop),
      Offset(center.dx + half - arrowHeadSize * 0.4, yTop),
      strokePaint,
    );
    final topHead = Path()
      ..moveTo(center.dx + half + strokeWidth * 0.5, yTop)
      ..lineTo(center.dx + half - arrowHeadSize, yTop - arrowHeadSize * 0.9)
      ..lineTo(center.dx + half - arrowHeadSize, yTop + arrowHeadSize * 0.9)
      ..close();
    canvas.drawPath(topHead, fillPaint);

    // Bottom arrow pointing Left
    final yBottom = center.dy + gap;
    canvas.drawLine(
      Offset(center.dx + half, yBottom),
      Offset(center.dx - half + arrowHeadSize * 0.4, yBottom),
      strokePaint,
    );
    final bottomHead = Path()
      ..moveTo(center.dx - half - strokeWidth * 0.5, yBottom)
      ..lineTo(center.dx - half + arrowHeadSize, yBottom - arrowHeadSize * 0.9)
      ..lineTo(center.dx - half + arrowHeadSize, yBottom + arrowHeadSize * 0.9)
      ..close();
    canvas.drawPath(bottomHead, fillPaint);
  }

  void _paintWildContent(Canvas canvas, double w, double h, CardModel c) {
    final isDraw4 = c.type == CardType.wild4;

    // Draw 4-color segmented circle/diamond in center
    final cx = w / 2;
    final cy = h / 2;
    final radius = w * 0.28;

    final colors = [
      AppColors.red,
      AppColors.blue,
      AppColors.yellow,
      AppColors.green,
    ];

    for (var i = 0; i < 4; i++) {
      final sweepPaint = Paint()..color = colors[i];
      canvas.drawArc(
        Rect.fromCircle(center: Offset(cx, cy), radius: radius),
        (i * math.pi / 2) - math.pi / 4,
        math.pi / 2,
        true,
        sweepPaint,
      );
    }

    // Center text (+4 or WILD)
    final label = isDraw4 ? '+4' : 'W';
    final textSpan = TextSpan(
      text: label,
      style: TextStyle(
        color: Colors.white,
        fontSize: isDraw4 ? w * 0.38 : w * 0.32,
        fontWeight: FontWeight.w900,
        fontFamily: 'Cairo',
        shadows: const [
          Shadow(color: Colors.black, blurRadius: 6, offset: Offset(1, 1)),
        ],
      ),
    );

    final centerPainter = TextPainter(
      text: textSpan,
      textAlign: TextAlign.center,
      textDirection: TextDirection.ltr,
    )..layout();

    centerPainter.paint(
      canvas,
      Offset(cx - centerPainter.width / 2, cy - centerPainter.height / 2),
    );

    // Corner marks
    final cornerSpan = TextSpan(
      text: label,
      style: TextStyle(
        color: Colors.white,
        fontSize: w * 0.18,
        fontWeight: FontWeight.w900,
        fontFamily: 'Cairo',
      ),
    );

    final cornerPainter = TextPainter(
      text: cornerSpan,
      textAlign: TextAlign.center,
      textDirection: TextDirection.ltr,
    )..layout();

    cornerPainter.paint(canvas, Offset(w * 0.08, h * 0.06));

    // Bottom-right rotated 180° around its center
    final cornerCenter = Offset(w - w * 0.08 - cornerPainter.width / 2, h - h * 0.06 - cornerPainter.height / 2);
    canvas.save();
    canvas.translate(cornerCenter.dx, cornerCenter.dy);
    canvas.rotate(math.pi);
    cornerPainter.paint(canvas, Offset(-cornerPainter.width / 2, -cornerPainter.height / 2));
    canvas.restore();
  }

  @override
  bool shouldRepaint(covariant _CardPainter oldDelegate) {
    return oldDelegate.card != card ||
        oldDelegate.isPlayable != isPlayable ||
        oldDelegate.isDimmed != isDimmed;
  }
}
