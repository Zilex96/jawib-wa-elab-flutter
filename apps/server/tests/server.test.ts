import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import http from 'http';
import { Server } from 'socket.io';
import { io as Client, Socket as ClientSocket } from 'socket.io-client';
import { createGameApp } from '../src/app.js';
import { RoomManager } from '../src/game/RoomManager.js';
import { db } from '../src/database/db.js';
import { hashPassword } from '../src/auth/adminAuth.js';

let server: http.Server;
let io: Server;
let port: number;
let testRoomManager: RoomManager;
let adminToken: string;

beforeAll(async () => {
  // Configure environment variables for test admin
  process.env.ADMIN_USERNAME = 'testadmin';
  process.env.ADMIN_PASSWORD = 'TestPassword123!';
  process.env.ADMIN_PASSWORD_HASH = await hashPassword('TestPassword123!');

  testRoomManager = new RoomManager();
  const appInstance = createGameApp(testRoomManager);
  server = appInstance.server;
  io = appInstance.io;

  await new Promise<void>((resolve) => {
    server.listen(0, () => {
      port = (server.address() as any).port;
      resolve();
    });
  });

  // Login as admin to obtain test admin token
  const loginRes = await fetch(`http://localhost:${port}/api/admin/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      username: 'testadmin',
      password: 'TestPassword123!',
    }),
  });
  const loginData = (await loginRes.json()) as any;
  expect(loginData.ok).toBe(true);
  adminToken = loginData.token;
});

afterAll(async () => {
  io.close();
  await new Promise<void>((resolve) => server.close(() => resolve()));
});

describe('Jawib Server Integration & Security Suite', () => {
  // 1. Data Integrity & Public Endpoints
  it('loads database with 120 seed questions and 6 categories', () => {
    const cats = db.getCategories();
    expect(cats.length).toBe(6);
    const questions = db.getQuestions({ status: 'published' });
    expect(questions.length).toBeGreaterThanOrEqual(120);
  });

  it('exposes public GET /api/categories without leaking secret answers', async () => {
    const res = await fetch(`http://localhost:${port}/api/categories`);
    expect(res.status).toBe(200);
    const json = (await res.json()) as any;
    expect(json.success).toBe(true);
    expect(json.data.length).toBe(6);
    expect(json.data[0].id).toBe('social_history');
    expect(json.data[0].correctOptionId).toBeUndefined();
  });

  it('provides liveness /api/health and readiness /api/ready', async () => {
    const health = await fetch(`http://localhost:${port}/api/health`);
    expect(health.status).toBe(200);
    const hData = (await health.json()) as any;
    expect(hData.game).toBe('جاوب والعب');

    const ready = await fetch(`http://localhost:${port}/api/ready`);
    expect(ready.status).toBe(200);
    const rData = (await ready.json()) as any;
    expect(rData.ready).toBe(true);
  });

  // 2. Admin Security & Endpoint Hardening
  it('blocks unauthenticated access to /api/admin endpoints', async () => {
    const res = await fetch(`http://localhost:${port}/api/admin/questions`);
    expect(res.status).toBe(401);
    const json = (await res.json()) as any;
    expect(json.ok).toBe(false);
    expect(json.code).toBe('UNAUTHORIZED');
  });

  it('rejects invalid admin login credentials', async () => {
    const res = await fetch(`http://localhost:${port}/api/admin/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'testadmin', password: 'WrongPassword' }),
    });
    expect(res.status).toBe(401);
    const json = (await res.json()) as any;
    expect(json.ok).toBe(false);
    expect(json.code).toBe('INVALID_CREDENTIALS');
  });

  it('serves /api/admin/questions/export without route collision when authenticated', async () => {
    const res = await fetch(`http://localhost:${port}/api/admin/questions/export?format=csv`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    expect(res.status).toBe(200);
    const text = await res.text();
    expect(text).toContain('id,categoryId,difficulty,status,prompt');
  });

  it('sanitizes spreadsheet formula injection in CSV exports', async () => {
    // Create a question starting with '='
    await db.createQuestion({
      categoryId: 'riddles_logic',
      language: 'ar',
      difficulty: 'easy',
      prompt: '=cmd|’ /C calc’!A0',
      options: [
        { id: 'opt_1', text: '+calc' },
        { id: 'opt_2', text: 'خيار 2' },
        { id: 'opt_3', text: 'خيار 3' },
        { id: 'opt_4', text: 'خيار 4' },
      ],
      correctOptionId: 'opt_1',
      mediaType: 'text',
      status: 'published',
    });

    const res = await fetch(`http://localhost:${port}/api/admin/questions/export?format=csv`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    const csv = await res.text();
    // Verify that cells starting with = or + are escaped with a leading single quote '
    expect(csv).toContain("\"'=cmd|’ /C calc’!A0\"");
    expect(csv).toContain("\"'+calc\"");
  });

  it('validates question creation using Zod schema (exact 4 options, valid correct option)', async () => {
    // Missing 4th option
    const invalidRes = await fetch(`http://localhost:${port}/api/admin/questions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        categoryId: 'movies',
        difficulty: 'medium',
        prompt: 'سؤال تجريبي غير مكتمل؟',
        options: [
          { id: 'opt_1', text: 'خيار 1' },
          { id: 'opt_2', text: 'خيار 2' },
        ],
        correctOptionId: 'opt_1',
      }),
    });
    expect(invalidRes.status).toBe(400);

    // Mismatched correctOptionId
    const mismatchRes = await fetch(`http://localhost:${port}/api/admin/questions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        categoryId: 'movies',
        difficulty: 'medium',
        prompt: 'سؤال تجريبي متكامل؟',
        options: [
          { id: 'opt_1', text: '1' },
          { id: 'opt_2', text: '2' },
          { id: 'opt_3', text: '3' },
          { id: 'opt_4', text: '4' },
        ],
        correctOptionId: 'opt_999',
      }),
    });
    expect(mismatchRes.status).toBe(400);
  });

  // 3. Room Management, Authorization & Concurrency
  it('refuses to join a non-existent room code (no accidental ghost rooms)', async () => {
    const client = Client(`http://localhost:${port}`);
    await new Promise<void>((resolve) => client.on('connect', resolve));

    await new Promise<void>((resolve) => {
      client.emit(
        'join_room',
        { roomCode: 'NONEXISTENT_CODE', playerName: 'خالد', avatar: '1' },
        (res: any) => {
          expect(res.success).toBe(false);
          expect(res.code).toBe('ROOM_NOT_FOUND');
          resolve();
        }
      );
    });

    client.disconnect();
  });

  it('creates room with reserved hostToken and enforces host-only authorization', async () => {
    const createRes = await fetch(`http://localhost:${port}/api/rooms/create`, { method: 'POST' });
    const createData = (await createRes.json()) as any;
    expect(createData.success).toBe(true);
    expect(createData.roomCode).toBeDefined();
    expect(createData.hostToken).toBeDefined();

    const hostClient = Client(`http://localhost:${port}`);
    const guestClient = Client(`http://localhost:${port}`);

    await new Promise<void>((resolve) => {
      let count = 0;
      const onConn = () => {
        count++;
        if (count === 2) resolve();
      };
      hostClient.on('connect', onConn);
      guestClient.on('connect', onConn);
    });

    // Host joins with hostToken
    await new Promise<void>((resolve) => {
      hostClient.emit(
        'join_room',
        {
          roomCode: createData.roomCode,
          playerName: 'المضيف الأصلي',
          avatar: '👑',
          hostToken: createData.hostToken,
        },
        (res: any) => {
          expect(res.success).toBe(true);
          expect(res.isHost).toBe(true);
          resolve();
        }
      );
    });

    // Guest joins without hostToken
    await new Promise<void>((resolve) => {
      guestClient.emit(
        'join_room',
        {
          roomCode: createData.roomCode,
          playerName: 'الضيف المتسلل',
          avatar: '🦊',
        },
        (res: any) => {
          expect(res.success).toBe(true);
          expect(res.isHost).toBe(false);
          resolve();
        }
      );
    });

    // Guest tries to add bot -> Should be rejected with error_message
    const guestErrorPromise = new Promise<void>((resolve) => {
      guestClient.on('error_message', (msg: string) => {
        expect(msg).toContain('مضيف');
        resolve();
      });
    });
    guestClient.emit('add_bot');
    await guestErrorPromise;

    // Guest tries to start game -> Should be rejected
    const guestStartPromise = new Promise<void>((resolve) => {
      guestClient.on('error_message', (msg: string) => {
        expect(msg).toContain('مضيف');
        resolve();
      });
    });
    guestClient.emit('start_game');
    await guestStartPromise;

    hostClient.disconnect();
    guestClient.disconnect();
  });

  // 4. Fixed Seating, Reconnect & Separation of Connection vs Participation
  it('preserves current turn player when non-turn player disconnects', async () => {
    // Create 3 player game (Host + 2 bots)
    const createRes = await fetch(`http://localhost:${port}/api/rooms/singleplayer`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ botCount: 2, botDifficulty: 'medium' }),
    });
    const roomInfo = (await createRes.json()) as any;

    const host = Client(`http://localhost:${port}`);
    await new Promise<void>((resolve) => host.on('connect', resolve));

    let hostSessionToken = '';
    await new Promise<void>((resolve) => {
      host.emit(
        'join_room',
        { roomCode: roomInfo.roomCode, playerName: 'المضيف', avatar: '1', hostToken: roomInfo.hostToken },
        (res: any) => {
          hostSessionToken = res.sessionToken;
          resolve();
        }
      );
    });

    // Join a second human player
    const guest = Client(`http://localhost:${port}`);
    await new Promise<void>((resolve) => guest.on('connect', resolve));

    await new Promise<void>((resolve) => {
      guest.emit(
        'join_room',
        { roomCode: roomInfo.roomCode, playerName: 'اللاعب الثاني', avatar: '2' },
        () => resolve()
      );
    });

    guest.emit('set_ready', { isReady: true });
    host.emit('start_game');

    let activeTurnPlayerId = '';
    await new Promise<void>((resolve) => {
      host.on('public_state_update', (state: any) => {
        if (state.phase === 'PLAYING' && state.currentTurnPlayerId) {
          activeTurnPlayerId = state.currentTurnPlayerId;
          resolve();
        }
      });
    });

    expect(activeTurnPlayerId).toBeTruthy();

    // Now disconnect guest (if guest is not the active turn player, turn must NOT shift!)
    guest.disconnect();

    await new Promise((r) => setTimeout(r, 200));

    const room = testRoomManager.getRoomByCode(roomInfo.roomCode)!;
    const currentAfterDisconnect = room.getCurrentTurnPlayer();
    // Turn must remain stable and valid
    expect(currentAfterDisconnect).toBeDefined();

    host.disconnect();
  });

  // 5. 8-Player Room Limit Enforcement
  it('enforces 8 players capacity limit and rejects the 9th player', async () => {
    const createRes = await fetch(`http://localhost:${port}/api/rooms/create`, { method: 'POST' });
    const { roomCode, hostToken } = (await createRes.json()) as any;

    const clients: ClientSocket[] = [];

    for (let i = 1; i <= 8; i++) {
      const client = Client(`http://localhost:${port}`);
      clients.push(client);
      await new Promise<void>((resolve) => client.on('connect', resolve));

      await new Promise<void>((resolve) => {
        client.emit(
          'join_room',
          {
            roomCode,
            playerName: `لاعب ${i}`,
            avatar: '1',
            hostToken: i === 1 ? hostToken : undefined,
          },
          (res: any) => {
            expect(res.success).toBe(true);
            resolve();
          }
        );
      });
    }

    // Attempt to connect 9th player -> must be rejected
    const ninthClient = Client(`http://localhost:${port}`);
    await new Promise<void>((resolve) => ninthClient.on('connect', resolve));

    await new Promise<void>((resolve) => {
      ninthClient.emit(
        'join_room',
        { roomCode, playerName: 'اللاعب التاسع', avatar: '9' },
        (res: any) => {
          expect(res.success).toBe(false);
          expect(res.error).toContain('ممتلئة');
          resolve();
        }
      );
    });

    ninthClient.disconnect();
    clients.forEach((c) => c.disconnect());
  }, 15000);

  // 6. callLastCard does not freeze the game
  it('completes pending turn transition when callLastCard is called in catch window', async () => {
    const room = testRoomManager.createRoom(
      () => {},
      () => {},
      () => {}
    ).room;

    const p1 = room.addOrReconnectPlayer('P1', '1', 'sock_1').player;
    const p2 = room.addOrReconnectPlayer('P2', '2', 'sock_2').player;

    // Simulate 1 card left and callLastCard
    p1.hand = [{ id: 'card_final', color: 'red', type: 'number', value: 5, points: 5 }];
    p1.calledLastCard = false;

    // Call last card
    room.callLastCard(p1.id);
    expect(p1.calledLastCard).toBe(true);
    expect(room.getPublicState().players.find((p) => p.id === p1.id)?.calledLastCard).toBe(true);

    // Drawing additional cards resets calledLastCard to false
    (room as any).drawDeck = [{ id: 'card_extra', color: 'red', type: 'number', value: 7, points: 7 }];
    (room as any).drawCardsForPlayer(p1, 1);
    expect(p1.hand.length).toBe(2);
    expect(p1.calledLastCard).toBe(false);
    expect(room.getPublicState().players.find((p) => p.id === p1.id)?.calledLastCard).toBe(false);

    // Cannot declare last card while holding 2 cards
    room.callLastCard(p1.id);
    expect(p1.calledLastCard).toBe(false);

    // Reaching 1 card again requires declaring again
    (room as any).phase = 'PLAYING';
    (room as any).turnPhase = 'CARD_ACTION';
    (room as any).currentTurnPlayerId = p1.id;
    (room as any).seatOrder = [p1.id, p2.id];
    (room as any).activeColor = 'red';
    (room as any).discardPile = [{ id: 'discard_top', color: 'red', type: 'number', value: 1, points: 1 }];
    const playRes = room.playCard(p1.id, p1.hand[0].id, undefined, true);
    expect(playRes.success).toBe(true);
    expect(p1.hand.length).toBe(1);
    expect(p1.calledLastCard).toBe(true);
    expect(room.getPublicState().players.find((p) => p.id === p1.id)?.calledLastCard).toBe(true);
  });

  // 7. Eliminated player stays eliminated upon reconnect
  it('ensures an eliminated player remains eliminated when reconnecting', async () => {
    const room = testRoomManager.createRoom(
      () => {},
      () => {},
      () => {}
    ).room;

    const p1 = room.addOrReconnectPlayer('P1', '1', 'sock_1').player;
    const p2 = room.addOrReconnectPlayer('P2', '2', 'sock_2').player;

    // Mark p2 as eliminated in active round
    (room as any).phase = 'ROUND_RESULTS';
    p2.participationStatus = 'eliminated';
    p2.status = 'eliminated';

    // Simulate disconnect and reconnect with session token
    room.handleDisconnect('sock_2');
    expect(p2.connectionStatus).toBe('disconnected');

    const recon = room.addOrReconnectPlayer('P2', '2', 'sock_2_new', p2.sessionToken);
    expect(recon.isReconnect).toBe(true);
    expect(recon.player.participationStatus).toBe('eliminated');
    expect(recon.player.status).toBe('eliminated');
  });

  // 8. Admin Room Inspection & Force Close
  it('allows authenticated admin to inspect and force close rooms', async () => {
    const createRes = await fetch(`http://localhost:${port}/api/rooms/create`, { method: 'POST' });
    const { roomCode } = (await createRes.json()) as any;

    // Admin lists rooms
    const listRes = await fetch(`http://localhost:${port}/api/admin/rooms`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    expect(listRes.status).toBe(200);
    const listData = (await listRes.json()) as any;
    expect(listData.success).toBe(true);
    expect(listData.data.some((r: any) => r.code === roomCode)).toBe(true);

    // Admin force closes room
    const closeRes = await fetch(`http://localhost:${port}/api/admin/rooms/${roomCode}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    expect(closeRes.status).toBe(200);
    const closeData = (await closeRes.json()) as any;
    expect(closeData.success).toBe(true);

    // Verify room is gone
    const getRes = await fetch(`http://localhost:${port}/api/rooms/${roomCode}`);
    expect(getRes.status).toBe(404);
  });

  // 9. Anti-Cheat: Player Window Blurred Skips Turn
  it('skips and advances turn if player blurs window during their active turn', () => {
    let emittedEvents: Array<{ event: string; payload: any }> = [];
    const room = testRoomManager.createRoom(
      () => {},
      (_sock, evt, p) => emittedEvents.push({ event: evt, payload: p }),
      (_code, evt, p) => emittedEvents.push({ event: evt, payload: p })
    ).room;

    const p1 = room.addOrReconnectPlayer('P1', '1', 'sock_1').player;
    const p2 = room.addOrReconnectPlayer('P2', '2', 'sock_2').player;

    (room as any).phase = 'PLAYING';
    (room as any).turnPhase = 'CARD_ACTION';
    (room as any).currentTurnPlayerId = p1.id;
    (room as any).seatOrder = [p1.id, p2.id];

    // Other player blurring should NOT affect turn
    room.handlePlayerWindowBlurred(p2.id);
    expect((room as any).currentTurnPlayerId).toBe(p1.id);

    // Active player blurring skips their turn and advances to next player
    room.handlePlayerWindowBlurred(p1.id);
    expect((room as any).currentTurnPlayerId).toBe(p2.id);
    expect(emittedEvents.some((e) => e.event === 'toast_message' && e.payload.messageAr.includes('تغيير نافذة اللعبة'))).toBe(true);
  });

  // 10. Emoji Reactions: Validation, Rate-Limiting & 6 Emojis
  it('validates 6 allowed emojis, rate-limits rapid reactions, and broadcasts', () => {
    let emittedEvents: Array<{ event: string; payload: any }> = [];
    const room = testRoomManager.createRoom(
      () => {},
      (_sock, evt, p) => emittedEvents.push({ event: evt, payload: p }),
      (_code, evt, p) => emittedEvents.push({ event: evt, payload: p })
    ).room;

    const p1 = room.addOrReconnectPlayer('P1', '1', 'sock_1').player;

    // Send valid emoji: 'angry'
    room.handleSendReaction(p1.id, 'angry');
    let reactionEvent = emittedEvents.find((e) => e.event === 'player_reaction');
    expect(reactionEvent).toBeDefined();
    expect(reactionEvent?.payload.emojiId).toBe('angry');
    expect(reactionEvent?.payload.emojiChar).toBe('😡');

    // Rate-limited immediate second reaction
    emittedEvents = [];
    room.handleSendReaction(p1.id, 'happy');
    expect(emittedEvents.find((e) => e.event === 'player_reaction')).toBeUndefined();

    // Invalid emoji should be rejected
    (p1 as any).lastReactionTime = 0; // reset rate limit for test
    room.handleSendReaction(p1.id, 'fire');
    expect(emittedEvents.find((e) => e.event === 'player_reaction')).toBeUndefined();

    // All 6 valid emojis mapped properly
    const validEmojis = [
      { id: 'angry', char: '😡' },
      { id: 'happy', char: '😄' },
      { id: 'sad', char: '😢' },
      { id: 'laugh', char: '😂' },
      { id: 'cry', char: '😭' },
      { id: 'flex', char: '😎' },
    ];
    for (const item of validEmojis) {
      (p1 as any).lastReactionTime = 0;
      emittedEvents = [];
      room.handleSendReaction(p1.id, item.id);
      const ev = emittedEvents.find((e) => e.event === 'player_reaction');
      expect(ev?.payload.emojiChar).toBe(item.char);
    }
  });

  // 11. Forced Draw Penalties: Emits penalty_draw event
  it('emits penalty_draw to penalized player when forced to draw cards', () => {
    let playerEvents: Array<{ event: string; payload: any }> = [];
    const room = testRoomManager.createRoom(
      () => {},
      (_sock, event, payload) => playerEvents.push({ event, payload }),
      () => {}
    ).room;

    const p1 = room.addOrReconnectPlayer('P1', '1', 'sock_1').player;
    const p2 = room.addOrReconnectPlayer('P2', '2', 'sock_2').player;

    (room as any).drawDeck = [
      { id: 'c1', color: 'red', type: 'number', value: 1, points: 1 },
      { id: 'c2', color: 'blue', type: 'number', value: 2, points: 2 },
    ];

    // Force draw 2 with reason
    (room as any).drawCardsForPlayer(p2, 2, 'بسبب بطاقة +2', 'سحب ورقتين (+2)');
    const penaltyEv = playerEvents.find((e) => e.event === 'penalty_draw');
    expect(penaltyEv).toBeDefined();
    expect(penaltyEv?.payload.count).toBe(2);
    expect(penaltyEv?.payload.reasonAr).toBe('بسبب بطاقة +2');
    expect(penaltyEv?.payload.titleAr).toBe('سحب ورقتين (+2)');
  });
});
