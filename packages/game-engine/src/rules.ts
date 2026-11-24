import { Card, ChosenColor } from '@jawib/shared';

/**
 * Validates whether a card can be placed on the discard pile given the top card and current active color.
 */
export function canPlayCard(card: Card, topCard: Card, activeColor: ChosenColor): boolean {
  // Wild cards can always be played
  if (card.color === 'wild' || card.type === 'wild' || card.type === 'wild4') {
    return true;
  }

  // Matches the active color (set by previous card or wild color choice)
  if (card.color === activeColor) {
    return true;
  }

  // Matches number
  if (card.type === 'number' && topCard.type === 'number' && card.value === topCard.value) {
    return true;
  }

  // Matches special action symbol (skip on skip, reverse on reverse, draw2 on draw2)
  if (card.type !== 'number' && card.type === topCard.type) {
    return true;
  }

  return false;
}

/**
 * Checks if the player legally played Wild Draw Four.
 * Rule: Player must NOT possess any card of the active color in hand prior to playing the +4.
 * "استخدامها القانوني يتطلب عدم امتلاك ورقة من اللون الساري قبل اللعب، وليس عدم امتلاك أي ورقة قابلة للعب."
 */
export function isWildDrawFourLegal(handBeforePlay: Card[], activeColorBeforePlay: ChosenColor): boolean {
  return !handBeforePlay.some((c) => c.color === activeColorBeforePlay);
}

/**
 * Calculates the next active player index in the circle given direction and step.
 */
export function getNextPlayerIndex(
  currentIndex: number,
  playerCount: number,
  direction: 1 | -1,
  step: number = 1
): number {
  if (playerCount <= 0) return 0;
  const rawIndex = (currentIndex + direction * step) % playerCount;
  return rawIndex >= 0 ? rawIndex : rawIndex + playerCount;
}

/**
 * Effect of Reverse card:
 * In a 2-player match, Reverse acts like Skip (retains turn for the same player, but with a fresh question!).
 * In 3+ players, it reverses the play direction.
 */
export function handleReverseEffect(
  currentDirection: 1 | -1,
  activePlayerCount: number
): { newDirection: 1 | -1; isTwoPlayerSkip: boolean } {
  if (activePlayerCount === 2) {
    return {
      newDirection: currentDirection,
      isTwoPlayerSkip: true,
    };
  }
  return {
    newDirection: currentDirection === 1 ? -1 : 1,
    isTwoPlayerSkip: false,
  };
}

/**
 * AI Bot Helper: Picks the best color for a Wild card based on the most frequent color in the bot's hand.
 */
export function pickBotColor(hand: Card[]): ChosenColor {
  const counts: Record<ChosenColor, number> = { red: 0, blue: 0, green: 0, yellow: 0 };

  for (const card of hand) {
    if (card.color !== 'wild' && counts[card.color as ChosenColor] !== undefined) {
      counts[card.color as ChosenColor]++;
    }
  }

  const sorted = (Object.keys(counts) as ChosenColor[]).sort((a, b) => counts[b] - counts[a]);
  return sorted[0] || 'red';
}

/**
 * AI Bot Helper: Selects the smartest playable card from hand.
 * Priority: Action cards (+2, Skip, Reverse) -> High point number cards -> Wilds.
 */
export function pickBotPlayableCard(
  hand: Card[],
  topCard: Card,
  activeColor: ChosenColor
): Card | null {
  const playable = hand.filter((c) => canPlayCard(c, topCard, activeColor));
  if (playable.length === 0) return null;

  // 1. Prioritize attack cards (+2, skip, reverse)
  const attacks = playable.filter((c) => c.type === 'draw2' || c.type === 'skip' || c.type === 'reverse');
  if (attacks.length > 0) return attacks[0];

  // 2. Prioritize matching color/number over Wilds to save Wilds
  const regular = playable.filter((c) => c.type === 'number');
  if (regular.length > 0) {
    // Pick the highest value number card
    return regular.sort((a, b) => (b.value || 0) - (a.value || 0))[0];
  }

  // 3. Play Wild or Wild 4
  return playable[0];
}

