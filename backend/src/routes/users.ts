import { Router } from 'express';
import { authenticate, checkCredentials, hashPassword, parseBasicAuth, signToken, verifyPassword } from '../auth.js';
import type { AppContext } from '../app.js';
import { HttpError, link } from '../http.js';

const USERNAME_PATTERN = /^[a-zA-Z0-9_.-]{3,32}$/;

function validatePassword(value: unknown, field: string): string {
  if (typeof value !== 'string' || value.length < 8 || value.length > 128) {
    throw new HttpError(422, 'Validation failed', { [field]: 'must be 8 to 128 characters long' });
  }
  return value;
}

const userLinks = () => ({
  self: link('/api/users/me'),
  update: link('/api/users/me', 'PATCH'),
  delete: link('/api/users/me', 'DELETE'),
  datasets: link('/api/datasets?owner=me'),
  runs: link('/api/runs'),
});

/** Routes for registration, the own account and login tokens. */
export function userRoutes({ db, secret }: AppContext): Router {
  const router = Router();
  const requireAuth = authenticate(db, secret, true);

  router.post('/users', (req, res) => {
    const { username, password } = req.body ?? {};
    if (typeof username !== 'string' || !USERNAME_PATTERN.test(username)) {
      throw new HttpError(422, 'Validation failed', { username: '3 to 32 characters: letters, digits, _ . -' });
    }
    validatePassword(password, 'password');
    const exists = db.prepare('SELECT 1 FROM users WHERE username = ?').get(username);
    if (exists) throw new HttpError(409, 'Username is already taken', { username: 'already taken' });
    const createdAt = new Date().toISOString();
    const result = db
      .prepare('INSERT INTO users (username, password_hash, created_at) VALUES (?, ?, ?)')
      .run(username, hashPassword(password), createdAt);
    res
      .status(201)
      .location('/api/users/me')
      .json({ id: Number(result.lastInsertRowid), username, createdAt, _links: { ...userLinks(), login: link('/api/tokens', 'POST') } });
  });

  router.get('/users/me', requireAuth, (req, res) => {
    const user = db.prepare('SELECT id, username, created_at FROM users WHERE id = ?').get(req.user!.id) as {
      id: number; username: string; created_at: string;
    };
    const counts = db
      .prepare('SELECT (SELECT COUNT(*) FROM datasets WHERE owner_id = ?) AS datasets, (SELECT COUNT(*) FROM runs WHERE owner_id = ?) AS runs')
      .get(user.id, user.id) as { datasets: number; runs: number };
    res.json({ id: user.id, username: user.username, createdAt: user.created_at, counts, _links: userLinks() });
  });

  router.patch('/users/me', requireAuth, (req, res) => {
    const { currentPassword, newPassword } = req.body ?? {};
    const row = db.prepare('SELECT password_hash FROM users WHERE id = ?').get(req.user!.id) as { password_hash: string };
    if (typeof currentPassword !== 'string' || !verifyPassword(currentPassword, row.password_hash)) {
      throw new HttpError(403, 'Current password is wrong', { currentPassword: 'wrong password' });
    }
    validatePassword(newPassword, 'newPassword');
    db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(hashPassword(newPassword), req.user!.id);
    res.status(204).end();
  });

  router.delete('/users/me', requireAuth, (req, res) => {
    db.prepare('DELETE FROM users WHERE id = ?').run(req.user!.id);
    res.status(204).end();
  });

  router.post('/tokens', (req, res) => {
    const basic = parseBasicAuth(req.get('authorization') ?? '');
    const username = basic?.username ?? req.body?.username;
    const password = basic?.password ?? req.body?.password;
    if (typeof username !== 'string' || typeof password !== 'string') {
      throw new HttpError(422, 'Validation failed', { username: 'required', password: 'required' });
    }
    const user = checkCredentials(db, username, password);
    if (!user) throw new HttpError(401, 'Wrong username or password');
    const { token, expiresAt } = signToken(user, secret);
    res.status(201).json({
      token,
      tokenType: 'Bearer',
      expiresAt,
      user,
      _links: { me: link('/api/users/me'), root: link('/api') },
    });
  });

  return router;
}
