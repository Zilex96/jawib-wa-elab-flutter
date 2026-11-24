import 'package:flutter_test/flutter_test.dart';
import 'package:flutter_client/domain/models/question.dart';

void main() {
  group('Question Model Serialization Tests', () {
    test('ActiveQuestionPayload correctly parses prompt and options from server payload', () {
      final serverPayload = {
        'id': 'q-101',
        'prompt': 'ما هي عاصمة سلطنة عُمان؟',
        'category': 'الجغرافيا',
        'options': [
          {'id': 'opt-1', 'text': 'مسقط'},
          {'id': 'opt-2', 'text': 'صلالة'},
          {'id': 'opt-3', 'text': 'نزوى'},
          {'id': 'opt-4', 'text': 'صحار'},
        ],
        'timeLimitSeconds': 10,
        'deadline': DateTime.now().millisecondsSinceEpoch + 8000,
      };

      final parsed = ActiveQuestionPayload.fromJson(serverPayload);
      expect(parsed.questionId, equals('q-101'));
      expect(parsed.textAr, equals('ما هي عاصمة سلطنة عُمان؟'));
      expect(parsed.categoryNameAr, equals('الجغرافيا'));
      expect(parsed.options.length, equals(4));
      expect(parsed.options[0].id, equals('opt-1'));
      expect(parsed.options[0].textAr, equals('مسقط'));
      expect(parsed.options[1].textAr, equals('صلالة'));
      expect(parsed.timeLimitSeconds, greaterThanOrEqualTo(7));
    });

    test('ActiveQuestionPayload handles fallback fields', () {
      final legacyPayload = {
        'id': 'q-102',
        'textAr': 'سؤال قديم',
        'categoryNameAr': 'تاريخ',
        'options': [
          {'id': '1', 'textAr': 'خيار 1'},
          {'id': '2', 'textAr': 'خيار 2'},
        ],
        'timeLimitSeconds': 15,
      };

      final parsed = ActiveQuestionPayload.fromJson(legacyPayload);
      expect(parsed.textAr, equals('سؤال قديم'));
      expect(parsed.categoryNameAr, equals('تاريخ'));
      expect(parsed.options[0].textAr, equals('خيار 1'));
      expect(parsed.timeLimitSeconds, equals(15));
    });
  });
}
