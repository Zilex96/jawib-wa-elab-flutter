import { Card, PlayerScoreSummary, RoundResultPayload } from '@jawib/shared';

/**
 * Calculates the total score of remaining cards in a player's hand for this round.
 * Numbers = face value (0-9)
 * Action (skip, reverse, draw2) = 20 points
 * Wild (wild, wild4) = 50 points
 */
export function calculateHandScore(hand: Card[]): number {
  return hand.reduce((total, card) => total + card.points, 0);
}

export interface PlayerRoundData {
  id: string;
  name: string;
  hand: Card[];
  isWinner: boolean;
}

/**
 * Calculates round elimination and standings strictly according to Section 11:
 * 1. Round winner is protected (0 points).
 * 2. Calculate score for all remaining hands.
 * 3. Eliminate player with the highest score.
 * 4. In case of tie for highest score:
 *    a. Eliminate the player with MORE cards in hand among the tied players.
 *    b. If still tied: Perform fair server draw between them.
 */
export function resolveRoundElimination(
  roundNumber: number,
  players: PlayerRoundData[],
  rng: () => number = Math.random
): RoundResultPayload {
  const winner = players.find((p) => p.isWinner || p.hand.length === 0);
  if (!winner) {
    throw new Error('A round cannot end without a winner who emptied their hand.');
  }

  // Calculate scores
  const scores: PlayerScoreSummary[] = players.map((p) => {
    const isWin = p.id === winner.id;
    return {
      playerId: p.id,
      playerName: p.name,
      remainingCards: p.hand.length,
      points: isWin ? 0 : calculateHandScore(p.hand),
      isWinner: isWin,
      isEliminated: false,
    };
  });

  // Non-winners who are eligible for elimination
  const nonWinners = scores.filter((s) => !s.isWinner);

  if (nonWinners.length === 0) {
    throw new Error('Not enough non-winners to evaluate elimination.');
  }

  // Find max points
  const maxPoints = Math.max(...nonWinners.map((s) => s.points));
  const highestScorers = nonWinners.filter((s) => s.points === maxPoints);

  let eliminatedSummary: PlayerScoreSummary;

  if (highestScorers.length === 1) {
    eliminatedSummary = highestScorers[0];
  } else {
    // Tie breaker 1: Largest number of cards
    const maxCardCount = Math.max(...highestScorers.map((s) => s.remainingCards));
    const tiedByCards = highestScorers.filter((s) => s.remainingCards === maxCardCount);

    if (tiedByCards.length === 1) {
      eliminatedSummary = tiedByCards[0];
    } else {
      // Tie breaker 2: Fair server draw
      const chosenIndex = Math.floor(rng() * tiedByCards.length);
      eliminatedSummary = tiedByCards[chosenIndex];
      eliminatedSummary.tieBreakerDraw = true;
    }
  }

  eliminatedSummary.isEliminated = true;

  const remainingPlayersCount = players.length - 1;
  const isFinalRound = remainingPlayersCount === 1;

  return {
    roundNumber,
    winnerPlayerId: winner.id,
    winnerPlayerName: winner.name,
    scores,
    eliminatedPlayerId: eliminatedSummary.playerId,
    eliminatedPlayerName: eliminatedSummary.playerName,
    remainingPlayerCount: remainingPlayersCount,
    isFinalRound,
  };
}
