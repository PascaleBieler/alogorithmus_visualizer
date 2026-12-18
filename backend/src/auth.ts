import { createHmac, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import type { Db } from './db.js';
import { HttpError } from './http.js';

export interface AuthUser {
  id: number;
  username: string;
}

declare module 'express-serve-static-core' {
  interface Request {
    user?: AuthUser;
  }
}

const TOKEN_TTL_SECONDS = 60 * 60 * 2;

/** Hashes a password with scrypt and a random salt. Format: `salt:hash` (hex). */
export function hashPassword(password: string): string {
  const salt = randomBytes(16);
  const hash = scryptSync(password, salt, 32);
  return `${salt.toString('hex')}:${hash.toString('hex')}`;
}

/** Compares a password with a stored scrypt hash in constant time. */
export function verifyPassword(password: string, stored: string): boolean {
  const [saltHex, hashHex] = stored.split(':');
  if (!saltHex || !hashHex) return false;
  const expected = Buffer.from(hashHex, 'hex');
  const actual = scryptSync(password, Buffer.from(saltHex, 'hex'), expected.length);
  return timingSafeEqual(expected, actual);
}

const b64url = (input: Buffer | string) => Buffer.from(input).toString('base64url');

/** Creates a signed JSON Web Token (HS256) for the given user. */
export function signToken(user: AuthUser, secret: string, now = Math.floor(Date.now() / 1000)): { token: string; expiresAt: string } {
  const header = b64url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const exp = now + TOKEN_TTL_SECONDS;
  const payload = b64url(JSON.stringify({ iss: 'Algorithmus Visualizer', sub: String(user.id), name: user.username, iat: now, exp }));
  const signature = createHmac('sha256', secret).update(`${header}.${payload}`).digest('base64url');
  return { token: `${header}.${payload}.${signature}`, expiresAt: new Date(exp * 1000).toISOString() };
}

/** Verifies signature and expiry of a JWT and returns the user it belongs to, or null. */
export function verifyToken(token: string, secret: string, now = Math.floor(Date.now() / 1000)): AuthUser | null {
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [header, payload, signature] = parts;
  const expected = createHmac('sha256', secret).update(`${header}.${payload}`).digest();
  const actual = Buffer.from(signature, 'base64url');
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) return null;
  try {
    const claims = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (typeof claims.exp !== 'number' || claims.exp < now) return null;
    return { id: Number(claims.sub), username: String(claims.name) };
  } catch {
    return null;
  }
}

/** Decodes the credentials of a `Basic` authorization header. */
export function parseBasicAuth(header: string): { username: string; password: string } | null {
  const match = /^Basic\s+(.+)$/i.exec(header);
  if (!match) return null;
  const decoded = Buffer.from(match[1], 'base64').toString('utf8');
  const index = decoded.indexOf(':');
  if (index < 0) return null;
  return { username: decoded.slice(0, index), password: decoded.slice(index + 1) };
}

/** Looks up a user by username and password. Returns null if the credentials are wrong. */
export function checkCredentials(db: Db, username: string, password: string): AuthUser | null {
  const row = db.prepare('SELECT id, username, password_hash FROM users WHERE username = ?').get(username) as
    | { id: number; username: string; password_hash: string }
    | undefined;
  if (!row || !verifyPassword(password, row.password_hash)) return null;
  return { id: row.id, username: row.username };
}

/**
 * Middleware that resolves the user from a Bearer token or Basic credentials.
 * With `required` set, requests without valid credentials are rejected with 401.
 */
export function authenticate(db: Db, secret: string, required: boolean) {
  return (req: Request, _res: Response, next: NextFunction) => {
    const header = req.get('authorization');
    if (header) {
      let user: AuthUser | null = null;
      if (/^Bearer\s+/i.test(header)) {
        user = verifyToken(header.replace(/^Bearer\s+/i, ''), secret);
      } else {
        const basic = parseBasicAuth(header);
        if (basic) user = checkCredentials(db, basic.username, basic.password);
      }
      if (user) {
        const exists = db.prepare('SELECT 1 FROM users WHERE id = ?').get(user.id);
        if (exists) req.user = user;
      }
      if (!req.user) return next(new HttpError(401, 'Invalid or expired credentials'));
    }
    if (required && !req.user) return next(new HttpError(401, 'Authentication required'));
    next();
  };
}
