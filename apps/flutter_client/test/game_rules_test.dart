import 'package:flutter_test/flutter_test.dart';
import 'package:flutter_client/domain/engine/game_rules.dart';
import 'package:flutter_client/domain/models/cards.dart';

void main() {
  group('GameRules - canPlayCard', () {
    const topRed5 = CardModel(
      id: 'c1',
      color: CardColor.red,
      type: CardType.number,
      value: 5,
      points: 5,
    );

    test('accepts matching color', () {
      const red7 = CardModel(
        id: 'c2',
        color: CardColor.red,
        type: CardType.number,
        value: 7,
        points: 7,
      );
      expect(GameRules.canPlayCard(red7, topRed5, ChosenColor.red), isTrue);
    });

    test('accepts matching number with different color', () {
      const blue5 = CardModel(
        id: 'c3',
        color: CardColor.blue,
        type: CardType.number,
        value: 5,
        points: 5,
      );
      expect(GameRules.canPlayCard(blue5, topRed5, ChosenColor.red), isTrue);
    });

    test('accepts matching action type', () {
      const topBlueSkip = CardModel(
        id: 'c4',
        color: CardColor.blue,
        type: CardType.skip,
        points: 20,
      );
      const greenSkip = CardModel(
        id: 'c5',
        color: CardColor.green,
        type: CardType.skip,
        points: 20,
      );
      expect(GameRules.canPlayCard(greenSkip, topBlueSkip, ChosenColor.blue), isTrue);
    });

    test('accepts Wild and Wild Draw 4 unconditionally', () {
      const wild = CardModel(
        id: 'w1',
        color: CardColor.wild,
        type: CardType.wild,
        points: 50,
      );
      const wild4 = CardModel(
        id: 'w2',
        color: CardColor.wild,
        type: CardType.wild4,
        points: 50,
      );
      expect(GameRules.canPlayCard(wild, topRed5, ChosenColor.red), isTrue);
      expect(GameRules.canPlayCard(wild4, topRed5, ChosenColor.red), isTrue);
    });

    test('rejects non-matching card', () {
      const yellow2 = CardModel(
        id: 'c6',
        color: CardColor.yellow,
        type: CardType.number,
        value: 2,
        points: 2,
      );
      expect(GameRules.canPlayCard(yellow2, topRed5, ChosenColor.red), isFalse);
    });
  });

  group('GameRules - isWildDrawFourLegal', () {
    test('is legal when player does not hold active color', () {
      const hand = [
        CardModel(id: '1', color: CardColor.blue, type: CardType.number, value: 3, points: 3),
        CardModel(id: '2', color: CardColor.green, type: CardType.number, value: 8, points: 8),
      ];
      expect(GameRules.isWildDrawFourLegal(hand, ChosenColor.red), isTrue);
    });

    test('is illegal when player holds active color', () {
      const hand = [
        CardModel(id: '1', color: CardColor.red, type: CardType.number, value: 3, points: 3),
        CardModel(id: '2', color: CardColor.green, type: CardType.number, value: 8, points: 8),
      ];
      expect(GameRules.isWildDrawFourLegal(hand, ChosenColor.red), isFalse);
    });
  });

  group('GameRules - getNextPlayerIndex and handleReverseEffect', () {
    test('cycles clockwise and counter-clockwise correctly', () {
      expect(GameRules.getNextPlayerIndex(0, 4, 1), equals(1));
      expect(GameRules.getNextPlayerIndex(3, 4, 1), equals(0));
      expect(GameRules.getNextPlayerIndex(0, 4, -1), equals(3));
    });

    test('handles reverse for 2 players vs 3+ players', () {
      final twoPlayer = GameRules.handleReverseEffect(1, 2);
      expect(twoPlayer.isTwoPlayerSkip, isTrue);
      expect(twoPlayer.newDirection, equals(1));

      final fourPlayer = GameRules.handleReverseEffect(1, 4);
      expect(fourPlayer.isTwoPlayerSkip, isFalse);
      expect(fourPlayer.newDirection, equals(-1));
    });
  });
}
