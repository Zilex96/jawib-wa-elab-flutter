import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'core/app_config.dart';
import 'data/services/api_service.dart';
import 'data/services/socket_service.dart';
import 'ui/core/app_theme.dart';
import 'ui/features/game/game_screen.dart';
import 'ui/features/game/game_view_model.dart';

void main() {
  WidgetsFlutterBinding.ensureInitialized();

  final serverUrl = AppConfig.getServerUrl();
  final apiService = ApiService(baseUrl: serverUrl);
  final socketService = SocketService();
  final gameViewModel = GameViewModel(
    socketService: socketService,
    apiService: apiService,
  );

  // Auto connect to backend server
  gameViewModel.connect(serverUrl: serverUrl);

  // Parse invite room parameter from web URL (supports both path and hash routing)
  try {
    final uri = Uri.base;
    String? room = uri.queryParameters['room']?.trim().toUpperCase();
    if (room == null || room.isEmpty) {
      if (uri.fragment.contains('room=')) {
        final frag = uri.fragment.startsWith('/') ? uri.fragment.substring(1) : uri.fragment;
        final fragUri = Uri.tryParse('http://dummy/$frag');
        room = fragUri?.queryParameters['room']?.trim().toUpperCase();
      }
    }
    if (room != null && room.isNotEmpty) {
      gameViewModel.setInitialRoomCode(room);
    }
  } catch (e) {
    debugPrint('Error parsing URL query parameters: $e');
  }

  runApp(
    MultiProvider(
      providers: [
        ChangeNotifierProvider.value(value: gameViewModel),
      ],
      child: const JawibApp(),
    ),
  );
}

class JawibApp extends StatelessWidget {
  const JawibApp({super.key});

  @override
  Widget build(BuildContext context) {
    return Directionality(
      textDirection: TextDirection.rtl,
      child: MaterialApp(
        title: 'جاوب والعب — Jawib Wa El\'ab',
        debugShowCheckedModeBanner: false,
        theme: AppTheme.darkTheme,
        builder: (context, child) {
          return Directionality(
            textDirection: TextDirection.rtl,
            child: SelectionContainer.disabled(
              child: child ?? const SizedBox.shrink(),
            ),
          );
        },
        home: const GameScreen(),
      ),
    );
  }
}
