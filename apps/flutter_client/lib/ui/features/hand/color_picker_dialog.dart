import 'package:flutter/material.dart';
import '../../../domain/models/cards.dart';
import '../../core/app_colors.dart';

class ColorPickerDialog extends StatefulWidget {
  const ColorPickerDialog({super.key});

  static Future<ChosenColor?> show(BuildContext context) {
    return showDialog<ChosenColor>(
      context: context,
      barrierDismissible: true,
      builder: (context) => const ColorPickerDialog(),
    );
  }

  @override
  State<ColorPickerDialog> createState() => _ColorPickerDialogState();
}

class _ColorPickerDialogState extends State<ColorPickerDialog> {
  ChosenColor? _selectedColor;

  static const _colorData = [
    (
      color: ChosenColor.red,
      name: 'أحمر',
      displayColor: Color(0xFFEF4444),
      gradient: LinearGradient(
        colors: [Color(0xFFEF4444), Color(0xFFB91C1C)],
        begin: Alignment.topLeft,
        end: Alignment.bottomRight,
      ),
      emoji: '🔴',
    ),
    (
      color: ChosenColor.blue,
      name: 'أزرق',
      displayColor: Color(0xFF3B82F6),
      gradient: LinearGradient(
        colors: [Color(0xFF3B82F6), Color(0xFF1D4ED8)],
        begin: Alignment.topLeft,
        end: Alignment.bottomRight,
      ),
      emoji: '🔵',
    ),
    (
      color: ChosenColor.green,
      name: 'أخضر',
      displayColor: Color(0xFF10B981),
      gradient: LinearGradient(
        colors: [Color(0xFF10B981), Color(0xFF047857)],
        begin: Alignment.topLeft,
        end: Alignment.bottomRight,
      ),
      emoji: '🟢',
    ),
    (
      color: ChosenColor.yellow,
      name: 'أصفر',
      displayColor: Color(0xFFF59E0B),
      gradient: LinearGradient(
        colors: [Color(0xFFF59E0B), Color(0xFFB45309)],
        begin: Alignment.topLeft,
        end: Alignment.bottomRight,
      ),
      emoji: '🟡',
    ),
  ];

  @override
  Widget build(BuildContext context) {
    final selectedOpt = _selectedColor != null
        ? _colorData.firstWhere((c) => c.color == _selectedColor)
        : null;

    return Dialog(
      backgroundColor: AppColors.surface,
      insetPadding: const EdgeInsets.symmetric(horizontal: 20, vertical: 24),
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(24),
        side: const BorderSide(color: AppColors.surfaceBorder, width: 1.5),
      ),
      child: Container(
        constraints: const BoxConstraints(maxWidth: 380),
        padding: const EdgeInsets.all(22.0),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            // Header: Title & Subtitle
            const Row(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                Text('🎨', style: TextStyle(fontSize: 20)),
                SizedBox(width: 8),
                Text(
                  'اختر اللون الجديد للبطاقة البرية',
                  style: TextStyle(
                    fontSize: 15,
                    fontWeight: FontWeight.bold,
                    color: Colors.white,
                    fontFamily: 'Cairo',
                  ),
                ),
              ],
            ),
            const SizedBox(height: 6),
            const Text(
              'حدد اللون ثم اضغط «تأكيد» لمواصلة اللعب',
              style: TextStyle(
                fontSize: 11,
                color: AppColors.textMuted,
                fontFamily: 'Cairo',
              ),
              textAlign: TextAlign.center,
            ),
            const SizedBox(height: 18),

            // Symmetrical 2x2 Grid with compact aspect ratio
            GridView.count(
              crossAxisCount: 2,
              shrinkWrap: true,
              physics: const NeverScrollableScrollPhysics(),
              mainAxisSpacing: 10,
              crossAxisSpacing: 10,
              childAspectRatio: 2.1,
              children: _colorData.map((opt) {
                final isSelected = _selectedColor == opt.color;
                return InkWell(
                  onTap: () {
                    setState(() => _selectedColor = opt.color);
                  },
                  borderRadius: BorderRadius.circular(14),
                  child: AnimatedContainer(
                    duration: const Duration(milliseconds: 160),
                    decoration: BoxDecoration(
                      gradient: opt.gradient,
                      borderRadius: BorderRadius.circular(14),
                      border: Border.all(
                        color: isSelected ? Colors.white : Colors.white.withAlpha(40),
                        width: isSelected ? 3.0 : 1.0,
                      ),
                      boxShadow: [
                        BoxShadow(
                          color: isSelected
                              ? opt.displayColor.withAlpha(200)
                              : opt.displayColor.withAlpha(70),
                          blurRadius: isSelected ? 14 : 6,
                          spreadRadius: isSelected ? 2 : 0,
                          offset: const Offset(0, 3),
                        ),
                      ],
                    ),
                    padding: const EdgeInsets.symmetric(horizontal: 10),
                    alignment: Alignment.center,
                    child: Row(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: [
                        Text(opt.emoji, style: const TextStyle(fontSize: 16)),
                        const SizedBox(width: 8),
                        Text(
                          opt.name,
                          style: const TextStyle(
                            fontSize: 15,
                            fontWeight: FontWeight.w900,
                            color: Colors.white,
                            fontFamily: 'Cairo',
                          ),
                        ),
                        if (isSelected) ...[
                          const SizedBox(width: 6),
                          const Icon(Icons.check_circle, color: Colors.white, size: 18),
                        ],
                      ],
                    ),
                  ),
                );
              }).toList(),
            ),

            const SizedBox(height: 20),

            // Action Buttons: Cancel and Confirm Selection
            Row(
              children: [
                Expanded(
                  flex: 1,
                  child: TextButton(
                    onPressed: () => Navigator.of(context).pop(null),
                    style: TextButton.styleFrom(
                      padding: const EdgeInsets.symmetric(vertical: 11),
                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                    ),
                    child: const Text(
                      'إلغاء',
                      style: TextStyle(
                        color: AppColors.textMuted,
                        fontSize: 13,
                        fontFamily: 'Cairo',
                      ),
                    ),
                  ),
                ),
                const SizedBox(width: 10),
                Expanded(
                  flex: 2,
                  child: ElevatedButton(
                    onPressed: _selectedColor != null
                        ? () => Navigator.of(context).pop(_selectedColor)
                        : null,
                    style: ElevatedButton.styleFrom(
                      backgroundColor: selectedOpt?.displayColor ?? AppColors.surfaceElevated,
                      foregroundColor: Colors.white,
                      disabledBackgroundColor: AppColors.surfaceElevated,
                      disabledForegroundColor: AppColors.textMuted,
                      padding: const EdgeInsets.symmetric(vertical: 11),
                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                      elevation: _selectedColor != null ? 6 : 0,
                    ),
                    child: Text(
                      selectedOpt != null
                          ? 'تأكيد (${selectedOpt.name}) ✓'
                          : 'اختر لوناً أولاً',
                      style: const TextStyle(
                        fontSize: 13,
                        fontWeight: FontWeight.bold,
                        fontFamily: 'Cairo',
                      ),
                    ),
                  ),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}
