import 'package:flutter/material.dart';
import '../../core/app_colors.dart';

class EmojiItem {
  final String id;
  final String emoji;
  final String label;

  const EmojiItem({required this.id, required this.emoji, required this.label});
}

const List<EmojiItem> allowedGameEmojis = [
  EmojiItem(id: 'happy', emoji: '😄', label: 'سعيد'),
  EmojiItem(id: 'laugh', emoji: '😂', label: 'يضحك'),
  EmojiItem(id: 'flex', emoji: '😎', label: 'يهايط'),
  EmojiItem(id: 'sad', emoji: '😢', label: 'حزين'),
  EmojiItem(id: 'cry', emoji: '😭', label: 'يبكي'),
  EmojiItem(id: 'angry', emoji: '😡', label: 'غاضب'),
];

class EmojiReactionBar extends StatefulWidget {
  final void Function(String emojiId) onSelectEmoji;

  const EmojiReactionBar({
    super.key,
    required this.onSelectEmoji,
  });

  @override
  State<EmojiReactionBar> createState() => _EmojiReactionBarState();
}

class _EmojiReactionBarState extends State<EmojiReactionBar> {
  bool _isExpanded = false;
  int _lastSentTimestamp = 0;

  void _send(String emojiId) {
    final now = DateTime.now().millisecondsSinceEpoch;
    if (now - _lastSentTimestamp < 700) return; // rate limit
    _lastSentTimestamp = now;

    widget.onSelectEmoji(emojiId);
    setState(() {
      _isExpanded = false;
    });
  }

  @override
  Widget build(BuildContext context) {
    return AnimatedContainer(
      duration: const Duration(milliseconds: 200),
      curve: Curves.easeOutCubic,
      decoration: BoxDecoration(
        color: const Color(0xEE0B0E14),
        borderRadius: BorderRadius.circular(24),
        border: Border.all(
          color: _isExpanded ? AppColors.gold : AppColors.surfaceBorder,
          width: 1.5,
        ),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withAlpha(160),
            blurRadius: 12,
            offset: const Offset(0, 4),
          ),
          BoxShadow(
            color: _isExpanded ? AppColors.gold.withAlpha(50) : Colors.transparent,
            blurRadius: 12,
          ),
        ],
      ),
      padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 4),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          // Main toggle button
          IconButton(
            onPressed: () {
              setState(() {
                _isExpanded = !_isExpanded;
              });
            },
            icon: Text(
              _isExpanded ? '✖' : '😄',
              style: TextStyle(
                fontSize: _isExpanded ? 14 : 20,
                color: _isExpanded ? AppColors.textMuted : null,
              ),
            ),
            tooltip: _isExpanded ? 'إغلاق التفاعلات' : 'إرسال إيموجي تفاعلي',
            padding: const EdgeInsets.all(6),
            constraints: const BoxConstraints(minWidth: 36, minHeight: 36),
          ),

          // Expanded emojis
          if (_isExpanded)
            ...allowedGameEmojis.map((item) {
              return Padding(
                padding: const EdgeInsets.symmetric(horizontal: 2),
                child: Tooltip(
                  message: item.label,
                  textStyle: const TextStyle(fontFamily: 'Cairo', color: Colors.white, fontSize: 11),
                  child: Material(
                    color: Colors.transparent,
                    child: InkWell(
                      onTap: () => _send(item.id),
                      borderRadius: BorderRadius.circular(16),
                      child: Container(
                        padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 4),
                        decoration: BoxDecoration(
                          borderRadius: BorderRadius.circular(16),
                          color: AppColors.surfaceElevated.withAlpha(120),
                        ),
                        child: Text(
                          item.emoji,
                          style: const TextStyle(fontSize: 22),
                        ),
                      ),
                    ),
                  ),
                ),
              );
            }),
        ],
      ),
    );
  }
}
