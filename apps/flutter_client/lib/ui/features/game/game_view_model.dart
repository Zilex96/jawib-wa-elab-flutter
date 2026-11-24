import 'dart:async';
import 'package:flutter/material.dart';
import 'package:shared_preferences/shared_preferences.dart';
import '../../../data/services/api_service.dart';
import '../../../data/services/socket_service.dart';
import '../../../domain/models/cards.dart';
import '../../../domain/models/game_state.dart';
import '../../../domain/models/question.dart';
import '../../core/sound_manager.dart';

class GameViewModel extends ChangeNotifier {
  final SocketService _socketService;
  final ApiService _apiService;
  final SoundManager _soundManager = SoundManager();

  GameViewModel({
    required SocketService socketService,
    ApiService? apiService,
  })  : _socketService = socketService,
        _apiService = apiService ?? ApiService() {
    _initSubscriptions();
    loadCategories();
  }

  bool _isConnected = false;
  String _playerId = '';
  String? _sessionToken;
  String? _currentRoomCode;
  bool _isHost = false;
  bool _isLoading = false;

  PublicGameState? _publicState;
  PlayerPrivateState? _privateState;
  ActiveQuestionPayload? _activeQuestion;
  Map<String, dynamic>? _lastAnswerResult;
  CardAnimationEvent? _lastAnimation;
  String? _toastMessage;
  String? _errorMessage;

  // Player emoji reactions: playerId -> emojiChar
  Map<String, String> _playerReactions = {};

  // Forced draw penalty notice modal data
  Map<String, dynamic>? _penaltyDrawNotice;

  List<Map<String, dynamic>> _availableCategories = [];

  bool get isConnected => _isConnected;
  bool get isLoading => _isLoading;
  String get playerId => _playerId;
  String? get currentRoomCode => _currentRoomCode;
  String? get errorMessage => _errorMessage;
  List<Map<String, dynamic>> get availableCategories => _availableCategories;
  Map<String, String> get playerReactions => _playerReactions;
  Map<String, dynamic>? get penaltyDrawNotice => _penaltyDrawNotice;

  bool get isHost {
    if (_isHost) return true;
    if (_publicState != null && _playerId.isNotEmpty) {
      return _publicState!.players.any((p) => p.id == _playerId && p.isHost);
    }
    return false;
  }

  PublicGameState? get publicState => _publicState;
  PlayerPrivateState? get privateState => _privateState;
  ActiveQuestionPayload? get activeQuestion => _activeQuestion;
  Map<String, dynamic>? get lastAnswerResult => _lastAnswerResult;
  CardAnimationEvent? get lastAnimation => _lastAnimation;
  String? get toastMessage => _toastMessage;

  bool get isSinglePlayer {
    if (_publicState == null) return false;
    final humanPlayers = _publicState!.players.where((p) => !p.isBot).toList();
    final hasBots = _publicState!.players.any((p) => p.isBot);
    return humanPlayers.length <= 1 && hasBots;
  }

  String? _initialRoomCode;
  String? get initialRoomCode => _initialRoomCode;
  void setInitialRoomCode(String? code) {
    _initialRoomCode = code;
    notifyListeners();
  }

  bool _hasAttemptedRestore = false;

  final List<StreamSubscription> _subscriptions = [];

  void _initSubscriptions() {
    _subscriptions.add(_socketService.connectionStateStream.listen((connected) {
      _isConnected = connected;
      if (connected && !_hasAttemptedRestore) {
        _hasAttemptedRestore = true;
        restorePreviousSession();
      }
      notifyListeners();
    }));

    _subscriptions.add(_socketService.publicStateStream.listen((state) {
      _publicState = state;
      _currentRoomCode = state.roomCode;
      if (_playerId.isNotEmpty) {
        final me = state.players.where((p) => p.id == _playerId).firstOrNull;
        if (me != null && me.isHost) {
          _isHost = true;
        }
      }
      // Clear active question if phase or turn changed
      if (state.turnPhase != TurnPhase.questionActive && state.turnPhase != TurnPhase.mediaPlaying ||
          state.currentTurnPlayerId != _playerId) {
        _activeQuestion = null;
        _lastAnswerResult = null;
      }
      notifyListeners();
    }));

    _subscriptions.add(_socketService.privateStateStream.listen((state) {
      _privateState = state;
      notifyListeners();
    }));

    _subscriptions.add(_socketService.questionStream.listen((payload) {
      _activeQuestion = payload;
      _lastAnswerResult = null;
      notifyListeners();
    }));

    _subscriptions.add(_socketService.answerResultStream.listen((data) {
      _lastAnswerResult = data;
      notifyListeners();
    }));

    _subscriptions.add(_socketService.cardAnimationStream.listen((event) {
      _lastAnimation = event;
      notifyListeners();
    }));

    _subscriptions.add(_socketService.soundEffectStream.listen((soundKey) {
      _soundManager.playSound(soundKey);
    }));

    _subscriptions.add(_socketService.toastStream.listen((toast) {
      final msg = toast['messageAr'] as String? ?? '';
      if (msg.isNotEmpty) _showToast(msg);
    }));

    _subscriptions.add(_socketService.errorStream.listen((error) {
      if (error.isNotEmpty) _showToast(error);
    }));

    _subscriptions.add(_socketService.roomClosedStream.listen((data) {
      final reason = data['reasonAr'] as String? ?? 'تم إغلاق الغرفة من قبل الإدارة أو المضيف.';
      _showToast(reason);
      _resetGameState();
      _clearSavedSession();
    }));

    // Listen for floating emoji reactions (active for 2 seconds)
    _subscriptions.add(_socketService.playerReactionStream.listen((data) {
      final pId = data['playerId'] as String? ?? '';
      final emoji = data['emojiChar'] as String? ?? '';
      if (pId.isNotEmpty && emoji.isNotEmpty) {
        _playerReactions = Map<String, String>.from(_playerReactions)..[pId] = emoji;
        notifyListeners();
        Timer(const Duration(milliseconds: 2000), () {
          if (_playerReactions[pId] == emoji) {
            _playerReactions = Map<String, String>.from(_playerReactions)..remove(pId);
            notifyListeners();
          }
        });
      }
    }));

    // Listen for forced penalty draw notifications
    _subscriptions.add(_socketService.penaltyDrawStream.listen((data) {
      _penaltyDrawNotice = data;
      _soundManager.playSound('wrong');
      notifyListeners();
    }));
  }

  void _showToast(String message) {
    _toastMessage = message;
    notifyListeners();
    Future.delayed(const Duration(milliseconds: 3500), () {
      if (_toastMessage == message) {
        _toastMessage = null;
        notifyListeners();
      }
    });
  }

  void connect({String serverUrl = 'http://localhost:4000'}) {
    _socketService.connect(serverUrl: serverUrl);
  }

  Future<void> loadCategories() async {
    final cats = await _apiService.fetchCategories();
    if (cats.isNotEmpty) {
      _availableCategories = cats;
      notifyListeners();
    }
  }

  /// Attempts to restore a previous session from SharedPreferences
  Future<bool> restorePreviousSession() async {
    try {
      final prefs = await SharedPreferences.getInstance();
      final savedRoomCode = prefs.getString('jawib_room_code');
      final savedToken = prefs.getString('jawib_session_token');
      final savedName = prefs.getString('jawib_player_name') ?? 'لاعب';
      final savedAvatar = prefs.getString('jawib_avatar') ?? '🦁';

      if (savedRoomCode != null && savedToken != null && savedRoomCode.isNotEmpty) {
        debugPrint('Restoring previous session for room $savedRoomCode...');
        final success = await joinRoom(
          roomCode: savedRoomCode,
          playerName: savedName,
          avatar: savedAvatar,
          sessionToken: savedToken,
        );

        if (!success) {
          await _clearSavedSession();
        }
        return success;
      }
    } catch (e) {
      debugPrint('Error restoring session: $e');
    }
    return false;
  }

  Future<void> _saveSession({
    required String roomCode,
    required String sessionToken,
    required String playerName,
    required String avatar,
  }) async {
    try {
      final prefs = await SharedPreferences.getInstance();
      await prefs.setString('jawib_room_code', roomCode);
      await prefs.setString('jawib_session_token', sessionToken);
      await prefs.setString('jawib_player_name', playerName);
      await prefs.setString('jawib_avatar', avatar);
    } catch (e) {
      debugPrint('Error saving session: $e');
    }
  }

  Future<void> _clearSavedSession() async {
    try {
      final prefs = await SharedPreferences.getInstance();
      await prefs.remove('jawib_room_code');
      await prefs.remove('jawib_session_token');
    } catch (e) {
      debugPrint('Error clearing session: $e');
    }
  }

  /// Joins a room, awaiting Socket ack with a timeout
  Future<bool> joinRoom({
    required String roomCode,
    required String playerName,
    required String avatar,
    String? sessionToken,
    String? hostToken,
  }) async {
    final completer = Completer<bool>();
    _isLoading = true;
    _errorMessage = null;
    notifyListeners();

    final effectiveToken = sessionToken ?? _sessionToken;

    _socketService.joinRoom(
      roomCode: roomCode,
      playerName: playerName,
      avatar: avatar,
      sessionToken: effectiveToken,
      hostToken: hostToken,
      callback: (res) {
        _isLoading = false;
        if (res['success'] == true) {
          _playerId = res['playerId'] as String? ?? '';
          _sessionToken = res['sessionToken'] as String?;
          _currentRoomCode = roomCode;
          if (res['isHost'] == true) {
            _isHost = true;
          }
          _errorMessage = null;

          if (_sessionToken != null) {
            _saveSession(
              roomCode: roomCode,
              sessionToken: _sessionToken!,
              playerName: playerName,
              avatar: avatar,
            );
          }

          notifyListeners();
          if (!completer.isCompleted) completer.complete(true);
        } else {
          final err = res['error'] as String? ?? 'فشل الانضمام للغرفة';
          _errorMessage = err;
          notifyListeners();
          if (!completer.isCompleted) completer.complete(false);
        }
      },
    );

    // Timeout safety
    Future.delayed(const Duration(seconds: 8), () {
      if (!completer.isCompleted) {
        _isLoading = false;
        _errorMessage = 'انتهت مهلة انتظار الاتصال بالغرفة. يرجى التحقق من الشبكة.';
        notifyListeners();
        completer.complete(false);
      }
    });

    return completer.future;
  }

  Future<bool> createAndJoinRoom({
    required String playerName,
    required String avatar,
  }) async {
    _isLoading = true;
    _errorMessage = null;
    notifyListeners();

    final roomInfo = await _apiService.createRoom();
    if (roomInfo != null && roomInfo['roomCode'] != null) {
      final code = roomInfo['roomCode']!;
      final hostToken = roomInfo['hostToken'];
      final joined = await joinRoom(
        roomCode: code,
        playerName: playerName,
        avatar: avatar,
        hostToken: hostToken,
      );
      return joined;
    } else {
      _isLoading = false;
      _errorMessage = 'تعذر إنشاء الغرفة على السيرفر. يرجى المحاولة لاحقاً.';
      notifyListeners();
      return false;
    }
  }

  Future<bool> startSinglePlayer({
    required String playerName,
    required String avatar,
    int botCount = 3,
    String botDifficulty = 'medium',
  }) async {
    _isLoading = true;
    _errorMessage = null;
    notifyListeners();

    final roomInfo = await _apiService.createSinglePlayerRoom(
      botCount: botCount,
      botDifficulty: botDifficulty,
    );

    if (roomInfo != null && roomInfo['roomCode'] != null) {
      final code = roomInfo['roomCode']!;
      final hostToken = roomInfo['hostToken'];
      final joined = await joinRoom(
        roomCode: code,
        playerName: playerName,
        avatar: avatar,
        hostToken: hostToken,
      );
      return joined;
    } else {
      _isLoading = false;
      _errorMessage = 'تعذر بدء اللعب الفردي على السيرفر.';
      notifyListeners();
      return false;
    }
  }

  void setReady(bool isReady) {
    _socketService.setReady(isReady);
  }

  void updateCategories(List<String> categoryIds) {
    _socketService.updateCategories(categoryIds);
  }

  void addBot([String difficulty = 'medium']) {
    _socketService.addBot(difficulty);
  }

  void removeBot() {
    _socketService.removeBot();
  }

  void startGame() {
    _socketService.startGame();
  }

  void submitAnswer(String optionId) {
    if (_activeQuestion == null) return;
    _socketService.submitAnswer(_activeQuestion!.questionId, optionId, (res) {
      _lastAnswerResult = res;
      notifyListeners();
    });
  }

  void playCard({
    required String cardId,
    ChosenColor? chosenColor,
    bool declareLastCard = false,
  }) {
    _socketService.playCard(
      cardId: cardId,
      chosenColor: chosenColor,
      declareLastCard: declareLastCard,
      callback: (res) {
        if (res['success'] == false) {
          final error = res['error'] as String? ?? 'فشل لعب البطاقة';
          _showToast(error);
        }
      },
    );
  }

  void drawCard() {
    _socketService.drawCard();
  }

  void passTurn() {
    _socketService.passTurn();
  }

  void respondChallenge(bool challenge) {
    _socketService.respondChallenge(challenge);
  }

  void callLastCard() {
    _socketService.callLastCard();
  }

  void catchLastCard(String targetPlayerId) {
    _socketService.catchLastCard(targetPlayerId);
  }

  void requestNextRound() {
    _socketService.requestNextRound();
  }

  void restartTournament() {
    final singlePlayer = isSinglePlayer;
    _socketService.restartTournament();
    if (singlePlayer) {
      Future.delayed(const Duration(milliseconds: 350), () {
        startGame();
      });
    }
  }

  void leaveRoom() {
    _socketService.leaveRoom((_) {
      _resetGameState();
    });
    _clearSavedSession();
    _resetGameState();
  }

  void cancelMatch() {
    _socketService.cancelMatch((_) {
      _resetGameState();
    });
    _clearSavedSession();
    _resetGameState();
  }

  void dismissPenaltyDrawNotice() {
    _penaltyDrawNotice = null;
    notifyListeners();
  }

  void notifyWindowBlurred() {
    _socketService.notifyWindowBlurred();
  }

  void sendReaction(String emojiId) {
    _socketService.sendReaction(emojiId);
  }

  void _resetGameState() {
    _publicState = null;
    _privateState = null;
    _activeQuestion = null;
    _lastAnimation = null;
    _lastAnswerResult = null;
    _currentRoomCode = null;
    _isHost = false;
    _playerReactions = {};
    _penaltyDrawNotice = null;
    notifyListeners();
  }

  @override
  void dispose() {
    for (final sub in _subscriptions) {
      sub.cancel();
    }
    _socketService.dispose();
    _apiService.dispose();
    super.dispose();
  }
}
