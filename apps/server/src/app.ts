import http from 'http';
import express, { Express, Request, Response } from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import { Server, Socket } from 'socket.io';
import adminRoutes from './routes/admin.js';
import { roomManager as defaultRoomManager, RoomManager } from './game/RoomManager.js';
import { GameRoom } from './game/GameRoom.js';
import { db } from './database/db.js';
import { getPostgresPool } from './database/postgres.js';

export interface GameAppInstance {
  app: Express;
  server: http.Server;
  io: Server;
  roomManager: RoomManager;
  broadcastRoomState: (room: GameRoom) => void;
}

export function createGameApp(customRoomManager?: RoomManager): GameAppInstance {
  const roomMgr = customRoomManager || defaultRoomManager;
  const app = express();
  app.set('roomManager', roomMgr);

  // Middleware setup
  const corsOrigin = process.env.CORS_ORIGIN
    ? process.env.CORS_ORIGIN.split(',').map((o) => o.trim())
    : '*';

  app.use(
    cors({
      origin: corsOrigin,
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    })
  );
  app.use(cookieParser());
  app.use(express.json({ limit: '10mb' }));

  const server = http.createServer(app);
  const io = new Server(server, {
    cors: {
      origin: corsOrigin,
      credentials: true,
      methods: ['GET', 'POST'],
    },
  });

  // State Broadcast Helper
  function broadcastRoomState(room: GameRoom): void {
    const publicState = room.getPublicState();
    io.to(room.code).emit('public_state_update', publicState);

    // Send private state to each active connected player with zero leak policy
    for (const player of room.getAllPlayers()) {
      if (player.socketId && player.connectionStatus === 'connected') {
        const privateState = room.getPrivateState(player.id);
        io.to(player.socketId).emit('private_state_update', privateState);
      }
    }
  }

  // ================= Public REST API =================

  // 1. Liveness health check
  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      status: 'ok',
      game: 'جاوب والعب',
      developer: 'محمد المغلق - MJA',
      publisher: 'Grim Games',
      phaserVersion: '4.2.1',
      timestamp: new Date().toISOString(),
    });
  });

  // 2. Readiness check (verifies database if configured)
  app.get('/api/ready', async (_req: Request, res: Response) => {
    if (process.env.DATABASE_URL) {
      const pool = getPostgresPool();
      if (!pool) {
        return res.status(503).json({ ready: false, error: 'لم يتم تهيئة تجمع اتصال قاعدة البيانات.' });
      }
      try {
        await pool.query('SELECT 1');
        return res.json({ ready: true, storage: 'postgresql' });
      } catch (err: any) {
        return res.status(503).json({ ready: false, error: `فشل الاتصال بقاعدة البيانات: ${err.message}` });
      }
    }
    return res.json({ ready: true, storage: 'local_json' });
  });

  // 3. Public Categories API (Safe metadata only, no correct answers leaked)
  app.get('/api/categories', (_req: Request, res: Response) => {
    try {
      const categories = db.getCategories().filter((c) => c.enabled);
      res.json({
        success: true,
        data: categories.map((c) => ({
          id: c.id,
          nameAr: c.nameAr,
          nameEn: c.nameEn,
          descriptionAr: c.descriptionAr,
          icon: c.icon,
          color: c.color,
          questionCount: c.questionCount,
        })),
      });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // 4. Create Multiplayer Room
  app.post('/api/rooms/create', (_req: Request, res: Response) => {
    try {
      const { room, hostToken } = roomMgr.createRoom(
        (r) => broadcastRoomState(r),
        (socketId, event, payload) => io.to(socketId).emit(event, payload),
        (code, event, payload) => io.to(code).emit(event, payload)
      );
      res.json({
        success: true,
        roomCode: room.code,
        roomId: room.id,
        hostToken,
      });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // 5. Create Single Player Room (with Bots)
  app.post('/api/rooms/singleplayer', (req: Request, res: Response) => {
    try {
      const { botCount = 3, botDifficulty = 'medium' } = req.body;
      const { room, hostToken } = roomMgr.createRoom(
        (r) => broadcastRoomState(r),
        (socketId, event, payload) => io.to(socketId).emit(event, payload),
        (code, event, payload) => io.to(code).emit(event, payload)
      );

      const count = Math.min(Math.max(Number(botCount) || 1, 1), 7);
      for (let i = 0; i < count; i++) {
        room.addBotPlayer(undefined, botDifficulty);
      }

      res.json({
        success: true,
        roomCode: room.code,
        roomId: room.id,
        hostToken,
      });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // 6. Get Room Information
  app.get('/api/rooms/:code', (req: Request, res: Response) => {
    const room = roomMgr.getRoomByCode(req.params.code);
    if (!room) {
      return res.status(404).json({ success: false, error: 'الغرفة غير موجودة.' });
    }
    const publicState = room.getPublicState();
    res.json({
      success: true,
      roomCode: room.code,
      phase: publicState.phase,
      playerCount: publicState.players.length,
    });
  });

  // Admin routes mounted with security
  app.use('/api/admin', adminRoutes);

  // ================= Socket.IO Handlers =================
  io.on('connection', (socket: Socket) => {
    // Join Room
    socket.on('join_room', ({ roomCode, playerName, avatar, sessionToken, hostToken }, callback) => {
      try {
        if (!roomCode || typeof roomCode !== 'string' || !roomCode.trim()) {
          const errRes = {
            success: false,
            code: 'INVALID_ROOM_CODE',
            error: 'رمز الغرفة مطلوب.',
          };
          if (callback) callback(errRes);
          socket.emit('error_message', errRes.error);
          return;
        }

        const room = roomMgr.getRoomByCode(roomCode);
        if (!room) {
          // Explicitly refuse non-existent rooms! No dynamic ghost rooms!
          const errRes = {
            success: false,
            code: 'ROOM_NOT_FOUND',
            error: 'الغرفة غير موجودة أو انتهت صلاحيتها.',
          };
          if (callback) callback(errRes);
          socket.emit('error_message', errRes.error);
          return;
        }

        const { player, isReconnect } = room.addOrReconnectPlayer(
          playerName,
          avatar,
          socket.id,
          sessionToken,
          hostToken
        );

        socket.join(room.code);
        roomMgr.mapSocket(socket.id, room.id, player.id);

        const publicState = room.getPublicState();
        const privateState = room.getPrivateState(player.id);

        socket.emit('room_joined', {
          playerId: player.id,
          sessionToken: player.sessionToken,
          isHost: player.isHost,
          publicState,
          privateState,
          isReconnect,
        });

        broadcastRoomState(room);

        if (callback) {
          callback({
            success: true,
            playerId: player.id,
            sessionToken: player.sessionToken,
            isHost: player.isHost,
            roomCode: room.code,
          });
        }
      } catch (err: any) {
        if (callback) callback({ success: false, error: err.message });
        socket.emit('error_message', err.message);
      }
    });

    // Ready State
    socket.on('set_ready', ({ isReady }) => {
      const mapping = roomMgr.getSocketMapping(socket.id);
      if (!mapping) return;
      const room = roomMgr.getRoomById(mapping.roomId);
      if (room) room.setPlayerReady(mapping.playerId, !!isReady);
    });

    // Add Bot Player (Host Only)
    socket.on('add_bot', ({ difficulty } = {}) => {
      const mapping = roomMgr.getSocketMapping(socket.id);
      if (!mapping) return;
      const room = roomMgr.getRoomById(mapping.roomId);
      if (room) {
        try {
          room.addBotPlayer(mapping.playerId, difficulty || 'medium');
        } catch (err: any) {
          socket.emit('error_message', err.message);
        }
      }
    });

    // Remove Bot Player (Host Only)
    socket.on('remove_bot', () => {
      const mapping = roomMgr.getSocketMapping(socket.id);
      if (!mapping) return;
      const room = roomMgr.getRoomById(mapping.roomId);
      if (room) {
        try {
          room.removeBotPlayer(mapping.playerId);
        } catch (err: any) {
          socket.emit('error_message', err.message);
        }
      }
    });

    // Update Categories (Host Only)
    socket.on('update_categories', ({ categoryIds }) => {
      const mapping = roomMgr.getSocketMapping(socket.id);
      if (!mapping) return;
      const room = roomMgr.getRoomById(mapping.roomId);
      if (room) {
        try {
          room.updateSelectedCategories(mapping.playerId, categoryIds || []);
        } catch (err: any) {
          socket.emit('error_message', err.message);
        }
      }
    });

    // Start Game (Host Only)
    socket.on('start_game', () => {
      const mapping = roomMgr.getSocketMapping(socket.id);
      if (!mapping) return;
      const room = roomMgr.getRoomById(mapping.roomId);
      if (room) {
        try {
          room.startTournament(mapping.playerId);
        } catch (err: any) {
          socket.emit('error_message', err.message);
        }
      }
    });

    // Submit Answer
    socket.on('submit_answer', (data: any, maybeCallback?: any) => {
      const callback = typeof maybeCallback === 'function' ? maybeCallback : (typeof data === 'function' ? data : null);
      const questionId = data?.questionId;
      const optionId = data?.optionId;
      const mapping = roomMgr.getSocketMapping(socket.id);
      if (!mapping) return;
      const room = roomMgr.getRoomById(mapping.roomId);
      if (room) {
        const res = room.submitAnswer(mapping.playerId, questionId, optionId);
        if (typeof callback === 'function') callback(res);
        if (!res.success && res.error) {
          socket.emit('error_message', res.error);
        }
      }
    });

    // Play Card
    socket.on('play_card', (data: any, maybeCallback?: any) => {
      const callback = typeof maybeCallback === 'function' ? maybeCallback : (typeof data === 'function' ? data : null);
      const cardId = data?.cardId;
      const chosenColor = data?.chosenColor;
      const declareLastCard = !!data?.declareLastCard;
      const mapping = roomMgr.getSocketMapping(socket.id);
      if (!mapping) return;
      const room = roomMgr.getRoomById(mapping.roomId);
      if (room) {
        const res = room.playCard(mapping.playerId, cardId, chosenColor, declareLastCard);
        if (typeof callback === 'function') callback(res);
        if (!res.success && res.error) {
          socket.emit('error_message', res.error);
        }
      }
    });

    // Draw Card
    socket.on('draw_card', (...args: any[]) => {
      const callback = typeof args[0] === 'function' ? args[0] : (typeof args[1] === 'function' ? args[1] : null);
      const mapping = roomMgr.getSocketMapping(socket.id);
      if (!mapping) return;
      const room = roomMgr.getRoomById(mapping.roomId);
      if (room) {
        const res = room.drawCard(mapping.playerId);
        if (typeof callback === 'function') callback(res);
        if (!res.success && res.error) {
          socket.emit('error_message', res.error);
        }
      }
    });

    // Pass Turn
    socket.on('pass_turn', (...args: any[]) => {
      const callback = typeof args[0] === 'function' ? args[0] : (typeof args[1] === 'function' ? args[1] : null);
      const mapping = roomMgr.getSocketMapping(socket.id);
      if (!mapping) return;
      const room = roomMgr.getRoomById(mapping.roomId);
      if (room) {
        const res = room.passTurn(mapping.playerId);
        if (typeof callback === 'function') callback(res);
        if (!res.success && res.error) {
          socket.emit('error_message', res.error);
        }
      }
    });

    // Challenge +4
    socket.on('respond_challenge', ({ challenge }) => {
      const mapping = roomMgr.getSocketMapping(socket.id);
      if (!mapping) return;
      const room = roomMgr.getRoomById(mapping.roomId);
      if (room) room.respondToChallenge(mapping.playerId, !!challenge);
    });

    // "باقي وحدة!"
    socket.on('call_last_card', () => {
      const mapping = roomMgr.getSocketMapping(socket.id);
      if (!mapping) return;
      const room = roomMgr.getRoomById(mapping.roomId);
      if (room) room.callLastCard(mapping.playerId);
    });

    // "مسكتك!"
    socket.on('catch_last_card', ({ targetPlayerId }) => {
      const mapping = roomMgr.getSocketMapping(socket.id);
      if (!mapping) return;
      const room = roomMgr.getRoomById(mapping.roomId);
      if (room) room.catchLastCard(mapping.playerId, targetPlayerId);
    });

    // Player Window Blurred (Anti-cheat tab switch/blur)
    socket.on('player_window_blurred', () => {
      const mapping = roomMgr.getSocketMapping(socket.id);
      if (!mapping) return;
      const room = roomMgr.getRoomById(mapping.roomId);
      if (room) room.handlePlayerWindowBlurred(mapping.playerId);
    });

    // Send Emoji Reaction
    socket.on('send_reaction', ({ emojiId }) => {
      const mapping = roomMgr.getSocketMapping(socket.id);
      if (!mapping || !emojiId) return;
      const room = roomMgr.getRoomById(mapping.roomId);
      if (room) room.handleSendReaction(mapping.playerId, emojiId);
    });

    // Request Next Round (Host Only)
    socket.on('request_next_round', () => {
      const mapping = roomMgr.getSocketMapping(socket.id);
      if (!mapping) return;
      const room = roomMgr.getRoomById(mapping.roomId);
      if (room) {
        try {
          room.startNextRound(mapping.playerId);
        } catch (err: any) {
          socket.emit('error_message', err.message);
        }
      }
    });

    // Restart Tournament (Host Only)
    socket.on('restart_tournament', () => {
      const mapping = roomMgr.getSocketMapping(socket.id);
      if (!mapping) return;
      const room = roomMgr.getRoomById(mapping.roomId);
      if (room) {
        try {
          room.restartTournament(mapping.playerId);
        } catch (err: any) {
          socket.emit('error_message', err.message);
        }
      }
    });

    // Leave Room
    socket.on('leave_room', (callback) => {
      const mapping = roomMgr.getSocketMapping(socket.id);
      if (mapping) {
        const room = roomMgr.getRoomById(mapping.roomId);
        if (room) {
          const res = room.leaveRoom(mapping.playerId);
          socket.leave(room.code);
          roomMgr.unmapSocket(socket.id);
          if (res.roomClosed) {
            roomMgr.removeRoom(room.id);
          }
        }
      }
      if (typeof callback === 'function') callback({ success: true });
    });

    // Cancel Match (Host Only)
    socket.on('cancel_match', (callback) => {
      const mapping = roomMgr.getSocketMapping(socket.id);
      if (mapping) {
        const room = roomMgr.getRoomById(mapping.roomId);
        if (room) {
          try {
            room.cancelMatch(mapping.playerId);
            socket.leave(room.code);
            roomMgr.unmapSocket(socket.id);
            roomMgr.removeRoom(room.id);
          } catch (err: any) {
            socket.emit('error_message', err.message);
          }
        }
      }
      if (typeof callback === 'function') callback({ success: true });
    });

    // Disconnect
    socket.on('disconnect', () => {
      const mapping = roomMgr.unmapSocket(socket.id);
      if (mapping) {
        const room = roomMgr.getRoomById(mapping.roomId);
        if (room) {
          room.handleDisconnect(socket.id);
        }
      }
    });
  });

  return {
    app,
    server,
    io,
    roomManager: roomMgr,
    broadcastRoomState,
  };
}
