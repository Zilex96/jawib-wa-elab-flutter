import { Card, CardColor, ChosenColor, CARD_COLORS } from '@jawib/shared';

/**
 * Generates the official 108-card deck for Jawib Wa El'ab.
 * - 4 colors: red, blue, green, yellow
 * - Per color:
 *   - One '0' (value 0, 0 pts)
 *   - Two each of 1..9 (value 1..9, face value pts)
 *   - Two 'skip' (20 pts)
 *   - Two 'reverse' (20 pts)
 *   - Two 'draw2' (20 pts)
 * - 4 'wild' (50 pts)
 * - 4 'wild4' (50 pts)
 * Total = (1 + 18 + 2 + 2 + 2) * 4 + 4 + 4 = 108 cards.
 */
export function createStandardDeck(): Card[] {
  const deck: Card[] = [];
  let cardCounter = 1;

  for (const color of CARD_COLORS) {
    // 1 zero card
    deck.push({
      id: `${color}_0_${cardCounter++}`,
      color,
      type: 'number',
      value: 0,
      points: 0,
    });

    // 2 copies of 1..9
    for (let v = 1; v <= 9; v++) {
      deck.push({
        id: `${color}_${v}_${cardCounter++}`,
        color,
        type: 'number',
        value: v,
        points: v,
      });
      deck.push({
        id: `${color}_${v}_${cardCounter++}`,
        color,
        type: 'number',
        value: v,
        points: v,
      });
    }

    // 2 skips
    deck.push({
      id: `${color}_skip_${cardCounter++}`,
      color,
      type: 'skip',
      points: 20,
    });
    deck.push({
      id: `${color}_skip_${cardCounter++}`,
      color,
      type: 'skip',
      points: 20,
    });

    // 2 reverses
    deck.push({
      id: `${color}_reverse_${cardCounter++}`,
      color,
      type: 'reverse',
      points: 20,
    });
    deck.push({
      id: `${color}_reverse_${cardCounter++}`,
      color,
      type: 'reverse',
      points: 20,
    });

    // 2 draw2s
    deck.push({
      id: `${color}_draw2_${cardCounter++}`,
      color,
      type: 'draw2',
      points: 20,
    });
    deck.push({
      id: `${color}_draw2_${cardCounter++}`,
      color,
      type: 'draw2',
      points: 20,
    });
  }

  // 4 Wilds
  for (let i = 0; i < 4; i++) {
    deck.push({
      id: `wild_${cardCounter++}`,
      color: 'wild',
      type: 'wild',
      points: 50,
    });
  }

  // 4 Wild Draw Fours
  for (let i = 0; i < 4; i++) {
    deck.push({
      id: `wild4_${cardCounter++}`,
      color: 'wild',
      type: 'wild4',
      points: 50,
    });
  }

  return deck;
}

/**
 * Pure Fisher-Yates shuffle with random source.
 */
export function shuffleDeck(deck: Card[], rng: () => number = Math.random): Card[] {
  const result = [...deck];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

/**
 * Deal 7 cards to each player from the top of the deck.
 */
export function dealInitialHands(
  deck: Card[],
  playerIds: string[],
  cardsPerPlayer: number = 7
): { hands: Record<string, Card[]>; remainingDeck: Card[] } {
  const currentDeck = [...deck];
  const hands: Record<string, Card[]> = {};

  for (const id of playerIds) {
    hands[id] = [];
  }

  for (let round = 0; round < cardsPerPlayer; round++) {
    for (const id of playerIds) {
      const card = currentDeck.pop();
      if (card) {
        hands[id].push(card);
      }
    }
  }

  return { hands, remainingDeck: currentDeck };
}

/**
 * Finds the first valid starting card from the deck.
 * As explicitly required by Section 9:
 * "أول بطاقة مكشوفة تكون رقمية وليست بطاقة تأثير. أعد الأوراق غير الرقمية إلى المخزون واخلطه."
 */
export function drawInitialTopCard(deck: Card[]): { topCard: Card; activeColor: ChosenColor; remainingDeck: Card[] } {
  const nonNumberCards: Card[] = [];
  const currentDeck = [...deck];

  while (currentDeck.length > 0) {
    const candidate = currentDeck.pop()!;
    if (candidate.type === 'number') {
      // Put non-number cards back into the deck and reshuffle
      const reshuffledDeck = shuffleDeck([...currentDeck, ...nonNumberCards]);
      return {
        topCard: candidate,
        activeColor: candidate.color as ChosenColor,
        remainingDeck: reshuffledDeck,
      };
    } else {
      nonNumberCards.push(candidate);
    }
  }

  throw new Error('No number card found in the entire deck to start the game.');
}

/**
 * Recycles the discard pile when the draw pile is empty,
 * keeping the top card on the table and shuffling the rest.
 */
export function recycleDiscardPile(discardPile: Card[], rng: () => number = Math.random): {
  topCard: Card;
  newDrawDeck: Card[];
  newDiscardPile: Card[];
} {
  if (discardPile.length === 0) {
    throw new Error('Discard pile is empty');
  }

  const pile = [...discardPile];
  const topCard = pile.pop()!; // keep the top card
  const newDrawDeck = shuffleDeck(pile, rng);

  return {
    topCard,
    newDrawDeck,
    newDiscardPile: [topCard],
  };
}
