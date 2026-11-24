import crypto from 'crypto';
import {
  Card,
  ChosenColor,
  PublicPlayer,
  PublicGameState,
  PlayerPrivateState,
  GamePhase,
  TurnPhase,
  ActiveQuestionPayload,
  Question,
  ChallengeState,
  LastCardCatchWindow,
  RoundResultPayload,
  TournamentResultPayload,
  GAME_RULES,
} from '@jawib/shared';
import {
  createStandardDeck,
  shuffleDeck,
  dealInitialHands,
  drawInitialTopCard,
  recycleDiscardPile,
  canPlayCard,
  isWildDrawFourLegal,
  handleReverseEffect,
  resolveRoundElimination,
  createPlayerQuestionPayload,
  shouldRetireQuestion,
  QuestionBankManager,
  pickBotColor,
  pickBotPlayableCard,
} from '@jawib/game-engine';
import { TimerService } from './TimerService.js';
import { db } from '../database/db.js';

export interface RoomPlayer {
  id: string;
  sessionToken: string;
  name: string;
  avatar: string;
  socketId: string | null;
  isHost: boolean;
  isReady: boolean;
  hand: Card[];
  connectionStatus: 'connected' | 'disconnected';
  participationStatus: 'active' | 'eliminated' | 'withdrawn';
  status: 'active' | 'eliminated' | 'disconnected' | 'withdrawn';
  calledLastCard: boolean;
  eliminatedRound?: number;
  eliminatedAt?: number;
  disconnectTimeout?: NodeJS.Timeout;
  isBot?: boolean;
  botDifficulty?: 'easy' | 'medium' | 'hard';
  lastReactionTime?: number;
}

export const ALLOWED_EMOJIS: Record<string, string> = {
  angry: '😡',
  happy: '😄',
  sad: '😢',
  laugh: '😂',
  cry: '😭',
  flex: '😎',
};

const BOT_PROFILES = [
  { name: 'الروبوت فهد 🤖', avatar: '🤖' },
  { name: 'الروبوت سارة 🤖', avatar: '🦊' },
  { name: 'الروبوت حكيم 🤖', avatar: '🦉' },
  { name: 'الروبوت ليلى 🤖', avatar: '👑' },
  { name: 'الروبوت رعد 🤖', avatar: '⚡' },
  { name: 'الروبوت شمس 🤖', avatar: '🌟' },
  { name: 'الروبوت صقر 🤖', avatar: '🦅' },
];

export class GameRoom {
  public readonly id: string;
  public readonly code: string;

  private phase: GamePhase = 'LOBBY';
  private turnPhase: TurnPhase = 'QUESTION_ACTIVE';
  private roundNumber: number = 0;
  private turnRevision: number = 0;

  private players: RoomPlayer[] = [];
  private seatOrder: string[] = []; // Fixed seat ordering by player ID
  private currentTurnPlayerId: string | null = null;
  private playDirection: 1 | -1 = 1;

  private drawDeck: Card[] = [];
  private discardPile: Card[] = [];
  private activeColor: ChosenColor | null = null;

  private questionBank: QuestionBankManager;
  private selectedCategoryIds: string[] = [];

  // Active question state
  private activeQuestion: Question | null = null;
  private activeQuestionTracker: Set<string> = new Set(); // IDs of players who failed the current question

  // Challenge and Last Card states
  private challengeState: ChallengeState | null = null;
  private wildDrawFourHandSnapshot: Card[] = [];
  private wildDrawFourColorBeforePlay: ChosenColor = 'red';
  private wildDrawFourPlayedById: string = '';

  private lastCardCatchWindow: LastCardCatchWindow | null = null;
  private pendingAdvanceStep: number | null = null; // Preserves Skip / Reverse / Step during catch window

  // Single card drawn this turn flag
  private hasDrawnCardThisTurn: boolean = false;
  private justDrawnCard: Card | null = null;

  // Round & Tournament Results
  private lastRoundResult: RoundResultPayload | null = null;
  private tournamentResult: TournamentResultPayload | null = null;
  private statusMessageAr: string = 'في انتظار انضمام واستعداد اللاعبين...';

  // Timers
  private turnTimer: TimerService = new TimerService();
  private challengeTimer: TimerService = new TimerService();
  private lastCardTimer: TimerService = new TimerService();
  private botActionTimeout: NodeJS.Timeout | null = null;
  private autoPassTimeout: NodeJS.Timeout | null = null;
  private dealingTimeout: NodeJS.Timeout | null = null;
  private championTimeout: NodeJS.Timeout | null = null;

  // Reserved host token
  private reservedHostToken: string | null = null;

  // Sockets notification callbacks
  private notifyStateChange: () => void;
  private emitToPlayer: (playerId: string, event: string, payload: any) => void;
  private emitToAll: (event: string, payload: any) => void;

  constructor(
    id: string,
    code: string,
    notifyStateChange: () => void,
    emitToPlayer: (playerId: string, event: string, payload: any) => void,
    emitToAll: (event: string, payload: any) => void,
    reservedHostToken?: string
  ) {
    this.id = id;
    this.code = code;
    this.notifyStateChange = notifyStateChange;
    this.emitToPlayer = emitToPlayer;
    this.emitToAll = emitToAll;
    this.reservedHostToken = reservedHostToken || null;

    const allQuestions = db.getQuestions({ status: 'published' });
    this.questionBank = new QuestionBankManager(allQuestions);
    this.selectedCategoryIds = db.getCategories().filter((c) => c.enabled).map((c) => c.id);
  }

  private clearBotTimeout(): void {
    if (this.botActionTimeout) {
      clearTimeout(this.botActionTimeout);
      this.botActionTimeout = null;
    }
  }

  private clearAutoPassTimeout(): void {
    if (this.autoPassTimeout) {
      clearTimeout(this.autoPassTimeout);
      this.autoPassTimeout = null;
    }
  }

  public clearAllTimers(): void {
    this.turnTimer.cancel();
    this.challengeTimer.cancel();
    this.lastCardTimer.cancel();
    this.clearBotTimeout();
    this.clearAutoPassTimeout();
    if (this.dealingTimeout) {
      clearTimeout(this.dealingTimeout);
      this.dealingTimeout = null;
    }
    if (this.championTimeout) {
      clearTimeout(this.championTimeout);
      this.championTimeout = null;
    }
    for (const p of this.players) {
      if (p.disconnectTimeout) {
        clearTimeout(p.disconnectTimeout);
        p.disconnectTimeout = undefined;
      }
    }
  }

  public emitForceClose(reasonAr: string): void {
    this.emitToAll('room_closed', { reasonAr });
    this.clearAllTimers();
  }

  public getAllPlayers(): RoomPlayer[] {
    return this.players;
  }

  public getActivePlayers(): RoomPlayer[] {
    // Participants still active in the tournament (even if temporarily disconnected)
    return this.players.filter((p) => p.participationStatus === 'active');
  }

  public getCurrentTurnPlayer(): RoomPlayer | null {
    if (!this.currentTurnPlayerId) return null;
    const player = this.players.find((p) => p.id === this.currentTurnPlayerId);
    if (!player || player.participationStatus !== 'active') return null;
    return player;
  }

  public getTopCard(): Card | null {
    return this.discardPile.length > 0 ? this.discardPile[this.discardPile.length - 1] : null;
  }

  // ================= Bot Management =================
  public addBotPlayer(callerPlayerId?: string, difficulty: 'easy' | 'medium' | 'hard' = 'medium'): RoomPlayer {
    if (this.phase !== 'LOBBY') {
      throw new Error('لا يمكن إضافة روبوت أثناء مباراة جارية.');
    }
    if (callerPlayerId) {
      const caller = this.players.find((p) => p.id === callerPlayerId);
      if (!caller || !caller.isHost) {
        throw new Error('فقط مضيف الغرفة يملك صلاحية إضافة روبوت.');
      }
    }
    if (this.players.length >= GAME_RULES.MAX_PLAYERS) {
      throw new Error(`الغرفة ممتلئة بالكامل (${GAME_RULES.MAX_PLAYERS} لاعبين).`);
    }

    const usedNames = new Set(this.players.map((p) => p.name));
    const profile = BOT_PROFILES.find((b) => !usedNames.has(b.name)) || {
      name: `روبوت ${this.players.length + 1} 🤖`,
      avatar: 'avatar_5',
    };

    const botId = `bot_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`;
    const botPlayer: RoomPlayer = {
      id: botId,
      sessionToken: `tok_bot_${botId}`,
      name: profile.name,
      avatar: profile.avatar,
      socketId: null,
      isHost: false,
      isReady: true,
      hand: [],
      connectionStatus: 'connected',
      participationStatus: 'active',
      status: 'active',
      calledLastCard: false,
      isBot: true,
      botDifficulty: difficulty,
    };

    this.players.push(botPlayer);
    this.seatOrder.push(botId);
    this.broadcastState();
    return botPlayer;
  }

  public removeBotPlayer(callerPlayerId?: string): boolean {
    if (this.phase !== 'LOBBY') return false;
    if (callerPlayerId) {
      const caller = this.players.find((p) => p.id === callerPlayerId);
      if (!caller || !caller.isHost) {
        throw new Error('فقط مضيف الغرفة يملك صلاحية إزالة روبوت.');
      }
    }
    const botIdx = [...this.players].reverse().findIndex((p) => p.isBot);
    if (botIdx === -1) return false;
    const realIdx = this.players.length - 1 - botIdx;
    const removedBot = this.players.splice(realIdx, 1)[0];
    this.seatOrder = this.seatOrder.filter((id) => id !== removedBot.id);
    this.broadcastState();
    return true;
  }

  // ================= Player & Session Management =================
  public addOrReconnectPlayer(
    name: string,
    avatar: string,
    socketId: string,
    sessionToken?: string,
    hostToken?: string
  ): { player: RoomPlayer; isReconnect: boolean } {
    const cleanName = (name || '').trim().slice(0, 20) || 'لاعب';

    // 1. Session Reconnect Attempt
    if (sessionToken) {
      const existing = this.players.find((p) => p.sessionToken === sessionToken);
      if (existing) {
        existing.socketId = socketId;
        existing.connectionStatus = 'connected';
        if (existing.disconnectTimeout) {
          clearTimeout(existing.disconnectTimeout);
          existing.disconnectTimeout = undefined;
        }

        // Keep eliminated status eliminated; active status active
        if (existing.participationStatus === 'active') {
          existing.status = 'active';
        } else if (existing.participationStatus === 'eliminated') {
          existing.status = 'eliminated';
        } else if (existing.participationStatus === 'withdrawn') {
          existing.status = 'withdrawn';
        }

        this.broadcastState();
        return { player: existing, isReconnect: true };
      }
    }

    // 2. Joining during active game
    if (this.phase !== 'LOBBY') {
      throw new Error('لا يمكن الانضمام كلاعب أثناء بطولة جارية. يمكنك المشاهدة فقط.');
    }

    if (this.players.length >= GAME_RULES.MAX_PLAYERS) {
      throw new Error(`الغرفة ممتلئة بالكامل (${GAME_RULES.MAX_PLAYERS} لاعبين).`);
    }

    if (this.players.some((p) => p.name.toLowerCase() === cleanName.toLowerCase())) {
      throw new Error('هذا الاسم مستخدم بالفعل داخل الغرفة.');
    }

    const playerId = `p_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`;
    const newSessionToken = `tok_${Date.now()}_${crypto.randomBytes(16).toString('hex')}`;

    // Host reservation verification
    let isHost = false;
    if (this.reservedHostToken) {
      if (hostToken === this.reservedHostToken || this.players.length === 0) {
        isHost = true;
        this.reservedHostToken = null; // Host claimed the reservation
      }
    } else {
      const hasHost = this.players.some((p) => p.isHost && !p.isBot && p.participationStatus !== 'withdrawn');
      isHost = !hasHost;
    }

    const newPlayer: RoomPlayer = {
      id: playerId,
      sessionToken: newSessionToken,
      name: cleanName,
      avatar: avatar || 'avatar_1',
      socketId,
      isHost,
      isReady: isHost, // Host is ready by default
      hand: [],
      connectionStatus: 'connected',
      participationStatus: 'active',
      status: 'active',
      calledLastCard: false,
    };

    this.players.push(newPlayer);
    this.seatOrder.push(playerId);
    this.broadcastState();
    return { player: newPlayer, isReconnect: false };
  }

  public handleDisconnect(socketId: string): void {
    const player = this.players.find((p) => p.socketId === socketId);
    if (!player) return;

    player.socketId = null;
    player.connectionStatus = 'disconnected';

    if (this.phase === 'LOBBY') {
      // In lobby, immediately remove disconnected player
      this.players = this.players.filter((p) => p.id !== player.id);
      this.seatOrder = this.seatOrder.filter((id) => id !== player.id);
      this.migrateHostIfNeeded();
      this.broadcastState();
    } else {
      // In-game: start 60s grace period.
      // NOTE: participationStatus remains 'active', so other players' turns do NOT shift!
      if (player.participationStatus === 'active') {
        player.status = 'disconnected';
        player.disconnectTimeout = setTimeout(() => {
          this.handlePlayerWithdraw(player.id);
        }, GAME_RULES.RECONNECT_GRACE_PERIOD_SECONDS * 1000);
      }

      this.migrateHostIfNeeded();
      this.broadcastState();
    }
  }

  private handlePlayerWithdraw(playerId: string): void {
    const player = this.players.find((p) => p.id === playerId);
    if (!player || player.participationStatus === 'withdrawn') return;

    player.participationStatus = 'withdrawn';
    player.status = 'withdrawn';
    player.eliminatedAt = Date.now();
    player.eliminatedRound = this.roundNumber;

    this.emitToAll('toast_message', {
      type: 'warning',
      messageAr: `انسحب اللاعب ${player.name} لانتهاء مهلة إعادة الاتصال.`,
    });

    // Recycle hand
    if (player.hand.length > 0) {
      this.drawDeck = shuffleDeck([...this.drawDeck, ...player.hand]);
      player.hand = [];
    }

    // Check remaining participants
    const remainingActive = this.getActivePlayers();
    if (remainingActive.length === 1) {
      this.finishTournament(remainingActive[0]);
      return;
    } else if (remainingActive.length === 0) {
      this.phase = 'TOURNAMENT_FINISHED';
      this.statusMessageAr = 'ألغيت البطولة لانسحاب جميع اللاعبين.';
      this.broadcastState();
      return;
    }

    // If it was the withdrawn player's turn, advance cleanly
    if (this.currentTurnPlayerId === playerId) {
      this.turnTimer.cancel();
      this.advanceTurnToNextPlayer(false);
    } else {
      this.broadcastState();
    }
  }

  public leaveRoom(playerId: string): { success: boolean; roomClosed?: boolean } {
    const player = this.players.find((p) => p.id === playerId);
    if (!player) return { success: false };

    if (player.disconnectTimeout) {
      clearTimeout(player.disconnectTimeout);
      player.disconnectTimeout = undefined;
    }

    if (this.phase === 'LOBBY') {
      this.players = this.players.filter((p) => p.id !== playerId);
      this.seatOrder = this.seatOrder.filter((id) => id !== playerId);
      const remainingHumans = this.players.filter((p) => !p.isBot);
      if (this.players.length === 0 || remainingHumans.length === 0) {
        this.clearAllTimers();
        return { success: true, roomClosed: true };
      }
      this.migrateHostIfNeeded();
      this.broadcastState();
      return { success: true, roomClosed: false };
    }

    // In-game withdrawal
    player.participationStatus = 'withdrawn';
    player.status = 'withdrawn';
    player.socketId = null;
    player.connectionStatus = 'disconnected';
    player.eliminatedAt = Date.now();
    player.eliminatedRound = this.roundNumber;

    if (player.hand.length > 0) {
      this.drawDeck = shuffleDeck([...this.drawDeck, ...player.hand]);
      player.hand = [];
    }

    this.emitToAll('toast_message', {
      type: 'info',
      messageAr: `غادر ${player.name} المباراة.`,
    });

    const remainingHumans = this.players.filter((p) => !p.isBot && p.participationStatus !== 'withdrawn');
    const remainingActive = this.getActivePlayers();

    if (remainingHumans.length === 0) {
      this.clearAllTimers();
      this.phase = 'TOURNAMENT_FINISHED';
      return { success: true, roomClosed: true };
    }

    if (remainingActive.length <= 1) {
      this.finishTournament(remainingActive[0]);
      return { success: true, roomClosed: false };
    }

    if (this.currentTurnPlayerId === playerId) {
      this.turnTimer.cancel();
      this.advanceTurnToNextPlayer(false);
    } else {
      this.broadcastState();
    }

    this.migrateHostIfNeeded();
    return { success: true, roomClosed: false };
  }

  public cancelMatch(playerId: string): { success: boolean } {
    const player = this.players.find((p) => p.id === playerId);
    if (!player || !player.isHost) {
      throw new Error('فقط مضيف الغرفة يملك صلاحية إلغاء المباراة.');
    }
    this.clearAllTimers();
    this.phase = 'TOURNAMENT_FINISHED';
    this.statusMessageAr = 'تم إلغاء المباراة من قبل المضيف.';
    this.emitToAll('toast_message', {
      type: 'warning',
      messageAr: 'تم إلغاء المباراة والعودة للردهة.',
    });
    return { success: true };
  }

  private migrateHostIfNeeded(): void {
    const hostActive = this.players.find((p) => p.isHost && p.participationStatus !== 'withdrawn' && p.socketId !== null);
    if (!hostActive) {
      const nextCandidate = this.players.find((p) => p.participationStatus === 'active' && p.socketId !== null && !p.isBot);
      if (nextCandidate) {
        this.players.forEach((p) => (p.isHost = false));
        nextCandidate.isHost = true;
        this.emitToAll('toast_message', {
          type: 'info',
          messageAr: `انتقلت استضافة الغرفة إلى ${nextCandidate.name}.`,
        });
      }
    }
  }

  public setPlayerReady(playerId: string, isReady: boolean): void {
    if (this.phase !== 'LOBBY') return;
    const player = this.players.find((p) => p.id === playerId);
    if (player) {
      player.isReady = isReady;
      this.broadcastState();
    }
  }

  public updateSelectedCategories(hostPlayerId: string, categoryIds: string[]): void {
    if (this.phase !== 'LOBBY') return;
    const host = this.players.find((p) => p.id === hostPlayerId && p.isHost);
    if (!host) throw new Error('مضيف الغرفة فقط يمكنه تغيير الفئات.');

    if (categoryIds.length === 0) {
      throw new Error('يجب اختيار فئة واحدة على الأقل.');
    }

    this.selectedCategoryIds = [...categoryIds];
    this.broadcastState();
  }

  // ================= Tournament & Round Lifecycle =================
  public startTournament(hostPlayerId: string): void {
    if (this.phase !== 'LOBBY' && this.phase !== 'TOURNAMENT_FINISHED') return;
    const host = this.players.find((p) => p.id === hostPlayerId && p.isHost);
    if (!host) throw new Error('مضيف الغرفة فقط يحق له بدء البطولة.');

    const activePlayers = this.getActivePlayers();
    if (activePlayers.length < GAME_RULES.MIN_PLAYERS) {
      throw new Error(`يلزم على الأقل ${GAME_RULES.MIN_PLAYERS} لاعبين لبدء المباراة.`);
    }

    const unready = activePlayers.filter((p) => !p.isReady);
    if (unready.length > 0) {
      throw new Error('جميع اللاعبين يجب أن يكونوا في حالة استعداد.');
    }

    // Reset question bank & tournament records
    const allPublished = db.getQuestions({ status: 'published' });
    this.questionBank.setQuestions(allPublished);
    this.roundNumber = 0;
    this.tournamentResult = null;

    // Fixed seat ordering (shuffled once at tournament start)
    const shuffledSeats = [...activePlayers.map((p) => p.id)].sort(() => Math.random() - 0.5);
    this.seatOrder = shuffledSeats;

    this.startNextRound(hostPlayerId);
  }

  public startNextRound(hostPlayerId?: string): void {
    if (hostPlayerId) {
      const host = this.players.find((p) => p.id === hostPlayerId && p.isHost);
      if (!host && this.roundNumber > 0) {
        throw new Error('فقط مضيف الغرفة يملك صلاحية بدء الجولة التالية.');
      }
    }

    this.roundNumber++;
    this.phase = 'DEALING';
    this.statusMessageAr = `بدء الجولة رقم ${this.roundNumber}... جاري توزيع البطاقات!`;

    const activePlayers = this.getActivePlayers();
    if (activePlayers.length <= 1) {
      this.finishTournament(activePlayers[0]);
      return;
    }

    // Create fresh 108 cards deck and shuffle
    const rawDeck = createStandardDeck();
    const shuffled = shuffleDeck(rawDeck);

    // Deal 7 cards to each active player
    const { hands, remainingDeck } = dealInitialHands(
      shuffled,
      activePlayers.map((p) => p.id),
      GAME_RULES.INITIAL_HAND_SIZE
    );

    for (const p of activePlayers) {
      p.hand = hands[p.id] || [];
      p.calledLastCard = false;
    }

    // Guarantee that the first card on the table is a NUMBER card
    const { topCard, activeColor, remainingDeck: finalDeck } = drawInitialTopCard(remainingDeck);
    this.drawDeck = finalDeck;
    this.discardPile = [topCard];
    this.activeColor = activeColor;
    this.playDirection = 1;

    // Pick first player based on round number and active seats
    const activeSeatIds = this.seatOrder.filter((id) => this.players.some((p) => p.id === id && p.participationStatus === 'active'));
    this.currentTurnPlayerId = activeSeatIds[(this.roundNumber - 1) % activeSeatIds.length] || activePlayers[0].id;

    this.activeQuestion = null;
    this.activeQuestionTracker.clear();
    this.hasDrawnCardThisTurn = false;
    this.justDrawnCard = null;

    this.emitToAll('card_animation', { type: 'deal', playerId: '', count: 7 });
    this.emitToAll('play_sound', 'card_draw');
    this.broadcastState();

    if (this.dealingTimeout) clearTimeout(this.dealingTimeout);
    this.dealingTimeout = setTimeout(() => {
      this.phase = 'PLAYING';
      this.startTurn();
    }, 1500);
  }

  // ================= Turn Flow =================
  private startTurn(): void {
    this.turnRevision++;
    this.clearBotTimeout();
    this.clearAutoPassTimeout();
    this.turnTimer.cancel();
    this.challengeTimer.cancel();
    this.lastCardTimer.cancel();

    const activePlayers = this.getActivePlayers();
    if (activePlayers.length <= 1) {
      this.finishTournament(activePlayers[0]);
      return;
    }

    this.hasDrawnCardThisTurn = false;
    this.justDrawnCard = null;

    const currentPlayer = this.getCurrentTurnPlayer();
    if (!currentPlayer) return;

    // If there is no active question currently passing around, select a brand new one
    if (!this.activeQuestion) {
      const nextQ = this.questionBank.selectNextQuestion(this.selectedCategoryIds);
      if (!nextQ) {
        this.phase = 'PAUSED';
        this.statusMessageAr = 'نفد بنك الأسئلة في الفئات المختارة!';
        this.broadcastState();
        return;
      }
      this.activeQuestion = nextQ;
      this.activeQuestionTracker.clear();
    }

    const cat = db.getCategoryById(this.activeQuestion.categoryId);
    const catName = cat ? cat.nameAr : 'عام';

    // Build private payload for the active player only
    const payload = createPlayerQuestionPayload(this.activeQuestion, catName);

    if (payload.hasMediaDelay) {
      this.turnPhase = 'MEDIA_PLAYING';
      this.statusMessageAr = `دور ${currentPlayer.name} — يشاهد المقطع أولاً...`;

      const clipDuration = Math.max(3, (payload.clipEndSeconds || 6) - (payload.clipStartSeconds || 0));
      this.turnTimer.start(clipDuration, () => {
        this.openQuestionCountdown(currentPlayer, payload);
      });

      payload.deadline = this.turnTimer.getDeadline() ?? (Date.now() + clipDuration * 1000);
      this.emitToPlayer(currentPlayer.id, 'question_received', payload);
      this.broadcastState();
    } else {
      this.openQuestionCountdown(currentPlayer, payload);
    }
  }

  private openQuestionCountdown(currentPlayer: RoomPlayer, payload: ActiveQuestionPayload): void {
    this.turnPhase = 'QUESTION_ACTIVE';
    this.statusMessageAr = `دور ${currentPlayer.name} — يجاوب الآن (${GAME_RULES.QUESTION_TIMEOUT_SECONDS} ثانية)...`;

    this.turnTimer.start(GAME_RULES.QUESTION_TIMEOUT_SECONDS, () => {
      this.handleQuestionTimeout(currentPlayer.id);
    });

    payload.timeLimitSeconds = GAME_RULES.QUESTION_TIMEOUT_SECONDS;
    payload.deadline = this.turnTimer.getDeadline() ?? (Date.now() + GAME_RULES.QUESTION_TIMEOUT_SECONDS * 1000);

    this.emitToPlayer(currentPlayer.id, 'question_received', payload);
    this.broadcastState();

    if (currentPlayer.isBot) {
      this.scheduleBotAnswer(currentPlayer);
    }
  }

  public submitAnswer(playerId: string, questionId: string, optionId: string): { success: boolean; correct?: boolean; error?: string } {
    if (this.phase !== 'PLAYING' || this.turnPhase !== 'QUESTION_ACTIVE') {
      return { success: false, error: 'ليس وقت الإجابة حالياً.' };
    }

    const currentPlayer = this.getCurrentTurnPlayer();
    if (!currentPlayer || currentPlayer.id !== playerId) {
      return { success: false, error: 'ليس دورك للإجابة.' };
    }

    if (!this.activeQuestion || this.activeQuestion.id !== questionId) {
      return { success: false, error: 'السؤال منتهي أو غير متطابق.' };
    }

    if (this.turnTimer.isExpired()) {
      return { success: false, error: 'انتهى الوقت المحدد للإجابة.' };
    }

    this.turnTimer.cancel();

    const isCorrect = optionId === this.activeQuestion.correctOptionId;

    if (isCorrect) {
      this.emitToPlayer(playerId, 'answer_result', {
        correct: true,
        explanation: this.activeQuestion.explanation,
      });
      this.emitToAll('play_sound', 'correct');

      // Consume question so it won't repeat in this tournament
      this.questionBank.consumeQuestion(this.activeQuestion.id);
      this.activeQuestion = null;
      this.activeQuestionTracker.clear();

      // Transition to Card Play Stage
      this.turnPhase = 'CARD_ACTION';
      this.statusMessageAr = `إجابة صحيحة! ${currentPlayer.name} يختار بطاقته أو يسحب...`;

      this.turnTimer.start(GAME_RULES.CARD_PLAY_TIMEOUT_SECONDS, () => {
        this.handleCardPlayTimeout(currentPlayer.id);
      });

      this.broadcastState();

      if (currentPlayer.isBot) {
        this.scheduleBotCardAction(currentPlayer);
      }

      return { success: true, correct: true };
    } else {
      this.emitToPlayer(playerId, 'answer_result', {
        correct: false,
      });
      this.emitToAll('play_sound', 'wrong');

      this.activeQuestionTracker.add(playerId);
      this.statusMessageAr = `إجابة غير صحيحة من ${currentPlayer.name}، ينتقل السؤال للتالي!`;

      // Check if all active players failed this question
      const activePlayerIds = this.getActivePlayers().map((p) => p.id);
      if (shouldRetireQuestion(this.activeQuestionTracker, activePlayerIds)) {
        this.questionBank.consumeQuestion(this.activeQuestion.id);
        this.activeQuestion = null;
        this.activeQuestionTracker.clear();
        this.statusMessageAr = `أخفق الجميع في هذا السؤال! سيتم استبعاده واختيار سؤال جديد.`;
      }

      this.advanceTurnToNextPlayer(false);
      return { success: true, correct: false };
    }
  }

  private handleQuestionTimeout(playerId: string): void {
    const currentPlayer = this.getCurrentTurnPlayer();
    if (!currentPlayer || currentPlayer.id !== playerId) return;

    this.activeQuestionTracker.add(playerId);
    this.statusMessageAr = `انتهى وقت الإجابة لـ ${currentPlayer.name}! ينتقل السؤال للتالي.`;
    this.emitToPlayer(playerId, 'answer_result', { correct: false });
    this.emitToAll('play_sound', 'wrong');

    const activePlayerIds = this.getActivePlayers().map((p) => p.id);
    if (this.activeQuestion && shouldRetireQuestion(this.activeQuestionTracker, activePlayerIds)) {
      this.questionBank.consumeQuestion(this.activeQuestion.id);
      this.activeQuestion = null;
      this.activeQuestionTracker.clear();
    }

    this.advanceTurnToNextPlayer(false);
  }

  // ================= Card Playing & Drawing =================
  public playCard(
    playerId: string,
    cardId: string,
    chosenColor?: ChosenColor,
    declareLastCard: boolean = false
  ): { success: boolean; error?: string } {
    if (this.phase !== 'PLAYING' || this.turnPhase !== 'CARD_ACTION') {
      return { success: false, error: 'ليس وقت لعب البطاقة حالياً.' };
    }

    const currentPlayer = this.getCurrentTurnPlayer();
    if (!currentPlayer || currentPlayer.id !== playerId) {
      return { success: false, error: 'ليس دورك للعب.' };
    }

    const cardIndex = currentPlayer.hand.findIndex((c) => c.id === cardId);
    if (cardIndex === -1) {
      return { success: false, error: 'البطاقة غير موجودة في يدك.' };
    }

    const card = currentPlayer.hand[cardIndex];
    const topCard = this.getTopCard();
    if (!topCard || !this.activeColor) {
      return { success: false, error: 'خطأ في حالة الطاولة.' };
    }

    // If player drew a card earlier this turn, they may only play THAT drawn card
    if (this.hasDrawnCardThisTurn) {
      if (!this.justDrawnCard || this.justDrawnCard.id !== card.id) {
        return { success: false, error: 'يمكنك فقط لعب الورقة التي سحبتها للتو أو تمرير الدور.' };
      }
    }

    // Validate UNO match rules
    if (!canPlayCard(card, topCard, this.activeColor)) {
      return { success: false, error: 'هذه الورقة لا تطابق اللون أو الرقم أو الرمز الحالي.' };
    }

    // Wild cards require a chosen color
    if (card.color === 'wild' || card.type === 'wild' || card.type === 'wild4') {
      if (!chosenColor || !['red', 'blue', 'green', 'yellow'].includes(chosenColor)) {
        return { success: false, error: 'يجب اختيار لون صالح مع الورقة البرية.' };
      }
    }

    this.turnTimer.cancel();
    this.clearAutoPassTimeout();

    // Snapshot hand before removing card (for Wild Draw 4 challenge verification)
    const handSnapshot = [...currentPlayer.hand];
    const colorBeforePlay = this.activeColor;

    // Remove card from hand
    currentPlayer.hand.splice(cardIndex, 1);
    this.discardPile.push(card);

    if (currentPlayer.hand.length === 1) {
      currentPlayer.calledLastCard = declareLastCard;
    } else {
      currentPlayer.calledLastCard = false;
    }

    this.emitToAll('card_animation', { type: 'play', playerId, card });
    this.emitToAll('play_sound', 'card_play');

    // Handle Card Effects
    if (card.type === 'wild') {
      this.activeColor = chosenColor!;
      this.checkRoundWinOrAdvance(currentPlayer, 1);
    } else if (card.type === 'wild4') {
      this.activeColor = chosenColor!;
      this.wildDrawFourHandSnapshot = handSnapshot;
      this.wildDrawFourColorBeforePlay = colorBeforePlay;
      this.wildDrawFourPlayedById = currentPlayer.id;

      // Target player is next active player in seat order
      const targetPlayer = this.getNextActivePlayerInSeatOrder(1);
      if (!targetPlayer) {
        this.checkRoundWinOrAdvance(currentPlayer, 1);
        return { success: true };
      }

      this.turnPhase = 'DRAW_FOUR_CHALLENGE';
      this.challengeState = {
        targetPlayerId: targetPlayer.id,
        playedByPlayerId: currentPlayer.id,
        chosenColor: chosenColor!,
        expiresAt: Date.now() + GAME_RULES.CHALLENGE_TIMEOUT_SECONDS * 1000,
      };

      this.statusMessageAr = `لعب ${currentPlayer.name} بطاقة +4 واختار ${chosenColor}! هل يعترض ${targetPlayer.name}؟`;
      this.broadcastState();

      this.challengeTimer.start(GAME_RULES.CHALLENGE_TIMEOUT_SECONDS, () => {
        this.resolveChallenge(false); // Default: accept without challenge
      });

      if (targetPlayer.isBot) {
        this.scheduleBotChallengeResponse(targetPlayer);
      }
    } else if (card.type === 'draw2') {
      this.activeColor = card.color as ChosenColor;
      const targetPlayer = this.getNextActivePlayerInSeatOrder(1);
      if (targetPlayer) {
        this.drawCardsForPlayer(
          targetPlayer,
          2,
          `بسبب بطاقة (+2) لعبها ${currentPlayer.name} عليك!`,
          'سحب ورقتين (+2) ✌️'
        );
        this.statusMessageAr = `سحب ${targetPlayer.name} بطاقتين (+2) وتخطى دوره!`;
      }
      // Next player after the skipped target (step 2)
      this.checkRoundWinOrAdvance(currentPlayer, 2);
    } else if (card.type === 'skip') {
      this.activeColor = card.color as ChosenColor;
      this.statusMessageAr = `تم تخطي اللاعب التالي بواسطة ${currentPlayer.name}!`;
      this.checkRoundWinOrAdvance(currentPlayer, 2);
    } else if (card.type === 'reverse') {
      this.activeColor = card.color as ChosenColor;
      const activeCount = this.getActivePlayers().length;
      const rev = handleReverseEffect(this.playDirection, activeCount);
      this.playDirection = rev.newDirection;

      if (rev.isTwoPlayerSkip) {
        this.statusMessageAr = `عكس الاتجاه (لاعبان: يعود الدور لـ ${currentPlayer.name})!`;
        this.checkRoundWinOrAdvance(currentPlayer, 0); // stays on same player with fresh question
      } else {
        this.statusMessageAr = `تم عكس اتجاه اللعب!`;
        this.checkRoundWinOrAdvance(currentPlayer, 1);
      }
    } else {
      // Regular number card
      this.activeColor = card.color as ChosenColor;
      this.checkRoundWinOrAdvance(currentPlayer, 1);
    }

    return { success: true };
  }

  public drawCard(playerId: string): { success: boolean; drawnCard?: Card; error?: string } {
    if (this.phase !== 'PLAYING' || this.turnPhase !== 'CARD_ACTION') {
      return { success: false, error: 'ليس وقت السحب حالياً.' };
    }

    const currentPlayer = this.getCurrentTurnPlayer();
    if (!currentPlayer || currentPlayer.id !== playerId) {
      return { success: false, error: 'ليس دورك للسحب.' };
    }

    if (this.hasDrawnCardThisTurn) {
      return { success: false, error: 'لقد قمت بالسحب بالفعل هذا الدور.' };
    }

    const drawn = this.drawSingleCardFromDeck();
    if (!drawn) {
      return { success: false, error: 'لا توجد بطاقات متاحة للسحب.' };
    }

    currentPlayer.hand.push(drawn);
    if (currentPlayer.hand.length > 1) {
      currentPlayer.calledLastCard = false;
    }
    this.hasDrawnCardThisTurn = true;
    this.justDrawnCard = drawn;

    this.emitToPlayer(playerId, 'private_state_update', this.getPrivateState(playerId));
    this.emitToAll('card_animation', { type: 'draw', playerId, count: 1 });
    this.emitToAll('play_sound', 'card_draw');

    // Check if drawn card can be played
    const topCard = this.getTopCard()!;
    const canPlayDrawn = canPlayCard(drawn, topCard, this.activeColor!);

    if (canPlayDrawn) {
      this.statusMessageAr = `سحب ${currentPlayer.name} بطاقة يمكن لعبها، بإمكانه لعبها أو تمرير الدور.`;
    } else {
      this.statusMessageAr = `سحب ${currentPlayer.name} بطاقة لا تطابق، تم تمرير الدور تلقائياً.`;
      // Auto-pass safely with cancellation handle to prevent Double Pass
      this.clearAutoPassTimeout();
      this.autoPassTimeout = setTimeout(() => {
        this.advanceTurnToNextPlayer(true);
      }, 1000);
    }

    this.broadcastState();
    return { success: true, drawnCard: drawn };
  }

  public passTurn(playerId: string): { success: boolean; error?: string } {
    if (this.phase !== 'PLAYING' || this.turnPhase !== 'CARD_ACTION') {
      return { success: false, error: 'لا يمكن تمرير الدور حالياً.' };
    }

    const currentPlayer = this.getCurrentTurnPlayer();
    if (!currentPlayer || currentPlayer.id !== playerId) {
      return { success: false, error: 'ليس دورك لتمرير الدور.' };
    }

    if (!this.hasDrawnCardThisTurn) {
      return { success: false, error: 'يجب أن تسحب بطاقة أولاً قبل التمرير.' };
    }

    // Cancel pending auto-pass timeout to avoid double advancement
    this.clearAutoPassTimeout();
    this.advanceTurnToNextPlayer(true);
    return { success: true };
  }

  private handleCardPlayTimeout(playerId: string): void {
    const currentPlayer = this.getCurrentTurnPlayer();
    if (!currentPlayer || currentPlayer.id !== playerId) return;

    if (!this.hasDrawnCardThisTurn) {
      const drawn = this.drawSingleCardFromDeck();
      if (drawn) {
        currentPlayer.hand.push(drawn);
        if (currentPlayer.hand.length > 1) {
          currentPlayer.calledLastCard = false;
        }
        this.emitToAll('card_animation', { type: 'draw', playerId, count: 1 });
      }
    }

    this.statusMessageAr = `انتهى وقت لعب البطاقة لـ ${currentPlayer.name}، تم إنهاء الدور تلقائياً.`;
    this.advanceTurnToNextPlayer(true);
  }

  // ================= Wild Draw 4 Challenge Resolution =================
  public respondToChallenge(playerId: string, challenge: boolean): void {
    if (this.turnPhase !== 'DRAW_FOUR_CHALLENGE' || !this.challengeState) return;
    if (this.challengeState.targetPlayerId !== playerId) return;

    this.challengeTimer.cancel();
    this.resolveChallenge(challenge);
  }

  private resolveChallenge(didChallenge: boolean): void {
    if (!this.challengeState) return;

    const targetPlayer = this.players.find((p) => p.id === this.challengeState!.targetPlayerId);
    const blufferPlayer = this.players.find((p) => p.id === this.challengeState!.playedByPlayerId);

    if (!targetPlayer || !blufferPlayer) return;

    if (!didChallenge) {
      // Accepted without challenge: target draws 4 and loses turn
      this.drawCardsForPlayer(
        targetPlayer,
        4,
        `بسبب بطاقة (+4) من ${blufferPlayer.name} دون اعتراض.`,
        'سحب 4 بطاقات (+4) 💥'
      );
      this.statusMessageAr = `قبل ${targetPlayer.name} سحب 4 بطاقات دون اعتراض.`;

      this.emitToAll('challenge_verdict', {
        illegal: false,
        penalizedPlayerId: targetPlayer.id,
        penalizedPlayerName: targetPlayer.name,
        cardsDrawn: 4,
        messageAr: `سحب ${targetPlayer.name} 4 بطاقات وفقد دوره.`,
      });

      this.challengeState = null;
      this.checkRoundWinOrAdvance(blufferPlayer, 2);
    } else {
      // Player challenged! Check secretly using server snapshot
      const isLegal = isWildDrawFourLegal(this.wildDrawFourHandSnapshot, this.wildDrawFourColorBeforePlay);

      if (!isLegal) {
        // ILLEGAL BLUFF! Bluffer had active color card
        this.drawCardsForPlayer(
          blufferPlayer,
          GAME_RULES.PENALTIES.CHALLENGE_SUCCESS_BLUFFER,
          `اعتراض ناجح! ثبت امتلاكك للون الساري ولعبت (+4) بشكل غير قانوني.`,
          'عقوبة اعتراض +4 🚫'
        );
        this.statusMessageAr = `اعتراض ناجح! ثبت أن ${blufferPlayer.name} يملك اللون، وسحب 4 بطاقات عقوبة!`;

        this.emitToAll('challenge_verdict', {
          illegal: true,
          penalizedPlayerId: blufferPlayer.id,
          penalizedPlayerName: blufferPlayer.name,
          cardsDrawn: 4,
          messageAr: `حكم الخادم: استخدام غير قانوني! سحب ${blufferPlayer.name} 4 بطاقات عقوبة.`,
        });

        this.challengeState = null;
        // Target player gets their turn normally with a fresh question (step 1)
        this.checkRoundWinOrAdvance(blufferPlayer, 1);
      } else {
        // LEGAL USE! Target player failed challenge: draws 6 cards (4 + 2 penalty) and loses turn
        this.drawCardsForPlayer(
          targetPlayer,
          GAME_RULES.PENALTIES.CHALLENGE_FAILED,
          `اعتراض خاطئ! ثبتت قانونية ورقة (+4) من ${blufferPlayer.name} (4 أوراق + ورقتان عقوبة).`,
          'سحب 6 بطاقات عقوبة ⚠️'
        );
        this.statusMessageAr = `اعتراض غير صحيح! ثبتت قانونية الورقة، وسحب ${targetPlayer.name} 6 بطاقات!`;

        this.emitToAll('challenge_verdict', {
          illegal: false,
          penalizedPlayerId: targetPlayer.id,
          penalizedPlayerName: targetPlayer.name,
          cardsDrawn: 6,
          messageAr: `حكم الخادم: استخدام قانوني! سحب ${targetPlayer.name} 6 بطاقات عقوبة وفقد دوره.`,
        });

        this.challengeState = null;
        this.checkRoundWinOrAdvance(blufferPlayer, 2);
      }
    }
  }

  // ================= "باقي وحدة!" & "مسكتك!" =================
  public callLastCard(playerId: string): void {
    const player = this.players.find((p) => p.id === playerId);
    if (!player || player.hand.length !== 1) return;

    player.calledLastCard = true;

    // FIX: If calling within active catch window, complete the pending turn advance!
    if (this.lastCardCatchWindow?.suspectPlayerId === playerId) {
      this.lastCardTimer.cancel();
      const step = this.pendingAdvanceStep ?? 1;
      this.lastCardCatchWindow = null;
      this.pendingAdvanceStep = null;

      this.emitToAll('toast_message', {
        type: 'info',
        messageAr: `«باقي وحدة!» — أعلن ${player.name} عن ورقته الأخيرة!`,
      });
      this.broadcastState();

      // Proceed with turn transition immediately
      this.advanceTurn(step);
      return;
    }

    this.emitToAll('toast_message', {
      type: 'info',
      messageAr: `«باقي وحدة!» — أعلن ${player.name} عن ورقته الأخيرة!`,
    });
    this.broadcastState();
  }

  public catchLastCard(catcherPlayerId: string, targetPlayerId: string): void {
    const catcher = this.players.find((p) => p.id === catcherPlayerId);
    const target = this.players.find((p) => p.id === targetPlayerId);

    if (!catcher || catcher.participationStatus !== 'active' || !target) return;
    if (target.hand.length !== 1 || target.calledLastCard) return;

    if (!this.lastCardCatchWindow || this.lastCardCatchWindow.suspectPlayerId !== targetPlayerId) {
      return;
    }

    this.lastCardTimer.cancel();
    const step = this.pendingAdvanceStep ?? 1;
    this.lastCardCatchWindow = null;
    this.pendingAdvanceStep = null;

    // Penalty: draw 2 cards
    this.drawCardsForPlayer(
      target,
      GAME_RULES.PENALTIES.MISSED_LAST_CARD,
      `التقطك ${catcher.name} لعدم إعلان «باقي وحدة!» في الوقت المحدد.`,
      'عقوبة «مسكتك!» 🚨'
    );
    target.calledLastCard = false;

    this.emitToAll('toast_message', {
      type: 'warning',
      messageAr: `«مسكتك!» — التقط ${catcher.name} اللاعب ${target.name} لنسيانه إعلان ورقته الأخيرة! وسحب بطاقتين.`,
    });
    this.emitToAll('play_sound', 'card_draw');
    this.broadcastState();

    // FIX: Advance turn preserving original step (Skip, Reverse, etc.) instead of hardcoded 1
    this.advanceTurn(step);
  }

  // ================= Advance Turn & Seating Math =================
  private checkRoundWinOrAdvance(activePlayer: RoomPlayer, step: number = 1): void {
    // Check if player emptied their hand -> Won the round!
    if (activePlayer.hand.length === 0) {
      this.handleRoundWon(activePlayer);
      return;
    }

    // Check if player has 1 card left and forgot to declare
    if (activePlayer.hand.length === 1 && !activePlayer.calledLastCard) {
      this.lastCardCatchWindow = {
        suspectPlayerId: activePlayer.id,
        expiresAt: Date.now() + GAME_RULES.LAST_CARD_CATCH_WINDOW_SECONDS * 1000,
      };
      this.pendingAdvanceStep = step;

      const activeBots = this.getActivePlayers().filter((p) => p.isBot && p.id !== activePlayer.id);
      if (activeBots.length > 0 && Math.random() < 0.75) {
        const catcherBot = activeBots[Math.floor(Math.random() * activeBots.length)];
        const delay = 1000 + Math.random() * 800;
        setTimeout(() => {
          if (this.lastCardCatchWindow && this.lastCardCatchWindow.suspectPlayerId === activePlayer.id) {
            this.catchLastCard(catcherBot.id, activePlayer.id);
          }
        }, delay);
      }

      this.lastCardTimer.start(GAME_RULES.LAST_CARD_CATCH_WINDOW_SECONDS, () => {
        const nextStep = this.pendingAdvanceStep ?? 1;
        this.lastCardCatchWindow = null;
        this.pendingAdvanceStep = null;
        this.advanceTurn(nextStep);
      });
      this.broadcastState();
      return;
    }

    this.advanceTurn(step);
  }

  private advanceTurnToNextPlayer(isSuccessfulCardPlayedOrPassed: boolean): void {
    this.advanceTurn(1);
  }

  private getNextActivePlayerInSeatOrder(step: number): RoomPlayer | null {
    const activeSeatIds = this.seatOrder.filter((id) =>
      this.players.some((p) => p.id === id && p.participationStatus === 'active')
    );
    if (activeSeatIds.length === 0) return null;

    let currentIndex = activeSeatIds.indexOf(this.currentTurnPlayerId || '');
    if (currentIndex === -1) currentIndex = 0;

    const total = activeSeatIds.length;
    const offset = (step * this.playDirection) % total;
    const nextIndex = (currentIndex + offset + total) % total;
    const nextId = activeSeatIds[nextIndex];

    return this.players.find((p) => p.id === nextId) || null;
  }

  private advanceTurn(step: number): void {
    this.clearAutoPassTimeout();
    const active = this.getActivePlayers();
    if (active.length <= 1) {
      this.finishTournament(active[0]);
      return;
    }

    if (step === 0) {
      // Stays on same player (e.g. 2-player reverse) with a fresh question
      this.startTurn();
      return;
    }

    const nextPlayer = this.getNextActivePlayerInSeatOrder(step);
    if (!nextPlayer) {
      this.finishTournament(active[0]);
      return;
    }

    this.currentTurnPlayerId = nextPlayer.id;
    this.startTurn();
  }

  // ================= Round Scoring & Elimination =================
  private handleRoundWon(winner: RoomPlayer): void {
    this.turnTimer.cancel();
    this.challengeTimer.cancel();
    this.lastCardTimer.cancel();
    this.clearAutoPassTimeout();

    this.phase = 'ROUND_RESULTS';
    this.statusMessageAr = `فاز ${winner.name} بالجولة رقم ${this.roundNumber}!`;

    const activePlayers = this.getActivePlayers();
    const roundData = activePlayers.map((p) => ({
      id: p.id,
      name: p.name,
      hand: p.hand,
      isWinner: p.id === winner.id,
    }));

    const result = resolveRoundElimination(this.roundNumber, roundData);
    this.lastRoundResult = result;

    // Eliminate highest scorer
    const eliminated = this.players.find((p) => p.id === result.eliminatedPlayerId);
    if (eliminated) {
      eliminated.participationStatus = 'eliminated';
      eliminated.status = 'eliminated';
      eliminated.eliminatedRound = this.roundNumber;
      eliminated.eliminatedAt = Date.now();
      this.emitToAll('card_animation', { type: 'eliminate', playerId: eliminated.id });
      this.emitToAll('play_sound', 'eliminated');
    }

    this.emitToAll('toast_message', {
      type: 'error',
      messageAr: `تم إقصاء ${result.eliminatedPlayerName} لحصوله على أعلى نقاط (${
        result.scores.find((s) => s.isEliminated)?.points
      } نقطة)!`,
    });

    this.broadcastState();

    // Check if only 1 player remains -> Champion!
    const remainingActive = this.getActivePlayers();
    if (remainingActive.length === 1) {
      if (this.championTimeout) clearTimeout(this.championTimeout);
      this.championTimeout = setTimeout(() => {
        this.finishTournament(remainingActive[0]);
      }, 4000);
    }
  }

  private finishTournament(champion?: RoomPlayer): void {
    this.clearAllTimers();
    this.phase = 'TOURNAMENT_FINISHED';
    const champ = champion || this.getActivePlayers()[0] || this.players[0];

    if (!champ) {
      this.statusMessageAr = 'انتهت البطولة.';
      this.broadcastState();
      return;
    }

    // Build true elimination order
    const sortedParticipants = [...this.players].sort((a, b) => {
      if (a.id === champ.id) return -1;
      if (b.id === champ.id) return 1;
      const roundA = a.eliminatedRound ?? 0;
      const roundB = b.eliminatedRound ?? 0;
      if (roundA !== roundB) {
        return roundB - roundA; // Later round eliminated = higher rank
      }
      const timeA = a.eliminatedAt ?? 0;
      const timeB = b.eliminatedAt ?? 0;
      return timeB - timeA;
    });

    this.tournamentResult = {
      championId: champ.id,
      championName: champ.name,
      championAvatar: champ.avatar,
      standings: sortedParticipants.map((p, idx) => ({
        rank: idx + 1,
        playerId: p.id,
        playerName: p.name,
        eliminatedRound: p.id === champ.id ? this.roundNumber : p.eliminatedRound ?? 1,
      })),
    };

    this.statusMessageAr = `توج ${champ.name} بطلاً لبطولة «جاوب والعب»!`;
    this.emitToAll('play_sound', 'win');
    this.broadcastState();

    // Record snapshot to database
    if (this.tournamentResult) {
      db.recordTournamentResult(
        this.code,
        champ.name,
        this.roundNumber,
        this.tournamentResult.standings
      ).catch((err) => {
        console.error('[Tournament] Error recording snapshot:', err.message);
      });
    }
  }

  public restartTournament(hostPlayerId: string): void {
    const host = this.players.find((p) => p.id === hostPlayerId && p.isHost);
    if (!host) throw new Error('فقط مضيف الغرفة يملك صلاحية إعادة تشغيل البطولة.');

    // Restore all non-withdrawn players back to active
    for (const p of this.players) {
      if (p.participationStatus !== 'withdrawn') {
        p.participationStatus = 'active';
        p.status = p.connectionStatus === 'connected' ? 'active' : 'disconnected';
        p.isReady = p.isHost || !!p.isBot;
        p.hand = [];
        p.calledLastCard = false;
        p.eliminatedRound = undefined;
        p.eliminatedAt = undefined;
      }
    }

    this.phase = 'LOBBY';
    this.lastRoundResult = null;
    this.tournamentResult = null;
    this.statusMessageAr = 'بدأت بطولة جديدة! في انتظار جاهزية اللاعبين.';
    this.broadcastState();
  }

  // ================= Helper Methods =================
  private drawCardsForPlayer(
    player: RoomPlayer,
    count: number,
    reasonAr?: string,
    titleAr?: string
  ): void {
    for (let i = 0; i < count; i++) {
      const card = this.drawSingleCardFromDeck();
      if (card) player.hand.push(card);
    }
    if (player.hand.length > 1) {
      player.calledLastCard = false;
    }
    this.emitToPlayer(player.id, 'private_state_update', this.getPrivateState(player.id));
    this.emitToAll('card_animation', { type: 'draw', playerId: player.id, count });

    if (reasonAr) {
      this.emitToPlayer(player.id, 'penalty_draw', {
        playerId: player.id,
        count,
        reasonAr,
        titleAr: titleAr || 'عقوبة تسحيب بطاقات 🎴',
        timestamp: Date.now(),
      });

      if (player.isBot) {
        setTimeout(() => {
          this.handleSendReaction(player.id, Math.random() < 0.5 ? 'angry' : 'cry');
        }, 600 + Math.random() * 500);
      }
    }
  }

  // ================= Reaction & Anti-Cheat Blur Handlers =================
  public handleSendReaction(playerId: string, emojiId: string): void {
    const player = this.players.find((p) => p.id === playerId);
    if (!player || player.participationStatus === 'withdrawn') return;

    const emojiChar = ALLOWED_EMOJIS[emojiId];
    if (!emojiChar) return;

    const now = Date.now();
    if (player.lastReactionTime && now - player.lastReactionTime < 700) {
      return; // Rate limit 700ms
    }
    player.lastReactionTime = now;

    this.emitToAll('player_reaction', {
      playerId,
      emojiId,
      emojiChar,
      timestamp: now,
    });
  }

  public handlePlayerWindowBlurred(playerId: string): void {
    if (this.phase !== 'PLAYING') return;

    const currentPlayer = this.getCurrentTurnPlayer();
    if (!currentPlayer || currentPlayer.id !== playerId) return;

    // Check challenge state first if the player is the challenged target
    if (this.turnPhase === 'DRAW_FOUR_CHALLENGE' && this.challengeState?.targetPlayerId === playerId) {
      this.emitToAll('toast_message', {
        type: 'warning',
        messageAr: `تم تخطي اعتراض ${currentPlayer.name} لتغيير نافذة اللعبة ⚠️`,
      });
      this.respondToChallenge(playerId, false);
      return;
    }

    if (this.turnPhase === 'QUESTION_ACTIVE' || this.turnPhase === 'MEDIA_PLAYING') {
      this.turnTimer.cancel();
      this.emitToAll('toast_message', {
        type: 'warning',
        messageAr: `تم تخطي دور ${currentPlayer.name} لتغيير نافذة اللعبة أثناء السؤال ⚠️`,
      });
      this.handleQuestionTimeout(currentPlayer.id);
      return;
    }

    if (this.turnPhase === 'CARD_ACTION') {
      this.turnTimer.cancel();
      this.clearAutoPassTimeout();
      this.emitToAll('toast_message', {
        type: 'warning',
        messageAr: `تم تخطي دور ${currentPlayer.name} لتغيير نافذة اللعبة أثناء لعب البطاقة ⚠️`,
      });

      // Player draws 1 card if they haven't drawn already
      if (!this.hasDrawnCardThisTurn) {
        const drawn = this.drawSingleCardFromDeck();
        if (drawn) {
          currentPlayer.hand.push(drawn);
          if (currentPlayer.hand.length > 1) {
            currentPlayer.calledLastCard = false;
          }
          this.emitToPlayer(currentPlayer.id, 'private_state_update', this.getPrivateState(currentPlayer.id));
          this.emitToAll('card_animation', { type: 'draw', playerId: currentPlayer.id, count: 1 });
        }
      }

      this.statusMessageAr = `تم تخطي دور ${currentPlayer.name} لتغيير نافذة اللعبة، تم إنهاء الدور تلقائياً.`;
      this.advanceTurnToNextPlayer(true);
      return;
    }
  }

  private drawSingleCardFromDeck(): Card | null {
    if (this.drawDeck.length === 0) {
      if (this.discardPile.length <= 1) {
        return null;
      }
      const recycled = recycleDiscardPile(this.discardPile);
      this.drawDeck = recycled.newDrawDeck;
      this.discardPile = recycled.newDiscardPile;
    }
    return this.drawDeck.pop() || null;
  }

  // ================= AI Bot Automation Logic =================
  private scheduleBotAnswer(bot: RoomPlayer): void {
    this.clearBotTimeout();
    const diff = bot.botDifficulty || 'medium';
    let delayMs = 3000;
    if (diff === 'easy') {
      delayMs = 3500 + Math.random() * 1500;
    } else if (diff === 'medium') {
      delayMs = 2500 + Math.random() * 1500;
    } else {
      delayMs = 1800 + Math.random() * 1200;
    }

    this.botActionTimeout = setTimeout(() => {
      if (
        this.phase !== 'PLAYING' ||
        this.turnPhase !== 'QUESTION_ACTIVE' ||
        this.getCurrentTurnPlayer()?.id !== bot.id ||
        !this.activeQuestion
      ) {
        return;
      }

      let accuracy = 0.75;
      if (diff === 'easy') accuracy = 0.55;
      else if (diff === 'hard') accuracy = 0.92;

      const isCorrect = Math.random() < accuracy;
      let chosenOptId = this.activeQuestion.correctOptionId;

      if (!isCorrect) {
        const wrongOpts = this.activeQuestion.options.filter(
          (o) => o.id !== this.activeQuestion!.correctOptionId
        );
        const randomWrong = wrongOpts[Math.floor(Math.random() * wrongOpts.length)];
        if (randomWrong) {
          chosenOptId = randomWrong.id;
        }
      }

      this.submitAnswer(bot.id, this.activeQuestion.id, chosenOptId);
    }, delayMs);
  }

  private scheduleBotCardAction(bot: RoomPlayer): void {
    this.clearBotTimeout();
    const delayMs = 1200 + Math.random() * 800;

    this.botActionTimeout = setTimeout(() => {
      if (
        this.phase !== 'PLAYING' ||
        this.turnPhase !== 'CARD_ACTION' ||
        this.getCurrentTurnPlayer()?.id !== bot.id
      ) {
        return;
      }

      const topCard = this.getTopCard();
      if (!topCard || !this.activeColor) return;

      const bestCard = pickBotPlayableCard(bot.hand, topCard, this.activeColor);
      if (bestCard) {
        let chosenColor: ChosenColor | undefined = undefined;
        if (bestCard.color === 'wild' || bestCard.type === 'wild' || bestCard.type === 'wild4') {
          chosenColor = pickBotColor(bot.hand);
        }
        const willHaveOneLeft = bot.hand.length === 2;
        const declareLastCard = willHaveOneLeft ? Math.random() < 0.85 : false;
        this.playCard(bot.id, bestCard.id, chosenColor, declareLastCard);
      } else {
        // Draw card
        this.drawCard(bot.id);
        this.botActionTimeout = setTimeout(() => {
          if (
            this.phase !== 'PLAYING' ||
            this.turnPhase !== 'CARD_ACTION' ||
            this.getCurrentTurnPlayer()?.id !== bot.id
          ) {
            return;
          }
          if (this.justDrawnCard && this.activeColor) {
            const currentTop = this.getTopCard()!;
            if (canPlayCard(this.justDrawnCard, currentTop, this.activeColor)) {
              let col: ChosenColor | undefined = undefined;
              if (
                this.justDrawnCard.color === 'wild' ||
                this.justDrawnCard.type === 'wild' ||
                this.justDrawnCard.type === 'wild4'
              ) {
                col = pickBotColor(bot.hand);
              }
              const willOne = bot.hand.length === 2;
              this.playCard(bot.id, this.justDrawnCard.id, col, willOne);
              return;
            }
          }
          this.passTurn(bot.id);
        }, 1000);
      }
    }, delayMs);
  }

  private scheduleBotChallengeResponse(bot: RoomPlayer): void {
    this.clearBotTimeout();
    this.botActionTimeout = setTimeout(() => {
      if (
        this.turnPhase !== 'DRAW_FOUR_CHALLENGE' ||
        !this.challengeState ||
        this.challengeState.targetPlayerId !== bot.id
      ) {
        return;
      }
      const doChallenge = Math.random() < 0.35;
      this.respondToChallenge(bot.id, doChallenge);
    }, 1800 + Math.random() * 800);
  }

  // ================= Public vs Private State (Zero Leak Policy) =================
  public getPublicState(): PublicGameState {
    const current = this.getCurrentTurnPlayer();

    const publicPlayers: PublicPlayer[] = this.players.map((p) => {
      let reportedStatus: 'active' | 'eliminated' | 'disconnected' | 'withdrawn' = 'active';
      if (p.participationStatus === 'eliminated') {
        reportedStatus = 'eliminated';
      } else if (p.participationStatus === 'withdrawn') {
        reportedStatus = 'withdrawn';
      } else if (p.connectionStatus === 'disconnected') {
        reportedStatus = 'disconnected';
      }

      return {
        id: p.id,
        name: p.name,
        avatar: p.avatar,
        cardCount: p.hand.length,
        isHost: p.isHost,
        isReady: p.isReady,
        isTurn: current ? current.id === p.id : false,
        status: reportedStatus,
        calledLastCard: p.calledLastCard && p.hand.length === 1,
        isBot: p.isBot || false,
      };
    });

    return {
      roomId: this.id,
      roomCode: this.code,
      phase: this.phase,
      turnPhase: this.turnPhase,
      roundNumber: this.roundNumber,
      currentTurnPlayerId: current ? current.id : null,
      playDirection: this.playDirection,
      topCard: this.getTopCard(),
      activeColor: this.activeColor,
      drawDeckCount: this.drawDeck.length,
      discardPileCount: this.discardPile.length,
      turnDeadline: this.turnTimer.getDeadline(),
      turnDurationSeconds: this.turnPhase === 'QUESTION_ACTIVE' ? GAME_RULES.QUESTION_TIMEOUT_SECONDS : GAME_RULES.CARD_PLAY_TIMEOUT_SECONDS,
      players: publicPlayers,
      selectedCategoryIds: this.selectedCategoryIds,
      challengeState: this.challengeState,
      lastCardCatchWindow: this.lastCardCatchWindow,
      roundResult: this.lastRoundResult,
      tournamentResult: this.tournamentResult,
      statusMessageAr: this.statusMessageAr,
    };
  }

  public getPrivateState(playerId: string): PlayerPrivateState {
    const player = this.players.find((p) => p.id === playerId);
    if (!player) {
      return {
        playerId,
        hand: [],
        hasDrawnThisTurn: false,
        canPlayAnyCard: false,
      };
    }

    const topCard = this.getTopCard();
    const canPlay = topCard && this.activeColor ? player.hand.some((c) => canPlayCard(c, topCard, this.activeColor!)) : false;

    return {
      playerId,
      hand: player.hand,
      hasDrawnThisTurn: this.hasDrawnCardThisTurn,
      canPlayAnyCard: canPlay,
    };
  }

  public broadcastState(): void {
    this.notifyStateChange();
  }
}
