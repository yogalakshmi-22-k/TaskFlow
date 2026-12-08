import crypto from 'node:crypto';
import type { Request, Response, NextFunction } from 'express';
import { getSessionSecret, getSupabaseConfig } from './config.ts';
import { createSupabaseAnonClient, getSqliteDb, type LocalUserRecord } from './db.ts';
import type { User } from '../src/types/task.ts';

export interface AuthRequest extends Request {
  user?: User;
  accessToken?: string;
}

interface SessionPayload {
  sub: string;
  email: string;
  name: string;
  exp: number;
}

const TOKEN_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  if (!salt || !keyHex) return false;
  const expected = Buffer.from(keyHex, 'hex');
  const actual = crypto.scryptSync(password, salt, 64);
  if (expected.length !== actual.length) return false;
  return crypto.timingSafeEqual(expected, actual);
}

export function hashResetToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export function signSessionToken(user: User): string {
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const payloadObj: SessionPayload = {
    sub: user.id,
    email: user.email,
    name: user.name,
    exp: Math.floor(Date.now() / 1000) + TOKEN_TTL_SECONDS,
  };
  const payload = Buffer.from(JSON.stringify(payloadObj)).toString('base64url');
  const signature = crypto
    .createHmac('sha256', getSessionSecret())
    .update(`${header}.${payload}`)
    .digest('base64url');
  return `${header}.${payload}.${signature}`;
}

export function verifySessionToken(token: string): SessionPayload | null {
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [header, payload, signature] = parts;
  if (!header || !payload || !signature) return null;

  const expectedSig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(`${header}.${payload}`)
    .digest('base64url');

  const sigBuf = Buffer.from(signature);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }

  try {
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as SessionPayload;
    if (!decoded.sub || !decoded.exp || decoded.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return decoded;
  } catch {
    return null;
  }
}

export async function requireAuth(
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required. Please sign in.' });
    return;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    res.status(401).json({ error: 'Authentication required. Please sign in.' });
    return;
  }

  const supa = getSupabaseConfig();
  if (supa.enabled) {
    try {
      const client = createSupabaseAnonClient();
      const { data, error } = await client.auth.getUser(token);
      if (error || !data.user) {
        res.status(401).json({ error: 'Session expired or invalid. Please sign in again.' });
        return;
      }
      const metaName =
        typeof data.user.user_metadata?.name === 'string' && data.user.user_metadata.name.trim()
          ? data.user.user_metadata.name.trim()
          : (data.user.email || 'User').split('@')[0];
      req.user = {
        id: data.user.id,
        email: data.user.email || '',
        name: metaName,
        created_at: data.user.created_at || new Date().toISOString(),
      };
      req.accessToken = token;
      next();
      return;
    } catch (error) {
      console.error('Supabase auth verification failed:', error);
      res.status(401).json({ error: 'Unable to verify session.' });
      return;
    }
  }

  const payload = verifySessionToken(token);
  if (!payload) {
    res.status(401).json({ error: 'Session expired or invalid. Please sign in again.' });
    return;
  }

  try {
    const db = getSqliteDb();
    const stmt = db.prepare('SELECT id, name, email, created_at FROM users WHERE id = ?');
    const row = stmt.get(payload.sub) as unknown as Omit<LocalUserRecord, 'password_hash'> | undefined;
    if (!row) {
      res.status(401).json({ error: 'Account not found. Please sign in again.' });
      return;
    }
    req.user = {
      id: row.id,
      name: row.name,
      email: row.email,
      created_at: row.created_at,
    };
    req.accessToken = token;
    next();
  } catch (error) {
    console.error('Auth lookup error:', error);
    res.status(500).json({ error: 'Authentication verification failed.' });
  }
}
