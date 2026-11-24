import 'package:flutter_test/flutter_test.dart';
import 'package:provider/provider.dart';
import 'package:flutter_client/data/services/socket_service.dart';
import 'package:flutter_client/ui/features/game/game_view_model.dart';
import 'package:flutter_client/main.dart';

void main() {
  testWidgets('JawibApp initializes properly', (WidgetTester tester) async {
    final socketService = SocketService();
    final gameViewModel = GameViewModel(socketService: socketService);

    await tester.pumpWidget(
      MultiProvider(
        providers: [
          ChangeNotifierProvider.value(value: gameViewModel),
        ],
        child: const JawibApp(),
      ),
    );

    await tester.pumpAndSettle();

    expect(find.text('جاوب والعب'), findsOneWidget);
    expect(find.text('دخول الغرفة 🚪'), findsOneWidget);
    expect(find.text('🎮 لعب فردي (ضد الكمبيوتر)'), findsOneWidget);

    // Tap single player button and verify dialog opens
    await tester.tap(find.text('🎮 لعب فردي (ضد الكمبيوتر)'));
    await tester.pumpAndSettle();

    expect(find.text('طور اللعب الفردي (ضد الكمبيوتر)'), findsOneWidget);
    expect(find.text('ابدأ اللعب الفردي الآن 🚀'), findsOneWidget);
    expect(find.text('3 روبوتات'), findsOneWidget);
    expect(find.text('متوسط ⚖️'), findsOneWidget);
  });
}
