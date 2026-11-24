import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../../domain/models/game_state.dart';
import '../../core/app_colors.dart';
import '../hand/player_hand_widget.dart';
import '../lobby/lobby_screen.dart';
import '../modals/challenge_dialog.dart';
import '../modals/how_to_play_dialog.dart';
import '../modals/penalty_draw_dialog.dart';
import '../modals/round_results_dialog.dart';
import '../modals/tournament_victory_dialog.dart';
import '../question/question_dialog.dart';
import '../reactions/emoji_reaction_bar.dart';
import '../table/game_table_widget.dart';
import 'game_view_model.dart';
import 'turn_banner_widget.dart';

class GameScreen extends StatefulWidget {
  const GameScreen({super.key});

  @override
  State<GameScreen> createState() => _GameScreenState();
}

class _GameScreenState extends State<GameScreen> with WidgetsBindingObserver {
  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    super.dispose();
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    // Detect window blur / tab switch anti-cheat
    if (state == AppLifecycleState.inactive ||
        state == AppLifecycleState.paused ||
        state == AppLifecycleState.hidden) {
      if (mounted) {
        final vm = context.read<GameViewModel>();
        if (vm.publicState != null && vm.publicState!.phase == GamePhase.playing) {
          vm.notifyWindowBlurred();
        }
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final vm = context.watch<GameViewModel>();
    final state = vm.publicState;
    final isInGame = state != null && state.phase != GamePhase.lobby;

    if (!isInGame) {
      return LobbyScreen(
        gameState: state,
        myPlayerId: vm.playerId,
        isHost: vm.isHost,
        isConnected: vm.isConnected,
        initialRoomCode: vm.initialRoomCode,
        errorMessage: vm.errorMessage,
        onJoinRoom: (roomCode, playerName, avatar) => vm.joinRoom(
          roomCode: roomCode,
          playerName: playerName,
          avatar: avatar,
        ),
        onStartSinglePlayer: (name, avatar, botCount, difficulty) => vm.startSinglePlayer(
          playerName: name,
          avatar: avatar,
          botCount: botCount,
          botDifficulty: difficulty,
        ),
        onCreateRoom: (name, avatar) => vm.createAndJoinRoom(
          playerName: name,
          avatar: avatar,
        ),
        onSetReady: vm.setReady,
        onUpdateCategories: vm.updateCategories,
        onStartGame: vm.startGame,
        onAddBot: () => vm.addBot(),
        onRemoveBot: vm.removeBot,
        onLeaveRoom: vm.leaveRoom,
      );
    }

    final isMyTurn = state.currentTurnPlayerId == vm.playerId;
    final showChallenge = state.challengeState != null &&
        state.challengeState!.targetPlayerId == vm.playerId;

    return Scaffold(
      backgroundColor: AppColors.background,
      body: SafeArea(
        child: Stack(
          children: [
            Column(
              children: [
                // 1. Top Turn Banner
                TurnBannerWidget(
                  gameState: state,
                  myPlayerId: vm.playerId,
                  onCatchLastCard: vm.catchLastCard,
                  isConnected: vm.isConnected,
                  isSinglePlayer: vm.isSinglePlayer,
                  onShowRules: () => HowToPlayDialog.show(context),
                  onLeaveGame: () => _confirmLeaveGame(context, vm),
                ),

                // 2. Center Table with enhanced visuals & opponents
                Expanded(
                  child: GameTableWidget(
                    gameState: state,
                    myPlayerId: vm.playerId,
                    onDrawRequested: vm.drawCard,
                    lastAnimation: vm.lastAnimation,
                    playerReactions: vm.playerReactions,
                  ),
                ),

                // 3. Player Hand at bottom
                PlayerHandWidget(
                  gameState: state,
                  privateState: vm.privateState,
                  isMyTurn: isMyTurn,
                  onPlayCard: (cardId, chosenColor, declareLastCard) {
                    vm.playCard(
                      cardId: cardId,
                      chosenColor: chosenColor,
                      declareLastCard: declareLastCard,
                    );
                  },
                  onDrawCard: vm.drawCard,
                  onPassTurn: vm.passTurn,
                  onCallLastCard: vm.callLastCard,
                ),
              ],
            ),

            // Emoji Reaction Bar (Positioned above the player hand on right)
            Positioned(
              bottom: 124,
              right: 16,
              child: EmojiReactionBar(
                onSelectEmoji: vm.sendReaction,
              ),
            ),

            // Question Modal Overlay (if active question)
            if (vm.activeQuestion != null && isMyTurn)
              Positioned.fill(
                child: Container(
                  color: Colors.black.withAlpha(160),
                  child: Center(
                    child: QuestionDialog(
                      question: vm.activeQuestion!,
                      onAnswerSelected: vm.submitAnswer,
                      answerResult: vm.lastAnswerResult,
                    ),
                  ),
                ),
              ),

            // Challenge Modal Overlay (if hit with +4)
            if (showChallenge)
              Positioned.fill(
                child: Container(
                  color: Colors.black.withAlpha(160),
                  child: Center(
                    child: ChallengeDialog(
                      challengeState: state.challengeState!,
                      onRespond: vm.respondChallenge,
                    ),
                  ),
                ),
              ),

            // Forced Penalty Draw Modal Overlay
            if (vm.penaltyDrawNotice != null)
              Positioned.fill(
                child: Container(
                  color: Colors.black.withAlpha(180),
                  child: Center(
                    child: PenaltyDrawDialog(
                      count: (vm.penaltyDrawNotice!['count'] as num?)?.toInt() ?? 2,
                      reasonAr: vm.penaltyDrawNotice!['reasonAr'] as String? ?? 'تم تسحيبك أوراق عقوبة!',
                      titleAr: vm.penaltyDrawNotice!['titleAr'] as String? ?? 'عقوبة تسحيب بطاقات 🎴',
                      onDismiss: vm.dismissPenaltyDrawNotice,
                    ),
                  ),
                ),
              ),

            // Round End Result Modal Overlay
            if (state.phase == GamePhase.roundResults && state.roundResult != null)
              Positioned.fill(
                child: Container(
                  color: Colors.black.withAlpha(180),
                  child: Center(
                    child: RoundResultsDialog(
                      roundResult: state.roundResult!,
                      isHost: vm.isHost,
                      onNextRound: vm.requestNextRound,
                    ),
                  ),
                ),
              ),

            // Tournament Finished Modal Overlay
            if (state.phase == GamePhase.tournamentFinished && state.tournamentResult != null)
              Positioned.fill(
                child: Container(
                  color: Colors.black.withAlpha(200),
                  child: Center(
                    child: TournamentVictoryDialog(
                      victoryResult: state.tournamentResult!,
                      myPlayerId: vm.playerId,
                      isHost: vm.isHost,
                      isSinglePlayer: vm.isSinglePlayer,
                      onPlayAgain: vm.restartTournament,
                      onReturnToMainMenu: () {
                        if (vm.isSinglePlayer) {
                          vm.cancelMatch();
                        } else {
                          vm.leaveRoom();
                        }
                      },
                    ),
                  ),
                ),
              ),

            // Floating Toast / Error Notification
            if (vm.toastMessage != null && vm.toastMessage!.isNotEmpty)
              Positioned(
                top: 52,
                left: 20,
                right: 20,
                child: Center(
                  child: Container(
                    padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 7),
                    decoration: BoxDecoration(
                      color: const Color(0xEE1E1B4B),
                      borderRadius: BorderRadius.circular(20),
                      border: Border.all(color: AppColors.gold.withAlpha(160), width: 1.2),
                      boxShadow: const [
                        BoxShadow(color: Colors.black54, blurRadius: 12, offset: Offset(0, 3)),
                      ],
                    ),
                    child: Text(
                      vm.toastMessage!,
                      style: const TextStyle(
                        fontSize: 12,
                        fontWeight: FontWeight.bold,
                        color: Colors.white,
                        fontFamily: 'Cairo',
                      ),
                    ),
                  ),
                ),
              ),
          ],
        ),
      ),
    );
  }

  void _confirmLeaveGame(BuildContext context, GameViewModel vm) {
    final isSinglePlayer = vm.isSinglePlayer;
    showDialog(
      context: context,
      builder: (context) => Dialog(
        backgroundColor: AppColors.surface,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(20),
          side: const BorderSide(color: AppColors.accentRose, width: 1.5),
        ),
        child: Padding(
          padding: const EdgeInsets.all(20),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Text(
                isSinglePlayer ? 'إلغاء المباراة ضد الكمبيوتر 🤖' : 'مغادرة المباراة 🚪',
                style: const TextStyle(
                  fontSize: 16,
                  fontWeight: FontWeight.bold,
                  color: AppColors.accentRose,
                  fontFamily: 'Cairo',
                ),
              ),
              const SizedBox(height: 10),
              Text(
                isSinglePlayer
                    ? 'سيتم إنهاء الجولة ضد الكمبيوتر فوراً والعودة إلى الشاشة الرئيسية.'
                    : 'هل أنت متأكد من رغبتك في مغادرة المباراة الجارية والعودة للردهة الرئيسية؟',
                style: const TextStyle(
                  fontSize: 12,
                  color: AppColors.textSecondary,
                  fontFamily: 'Cairo',
                ),
                textAlign: TextAlign.center,
              ),
              const SizedBox(height: 20),
              Row(
                children: [
                  Expanded(
                    child: OutlinedButton(
                      onPressed: () => Navigator.of(context).pop(),
                      style: OutlinedButton.styleFrom(
                        foregroundColor: AppColors.textSecondary,
                        side: const BorderSide(color: AppColors.surfaceBorder),
                        padding: const EdgeInsets.symmetric(vertical: 10),
                        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                      ),
                      child: const Text('البقاء في اللعبة', style: TextStyle(fontFamily: 'Cairo')),
                    ),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: ElevatedButton(
                      onPressed: () {
                        Navigator.of(context).pop();
                        if (isSinglePlayer) {
                          vm.cancelMatch();
                        } else {
                          vm.leaveRoom();
                        }
                      },
                      style: ElevatedButton.styleFrom(
                        backgroundColor: AppColors.red,
                        foregroundColor: Colors.white,
                        padding: const EdgeInsets.symmetric(vertical: 10),
                        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                      ),
                      child: Text(
                        isSinglePlayer ? 'نعم، إلغاء المباراة' : 'تأكيد الخروج',
                        style: const TextStyle(fontWeight: FontWeight.bold, fontFamily: 'Cairo'),
                      ),
                    ),
                  ),
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }
}
