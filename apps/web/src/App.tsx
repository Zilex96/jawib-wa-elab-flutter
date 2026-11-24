import React, { useState } from 'react';
import { useSocket } from './hooks/useSocket.js';
import { Header } from './components/common/Header.js';
import { HowToPlayModal } from './components/common/HowToPlayModal.js';
import { AdminDashboard } from './components/admin/AdminDashboard.js';
import { LobbyView } from './components/lobby/LobbyView.js';
import { PhaserGame } from './phaser/PhaserGame.js';
import { TurnBanner } from './components/game/TurnBanner.js';
import { QuestionModal } from './components/game/QuestionModal.js';
import { PlayerHand } from './components/game/PlayerHand.js';
import { ChallengeModal } from './components/modals/ChallengeModal.js';
import { RoundResultModal } from './components/modals/RoundResultModal.js';
import { TournamentVictoryModal } from './components/modals/TournamentVictoryModal.js';

export const App: React.FC = () => {
  const {
    connected,
    playerId,
    isHost,
    gameState,
    privateState,
    activeQuestion,
    lastAnimation,
    toasts,
    joinRoom,
    leaveRoom,
    cancelMatch,
    setReady,
    updateCategories,
    startGame,
    submitAnswer,
    playCard,
    drawCard,
    passTurn,
    respondChallenge,
    callLastCard,
    catchLastCard,
    requestNextRound,
    restartTournament,
    addBot,
    removeBot,
  } = useSocket();

  const [isRulesOpen, setIsRulesOpen] = useState(false);
  const [isAdminOpen, setIsAdminOpen] = useState(false);

  const isInGame = gameState && gameState.phase !== 'LOBBY';
  const isMyTurn = gameState?.currentTurnPlayerId === playerId;
  const myPlayer = gameState?.players.find((p) => p.id === playerId);
  const isEliminated = myPlayer?.status === 'eliminated';
  const humanPlayers = gameState?.players.filter((p) => !p.isBot) || [];
  const isSinglePlayer = humanPlayers.length <= 1 && (gameState?.players.some((p) => p.isBot) || false);

  return (
    <div className="flex flex-col h-screen w-screen bg-[#0a081a] text-slate-100 overflow-hidden select-none font-arabic">
      {/* Top App Header */}
      <Header
        connected={connected}
        onOpenRules={() => setIsRulesOpen(true)}
        onOpenAdmin={() => setIsAdminOpen(true)}
        isInGame={Boolean(isInGame)}
        isSinglePlayer={isSinglePlayer}
        isEliminated={isEliminated}
        onLeaveRoom={leaveRoom}
        onCancelMatch={cancelMatch}
      />

      {/* Main Content Area */}
      <main className="flex-1 min-h-0 flex flex-col relative overflow-hidden">
        {!isInGame ? (
          <LobbyView
            gameState={gameState}
            myPlayerId={playerId}
            isHost={isHost}
            onJoinRoom={joinRoom}
            onSetReady={setReady}
            onUpdateCategories={updateCategories}
            onStartGame={startGame}
            onOpenRules={() => setIsRulesOpen(true)}
            onAddBot={addBot}
            onRemoveBot={removeBot}
            onLeaveRoom={leaveRoom}
          />
        ) : (
          <div className="flex-1 min-h-0 flex flex-col relative overflow-hidden">
            {/* Top Turn & Status Overlay */}
            <div className="flex-shrink-0 z-30">
              <TurnBanner
                gameState={gameState}
                myPlayerId={playerId}
                onCatchLastCard={catchLastCard}
              />
            </div>

            {/* Phaser 4.2.1 Game Canvas Table with Ambient Active Color Glow */}
            <div
              className={`flex-1 min-h-0 w-full relative z-10 transition-shadow duration-700 ${
                gameState?.activeColor === 'red'
                  ? 'shadow-[inset_0_0_80px_rgba(239,68,68,0.12)]'
                  : gameState?.activeColor === 'blue'
                  ? 'shadow-[inset_0_0_80px_rgba(59,130,246,0.12)]'
                  : gameState?.activeColor === 'green'
                  ? 'shadow-[inset_0_0_80px_rgba(16,185,129,0.12)]'
                  : gameState?.activeColor === 'yellow'
                  ? 'shadow-[inset_0_0_80px_rgba(245,158,11,0.12)]'
                  : ''
              }`}
            >
              <PhaserGame
                gameState={gameState}
                myPlayerId={playerId}
                onDrawCard={drawCard}
                lastCardAnimation={lastAnimation}
              />
            </div>

            {/* Player Hand at Bottom */}
            <div className="flex-shrink-0 w-full z-20">
              <PlayerHand
                gameState={gameState}
                privateState={privateState}
                isMyTurn={isMyTurn}
                onPlayCard={playCard}
                onDrawCard={drawCard}
                onPassTurn={passTurn}
                onCallLastCard={callLastCard}
                onLeaveRoom={leaveRoom}
              />
            </div>
          </div>
        )}
      </main>

      {/* Question Modal (Active player private question) */}
      <QuestionModal
        question={activeQuestion}
        turnPhase={gameState?.turnPhase || 'QUESTION_ACTIVE'}
        turnDeadline={gameState?.turnDeadline || null}
        onSubmitAnswer={submitAnswer}
      />

      {/* Wild Draw 4 Challenge Modal */}
      <ChallengeModal
        challengeState={gameState?.challengeState || null}
        myPlayerId={playerId}
        onRespond={respondChallenge}
      />

      {/* Round End Results Modal */}
      {gameState?.phase === 'ROUND_RESULTS' && (
        <RoundResultModal
          roundResult={gameState.roundResult}
          isHost={isHost}
          onNextRound={requestNextRound}
          myPlayerId={playerId}
          isSinglePlayer={isSinglePlayer}
          onLeaveRoom={leaveRoom}
          onCancelMatch={cancelMatch}
        />
      )}

      {/* Tournament Victory Champion Modal */}
      {gameState?.phase === 'TOURNAMENT_FINISHED' && (
        <TournamentVictoryModal
          result={gameState.tournamentResult}
          isHost={isHost}
          onRestartTournament={restartTournament}
          onLeaveRoom={leaveRoom}
        />
      )}

      {/* Rules Modal */}
      <HowToPlayModal isOpen={isRulesOpen} onClose={() => setIsRulesOpen(false)} />

      {/* Admin Dashboard */}
      <AdminDashboard isOpen={isAdminOpen} onClose={() => setIsAdminOpen(false)} />

      {/* Toast Notifications */}
      <div className="fixed bottom-20 left-4 z-50 flex flex-col gap-2 pointer-events-none max-w-sm">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`p-3 rounded-2xl shadow-xl text-xs font-bold text-white border pointer-events-auto animate-in slide-in-from-left duration-200 ${
              t.type === 'success'
                ? 'bg-emerald-900/90 border-emerald-500'
                : t.type === 'error'
                ? 'bg-rose-900/90 border-rose-500'
                : t.type === 'warning'
                ? 'bg-amber-900/90 border-amber-500'
                : 'bg-indigo-900/90 border-indigo-500'
            }`}
          >
            {t.messageAr}
          </div>
        ))}
      </div>
    </div>
  );
};
