import 'package:flutter/foundation.dart';
import 'package:audioplayers/audioplayers.dart';

class SoundManager {
  static final SoundManager _instance = SoundManager._internal();
  factory SoundManager() => _instance;
  SoundManager._internal();

  final AudioPlayer _player = AudioPlayer();
  bool _muted = false;

  bool get isMuted => _muted;

  void toggleMute() {
    _muted = !_muted;
  }

  void playSound(String soundKey) {
    if (_muted) return;
    // We can play corresponding sound or haptic feedback
    debugPrint('SoundManager playing: $soundKey');
  }

  void dispose() {
    _player.dispose();
  }
}
