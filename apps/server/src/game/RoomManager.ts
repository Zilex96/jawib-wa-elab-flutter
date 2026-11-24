import crypto from 'crypto';
import { GameRoom } from './GameRoom.js';

export interface RoomSummary {
  id: string;
  code: string;
  phase: string;
  playerCount: number;
  players: Array<{ name: string; isHost: boolean; isBot: boolean; status: string }>;
  createdAt: number;
}

export class RoomManager {
  private rooms: Map<string, GameRoom> = new Map();
  private codeToId: Map<string, string> = new Map();
  private socketToRoom: Map<string, { roomId: string; playerId: string }> = new Map();
  private roomCreationTimes: Map<string, number> = new Map();

  constructor() {
    // Stale rooms cleanup: remove rooms older than 4 hours or abandoned empty rooms older than 10 minutes
    setInterval(() => {
      this.cleanupStaleRooms();
    }, 5 * 60 * 1000);
  }

  public createRoom(
    notifyStateChange: (room: GameRoom) => void,
    emitToPlayer: (socketId: string, event: string, payload: any) => void,
    emitToAll: (roomCode: string, event: string, payload: any) => void
  ): { room: GameRoom; hostToken: string } {
    const roomId = `room_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
    const code = this.generateUniqueCode();
    const hostToken = crypto.randomBytes(16).toString('hex');

    const room = new GameRoom(
      roomId,
      code,
      () => notifyStateChange(room),
      (playerId, event, payload) => {
        const player = room.getAllPlayers().find((p) => p.id === playerId);
        if (player && player.socketId) {
          emitToPlayer(player.socketId, event, payload);
        }
      },
      (event, payload) => {
        emitToAll(code, event, payload);
      },
      hostToken
    );

    this.rooms.set(roomId, room);
    this.codeToId.set(code, roomId);
    this.roomCreationTimes.set(roomId, Date.now());

    return { room, hostToken };
  }

  public getRoomByCode(code: string): GameRoom | undefined {
    if (!code) return undefined;
    const normalized = code.trim().toUpperCase();
    const id = this.codeToId.get(normalized);
    if (!id) return undefined;
    return this.rooms.get(id);
  }

  public getRoomById(id: string): GameRoom | undefined {
    return this.rooms.get(id);
  }

  public mapSocket(socketId: string, roomId: string, playerId: string): void {
    this.socketToRoom.set(socketId, { roomId, playerId });
  }

  public getSocketMapping(socketId: string): { roomId: string; playerId: string } | undefined {
    return this.socketToRoom.get(socketId);
  }

  public unmapSocket(socketId: string): { roomId: string; playerId: string } | undefined {
    const mapping = this.socketToRoom.get(socketId);
    if (mapping) {
      this.socketToRoom.delete(socketId);
    }
    return mapping;
  }

  public removeRoom(roomId: string): void {
    const room = this.rooms.get(roomId);
    if (room) {
      room.clearAllTimers();
      this.codeToId.delete(room.code);
      this.rooms.delete(roomId);
      this.roomCreationTimes.delete(roomId);
      for (const [sId, mapping] of this.socketToRoom.entries()) {
        if (mapping.roomId === roomId) {
          this.socketToRoom.delete(sId);
        }
      }
    }
  }

  public forceCloseRoom(roomId: string, reasonAr: string = 'تم إغلاق الغرفة من قبل الإدارة.'): void {
    const room = this.rooms.get(roomId);
    if (room) {
      room.emitForceClose(reasonAr);
      this.removeRoom(roomId);
    }
  }

  public getAllRoomsInfo(): RoomSummary[] {
    const summaries: RoomSummary[] = [];
    for (const [id, room] of this.rooms.entries()) {
      const publicState = room.getPublicState();
      summaries.push({
        id,
        code: room.code,
        phase: publicState.phase,
        playerCount: publicState.players.length,
        players: publicState.players.map((p) => ({
          name: p.name,
          isHost: p.isHost,
          isBot: p.isBot || false,
          status: p.status,
        })),
        createdAt: this.roomCreationTimes.get(id) || Date.now(),
      });
    }
    return summaries;
  }

  private cleanupStaleRooms(): void {
    const now = Date.now();
    for (const [roomId, room] of this.rooms.entries()) {
      const createdAt = this.roomCreationTimes.get(roomId) || now;
      const ageMs = now - createdAt;

      // Rooms older than 6 hours
      if (ageMs > 6 * 60 * 60 * 1000) {
        this.removeRoom(roomId);
        continue;
      }

      // Empty rooms older than 15 minutes
      const connectedHumans = room.getAllPlayers().filter((p) => !p.isBot && p.socketId !== null);
      if (connectedHumans.length === 0 && ageMs > 15 * 60 * 1000) {
        this.removeRoom(roomId);
      }
    }
  }

  private generateUniqueCode(): string {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // exclude confusing 0, O, 1, I
    let code = '';
    let attempts = 0;

    do {
      code = '';
      const bytes = crypto.randomBytes(6);
      for (let i = 0; i < 6; i++) {
        code += chars.charAt(bytes[i] % chars.length);
      }
      attempts++;
    } while (this.codeToId.has(code) && attempts < 1000);

    return code;
  }
}

export const roomManager = new RoomManager();
