import 'package:flutter/foundation.dart';

/// Application configuration for network endpoints and environment settings.
class AppConfig {
  /// Base server URL for Socket.IO and REST API.
  ///
  /// Can be overridden at build or run time using:
  /// ```bash
  /// flutter run --dart-define=SERVER_URL=https://api.yourdomain.com
  /// flutter build apk --dart-define=SERVER_URL=https://api.yourdomain.com
  /// flutter build web --dart-define=SERVER_URL=https://api.yourdomain.com
  /// ```
  static const String serverUrl = String.fromEnvironment(
    'SERVER_URL',
    defaultValue: 'http://localhost:4000',
  );

  /// Resolves the actual server URL to connect to.
  /// If running on the web in production without an explicit SERVER_URL defined,
  /// it automatically points to the hosting origin.
  static String getServerUrl() {
    if (kIsWeb && serverUrl == 'http://localhost:4000') {
      final origin = Uri.base.origin;
      // If deployed on an online domain rather than localhost, use that domain:
      if (!origin.contains('localhost') && !origin.contains('127.0.0.1')) {
        return origin;
      }
    }
    return serverUrl;
  }

  /// Generates the full shareable invite URL for a room.
  static String getPlayUrl(String roomCode) {
    if (kIsWeb) {
      final base = Uri.base;
      return '${base.origin}/?room=$roomCode';
    }
    return 'https://play.yourdomain.com/?room=$roomCode';
  }
}
