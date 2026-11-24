import { Card, CardColor, ChosenColor } from './cards.js';

export type GamePhase =
  | 'LOBBY'
  | 'DEALING'
  | 'PLAYING'
  | 'ROUND_RESULTS'
  | 'TOURNAMENT_FINISHED'
  | 'PAUSED';

export type TurnPhase =
  | 'RESOLVING_EFFECTS'
  | 'MEDIA_PLAYING'
  | 'QUESTION_ACTIVE'
  | 'CARD_ACTION'
  | 'DRAW_FOUR_CHALLENGE'
  | 'LAST_CARD_WINDOW'
  | 'TURN_END';

export type PlayerStatus = 'active' | 'eliminated' | 'disconnected' | 'withdrawn';

export interface PublicPlayer {
  id: string;
  name: string;
  avatar: string;
  cardCount: number;
  isHost: boolean;
  isReady: boolean;
  isTurn: boolean;
  isBot?: boolean;
  status: PlayerStatus;
  calledLastCard: boolean; // whether "باقي وحدة!" was declared
  roundPoints?: number;
  eliminatedInRound?: number;
}

export interface ChallengeState {
  targetPlayerId: string; // the player who was hit with +4
  playedByPlayerId: string; // the player who played +4
  chosenColor: ChosenColor;
  expiresAt: number; // 5 seconds window
}

export interface LastCardCatchWindow {
  suspectPlayerId: string; // player who has 1 card but didn't say "باقي وحدة!"
  expiresAt: number; // 2 seconds window
}

export interface PlayerScoreSummary {
  playerId: string;
  playerName: string;
  remainingCards: number;
  points: number;
  isWinner: boolean;
  isEliminated: boolean;
  tieBreakerDraw?: boolean;
}

export interface RoundResultPayload {
  roundNumber: number;
  winnerPlayerId: string;
  winnerPlayerName: string;
  scores: PlayerScoreSummary[];
  eliminatedPlayerId: string;
  eliminatedPlayerName: string;
  remainingPlayerCount: number;
  isFinalRound: boolean;
}

export interface TournamentResultPayload {
  championId: string;
  championName: string;
  championAvatar: string;
  standings: Array<{
    rank: number;
    playerId: string;
    playerName: string;
    eliminatedRound: number;
  }>;
}

/**
 * The public game state visible to everyone in the room.
 * Strict privacy: Never contains hidden hands, question texts, or answers.
 */
export interface PublicGameState {
  roomId: string;
  roomCode: string;
  phase: GamePhase;
  turnPhase: TurnPhase;
  roundNumber: number;
  currentTurnPlayerId: string | null;
  playDirection: 1 | -1; // 1 = clockwise, -1 = counter-clockwise
  topCard: Card | null;
  activeColor: ChosenColor | null;
  drawDeckCount: number;
  discardPileCount: number;
  turnDeadline: number | null; // timestamp ms
  turnDurationSeconds: number;
  players: PublicPlayer[];
  selectedCategoryIds: string[];
  challengeState: ChallengeState | null;
  lastCardCatchWindow: LastCardCatchWindow | null;
  roundResult: RoundResultPayload | null;
  tournamentResult: TournamentResultPayload | null;
  statusMessageAr: string;
}

/**
 * Private state sent strictly to the requesting authenticated player.
 */
export interface PlayerPrivateState {
  playerId: string;
  hand: Card[];
  hasDrawnThisTurn: boolean;
  canPlayAnyCard: boolean;
}
