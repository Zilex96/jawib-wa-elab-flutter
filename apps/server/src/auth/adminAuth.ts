import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { Request, Response, NextFunction } from 'express';
import { getPostgresPool } from '../database/postgres.js';

export interface AdminUser {
  id: string;
  username: string;
  role: 'owner' | 'admin' | 'editor';
}

interface AdminSession {
  token: string;
  userId: string;
  username: string;
  role: 'owner' | 'admin' | 'editor';
  createdAt: number;
  expiresAt: number;
}

// In-memory session store (with cleanup on interval)
const activeSessions: Map<string, AdminSession> = new Map();

// Rate limiting for login attempts by IP
interface RateLimitEntry {
  attempts: number;
  blockedUntil: number;
}
const loginAttempts: Map<string, RateLimitEntry> = new Map();

const MAX_LOGIN_ATTEMPTS = 5;
const BLOCK_DURATION_MS = 15 * 60 * 1000; // 15 minutes
const SESSION_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours

// Cleanup expired sessions every 10 minutes
setInterval(() => {
  const now = Date.now();
  for (const [token, session] of activeSessions.entries()) {
    if (session.expiresAt <= now) {
      activeSessions.delete(token);
    }
  }
  for (const [ip, entry] of loginAttempts.entries()) {
    if (entry.blockedUntil <= now) {
      loginAttempts.delete(ip);
    }
  }
}, 10 * 60 * 1000);

export async function hashPassword(plainText: string): Promise<string> {
  const salt = await bcrypt.genSalt(12);
  return bcrypt.hash(plainText, salt);
}

export async function verifyPassword(plainText: string, hash: string): Promise<boolean> {
  return bcrypt.compare(plainText, hash);
}

export function isIpRateLimited(ip: string): boolean {
  const entry = loginAttempts.get(ip);
  if (!entry) return false;
  if (entry.blockedUntil > Date.now()) {
    return true;
  }
  if (entry.blockedUntil <= Date.now()) {
    loginAttempts.delete(ip);
  }
  return false;
}

export function recordFailedLogin(ip: string): { remainingAttempts: number; isBlocked: boolean } {
  let entry = loginAttempts.get(ip);
  const now = Date.now();
  if (!entry || entry.blockedUntil <= now) {
    entry = { attempts: 0, blockedUntil: 0 };
    loginAttempts.set(ip, entry);
  }

  entry.attempts += 1;
  if (entry.attempts >= MAX_LOGIN_ATTEMPTS) {
    entry.blockedUntil = now + BLOCK_DURATION_MS;
    return { remainingAttempts: 0, isBlocked: true };
  }

  return { remainingAttempts: MAX_LOGIN_ATTEMPTS - entry.attempts, isBlocked: false };
}

export function resetLoginAttempts(ip: string): void {
  loginAttempts.delete(ip);
}

export function createAdminSession(user: AdminUser): string {
  const token = crypto.randomBytes(32).toString('hex');
  const now = Date.now();
  const session: AdminSession = {
    token,
    userId: user.id,
    username: user.username,
    role: user.role,
    createdAt: now,
    expiresAt: now + SESSION_TTL_MS,
  };
  activeSessions.set(token, session);
  return token;
}

export function getAdminSession(token: string): AdminSession | null {
  if (!token) return null;
  const session = activeSessions.get(token);
  if (!session) return null;
  if (session.expiresAt <= Date.now()) {
    activeSessions.delete(token);
    return null;
  }
  return session;
}

export function revokeAdminSession(token: string): boolean {
  return activeSessions.delete(token);
}

// In-memory default admin when running locally without Postgres
let inMemoryAdminUser: { username: string; passwordHash: string; role: 'owner' | 'admin' } | null = null;

export async function getAdminByUsername(username: string): Promise<{ id: string; username: string; passwordHash: string; role: 'owner' | 'admin' } | null> {
  const pool = getPostgresPool();
  if (pool) {
    try {
      const res = await pool.query('SELECT id, username, password_hash, role FROM admin_users WHERE username = $1', [username]);
      if (res.rows.length > 0) {
        return {
          id: res.rows[0].id,
          username: res.rows[0].username,
          passwordHash: res.rows[0].password_hash,
          role: res.rows[0].role,
        };
      }
    } catch (err) {
      console.error('[AdminAuth] Error querying admin_users from Postgres:', err);
    }
  }

  // Fallback to environment variable configuration or memory
  const envUsername = process.env.ADMIN_USERNAME || 'admin';
  const envPasswordHash = process.env.ADMIN_PASSWORD_HASH;
  const envPassword = process.env.ADMIN_PASSWORD;

  if (username === envUsername) {
    let hash = envPasswordHash;
    if (!hash && envPassword) {
      // Lazy hash from plain env password if hash not pre-computed
      if (!inMemoryAdminUser || inMemoryAdminUser.username !== envUsername) {
        const computed = await hashPassword(envPassword);
        inMemoryAdminUser = { username: envUsername, passwordHash: computed, role: 'owner' };
      }
      hash = inMemoryAdminUser.passwordHash;
    }

    if (hash) {
      return {
        id: 'admin_root',
        username: envUsername,
        passwordHash: hash,
        role: 'owner',
      };
    }
  }

  return null;
}

// Express Request augmentation
declare global {
  namespace Express {
    interface Request {
      adminUser?: AdminUser;
    }
  }
}

export function requireAdminAuth(req: Request, res: Response, next: NextFunction) {
  let token = req.cookies?.admin_token;

  if (!token && req.headers.authorization) {
    const parts = req.headers.authorization.split(' ');
    if (parts.length === 2 && parts[0].toLowerCase() === 'bearer') {
      token = parts[1];
    }
  }

  if (!token) {
    return res.status(401).json({
      ok: false,
      code: 'UNAUTHORIZED',
      messageAr: 'غير مصرح بالدخول — يرجى تسجيل دخول الأدمن أولاً.',
    });
  }

  const session = getAdminSession(token);
  if (!session) {
    return res.status(401).json({
      ok: false,
      code: 'SESSION_EXPIRED',
      messageAr: 'انتهت صلاحية جلسة الأدمن، يرجى تسجيل الدخول مجدداً.',
    });
  }

  req.adminUser = {
    id: session.userId,
    username: session.username,
    role: session.role,
  };

  next();
}
