import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:flutter_client/domain/models/game_state.dart';
import 'package:flutter_client/ui/features/modals/tournament_victory_dialog.dart';

void main() {
  testWidgets('TournamentVictoryDialog displays winner, standings, and triggers actions', (WidgetTester tester) async {
    bool playAgainCalled = false;
    bool returnToMainMenuCalled = false;

    final victoryResult = TournamentResultPayload(
      championId: 'player_1',
      championName: 'فارس',
      championAvatar: 'avatar_1',
      standings: [
        {'playerId': 'player_1', 'playerName': 'فارس', 'rank': 1},
        {'playerId': 'player_2', 'playerName': 'سارة', 'rank': 2},
      ],
    );

    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: TournamentVictoryDialog(
            victoryResult: victoryResult,
            myPlayerId: 'player_1',
            isHost: true,
            isSinglePlayer: false,
            onPlayAgain: () => playAgainCalled = true,
            onReturnToMainMenu: () => returnToMainMenuCalled = true,
          ),
        ),
      ),
    );

    await tester.pumpAndSettle();

    // Verify winner announcement elements when local player won
    expect(find.text('🎉 ألف مبروك! أنت الفائز! 🎉'), findsOneWidget);
    expect(find.text('أداء رائع وتتويج مستحق بلقب بطولة «جاوب والعب»!'), findsOneWidget);
    expect(find.text('فارس'), findsWidgets);
    expect(find.text('🥇 أنت بطل اللعبة!'), findsOneWidget);
    expect(find.text('الترتيب النهائي للمنافسين:'), findsOneWidget);

    // Verify both action buttons are present
    expect(find.text('القائمة الرئيسية'), findsOneWidget);
    expect(find.text('اللعب مرة أخرى'), findsOneWidget);

    // Tap "اللعب مرة أخرى"
    await tester.tap(find.text('اللعب مرة أخرى'));
    await tester.pump();
    expect(playAgainCalled, isTrue);

    // Tap "القائمة الرئيسية"
    await tester.tap(find.text('القائمة الرئيسية'));
    await tester.pump();
    expect(returnToMainMenuCalled, isTrue);
  });

  testWidgets('TournamentVictoryDialog shows waiting message for non-host guests', (WidgetTester tester) async {
    final victoryResult = TournamentResultPayload(
      championId: 'host_id',
      championName: 'المضيف',
      championAvatar: 'avatar_2',
      standings: [
        {'playerId': 'host_id', 'playerName': 'المضيف', 'rank': 1},
        {'playerId': 'guest_id', 'playerName': 'ضيف', 'rank': 2},
      ],
    );

    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: TournamentVictoryDialog(
            victoryResult: victoryResult,
            myPlayerId: 'guest_id',
            isHost: false,
            isSinglePlayer: false,
            onPlayAgain: () {},
            onReturnToMainMenu: () {},
          ),
        ),
      ),
    );

    await tester.pumpAndSettle();

    // Verify header when someone else won
    expect(find.text('🏆 نهاية اللعبة — إعلان الفائز 🏆'), findsOneWidget);
    expect(find.text('بانتظار المضيف'), findsOneWidget);
    expect(find.text('فقط مضيف الغرفة يمكنه إعادة بدء اللعبة لجميع اللاعبين'), findsOneWidget);
  });
}
