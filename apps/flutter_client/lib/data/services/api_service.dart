import 'dart:convert';
import 'package:flutter/foundation.dart';
import 'package:http/http.dart' as http;

class ApiService {
  final String baseUrl;
  final http.Client _client;

  ApiService({
    this.baseUrl = 'http://localhost:4000',
    http.Client? client,
  }) : _client = client ?? http.Client();

  /// Creates a single-player room with AI bots and returns { roomCode, hostToken }
  Future<Map<String, String>?> createSinglePlayerRoom({
    int botCount = 3,
    String botDifficulty = 'medium',
  }) async {
    try {
      final response = await _client.post(
        Uri.parse('$baseUrl/api/rooms/singleplayer'),
        headers: {'Content-Type': 'application/json; charset=UTF-8'},
        body: jsonEncode({
          'botCount': botCount,
          'botDifficulty': botDifficulty,
        }),
      );

      if (response.statusCode == 200 || response.statusCode == 201) {
        final data = jsonDecode(response.body) as Map<String, dynamic>;
        if (data['success'] == true && data['roomCode'] != null) {
          return {
            'roomCode': data['roomCode'] as String,
            'hostToken': (data['hostToken'] as String?) ?? '',
          };
        }
      }
      debugPrint('createSinglePlayerRoom failed: ${response.statusCode} - ${response.body}');
      return null;
    } catch (e) {
      debugPrint('createSinglePlayerRoom error: $e');
      return null;
    }
  }

  /// Creates a multiplayer room and returns { roomCode, hostToken }
  Future<Map<String, String>?> createRoom() async {
    try {
      final response = await _client.post(
        Uri.parse('$baseUrl/api/rooms/create'),
        headers: {'Content-Type': 'application/json; charset=UTF-8'},
      );

      if (response.statusCode == 200 || response.statusCode == 201) {
        final data = jsonDecode(response.body) as Map<String, dynamic>;
        if (data['success'] == true && data['roomCode'] != null) {
          return {
            'roomCode': data['roomCode'] as String,
            'hostToken': (data['hostToken'] as String?) ?? '',
          };
        }
      }
      debugPrint('createRoom failed: ${response.statusCode} - ${response.body}');
      return null;
    } catch (e) {
      debugPrint('createRoom error: $e');
      return null;
    }
  }

  /// Fetches public categories from GET /api/categories
  Future<List<Map<String, dynamic>>> fetchCategories() async {
    try {
      final response = await _client.get(
        Uri.parse('$baseUrl/api/categories'),
        headers: {'Accept': 'application/json'},
      );

      if (response.statusCode == 200) {
        final data = jsonDecode(response.body) as Map<String, dynamic>;
        if (data['success'] == true && data['data'] is List) {
          return List<Map<String, dynamic>>.from(
            (data['data'] as List).map((item) => Map<String, dynamic>.from(item as Map)),
          );
        }
      }
      debugPrint('fetchCategories failed: ${response.statusCode}');
      return [];
    } catch (e) {
      debugPrint('fetchCategories error: $e');
      return [];
    }
  }

  /// Checks if a room exists via GET /api/rooms/:code
  Future<Map<String, dynamic>?> checkRoom(String roomCode) async {
    try {
      final response = await _client.get(
        Uri.parse('$baseUrl/api/rooms/$roomCode'),
        headers: {'Accept': 'application/json'},
      );

      if (response.statusCode == 200) {
        return jsonDecode(response.body) as Map<String, dynamic>;
      }
      return null;
    } catch (e) {
      debugPrint('checkRoom error: $e');
      return null;
    }
  }

  void dispose() {
    _client.close();
  }
}
