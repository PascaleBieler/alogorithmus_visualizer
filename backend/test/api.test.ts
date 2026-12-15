import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { openDatabase } from '../src/db.js';
import { signToken, verifyToken } from '../src/auth.js';

const SECRET = 'test-secret';
let app: ReturnType<typeof createApp>;

beforeEach(() => {
  app = createApp({ db: openDatabase(':memory:'), secret: SECRET });
});

async function register(username = 'alice', password = 'password123') {
  await request(app).post('/api/users').send({ username, password }).expect(201);
  const res = await request(app).post('/api/tokens').send({ username, password }).expect(201);
  return res.body.token as string;
}

const dataset = (overrides: Record<string, unknown> = {}) => ({
  name: 'Small random',
  description: 'test data',
  distribution: 'random',
  values: [5, 3, 8, 1],
  isPublic: true,
  ...overrides,
});

describe('root', () => {
  it('lists links to all resources', async () => {
    const res = await request(app).get('/api').expect(200);
    expect(res.body._links.algorithms.href).toBe('/api/algorithms');
    expect(res.headers['x-content-type-options']).toBe('nosniff');
  });

  it('returns 404 JSON for unknown API routes', async () => {
    const res = await request(app).get('/api/unknown').expect(404);
    expect(res.body.error.status).toBe(404);
  });

  it('rejects malformed JSON', async () => {
    await request(app).post('/api/users').set('Content-Type', 'application/json').send('{bad').expect(400);
  });
});

describe('users and tokens', () => {
  it('registers, logs in and reads the own profile', async () => {
    const created = await request(app).post('/api/users').send({ username: 'bob', password: 'password123' }).expect(201);
    expect(created.headers.location).toBe('/api/users/me');
    const token = (await request(app).post('/api/tokens').send({ username: 'bob', password: 'password123' }).expect(201)).body.token;
    const me = await request(app).get('/api/users/me').set('Authorization', `Bearer ${token}`).expect(200);
    expect(me.body.username).toBe('bob');
    expect(me.body.counts).toEqual({ datasets: 0, runs: 0 });
  });

  it('supports Basic authentication', async () => {
    await request(app).post('/api/users').send({ username: 'carol', password: 'password123' }).expect(201);
    await request(app).get('/api/users/me').auth('carol', 'password123').expect(200);
    await request(app).get('/api/users/me').auth('carol', 'wrong-password').expect(401);
    await request(app).post('/api/tokens').auth('carol', 'password123').expect(201);
  });

  it('validates registrations and rejects duplicates', async () => {
    await request(app).post('/api/users').send({ username: 'x', password: 'password123' }).expect(422);
    await request(app).post('/api/users').send({ username: 'dave', password: 'short' }).expect(422);
    await register('dave');
    await request(app).post('/api/users').send({ username: 'DAVE', password: 'password123' }).expect(409);
  });

  it('rejects wrong logins and missing credentials', async () => {
    await register('erin');
    const res = await request(app).post('/api/tokens').send({ username: 'erin', password: 'nope-nope' }).expect(401);
    expect(res.headers['www-authenticate']).toContain('Bearer');
    await request(app).post('/api/tokens').send({}).expect(422);
    await request(app).get('/api/users/me').expect(401);
    await request(app).get('/api/users/me').set('Authorization', 'Bearer garbage').expect(401);
  });

  it('changes the password and deletes the account', async () => {
    const token = await register('frank');
    const auth = { Authorization: `Bearer ${token}` };
    await request(app).patch('/api/users/me').set(auth).send({ currentPassword: 'wrong', newPassword: 'newpassword1' }).expect(403);
    await request(app).patch('/api/users/me').set(auth).send({ currentPassword: 'password123', newPassword: 'x' }).expect(422);
    await request(app).patch('/api/users/me').set(auth).send({ currentPassword: 'password123', newPassword: 'newpassword1' }).expect(204);
    await request(app).post('/api/tokens').send({ username: 'frank', password: 'newpassword1' }).expect(201);
    await request(app).delete('/api/users/me').set(auth).expect(204);
    await request(app).get('/api/users/me').set(auth).expect(401);
  });
});

describe('tokens', () => {
  it('expires and detects tampering', () => {
    const { token } = signToken({ id: 1, username: 'a' }, SECRET, 1000);
    expect(verifyToken(token, SECRET, 1001)?.username).toBe('a');
    expect(verifyToken(token, SECRET, 1000 + 60 * 60 * 3)).toBeNull();
    expect(verifyToken(token, 'other-secret', 1001)).toBeNull();
    expect(verifyToken('a.b', SECRET)).toBeNull();
  });
});

describe('algorithms', () => {
  it('paginates the catalog with links', async () => {
    const res = await request(app).get('/api/algorithms?pageSize=5').expect(200);
    expect(res.body.items).toHaveLength(5);
    expect(res.body.totalItems).toBeGreaterThan(15);
    expect(res.body._links.next.href).toContain('page=2');
    expect(res.body._links.prev).toBeUndefined();
  });

  it('filters by category, stability, in-place and complexity', async () => {
    const res = await request(app).get('/api/algorithms?category=sorting&stable=true&inPlace=true&complexity=O(n²)').expect(200);
    const ids = res.body.items.map((a: { id: string }) => a.id).sort();
    expect(ids).toEqual(['bubble-sort', 'insertion-sort']);
    const search = await request(app).get('/api/algorithms?q=heap&sort=name').expect(200);
    expect(search.body.items[0].id).toBe('heap-sort');
  });

  it('validates query parameters', async () => {
    await request(app).get('/api/algorithms?category=magic').expect(400);
    await request(app).get('/api/algorithms?stable=maybe').expect(400);
    await request(app).get('/api/algorithms?page=0').expect(400);
    await request(app).get('/api/algorithms?pageSize=500').expect(400);
  });

  it('returns a single algorithm and 404 for unknown ids', async () => {
    const res = await request(app).get('/api/algorithms/quick-sort').expect(200);
    expect(res.body.complexity.worst).toBe('O(n²)');
    expect(res.body._links.statistics.href).toBe('/api/algorithms/quick-sort/statistics');
    await request(app).get('/api/algorithms/nope').expect(404);
    await request(app).get('/api/algorithms/nope/statistics').expect(404);
  });
});

describe('datasets', () => {
  it('supports the full CRUD cycle for the owner', async () => {
    const token = await register();
    const auth = { Authorization: `Bearer ${token}` };
    const created = await request(app).post('/api/datasets').set(auth).send(dataset()).expect(201);
    expect(created.headers.location).toBe(`/api/datasets/${created.body.id}`);
    expect(created.body.size).toBe(4);
    expect(created.body._links.update.method).toBe('PUT');

    const updated = await request(app)
      .put(`/api/datasets/${created.body.id}`).set(auth).send(dataset({ name: 'Renamed', values: [1, 2, 3] })).expect(200);
    expect(updated.body.name).toBe('Renamed');
    expect(updated.body.values).toEqual([1, 2, 3]);

    const fetched = await request(app).get(`/api/datasets/${created.body.id}`).expect(200);
    expect(fetched.body._links.update).toBeUndefined();

    await request(app).delete(`/api/datasets/${created.body.id}`).set(auth).expect(204);
    await request(app).get(`/api/datasets/${created.body.id}`).expect(404);
  });

  it('validates the body and requires authentication', async () => {
    await request(app).post('/api/datasets').send(dataset()).expect(401);
    const token = await register();
    const res = await request(app)
      .post('/api/datasets').set('Authorization', `Bearer ${token}`)
      .send({ name: '', distribution: 'weird', values: [0], isPublic: 'yes' }).expect(422);
    expect(Object.keys(res.body.error.details).sort()).toEqual(['distribution', 'isPublic', 'name', 'values']);
  });

  it('hides private datasets and protects foreign ones', async () => {
    const alice = await register('alice');
    const bob = await register('bob');
    const priv = await request(app).post('/api/datasets').set('Authorization', `Bearer ${alice}`).send(dataset({ isPublic: false })).expect(201);
    const pub = await request(app).post('/api/datasets').set('Authorization', `Bearer ${alice}`).send(dataset()).expect(201);

    await request(app).get(`/api/datasets/${priv.body.id}`).set('Authorization', `Bearer ${bob}`).expect(404);
    await request(app).get(`/api/datasets/${priv.body.id}`).set('Authorization', `Bearer ${alice}`).expect(200);
    await request(app).put(`/api/datasets/${pub.body.id}`).set('Authorization', `Bearer ${bob}`).send(dataset()).expect(403);
    await request(app).delete(`/api/datasets/${pub.body.id}`).set('Authorization', `Bearer ${bob}`).expect(403);
    await request(app).get('/api/datasets/abc').expect(404);

    const anonymous = await request(app).get('/api/datasets').expect(200);
    expect(anonymous.body.totalItems).toBe(1);
    const own = await request(app).get('/api/datasets?owner=me').set('Authorization', `Bearer ${alice}`).expect(200);
    expect(own.body.totalItems).toBe(2);
    await request(app).get('/api/datasets?owner=me').expect(401);
  });

  it('filters and paginates datasets', async () => {
    const auth = { Authorization: `Bearer ${await register()}` };
    await request(app).post('/api/datasets').set(auth).send(dataset({ name: 'A', values: [1, 2], distribution: 'sorted' }));
    await request(app).post('/api/datasets').set(auth).send(dataset({ name: 'B', values: [3, 2, 1], distribution: 'reversed' }));
    await request(app).post('/api/datasets').set(auth).send(dataset({ name: 'C', values: [1, 2, 3, 4, 5] }));
    const res = await request(app).get('/api/datasets?minSize=3&maxSize=5&sort=size').expect(200);
    expect(res.body.items.map((d: { name: string }) => d.name)).toEqual(['B', 'C']);
    const byDist = await request(app).get('/api/datasets?distribution=sorted&q=A').expect(200);
    expect(byDist.body.items).toHaveLength(1);
    const paged = await request(app).get('/api/datasets?pageSize=2&page=2&sort=name').expect(200);
    expect(paged.body.items[0].name).toBe('C');
    expect(paged.body._links.prev).toBeDefined();
    await request(app).get('/api/datasets?minSize=abc').expect(400);
  });
});

describe('runs and statistics', () => {
  it('creates, lists, filters and deletes runs', async () => {
    const auth = { Authorization: `Bearer ${await register()}` };
    const run = { algorithmId: 'quick-sort', engine: 'wasm', inputSize: 100000, durationMs: 12.5, note: 'fast' };
    const created = await request(app).post('/api/runs').set(auth).send(run).expect(201);
    expect(created.body.algorithmName).toBe('Quick Sort');
    await request(app).post('/api/runs').set(auth).send({ ...run, engine: 'js', durationMs: 30, inputSize: 1000 }).expect(201);

    const list = await request(app).get('/api/runs?engine=wasm&algorithm=quick-sort&minSize=500&sort=fastest').set(auth).expect(200);
    expect(list.body.items).toHaveLength(1);
    const bySize = await request(app).get('/api/runs?maxSize=5000&sort=size').set(auth).expect(200);
    expect(bySize.body.items[0].engine).toBe('js');

    await request(app).get(`/api/runs/${created.body.id}`).set(auth).expect(200);
    const stats = await request(app).get('/api/algorithms/quick-sort/statistics').expect(200);
    expect(stats.body.totalRuns).toBe(2);
    expect(stats.body.recentRuns).toHaveLength(2);

    await request(app).delete(`/api/runs/${created.body.id}`).set(auth).expect(204);
    await request(app).get(`/api/runs/${created.body.id}`).set(auth).expect(404);
  });

  it('validates runs and protects them', async () => {
    await request(app).get('/api/runs').expect(401);
    const alice = { Authorization: `Bearer ${await register('alice')}` };
    const bob = { Authorization: `Bearer ${await register('bob')}` };
    const res = await request(app).post('/api/runs').set(alice).send({ algorithmId: 'dijkstra', engine: 'gpu', inputSize: 0, durationMs: -1, note: 5 }).expect(422);
    expect(Object.keys(res.body.error.details).sort()).toEqual(['algorithmId', 'durationMs', 'engine', 'inputSize', 'note']);
    const created = await request(app).post('/api/runs').set(alice).send({ algorithmId: 'heap-sort', engine: 'js', inputSize: 10, durationMs: 1 }).expect(201);
    await request(app).get(`/api/runs/${created.body.id}`).set(bob).expect(403);
    await request(app).delete(`/api/runs/${created.body.id}`).set(bob).expect(403);
  });
});
