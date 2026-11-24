import 'dart:convert';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:flutter_client/data/services/api_service.dart';

void main() {
  group('ApiService Tests', () {
    test('createSinglePlayerRoom succeeds and returns roomCode', () async {
      final mockClient = MockClient((request) async {
        expect(request.url.path, '/api/rooms/singleplayer');
        expect(request.method, 'POST');
        final body = jsonDecode(request.body) as Map<String, dynamic>;
        expect(body['botCount'], 3);
        expect(body['botDifficulty'], 'medium');

        return http.Response(
          jsonEncode({
            'success': true,
            'roomCode': 'BOT123',
            'roomId': 'room_abc',
          }),
          200,
          headers: {'content-type': 'application/json'},
        );
      });

      final api = ApiService(baseUrl: 'http://test.local', client: mockClient);
      final result = await api.createSinglePlayerRoom(botCount: 3, botDifficulty: 'medium');

      expect(result, isNotNull);
      expect(result!['roomCode'], 'BOT123');
    });

    test('createSinglePlayerRoom returns null on error', () async {
      final mockClient = MockClient((request) async {
        return http.Response('Server Error', 500);
      });

      final api = ApiService(baseUrl: 'http://test.local', client: mockClient);
      final result = await api.createSinglePlayerRoom();

      expect(result, isNull);
    });

    test('createRoom succeeds and returns roomCode and hostToken', () async {
      final mockClient = MockClient((request) async {
        expect(request.url.path, '/api/rooms/create');
        expect(request.method, 'POST');

        return http.Response(
          jsonEncode({
            'success': true,
            'roomCode': 'ROOM99',
            'roomId': 'room_xyz',
            'hostToken': 'token_secret_123',
          }),
          200,
          headers: {'content-type': 'application/json'},
        );
      });

      final api = ApiService(baseUrl: 'http://test.local', client: mockClient);
      final result = await api.createRoom();

      expect(result, isNotNull);
      expect(result!['roomCode'], 'ROOM99');
      expect(result['hostToken'], 'token_secret_123');
    });

    test('fetchCategories returns parsed list of categories', () async {
      final mockClient = MockClient((request) async {
        expect(request.url.path, '/api/categories');
        expect(request.method, 'GET');

        return http.Response(
          jsonEncode({
            'success': true,
            'data': [
              {'id': 'social_history', 'name': 'الاجتماعيات والتاريخ'},
              {'id': 'anime', 'name': 'الأنمي'},
            ],
          }),
          200,
          headers: {'content-type': 'application/json'},
        );
      });

      final api = ApiService(baseUrl: 'http://test.local', client: mockClient);
      final categories = await api.fetchCategories();

      expect(categories.length, 2);
      expect(categories[0]['id'], 'social_history');
    });

    test('checkRoom returns valid status from server', () async {
      final mockClient = MockClient((request) async {
        expect(request.url.path, '/api/rooms/TEST1');
        expect(request.method, 'GET');

        return http.Response(
          jsonEncode({
            'success': true,
            'exists': true,
            'playerCount': 3,
            'maxPlayers': 8,
          }),
          200,
          headers: {'content-type': 'application/json'},
        );
      });

      final api = ApiService(baseUrl: 'http://test.local', client: mockClient);
      final check = await api.checkRoom('TEST1');

      expect(check?['exists'], true);
      expect(check?['playerCount'], 3);
    });
  });
}
