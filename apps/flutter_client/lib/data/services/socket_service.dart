import 'dart:async';
import 'package:flutter/foundation.dart';
import 'package:socket_io_client/socket_io_client.dart' as io;
import '../../domain/models/cards.dart';
import '../../domain/models/game_state.dart';
import '../../domain/models/question.dart';

class SocketService {
  io.Socket? _socket;
  bool _isConnected = false;

  bool get isConnected => _isConnected;

  // Stream Controllers for Server Events
  final _connectionStateController = StreamController<bool>.broadcast();
  final _publicStateController = StreamController<PublicGameState>.broadcast();
  final _privateStateController = StreamController<PlayerPrivateState>.broadcast();
  final _questionController = StreamController<ActiveQuestionPayload>.broadcast();
  final _answerResultController = StreamController<Map<String, dynamic>>.broadcast();
  final _challengeVerdictController = StreamController<Map<String, dynamic>>.broadcast();
  final _cardAnimationController = StreamController<CardAnimationEvent>.broadcast();
  final _soundEffectController = StreamController<String>.broadcast();
  final _toastController = StreamController<Map<String, dynamic>>.broadcast();
  final _errorController = StreamController<String>.broadcast();
  final _roomClosedController = StreamController<Map<String, dynamic>>.broadcast();
  final _playerReactionController = StreamController<Map<String, dynamic>>.broadcast();
  final _penaltyDrawController = StreamController<Map<String, dynamic>>.broadcast();

  Stream<bool> get connectionStateStream => _connectionStateController.stream;
  Stream<PublicGameState> get publicStateStream => _publicStateController.stream;
  Stream<PlayerPrivateState> get privateStateStream => _privateStateController.stream;
  Stream<ActiveQuestionPayload> get questionStream => _questionController.stream;
  Stream<Map<String, dynamic>> get answerResultStream => _answerResultController.stream;
  Stream<Map<String, dynamic>> get challengeVerdictStream => _challengeVerdictController.stream;
  Stream<CardAnimationEvent> get cardAnimationStream => _cardAnimationController.stream;
  Stream<String> get soundEffectStream => _soundEffectController.stream;
  Stream<Map<String, dynamic>> get toastStream => _toastController.stream;
  Stream<String> get errorStream => _errorController.stream;
  Stream<Map<String, dynamic>> get roomClosedStream => _roomClosedController.stream;
  Stream<Map<String, dynamic>> get playerReactionStream => _playerReactionController.stream;
  Stream<Map<String, dynamic>> get penaltyDrawStream => _penaltyDrawController.stream;

  void connect({String serverUrl = 'http://localhost:4000'}) {
    if (_socket != null) {
      _socket?.dispose();
    }

    debugPrint('Connecting to Socket.IO server at $serverUrl...');

    _socket = io.io(
      serverUrl,
      io.OptionBuilder()
          .setTransports(['websocket', 'polling'])
          .disableAutoConnect()
          .build(),
    );

    _socket!.onConnect((_) {
      debugPrint('Connected to Socket.IO server!');
      _isConnected = true;
      _connectionStateController.add(true);
    });

    _socket!.onDisconnect((_) {
      debugPrint('Disconnected from Socket.IO server.');
      _isConnected = false;
      _connectionStateController.add(false);
    });

    _socket!.onConnectError((err) {
      debugPrint('Socket.IO Connection Error: $err');
      _isConnected = false;
      _connectionStateController.add(false);
    });

    // Register incoming event listeners
    _socket!.on('room_joined', (data) {
      if (data is Map<String, dynamic>) {
        if (data['publicState'] != null) {
          _publicStateController.add(PublicGameState.fromJson(Map<String, dynamic>.from(data['publicState'] as Map)));
        }
        if (data['privateState'] != null) {
          _privateStateController.add(PlayerPrivateState.fromJson(Map<String, dynamic>.from(data['privateState'] as Map)));
        }
      }
    });

    _socket!.on('public_state_update', (data) {
      if (data is Map) {
        _publicStateController.add(PublicGameState.fromJson(Map<String, dynamic>.from(data)));
      }
    });

    _socket!.on('private_state_update', (data) {
      if (data is Map) {
        _privateStateController.add(PlayerPrivateState.fromJson(Map<String, dynamic>.from(data)));
      }
    });

    _socket!.on('question_received', (data) {
      if (data is Map) {
        _questionController.add(ActiveQuestionPayload.fromJson(Map<String, dynamic>.from(data)));
      }
    });

    _socket!.on('answer_result', (data) {
      if (data is Map) {
        _answerResultController.add(Map<String, dynamic>.from(data));
      }
    });

    _socket!.on('challenge_verdict', (data) {
      if (data is Map) {
        _challengeVerdictController.add(Map<String, dynamic>.from(data));
      }
    });

    _socket!.on('card_animation', (data) {
      if (data is Map) {
        _cardAnimationController.add(CardAnimationEvent.fromJson(Map<String, dynamic>.from(data)));
      }
    });

    _socket!.on('play_sound', (data) {
      if (data != null) {
        _soundEffectController.add(data.toString());
      }
    });

    _socket!.on('toast_message', (data) {
      if (data is Map) {
        _toastController.add(Map<String, dynamic>.from(data));
      }
    });

    _socket!.on('error_message', (data) {
      if (data != null) {
        _errorController.add(data.toString());
      }
    });

    _socket!.on('room_closed', (data) {
      if (data is Map) {
        _roomClosedController.add(Map<String, dynamic>.from(data));
      } else {
        _roomClosedController.add({'reasonAr': 'تم إغلاق الغرفة'});
      }
    });

    _socket!.on('player_reaction', (data) {
      if (data is Map) {
        _playerReactionController.add(Map<String, dynamic>.from(data));
      }
    });

    _socket!.on('penalty_draw', (data) {
      if (data is Map) {
        _penaltyDrawController.add(Map<String, dynamic>.from(data));
      }
    });

    _socket!.connect();
  }

  void joinRoom({
    required String roomCode,
    required String playerName,
    required String avatar,
    String? sessionToken,
    String? hostToken,
    required void Function(Map<String, dynamic> response) callback,
  }) {
    _socket?.emitWithAck(
      'join_room',
      {
        'roomCode': roomCode,
        'playerName': playerName,
        'avatar': avatar,
        'sessionToken': ?sessionToken,
        'hostToken': ?hostToken,
      },
      ack: (res) {
        if (res is Map) {
          callback(Map<String, dynamic>.from(res));
        } else {
          callback({'success': false, 'error': 'Unknown response'});
        }
      },
    );
  }

  void setReady(bool isReady) {
    _socket?.emit('set_ready', {'isReady': isReady});
  }

  void updateCategories(List<String> categoryIds) {
    _socket?.emit('update_categories', {'categoryIds': categoryIds});
  }

  void addBot([String difficulty = 'medium']) {
    _socket?.emit('add_bot', {'difficulty': difficulty});
  }

  void removeBot() {
    _socket?.emit('remove_bot');
  }

  void startGame() {
    _socket?.emit('start_game');
  }

  void submitAnswer(String questionId, String optionId, [void Function(Map<String, dynamic>)? callback]) {
    _socket?.emitWithAck(
      'submit_answer',
      {'questionId': questionId, 'optionId': optionId},
      ack: (res) {
        if (callback != null && res is Map) {
          callback(Map<String, dynamic>.from(res));
        }
      },
    );
  }

  void playCard({
    required String cardId,
    ChosenColor? chosenColor,
    bool declareLastCard = false,
    void Function(Map<String, dynamic>)? callback,
  }) {
    _socket?.emitWithAck(
      'play_card',
      {
        'cardId': cardId,
        'chosenColor': ?chosenColor?.name,
        'declareLastCard': declareLastCard,
      },
      ack: (res) {
        if (callback != null && res is Map) {
          callback(Map<String, dynamic>.from(res));
        }
      },
    );
  }

  void drawCard([void Function(Map<String, dynamic>)? callback]) {
    _socket?.emitWithAck(
      'draw_card',
      {},
      ack: (res) {
        if (callback != null && res is Map) {
          callback(Map<String, dynamic>.from(res));
        }
      },
    );
  }

  void passTurn([void Function(Map<String, dynamic>)? callback]) {
    _socket?.emitWithAck(
      'pass_turn',
      {},
      ack: (res) {
        if (callback != null && res is Map) {
          callback(Map<String, dynamic>.from(res));
        }
      },
    );
  }

  void respondChallenge(bool challenge) {
    _socket?.emit('respond_challenge', {'challenge': challenge});
  }

  void callLastCard() {
    _socket?.emit('call_last_card');
  }

  void catchLastCard(String targetPlayerId) {
    _socket?.emit('catch_last_card', {'targetPlayerId': targetPlayerId});
  }

  void requestNextRound() {
    _socket?.emit('request_next_round');
  }

  void restartTournament() {
    _socket?.emit('restart_tournament');
  }

  void leaveRoom([void Function(Map<String, dynamic>)? callback]) {
    _socket?.emitWithAck(
      'leave_room',
      {},
      ack: (res) {
        if (callback != null && res is Map) {
          callback(Map<String, dynamic>.from(res));
        }
      },
    );
  }

  void cancelMatch([void Function(Map<String, dynamic>)? callback]) {
    _socket?.emitWithAck(
      'cancel_match',
      {},
      ack: (res) {
        if (callback != null && res is Map) {
          callback(Map<String, dynamic>.from(res));
        }
      },
    );
  }

  void notifyWindowBlurred() {
    _socket?.emit('player_window_blurred');
  }

  void sendReaction(String emojiId) {
    _socket?.emit('send_reaction', {'emojiId': emojiId});
  }

  void dispose() {
    _socket?.dispose();
    _connectionStateController.close();
    _publicStateController.close();
    _privateStateController.close();
    _questionController.close();
    _answerResultController.close();
    _challengeVerdictController.close();
    _cardAnimationController.close();
    _soundEffectController.close();
    _toastController.close();
    _errorController.close();
    _roomClosedController.close();
    _playerReactionController.close();
    _penaltyDrawController.close();
  }
}
