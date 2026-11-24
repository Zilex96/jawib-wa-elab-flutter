import 'package:flutter/material.dart';
import '../../core/app_colors.dart';

class SinglePlayerDialog extends StatefulWidget {
  final String playerName;
  final String avatar;
  final Future<bool> Function(String playerName, String avatar, int botCount, String difficulty) onStart;

  const SinglePlayerDialog({
    super.key,
    required this.playerName,
    required this.avatar,
    required this.onStart,
  });

  @override
  State<SinglePlayerDialog> createState() => _SinglePlayerDialogState();
}

class _SinglePlayerDialogState extends State<SinglePlayerDialog> {
  int _botCount = 3;
  String _difficulty = 'medium';
  bool _isLoading = false;

  final List<Map<String, dynamic>> _botCountOptions = [
    {
      'count': 1,
      'title': 'روبوت واحد',
      'subtitle': 'مبارزة 1 ضد 1 ⚔️',
    },
    {
      'count': 2,
      'title': 'روبوتان',
      'subtitle': 'مباراة 3 لاعبين 👥',
    },
    {
      'count': 3,
      'title': '3 روبوتات',
      'subtitle': 'طاولة كلاسيكية (4) 🎴',
    },
  ];

  final List<Map<String, String>> _difficultyOptions = [
    {
      'id': 'easy',
      'title': 'سهل 🌱',
      'desc': 'دقة 55% وتفكير هادئ',
    },
    {
      'id': 'medium',
      'title': 'متوسط ⚖️',
      'desc': 'دقة 78% وتوازن ذكي',
    },
    {
      'id': 'hard',
      'title': 'خبير 🔥',
      'desc': 'دقة 92% وسرعة تكتيكية',
    },
  ];

  Future<void> _handleStart() async {
    if (_isLoading) return;
    setState(() => _isLoading = true);

    final success = await widget.onStart(
      widget.playerName,
      widget.avatar,
      _botCount,
      _difficulty,
    );

    if (mounted) {
      setState(() => _isLoading = false);
      if (success) {
        Navigator.of(context).pop(true);
      } else {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
            content: Text(
              'تعذر بدء اللعب الفردي، تأكد من تشغيل السيرفر.',
              style: TextStyle(fontFamily: 'Cairo'),
            ),
            backgroundColor: AppColors.accentRose,
          ),
        );
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    return Dialog(
      backgroundColor: Colors.transparent,
      insetPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 24),
      child: Container(
        constraints: const BoxConstraints(maxWidth: 480),
        decoration: BoxDecoration(
          color: const Color(0xFF140E28),
          borderRadius: BorderRadius.circular(28),
          border: Border.all(color: const Color(0xFF3B2D6E), width: 1.5),
          boxShadow: [
            BoxShadow(
              color: Colors.black.withAlpha(160),
              blurRadius: 32,
              spreadRadius: 4,
            ),
            BoxShadow(
              color: const Color(0xFF7C3AED).withAlpha(40),
              blurRadius: 24,
            ),
          ],
        ),
        child: Padding(
          padding: const EdgeInsets.all(22),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              // Header
              Row(
                children: [
                  Container(
                    width: 44,
                    height: 44,
                    decoration: BoxDecoration(
                      color: const Color(0xFF7C3AED).withAlpha(50),
                      borderRadius: BorderRadius.circular(14),
                      border: Border.all(color: const Color(0xFF8B5CF6).withAlpha(120)),
                    ),
                    alignment: Alignment.center,
                    child: const Text('🤖', style: TextStyle(fontSize: 22)),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        const Text(
                          'طور اللعب الفردي (ضد الكمبيوتر)',
                          style: TextStyle(
                            fontSize: 16,
                            fontWeight: FontWeight.w900,
                            color: Colors.white,
                            fontFamily: 'Cairo',
                          ),
                        ),
                        Text(
                          'تحدَّ روبوتات الذكاء الاصطناعي بنظام بطولة كامل',
                          style: TextStyle(
                            fontSize: 11,
                            color: AppColors.textSecondary,
                            fontFamily: 'Cairo',
                          ),
                        ),
                      ],
                    ),
                  ),
                  IconButton(
                    onPressed: () => Navigator.of(context).pop(),
                    icon: const Icon(Icons.close, color: AppColors.textSecondary, size: 20),
                    tooltip: 'إغلاق',
                  ),
                ],
              ),
              const Divider(color: Color(0xFF2E2452), height: 28),

              // Player Summary Badge
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
                decoration: BoxDecoration(
                  color: AppColors.surfaceElevated,
                  borderRadius: BorderRadius.circular(14),
                  border: Border.all(color: AppColors.surfaceBorder),
                ),
                child: Row(
                  children: [
                    Text(widget.avatar, style: const TextStyle(fontSize: 20)),
                    const SizedBox(width: 10),
                    Expanded(
                      child: Text(
                        'اللاعب: ${widget.playerName}',
                        style: const TextStyle(
                          fontSize: 13,
                          fontWeight: FontWeight.bold,
                          color: AppColors.gold,
                          fontFamily: 'Cairo',
                        ),
                      ),
                    ),
                    const Text(
                      'المضيف (Host)',
                      style: TextStyle(
                        fontSize: 10,
                        color: AppColors.textSecondary,
                        fontFamily: 'Cairo',
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 18),

              // Bot Count Selection
              const Text(
                'عدد الخصوم الآليين (الروبوتات):',
                style: TextStyle(
                  fontSize: 12,
                  fontWeight: FontWeight.bold,
                  color: Colors.white,
                  fontFamily: 'Cairo',
                ),
              ),
              const SizedBox(height: 8),
              Row(
                children: _botCountOptions.map((opt) {
                  final isSelected = _botCount == opt['count'];
                  return Expanded(
                    child: Padding(
                      padding: const EdgeInsets.symmetric(horizontal: 3),
                      child: InkWell(
                        onTap: () => setState(() => _botCount = opt['count'] as int),
                        borderRadius: BorderRadius.circular(14),
                        child: AnimatedContainer(
                          duration: const Duration(milliseconds: 180),
                          padding: const EdgeInsets.symmetric(vertical: 10, horizontal: 6),
                          decoration: BoxDecoration(
                            color: isSelected
                                ? const Color(0xFF7C3AED).withAlpha(55)
                                : AppColors.surfaceElevated,
                            borderRadius: BorderRadius.circular(14),
                            border: Border.all(
                              color: isSelected
                                  ? const Color(0xFFA78BFA)
                                  : AppColors.surfaceBorder,
                              width: isSelected ? 1.8 : 1,
                            ),
                          ),
                          child: Column(
                            children: [
                              Text(
                                opt['title'] as String,
                                style: TextStyle(
                                  fontSize: 12,
                                  fontWeight: FontWeight.bold,
                                  color: isSelected ? Colors.white : AppColors.textSecondary,
                                  fontFamily: 'Cairo',
                                ),
                                textAlign: TextAlign.center,
                              ),
                              const SizedBox(height: 2),
                              Text(
                                opt['subtitle'] as String,
                                style: TextStyle(
                                  fontSize: 9.5,
                                  color: isSelected ? const Color(0xFFC4B5FD) : AppColors.textSecondary.withAlpha(150),
                                  fontFamily: 'Cairo',
                                ),
                                textAlign: TextAlign.center,
                              ),
                            ],
                          ),
                        ),
                      ),
                    ),
                  );
                }).toList(),
              ),
              const SizedBox(height: 16),

              // Difficulty Selection
              const Text(
                'مستوى ذكاء وصعوبة الروبوتات:',
                style: TextStyle(
                  fontSize: 12,
                  fontWeight: FontWeight.bold,
                  color: Colors.white,
                  fontFamily: 'Cairo',
                ),
              ),
              const SizedBox(height: 8),
              Row(
                children: _difficultyOptions.map((opt) {
                  final isSelected = _difficulty == opt['id'];
                  return Expanded(
                    child: Padding(
                      padding: const EdgeInsets.symmetric(horizontal: 3),
                      child: InkWell(
                        onTap: () => setState(() => _difficulty = opt['id'] as String),
                        borderRadius: BorderRadius.circular(14),
                        child: AnimatedContainer(
                          duration: const Duration(milliseconds: 180),
                          padding: const EdgeInsets.symmetric(vertical: 10, horizontal: 6),
                          decoration: BoxDecoration(
                            color: isSelected
                                ? AppColors.gold.withAlpha(45)
                                : AppColors.surfaceElevated,
                            borderRadius: BorderRadius.circular(14),
                            border: Border.all(
                              color: isSelected
                                  ? AppColors.gold
                                  : AppColors.surfaceBorder,
                              width: isSelected ? 1.8 : 1,
                            ),
                          ),
                          child: Column(
                            children: [
                              Text(
                                opt['title'] as String,
                                style: TextStyle(
                                  fontSize: 12,
                                  fontWeight: FontWeight.bold,
                                  color: isSelected ? AppColors.gold : AppColors.textSecondary,
                                  fontFamily: 'Cairo',
                                ),
                                textAlign: TextAlign.center,
                              ),
                              const SizedBox(height: 2),
                              Text(
                                opt['desc'] as String,
                                style: TextStyle(
                                  fontSize: 9.5,
                                  color: isSelected ? Colors.white70 : AppColors.textSecondary.withAlpha(150),
                                  fontFamily: 'Cairo',
                                ),
                                textAlign: TextAlign.center,
                              ),
                            ],
                          ),
                        ),
                      ),
                    ),
                  );
                }).toList(),
              ),
              const SizedBox(height: 22),

              // Action Button
              ElevatedButton(
                onPressed: _isLoading ? null : _handleStart,
                style: ElevatedButton.styleFrom(
                  backgroundColor: const Color(0xFF10B981),
                  foregroundColor: Colors.black,
                  padding: const EdgeInsets.symmetric(vertical: 14),
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
                  elevation: 6,
                  shadowColor: const Color(0xFF10B981).withAlpha(80),
                ),
                child: _isLoading
                    ? const Row(
                        mainAxisAlignment: MainAxisAlignment.center,
                        children: [
                          SizedBox(
                            width: 18,
                            height: 18,
                            child: CircularProgressIndicator(strokeWidth: 2.2, color: Colors.black),
                          ),
                          SizedBox(width: 10),
                          Text(
                            'جاري تجهيز طاولة اللعب...',
                            style: TextStyle(
                              fontSize: 13,
                              fontWeight: FontWeight.w900,
                              fontFamily: 'Cairo',
                            ),
                          ),
                        ],
                      )
                    : const Row(
                        mainAxisAlignment: MainAxisAlignment.center,
                        children: [
                          Icon(Icons.play_arrow_rounded, size: 22),
                          SizedBox(width: 6),
                          Text(
                            'ابدأ اللعب الفردي الآن 🚀',
                            style: TextStyle(
                              fontSize: 14,
                              fontWeight: FontWeight.w900,
                              fontFamily: 'Cairo',
                            ),
                          ),
                        ],
                      ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
