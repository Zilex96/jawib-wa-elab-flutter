import '../models/cards.dart';

class GameRules {
  /// Validates whether a card can be placed on the discard pile given the top card and current active color.
  static bool canPlayCard(CardModel card, CardModel topCard, ChosenColor activeColor) {
    // Wild cards can always be played
    if (card.color == CardColor.wild || card.type == CardType.wild || card.type == CardType.wild4) {
      return true;
    }

    // Matches the active color
    if (card.color.name == activeColor.name) {
      return true;
    }

    // Matches number
    if (card.type == CardType.number && topCard.type == CardType.number && card.value == topCard.value) {
      return true;
    }

    // Matches special action symbol (skip on skip, reverse on reverse, draw2 on draw2)
    if (card.type != CardType.number && card.type == topCard.type) {
      return true;
    }

    return false;
  }

  /// Checks if the player legally played Wild Draw Four (+4).
  /// Rule: Player must NOT possess any card of the active color in hand prior to playing the +4.
  static bool isWildDrawFourLegal(List<CardModel> handBeforePlay, ChosenColor activeColorBeforePlay) {
    return !handBeforePlay.any((c) => c.color.name == activeColorBeforePlay.name);
  }

  /// Calculates next active player index in the circle given direction and step.
  static int getNextPlayerIndex(
    int currentIndex,
    int playerCount,
    int direction, [
    int step = 1,
  ]) {
    if (playerCount <= 0) return 0;
    final rawIndex = (currentIndex + direction * step) % playerCount;
    return rawIndex >= 0 ? rawIndex : rawIndex + playerCount;
  }

  /// Effect of Reverse card:
  /// 2 players: Acts as skip.
  /// 3+ players: Inverts direction.
  static ({int newDirection, bool isTwoPlayerSkip}) handleReverseEffect(
    int currentDirection,
    int activePlayerCount,
  ) {
    if (activePlayerCount == 2) {
      return (newDirection: currentDirection, isTwoPlayerSkip: true);
    }
    return (newDirection: currentDirection == 1 ? -1 : 1, isTwoPlayerSkip: false);
  }

  /// AI Bot: Picks most frequent color in hand for Wild cards.
  static ChosenColor pickBotColor(List<CardModel> hand) {
    final counts = <ChosenColor, int>{
      ChosenColor.red: 0,
      ChosenColor.blue: 0,
      ChosenColor.green: 0,
      ChosenColor.yellow: 0,
    };

    for (final card in hand) {
      if (card.color != CardColor.wild) {
        final chosen = ChosenColor.fromString(card.color.name);
        counts[chosen] = (counts[chosen] ?? 0) + 1;
      }
    }

    var bestColor = ChosenColor.red;
    var maxCount = -1;
    for (final entry in counts.entries) {
      if (entry.value > maxCount) {
        maxCount = entry.value;
        bestColor = entry.key;
      }
    }
    return bestColor;
  }

  /// AI Bot: Picks smartest playable card from hand.
  static CardModel? pickBotPlayableCard(
    List<CardModel> hand,
    CardModel topCard,
    ChosenColor activeColor,
  ) {
    final playable = hand.where((c) => canPlayCard(c, topCard, activeColor)).toList();
    if (playable.isEmpty) return null;

    // 1. Prioritize action cards
    final attacks = playable.where((c) => c.type == CardType.draw2 || c.type == CardType.skip || c.type == CardType.reverse).toList();
    if (attacks.isNotEmpty) return attacks.first;

    // 2. Prioritize number cards (highest value first)
    final numbers = playable.where((c) => c.type == CardType.number).toList();
    if (numbers.isNotEmpty) {
      numbers.sort((a, b) => (b.value ?? 0).compareTo(a.value ?? 0));
      return numbers.first;
    }

    // 3. Fallback to wild cards
    return playable.first;
  }
}
