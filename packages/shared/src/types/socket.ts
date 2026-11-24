import { Card, ChosenColor } from './cards.js';
import { ActiveQuestionPayload } from './questions.js';
import { PublicGameState, PlayerPrivateState, ChallengeState, LastCardCatchWindow } from './game.js';

export interface ClientToServerEvents {
  join_room: (
    data: { roomCode: string; playerName: string; avatar: string; sessionToken?: string },
    callback: (res: { success: boolean; error?: string; playerId?: string; sessionToken?: string }) => void
  ) => void;

  set_ready: (data: { isReady: boolean }) => void;
  update_categories: (data: { categoryIds: string[] }) => void;
  add_bot: (data?: { difficulty?: 'easy' | 'medium' | 'hard' }) => void;
  remove_bot: () => void;
  start_game: () => void;

  submit_answer: (
    data: { questionId: string; optionId: string },
    callback?: (res: { success: boolean; correct?: boolean; error?: string }) => void
  ) => void;

  play_card: (
    data: { cardId: string; chosenColor?: ChosenColor; declareLastCard?: boolean },
    callback?: (res: { success: boolean; error?: string }) => void
  ) => void;

  draw_card: (callback?: (res: { success: boolean; drawnCard?: Card; error?: string }) => void) => void;
  pass_turn: (callback?: (res: { success: boolean; error?: string }) => void) => void;

  respond_challenge: (data: { challenge: boolean }) => void;
  call_last_card: () => void;
  catch_last_card: (data: { targetPlayerId: string }) => void;

  request_next_round: () => void;
  restart_tournament: () => void;

  player_window_blurred: () => void;
  send_reaction: (data: { emojiId: 'angry' | 'happy' | 'sad' | 'laugh' | 'cry' | 'flex' | string }) => void;
}

export interface CardAnimationEvent {
  type: 'deal' | 'play' | 'draw' | 'reverse' | 'skip' | 'eliminate';
  playerId: string;
  card?: Card;
  targetPlayerId?: string;
  count?: number;
}

export interface ServerToClientEvents {
  room_joined: (data: {
    playerId: string;
    sessionToken: string;
    isHost: boolean;
    publicState: PublicGameState;
    privateState: PlayerPrivateState;
  }) => void;

  public_state_update: (state: PublicGameState) => void;
  private_state_update: (state: PlayerPrivateState) => void;
  question_received: (payload: ActiveQuestionPayload) => void;
  answer_result: (data: { correct: boolean; explanation?: string }) => void;
  challenge_verdict: (data: {
    illegal: boolean;
    penalizedPlayerId: string;
    penalizedPlayerName: string;
    cardsDrawn: number;
    messageAr: string;
  }) => void;
  card_animation: (event: CardAnimationEvent) => void;
  play_sound: (sound: 'card_play' | 'card_draw' | 'correct' | 'wrong' | 'timer_tick' | 'reverse' | 'wild' | 'eliminated' | 'win') => void;
  toast_message: (data: { type: 'info' | 'success' | 'warning' | 'error'; messageAr: string }) => void;
  error_message: (messageAr: string) => void;

  player_reaction: (data: {
    playerId: string;
    emojiId: string;
    emojiChar: string;
    timestamp: number;
  }) => void;

  penalty_draw: (data: {
    count: number;
    reasonAr: string;
    titleAr?: string;
  }) => void;
}

