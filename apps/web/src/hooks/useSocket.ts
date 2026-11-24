import { useState, useEffect, useRef, useCallback } from 'react';
import { io, Socket } from 'socket.io-client';
import {
  PublicGameState,
  PlayerPrivateState,
  ActiveQuestionPayload,
  CardAnimationEvent,
  ChosenColor,
} from '@jawib/shared';
import { sounds } from '../audio/SoundEffects.js';

const SERVER_URL = import.meta.env.VITE_SERVER_URL || 'http://localhost:4000';

export interface ToastNotification {
  id: string;
  type: 'info' | 'success' | 'warning' | 'error';
  messageAr: string;
}

export function useSocket() {
  const socketRef = useRef<Socket | null>(null);

  const [connected, setConnected] = useState(false);
  const [playerId, setPlayerId] = useState<string>('');
  const [sessionToken, setSessionToken] = useState<string>(() => {
    return localStorage.getItem('jawib_session_token') || '';
  });
  const [isHost, setIsHost] = useState(false);

  const [gameState, setGameState] = useState<PublicGameState | null>(null);
  const [privateState, setPrivateState] = useState<PlayerPrivateState | null>(null);
  const [activeQuestion, setActiveQuestion] = useState<ActiveQuestionPayload | null>(null);
  const [lastAnimation, setLastAnimation] = useState<CardAnimationEvent | null>(null);

  const [toasts, setToasts] = useState<ToastNotification[]>([]);

  const addToast = useCallback((type: ToastNotification['type'], messageAr: string) => {
    const id = `toast_${Date.now()}_${Math.random()}`;
    setToasts((prev) => [...prev, { id, type, messageAr }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  useEffect(() => {
    const socket = io(SERVER_URL, {
      reconnection: true,
      reconnectionAttempts: 10,
      reconnectionDelay: 1000,
    });
    socketRef.current = socket;

    socket.on('connect', () => {
      setConnected(true);
    });

    socket.on('disconnect', () => {
      setConnected(false);
    });

    socket.on('room_joined', (data) => {
      setPlayerId(data.playerId);
      setSessionToken(data.sessionToken);
      setIsHost(data.isHost);
      setGameState(data.publicState);
      setPrivateState(data.privateState);
      localStorage.setItem('jawib_session_token', data.sessionToken);
    });

    socket.on('public_state_update', (state: PublicGameState) => {
      setGameState(state);

      // Dismiss question modal if turn has ended
      if (state.turnPhase !== 'QUESTION_ACTIVE' && state.turnPhase !== 'MEDIA_PLAYING') {
        setActiveQuestion(null);
      }
    });

    socket.on('private_state_update', (state: PlayerPrivateState) => {
      setPrivateState(state);
    });

    socket.on('question_received', (payload: ActiveQuestionPayload) => {
      setActiveQuestion(payload);
    });

    socket.on('answer_result', (data) => {
      if (data.correct) {
        addToast('success', 'إجابة صحيحة! حان وقت اختيار ورقتك.');
      } else {
        addToast('error', 'إجابة غير صحيحة أو انتهى الوقت. انتقل السؤال للتالي!');
      }
      setActiveQuestion(null);
    });

    socket.on('card_animation', (event: CardAnimationEvent) => {
      setLastAnimation(event);
    });

    socket.on('play_sound', (sound) => {
      if (sound === 'card_play') sounds.playCardPlay();
      else if (sound === 'card_draw') sounds.playCardDraw();
      else if (sound === 'correct') sounds.playCorrect();
      else if (sound === 'wrong') sounds.playWrong();
      else if (sound === 'timer_tick') sounds.playTimerTick();
      else if (sound === 'eliminated') sounds.playEliminated();
      else if (sound === 'win') sounds.playWin();
    });

    socket.on('toast_message', (data) => {
      addToast(data.type, data.messageAr);
    });

    socket.on('error_message', (msg) => {
      addToast('error', msg);
    });

    return () => {
      socket.disconnect();
    };
  }, [addToast]);

  const joinRoom = (roomCode: string, playerName: string, avatar: string) => {
    socketRef.current?.emit(
      'join_room',
      {
        roomCode: roomCode.trim().toUpperCase(),
        playerName,
        avatar,
        sessionToken,
      },
      (res: any) => {
        if (!res.success) {
          addToast('error', res.error || 'تعذر الانضمام للغرفة.');
        }
      }
    );
  };

  const setReady = (isReady: boolean) => {
    socketRef.current?.emit('set_ready', { isReady });
  };

  const updateCategories = (categoryIds: string[]) => {
    socketRef.current?.emit('update_categories', { categoryIds });
  };

  const startGame = () => {
    socketRef.current?.emit('start_game');
  };

  const submitAnswer = (questionId: string, optionId: string) => {
    socketRef.current?.emit('submit_answer', { questionId, optionId });
  };

  const playCard = (cardId: string, chosenColor?: ChosenColor, declareLastCard?: boolean) => {
    socketRef.current?.emit('play_card', { cardId, chosenColor, declareLastCard });
  };

  const drawCard = () => {
    socketRef.current?.emit('draw_card');
  };

  const passTurn = () => {
    socketRef.current?.emit('pass_turn');
  };

  const respondChallenge = (challenge: boolean) => {
    socketRef.current?.emit('respond_challenge', { challenge });
  };

  const callLastCard = () => {
    socketRef.current?.emit('call_last_card');
  };

  const catchLastCard = (targetPlayerId: string) => {
    socketRef.current?.emit('catch_last_card', { targetPlayerId });
  };

  const requestNextRound = () => {
    socketRef.current?.emit('request_next_round');
  };

  const restartTournament = () => {
    socketRef.current?.emit('restart_tournament');
  };

  const addBot = (difficulty: 'easy' | 'medium' | 'hard' = 'medium') => {
    socketRef.current?.emit('add_bot', { difficulty });
  };

  const removeBot = () => {
    socketRef.current?.emit('remove_bot');
  };

  const leaveRoom = useCallback(() => {
    socketRef.current?.emit('leave_room', () => {
      setGameState(null);
      setPrivateState(null);
      setActiveQuestion(null);
      setLastAnimation(null);
    });
    setGameState(null);
    setPrivateState(null);
    setActiveQuestion(null);
    setLastAnimation(null);
    addToast('info', 'غادرت المباراة وعدت إلى الردهة الرئيسية.');
  }, [addToast]);

  const cancelMatch = useCallback(() => {
    socketRef.current?.emit('cancel_match', () => {
      setGameState(null);
      setPrivateState(null);
      setActiveQuestion(null);
      setLastAnimation(null);
    });
    setGameState(null);
    setPrivateState(null);
    setActiveQuestion(null);
    setLastAnimation(null);
    addToast('info', 'تم إلغاء المباراة والعودة للردهة الرئيسية.');
  }, [addToast]);

  return {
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
  };
}
