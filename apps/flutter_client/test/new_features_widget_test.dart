import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:flutter_client/ui/features/modals/penalty_draw_dialog.dart';
import 'package:flutter_client/ui/features/reactions/emoji_reaction_bar.dart';
import 'package:flutter_client/ui/features/table/card_fan_widget.dart';

void main() {
  group('New Features Widget Tests', () {
    testWidgets('CardFanWidget renders stacked cards reflecting count', (tester) async {
      await tester.pumpWidget(
        const MaterialApp(
          home: Scaffold(
            body: CardFanWidget(
              cardCount: 5,
              showCountBadge: true,
            ),
          ),
        ),
      );

      // Should find CardFanWidget and count badge '5 أوراق'
      expect(find.byType(CardFanWidget), findsOneWidget);
      expect(find.text('5 أوراق'), findsOneWidget);
    });

    testWidgets('CardFanWidget renders warning badge when calledLastCard is true', (tester) async {
      await tester.pumpWidget(
        const MaterialApp(
          home: Scaffold(
            body: CardFanWidget(
              cardCount: 1,
              showCountBadge: true,
              calledLastCard: true,
            ),
          ),
        ),
      );

      expect(find.text('🚨 باقي وحدة!'), findsOneWidget);
    });

    testWidgets('EmojiReactionBar toggles and displays strictly 6 allowed emotions', (tester) async {
      String? selectedEmoji;

      await tester.pumpWidget(
        MaterialApp(
          home: Scaffold(
            body: EmojiReactionBar(
              onSelectEmoji: (id) => selectedEmoji = id,
            ),
          ),
        ),
      );

      // Initially collapsed, find toggle button
      expect(find.byType(IconButton), findsOneWidget);

      // Tap to expand
      await tester.tap(find.byType(IconButton));
      await tester.pumpAndSettle();

      // Check for the 6 specific emojis in the bar
      expect(find.text('😡'), findsOneWidget); // angry
      expect(find.text('😄'), findsOneWidget); // happy
      expect(find.text('😢'), findsOneWidget); // sad
      expect(find.text('😂'), findsOneWidget); // laugh
      expect(find.text('😭'), findsOneWidget); // cry
      expect(find.text('😎'), findsOneWidget); // flex

      // Tap on 'angry' 😡
      await tester.tap(find.text('😡'));
      await tester.pumpAndSettle();

      expect(selectedEmoji, 'angry');
    });

    testWidgets('PenaltyDrawDialog displays title, count, reason, and triggers onDismiss', (tester) async {
      bool dismissed = false;

      await tester.pumpWidget(
        MaterialApp(
          home: Scaffold(
            body: PenaltyDrawDialog(
              count: 4,
              titleAr: 'سحب 4 بطاقات (+4) 💥',
              reasonAr: 'بسبب بطاقة +4 من أحمد دون اعتراض',
              onDismiss: () => dismissed = true,
            ),
          ),
        ),
      );

      // Expect texts to be present
      expect(find.text('سحب 4 بطاقات (+4) 💥'), findsOneWidget);
      expect(find.text('تم تسحيبك +4 أوراق'), findsOneWidget);
      expect(find.text('بسبب بطاقة +4 من أحمد دون اعتراض'), findsOneWidget);

      // Tap dismiss button
      await tester.tap(find.text('فهمت، استمرار اللعب'));
      await tester.pumpAndSettle();

      expect(dismissed, true);
    });
  });
}
