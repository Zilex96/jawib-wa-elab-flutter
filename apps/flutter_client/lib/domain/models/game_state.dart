import 'cards.dart';

enum GamePhase {
  lobby,
  dealing,
  playing,
  roundResults,
  tournamentFinished,
  paused;

  static GamePhase fromString(String val) {
    switch (val.toUpperCase()) {
      case 'LOBBY':
        return GamePhase.lobby;
      case 'DEALING':
        return GamePhase.dealing;
      case 'PLAYING':
        return GamePhase.playing;
      case 'ROUND_RESULTS':
        return GamePhase.roundResults;
      case 'TOURNAMENT_FINISHED':
        return GamePhase.tournamentFinished;
      default:
        return GamePhase.lobby;
    }
  }
}

enum TurnPhase {
  resolvingEffects,
  mediaPlaying,
  questionActive,
  cardAction,
  drawFourChallenge,
  lastCardWindow,
  turnEnd;

  static TurnPhase fromString(String val) {
    switch (val.toUpperCase()) {
      case 'RESOLVING_EFFECTS':
        return TurnPhase.resolvingEffects;
      case 'MEDIA_PLAYING':
        return TurnPhase.mediaPlaying;
      case 'QUESTION_ACTIVE':
        return TurnPhase.questionActive;
      case 'CARD_ACTION':
        return TurnPhase.cardAction;
      case 'DRAW_FOUR_CHALLENGE':
        return TurnPhase.drawFourChallenge;
      case 'LAST_CARD_WINDOW':
        return TurnPhase.lastCardWindow;
      case 'TURN_END':
        return TurnPhase.turnEnd;
      default:
        return TurnPhase.questionActive;
    }
  }

  String get arabicLabel {
    switch (this) {
      case TurnPhase.questionActive:
        return 'مرحلة الإجابة عن السؤال ⏱️';
      case TurnPhase.cardAction:
        return 'مرحلة لعب البطاقة 🎴';
      case TurnPhase.drawFourChallenge:
        return 'نافذة اعتراض +4 ⚖️';
      case TurnPhase.lastCardWindow:
        return 'نافذة «مسكتك!» ⚡';
      default:
        return 'جاري التحديث...';
    }
  }
}

enum PlayerStatus {
  active,
  eliminated,
  disconnected,
  withdrawn;

  static PlayerStatus fromString(String val) {
    return PlayerStatus.values.firstWhere(
      (e) => e.name == val.toLowerCase(),
      orElse: () => PlayerStatus.active,
    );
  }
}

class PublicPlayer {
  final String id;
  final String name;
  final String avatar;
  final int cardCount;
  final bool isHost;
  final bool isReady;
  final bool isTurn;
  final bool isBot;
  final PlayerStatus status;
  final bool calledLastCard;
  final int? roundPoints;
  final int? eliminatedInRound;

  const PublicPlayer({
    required this.id,
    required this.name,
    required this.avatar,
    required this.cardCount,
    required this.isHost,
    required this.isReady,
    required this.isTurn,
    this.isBot = false,
    required this.status,
    required this.calledLastCard,
    this.roundPoints,
    this.eliminatedInRound,
  });

  factory PublicPlayer.fromJson(Map<String, dynamic> json) {
    return PublicPlayer(
      id: json['id'] as String? ?? '',
      name: json['name'] as String? ?? 'لاعب',
      avatar: json['avatar'] as String? ?? '👤',
      cardCount: (json['cardCount'] as num?)?.toInt() ?? 0,
      isHost: json['isHost'] as bool? ?? false,
      isReady: json['isReady'] as bool? ?? false,
      isTurn: json['isTurn'] as bool? ?? false,
      isBot: json['isBot'] as bool? ?? false,
      status: PlayerStatus.fromString(json['status'] as String? ?? 'active'),
      calledLastCard: json['calledLastCard'] as bool? ?? false,
      roundPoints: (json['roundPoints'] as num?)?.toInt(),
      eliminatedInRound: (json['eliminatedInRound'] as num?)?.toInt(),
    );
  }

  String get displayAvatar {
    switch (avatar) {
      case 'avatar_1':
        return '👑';
      case 'avatar_2':
        return '🦊';
      case 'avatar_3':
        return '🦁';
      case 'avatar_4':
        return '🦉';
      case 'avatar_5':
        return '🤖';
      case 'avatar_6':
        return '🔥';
      default:
        if (avatar.isEmpty) return isBot ? '🤖' : '👤';
        return avatar;
    }
  }
}

class ChallengeState {
  final String targetPlayerId;
  final String playedByPlayerId;
  final ChosenColor chosenColor;
  final int expiresAt;

  const ChallengeState({
    required this.targetPlayerId,
    required this.playedByPlayerId,
    required this.chosenColor,
    required this.expiresAt,
  });

  factory ChallengeState.fromJson(Map<String, dynamic> json) {
    return ChallengeState(
      targetPlayerId: json['targetPlayerId'] as String? ?? '',
      playedByPlayerId: json['playedByPlayerId'] as String? ?? '',
      chosenColor: ChosenColor.fromString(json['chosenColor'] as String? ?? 'red'),
      expiresAt: (json['expiresAt'] as num?)?.toInt() ?? 0,
    );
  }
}

class LastCardCatchWindow {
  final String suspectPlayerId;
  final int expiresAt;

  const LastCardCatchWindow({
    required this.suspectPlayerId,
    required this.expiresAt,
  });

  factory LastCardCatchWindow.fromJson(Map<String, dynamic> json) {
    return LastCardCatchWindow(
      suspectPlayerId: json['suspectPlayerId'] as String? ?? '',
      expiresAt: (json['expiresAt'] as num?)?.toInt() ?? 0,
    );
  }
}

class PlayerScoreSummary {
  final String playerId;
  final String playerName;
  final int remainingCards;
  final int points;
  final bool isWinner;
  final bool isEliminated;
  final bool? tieBreakerDraw;

  const PlayerScoreSummary({
    required this.playerId,
    required this.playerName,
    required this.remainingCards,
    required this.points,
    required this.isWinner,
    required this.isEliminated,
    this.tieBreakerDraw,
  });

  factory PlayerScoreSummary.fromJson(Map<String, dynamic> json) {
    return PlayerScoreSummary(
      playerId: json['playerId'] as String? ?? '',
      playerName: json['playerName'] as String? ?? '',
      remainingCards: (json['remainingCards'] as num?)?.toInt() ?? 0,
      points: (json['points'] as num?)?.toInt() ?? 0,
      isWinner: json['isWinner'] as bool? ?? false,
      isEliminated: json['isEliminated'] as bool? ?? false,
      tieBreakerDraw: json['tieBreakerDraw'] as bool?,
    );
  }
}

class RoundResultPayload {
  final int roundNumber;
  final String winnerPlayerId;
  final String winnerPlayerName;
  final List<PlayerScoreSummary> scores;
  final String eliminatedPlayerId;
  final String eliminatedPlayerName;
  final int remainingPlayerCount;
  final bool isFinalRound;

  const RoundResultPayload({
    required this.roundNumber,
    required this.winnerPlayerId,
    required this.winnerPlayerName,
    required this.scores,
    required this.eliminatedPlayerId,
    required this.eliminatedPlayerName,
    required this.remainingPlayerCount,
    required this.isFinalRound,
  });

  factory RoundResultPayload.fromJson(Map<String, dynamic> json) {
    final scoresList = json['scores'] as List<dynamic>? ?? [];
    return RoundResultPayload(
      roundNumber: (json['roundNumber'] as num?)?.toInt() ?? 1,
      winnerPlayerId: json['winnerPlayerId'] as String? ?? '',
      winnerPlayerName: json['winnerPlayerName'] as String? ?? '',
      scores: scoresList
          .map((e) => PlayerScoreSummary.fromJson(e as Map<String, dynamic>))
          .toList(),
      eliminatedPlayerId: json['eliminatedPlayerId'] as String? ?? '',
      eliminatedPlayerName: json['eliminatedPlayerName'] as String? ?? '',
      remainingPlayerCount: (json['remainingPlayerCount'] as num?)?.toInt() ?? 0,
      isFinalRound: json['isFinalRound'] as bool? ?? false,
    );
  }
}

class TournamentResultPayload {
  final String championId;
  final String championName;
  final String championAvatar;
  final List<Map<String, dynamic>> standings;

  const TournamentResultPayload({
    required this.championId,
    required this.championName,
    required this.championAvatar,
    required this.standings,
  });

  factory TournamentResultPayload.fromJson(Map<String, dynamic> json) {
    final rawStandings = json['standings'] as List<dynamic>? ?? [];
    return TournamentResultPayload(
      championId: json['championId'] as String? ?? '',
      championName: json['championName'] as String? ?? '',
      championAvatar: json['championAvatar'] as String? ?? '🏆',
      standings: rawStandings
          .map((e) => Map<String, dynamic>.from(e as Map))
          .toList(),
    );
  }

  String get displayAvatar {
    switch (championAvatar) {
      case 'avatar_1':
        return '👑';
      case 'avatar_2':
        return '🦊';
      case 'avatar_3':
        return '🦁';
      case 'avatar_4':
        return '🦉';
      case 'avatar_5':
        return '🤖';
      case 'avatar_6':
        return '🔥';
      default:
        if (championAvatar.isEmpty) return '🏆';
        return championAvatar;
    }
  }
}

class PublicGameState {
  final String roomId;
  final String roomCode;
  final GamePhase phase;
  final TurnPhase turnPhase;
  final int roundNumber;
  final String? currentTurnPlayerId;
  final int playDirection; // 1 = clockwise, -1 = counter-clockwise
  final CardModel? topCard;
  final ChosenColor? activeColor;
  final int drawDeckCount;
  final int discardPileCount;
  final int? turnDeadline;
  final int turnDurationSeconds;
  final List<PublicPlayer> players;
  final List<String> selectedCategoryIds;
  final ChallengeState? challengeState;
  final LastCardCatchWindow? lastCardCatchWindow;
  final RoundResultPayload? roundResult;
  final TournamentResultPayload? tournamentResult;
  final String statusMessageAr;

  const PublicGameState({
    required this.roomId,
    required this.roomCode,
    required this.phase,
    required this.turnPhase,
    required this.roundNumber,
    this.currentTurnPlayerId,
    this.playDirection = 1,
    this.topCard,
    this.activeColor,
    this.drawDeckCount = 108,
    this.discardPileCount = 0,
    this.turnDeadline,
    this.turnDurationSeconds = 10,
    required this.players,
    required this.selectedCategoryIds,
    this.challengeState,
    this.lastCardCatchWindow,
    this.roundResult,
    this.tournamentResult,
    this.statusMessageAr = '',
  });

  factory PublicGameState.fromJson(Map<String, dynamic> json) {
    final playersList = json['players'] as List<dynamic>? ?? [];
    final catList = json['selectedCategoryIds'] as List<dynamic>? ?? [];

    return PublicGameState(
      roomId: json['roomId'] as String? ?? '',
      roomCode: json['roomCode'] as String? ?? '',
      phase: GamePhase.fromString(json['phase'] as String? ?? 'LOBBY'),
      turnPhase: TurnPhase.fromString(json['turnPhase'] as String? ?? 'QUESTION_ACTIVE'),
      roundNumber: (json['roundNumber'] as num?)?.toInt() ?? 1,
      currentTurnPlayerId: json['currentTurnPlayerId'] as String?,
      playDirection: (json['playDirection'] as num?)?.toInt() ?? 1,
      topCard: json['topCard'] != null
          ? CardModel.fromJson(json['topCard'] as Map<String, dynamic>)
          : null,
      activeColor: json['activeColor'] != null
          ? ChosenColor.fromString(json['activeColor'] as String)
          : null,
      drawDeckCount: (json['drawDeckCount'] as num?)?.toInt() ?? 108,
      discardPileCount: (json['discardPileCount'] as num?)?.toInt() ?? 0,
      turnDeadline: (json['turnDeadline'] as num?)?.toInt(),
      turnDurationSeconds: (json['turnDurationSeconds'] as num?)?.toInt() ?? 10,
      players: playersList
          .map((p) => PublicPlayer.fromJson(p as Map<String, dynamic>))
          .toList(),
      selectedCategoryIds: catList.map((e) => e.toString()).toList(),
      challengeState: json['challengeState'] != null
          ? ChallengeState.fromJson(json['challengeState'] as Map<String, dynamic>)
          : null,
      lastCardCatchWindow: json['lastCardCatchWindow'] != null
          ? LastCardCatchWindow.fromJson(json['lastCardCatchWindow'] as Map<String, dynamic>)
          : null,
      roundResult: json['roundResult'] != null
          ? RoundResultPayload.fromJson(json['roundResult'] as Map<String, dynamic>)
          : null,
      tournamentResult: json['tournamentResult'] != null
          ? TournamentResultPayload.fromJson(json['tournamentResult'] as Map<String, dynamic>)
          : null,
      statusMessageAr: json['statusMessageAr'] as String? ?? '',
    );
  }
}

class PlayerPrivateState {
  final String playerId;
  final List<CardModel> hand;
  final bool hasDrawnThisTurn;
  final bool canPlayAnyCard;

  const PlayerPrivateState({
    required this.playerId,
    required this.hand,
    this.hasDrawnThisTurn = false,
    this.canPlayAnyCard = false,
  });

  factory PlayerPrivateState.fromJson(Map<String, dynamic> json) {
    final handList = json['hand'] as List<dynamic>? ?? [];
    return PlayerPrivateState(
      playerId: json['playerId'] as String? ?? '',
      hand: handList
          .map((c) => CardModel.fromJson(c as Map<String, dynamic>))
          .toList(),
      hasDrawnThisTurn: json['hasDrawnThisTurn'] as bool? ?? false,
      canPlayAnyCard: json['canPlayAnyCard'] as bool? ?? false,
    );
  }
}

class CardAnimationEvent {
  final String type; // 'deal' | 'play' | 'draw' | 'reverse' | 'skip' | 'eliminate'
  final String playerId;
  final CardModel? card;
  final String? targetPlayerId;
  final int? count;

  const CardAnimationEvent({
    required this.type,
    required this.playerId,
    this.card,
    this.targetPlayerId,
    this.count,
  });

  factory CardAnimationEvent.fromJson(Map<String, dynamic> json) {
    return CardAnimationEvent(
      type: json['type'] as String? ?? 'play',
      playerId: json['playerId'] as String? ?? '',
      card: json['card'] != null
          ? CardModel.fromJson(json['card'] as Map<String, dynamic>)
          : null,
      targetPlayerId: json['targetPlayerId'] as String?,
      count: (json['count'] as num?)?.toInt(),
    );
  }
}
